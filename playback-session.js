// Only the player that actually acquired audio may checkpoint the session.
// File objects travel between live tabs only, never into localStorage.
(() => {
  const historyKey = 'putsputs-playback-v1';
  const ownerKey = 'putsputs-player-owner-v1';
  function read(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
  }
  function store(key, value) {
    try {
      if (value) localStorage.setItem(key, JSON.stringify(value));
      else localStorage.removeItem(key);
    } catch {} // Private browsing may still allow live tab communication.
  }
  function https(value) {
    try {
      const url = new URL(value);
      if (url.protocol === 'https:' && !url.username && !url.password) return url.href;
    } catch {}
  }
  function valid(state) {
    if (!state || !Number.isFinite(state.volume) || state.volume < 0 || state.volume > 1) return;
    if (!(Number.isFinite(state.lastVolume) && state.lastVolume > 0 && state.lastVolume <= 1)) {
      state.lastVolume = state.volume || .4;
    }
    const position = t => Number.isFinite(t) && t > 0 ? t : 0;
    delete state.liveAt;
    state.time = position(state.time);
    state.muted = state.muted === true;
    state.paused = state.paused === true;
    if (state.kind === 'synthetic') return state;
    if (state.kind === 'example' && Object.hasOwn(window.PutsTracks, state.key)) return state;
    if (state.kind === 'ambient' && Array.isArray(state.layers)) {
      const layers = new Map();
      for (const item of state.layers) {
        if (item && Object.hasOwn(window.PutsAmbiences, item.key)) layers.set(item.key, position(item.time));
      }
      if (layers.size) return {...state, layers:Array.from(layers, ([key,time]) => ({key,time}))};
    }
    if (state.kind === 'file') {
      if (Number.isSafeInteger(state.id) && state.id > 0) {
        delete state.queue;
        return state;
      }
      if (Array.isArray(state.queue) && state.queue[state.index] &&
          state.queue.every(track => track?.file instanceof File)) return state;
    }
    if (state.kind === 'radio') {
      const station = state.station;
      if (typeof station?.name !== 'string' || !https(station.url)) return;
      station.site = https(station.site);
      station.genres = Array.isArray(station.genres) ? station.genres : [];
      return state;
    }
  }

  function sharedState(source, history) {
    if (!source) return history;
    const defaults = {
      volume:history?.volume ?? .4, lastVolume:history?.lastVolume ?? .4, muted:history?.muted ?? false
    };
    switch (source.kind) {
      case 'example':
        if (history?.kind === 'example' && !history.suggested && history.key === source.key) return history;
        return valid({...defaults, ...source}) ?? history;
      case 'suggested':
        if (history?.kind === 'example' && history.suggested) return history;
        return valid({...defaults, kind:'example', key:window.PutsScores?.forVisual(document.getElementById('preset').value), suggested:true}) ?? history;
      case 'ambient':
        if (history?.kind === 'ambient' && history.layers.map(item => item.key).join() === source.layers.join()) return history;
        return valid({...defaults, kind:'ambient', layers:source.layers.map(key => ({key}))}) ?? history;
      case 'radio':
        if (history?.kind === 'radio' && history.station.url === source.station.url) return history;
        return valid({...defaults, ...source}) ?? history;
      case 'synthetic':
        return history?.kind === 'synthetic' ? history : valid({...defaults, kind:'synthetic'});
      case 'file':
        if (history?.kind === 'file' && history.name === source.name) return history;
        return {...defaults, ...source, reconnect:true};
      case 'mic':
      case 'system':
        return {...defaults, ...source, reconnect:true};
      default:
        return history;
    }
  }

  window.PutsPlaybackSession = function(snapshot, yieldPlayer) {
    const id = Math.random().toString(36).slice(2);
    const opened = performance.timeOrigin;
    let channel, owner = false, lastSave = 0;
    const pending = new Map();
    const local = window.PutsOnboarding?.localPreview && !window.PutsOnboarding.active;
    let watching;
    let pendingSelection = Promise.resolve();
    async function selection(source) {
      const response = await fetch('/__putsputs__/audio-selection', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({automated:navigator.webdriver, source}),
        keepalive:source !== undefined, signal:AbortSignal.timeout(2500)
      });
      if (response.ok) return response.json();
    }
    // The playback lock uses a random page ID. One outstanding request
    // wakes up on a claim from another profile, even in a background tab.
    async function audio(action) {
      const response = await fetch('/__putsputs__/audio', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({id, action, automated:navigator.webdriver}),
        keepalive:action === 'release'
      });
      if (!response.ok) throw Error('Local audio coordination unavailable');
      return response.json();
    }
    function release() {
      if (!watching) return;
      watching = null;
      audio('release').catch(()=>{});
    }
    async function watch(manual) {
      const token = watching = {};
      try {
        let action = manual ? 'claim' : 'auto';
        while (watching === token) {
          const active = await audio(action);
          if (watching !== token) return;
          if (!active) {
            watching = null;
            save();
            if (read(ownerKey)?.id === id) store(ownerKey, null);
            owner = false;
            yieldPlayer();
            return;
          }
          action = 'watch';
        }
      } catch {
        // Same-profile coordination still works if the server goes away.
        if (watching === token) watching = null;
      }
    }
    try { channel = new BroadcastChannel(historyKey); } catch {}
    function save(force = true) {
      if (window.putsResetting || !owner || (!force && Date.now() - lastSave < 2000)) return;
      lastSave = Date.now();
      const active = read(ownerKey);
      if (active && active.id !== id) return;
      const state = snapshot(false);
      if (!state) return;
      store(historyKey, state);
    }
    function receive(other) {
      if (!other || other.id === id) return;
      // Ignore an older page finishing its own startup while this one loads.
      if (!owner && other.opened < opened && !other.manual) return;
      const current = read(ownerKey);
      if (current && current.id !== other.id) return;
      owner = false;
      release();
      yieldPlayer();
    }
    window.addEventListener('storage', event => {
      if (event.key === ownerKey && event.newValue) receive(read(ownerKey));
    });
    if (channel) channel.onmessage = ({data}) => {
      if (window.putsResetting) return;
      if (data?.ask && owner) {
        const state = snapshot(true);
        if (state) channel.postMessage({to:data.ask, state, at:Date.now()});
      } else if (data?.to) {
        pending.get(data.to)?.(data);
      } else if (data?.claim && !read(ownerKey)) receive(data.claim);
    };
    document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
    let wasOwner = false;
    window.addEventListener('pagehide', () => {
      wasOwner = owner;
      release();
      save();
      if (owner && read(ownerKey)?.id === id) store(ownerKey, null);
      owner = false;
    });
    window.addEventListener('pageshow', event => {
      if (!event.persisted) return;
      const active = read(ownerKey);
      if (active) receive(active);
      else if (wasOwner) session.take(false);
    });
    async function browserHistory() {
      // Ask for an up-to-date playhead. Never extrapolate a closed tab's
      // checkpoint by the time spent away from the site.
      if (channel) {
        const ask = id + ':' + performance.now();
        const reply = await new Promise(resolve => {
          const timer = setTimeout(resolve, 180);
          pending.set(ask, data => { clearTimeout(timer); resolve(data); });
          channel.postMessage({ask});
        });
        pending.delete(ask);
        const state = valid(reply?.state);
        if (state) return {...state, liveAt:reply.at};
      }
      return valid(read(historyKey));
    }

    const session = {
      save,
      remember(source) {
        if (!local || window.putsResetting) return;
        pendingSelection = pendingSelection.then(() => selection(source)).catch(() => {});
        return pendingSelection;
      },
      async otherPlayer() {
        const active = read(ownerKey);
        if (active && active.id !== id) return true;
        return local && !await audio('free').catch(()=>true);
      },
      clear() {
        release();
        if (owner && read(ownerKey)?.id === id) store(historyKey, null);
      },
      take(manual = true) {
        if (window.putsResetting) return;
        if (!owner) {
          owner = true;
          const claim = {id, opened, manual};
          store(ownerKey, claim);
          channel?.postMessage({claim});
        }
        save();
        if (local) {
          const state = snapshot(true);
          if (!state || state.kind === 'synthetic' || state.paused) release();
          else if (!watching) watch(manual);
        }
      },
      async latest() {
        if (!local) return browserHistory();
        const [history, shared] = await Promise.all([
          browserHistory(), pendingSelection.then(() => selection()).catch(() => null)
        ]);
        return sharedState(shared, history);
      }
    };
    return session;
  };
})();
