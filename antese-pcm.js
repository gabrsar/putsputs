(() => {
  const moduleURL = new URL(document.currentScript.src);
  moduleURL.pathname = moduleURL.pathname.replace(/\/[^/]+$/, '/antese-pcm-worklet.js');
  const modules = new WeakMap();
  const subscribers = new Set();
  let local, remote, close, status, receivedAt;
  let fallback = () => 'idle';

  function notify(callback, value) {
    try { callback?.(value); }
    catch (error) {
      if (window.reportError) window.reportError(error);
      else console.error(error);
    }
  }

  function report(next) {
    if (status?.state === next.state && status.source === next.source && status.sampleRate === next.sampleRate) return;
    if (status?.source !== next.source || next.state !== 'live') receivedAt = undefined;
    status = next;
    for (const listener of subscribers) notify(listener.onStatus, next);
  }

  function deliver(chunk) {
    receivedAt = performance.now();
    for (const listener of subscribers) notify(listener.onChunk, chunk);
  }

  function loadWorklet(ctx) {
    let module = modules.get(ctx);
    if (!module) {
      module = ctx.audioWorklet.addModule(moduleURL.href).catch(error => {
        modules.delete(ctx);
        throw error;
      });
      modules.set(ctx, module);
    }
    return module;
  }

  function tap(ctx, input, ready, resumeOf, onFailure) {
    if (!ctx.audioWorklet || typeof AudioWorkletNode !== 'function' || !crypto.randomUUID) {
      report({ state: 'unavailable' });
      return () => {};
    }
    const source = crypto.randomUUID();
    const sampleRate = ctx.sampleRate;
    let stopped = false, node, mono, firstFrame;
    const stop = () => {
      stopped = true;
      if (!node) return;
      node.port.onmessage = null;
      node.onprocessorerror = null;
      try { input.disconnect(node); } catch {}
      if (mono) {
        try { input.disconnect(mono); } catch {}
        mono.disconnect();
      }
      node.port.close();
    };
    const failed = () => {
      if (stopped) return;
      stop();
      report({ state: 'unavailable' });
      onFailure();
    };
    stop.source = source;
    report({ state: 'waiting', source, sampleRate, resumeOf });
    (async () => {
      try {
        await loadWorklet(ctx);
        if (stopped) return;
        node = new AudioWorkletNode(ctx, 'putsputs-antese-pcm', {
          numberOfInputs: 2,
          numberOfOutputs: 0,
          channelCountMode: 'max',
          channelInterpretation: 'speakers'
        });
        node.onprocessorerror = failed;
        node.port.onmessage = ({ data }) => {
          if (stopped || !ready()) return;
          node.port.postMessage(null);
          firstFrame ??= data.frame;
          report({ state: 'live', source, sampleRate });
          const chunk = { samples: data.samples, sampleRate, start: data.frame - firstFrame, source, resumeOf };
          if (data.left && data.right) { chunk.left = data.left; chunk.right = data.right; }
          deliver(chunk);
        };
        // Keep the browser's speaker downmix, including its surround coefficients,
        // and independently observe the channel count supplied by the source.
        mono = ctx.createGain();
        mono.channelCount = 1;
        mono.channelCountMode = 'explicit';
        mono.channelInterpretation = 'speakers';
        input.connect(mono);
        mono.connect(node, 0, 1);
        input.connect(node, 0, 0);
      } catch {
        failed();
      }
    })();
    return stop;
  }

  function watchLocal({ ctx, input, media, tracks }) {
    let stopTap, resumeOf, retry, failures = 0;
    const events = new AbortController();
    const { signal } = events;
    // Load while the subscribed source is preparing to play. Connect only when
    // the input is ready, so buffering and pause do not become measured zeros.
    if (ctx.audioWorklet) loadWorklet(ctx).catch(() => {});
    const readiness = () => {
      if (ctx.state !== 'running') return 'paused';
      if (tracks.length && !tracks.some(track => track.readyState === 'live' && !track.muted)) return 'unavailable';
      if (!media.length) return 'ready';
      if (media.some(element => element.seeking)) return 'waiting';
      if (media.some(element => !element.paused && !element.ended && element.readyState >= 3)) return 'ready';
      return media.every(element => element.paused || element.ended) ? 'paused' : 'waiting';
    };
    function update() {
      const state = readiness();
      if (state !== 'ready') {
        // Only an ordinary pause of one media element preserves its history.
        // Seek, capture suspension, changed rate and buffering are new epochs.
        const element = media.length === 1 && media[0];
        if (state === 'paused' && element?.paused && !element.ended && !element.seeking) {
          resumeOf = stopTap?.source ?? resumeOf;
        } else resumeOf = undefined;
        clearTimeout(retry);
        retry = undefined;
        failures = 0;
        stopTap?.();
        stopTap = null;
        report({ state });
      } else if (!stopTap && !retry) {
        stopTap = tap(ctx, input, () => {
          if (readiness() === 'ready') { failures = 0; return true; }
          update();
          return false;
        }, resumeOf, () => {
          if (signal.aborted || ++failures > 2) return;
          stopTap = null;
          retry = setTimeout(() => { retry = undefined; update(); }, failures * 500);
        });
        resumeOf = undefined;
      }
    }
    function restart() {
      resumeOf = undefined;
      clearTimeout(retry);
      retry = undefined;
      failures = 0;
      stopTap?.();
      stopTap = null;
      update();
    }
    ctx.addEventListener('statechange', update, { signal });
    for (const track of tracks) {
      for (const event of ['mute', 'unmute', 'ended']) track.addEventListener(event, update, { signal });
    }
    for (const element of media) {
      for (const event of ['playing', 'pause', 'ended', 'waiting', 'seeking', 'emptied']) {
        element.addEventListener(event, update, { signal });
      }
      for (const event of ['seeked', 'ratechange']) element.addEventListener(event, restart, { signal });
    }
    update();
    return () => {
      events.abort();
      clearTimeout(retry);
      stopTap?.();
    };
  }

  function refresh() {
    close?.();
    close = null;
    status = receivedAt = undefined;
    if (!subscribers.size) return;
    if (local) close = watchLocal(local);
    else if (remote) close = remote(deliver, report);
    else report({ state: fallback() });
  }

  window.AntesePCM = {
    subscribe(onChunk, onStatus) {
      const listener = { onChunk, onStatus };
      subscribers.add(listener);
      if (subscribers.size === 1) refresh();
      else notify(onStatus, this.status);
      return () => {
        if (subscribers.delete(listener) && !subscribers.size) refresh();
      };
    },
    get status() {
      if (!local && !remote) return { state: fallback() };
      const current = status || { state: 'idle' };
      if (current.state !== 'live') return current;
      const fresh = receivedAt !== undefined && performance.now() - receivedAt <= 500;
      return { ...current, state: fresh ? 'live' : 'waiting', receivedAt };
    },
    setLocal(ctx, input, { media = [], tracks = [] } = {}) {
      if (!input && !local) return;
      local = input ? { ctx, input, media, tracks } : null;
      refresh();
    },
    setRemote(open) {
      if (open === remote) return;
      remote = open;
      if (!local) refresh();
    },
    setFallback(readState) { fallback = readState; }
  };
})();
