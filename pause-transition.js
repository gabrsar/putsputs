// The dry path stays at unity outside transitions. The temporary reverb is
// upstream of the analysers, volume control and recorder, never on capture.
function createPauseTransition() {
  let input, dry, output, space, impulse;
  let motion, stopTimer, finishTimer;
  const smooth = x => x*x*(3-2*x);

  function connect(node) {
    input = node;
    dry = node.context.createGain();
    output = node.context.createGain();
    input.connect(dry).connect(output);
    return output;
  }

  function openSpace(ctx) {
    if (space || !ctx.createConvolver) return;
    // Independent diffuse tails with a short pre-delay, no discrete echoes.
    if (!impulse || impulse.sampleRate !== ctx.sampleRate) {
      impulse = ctx.createBuffer(2, Math.ceil(ctx.sampleRate*2.4), ctx.sampleRate);
      for (let channel = 0; channel < 2; channel++) {
        const data = impulse.getChannelData(channel);
        const start = Math.round(ctx.sampleRate*(.024 + channel*.007));
        for (let i = start; i < data.length; i++) {
          const t = (i-start)/ctx.sampleRate;
          data[i] = (2*Math.random()-1)*Math.min(1,t/.04)*Math.exp(-3*t);
        }
      }
    }
    const reverb = ctx.createConvolver(), filter = ctx.createBiquadFilter(), wet = ctx.createGain();
    reverb.buffer = impulse;
    filter.type = 'lowpass';
    filter.Q.value = -3;
    wet.gain.value = 0;
    input.connect(reverb).connect(filter).connect(wet).connect(output);
    space = {reverb, filter, wet};
  }

  function clear() {
    clearTimeout(stopTimer);
    clearTimeout(finishTimer);
    motion = null;
    if (space) {
      input.disconnect(space.reverb);
      space.reverb.disconnect();
      space.filter.disconnect();
      space.wet.disconnect();
      space = null;
    }
    if (dry) {
      dry.gain.cancelScheduledValues(0);
      dry.gain.value = 1;
    }
  }

  function disconnect() {
    clear();
    input?.disconnect();
    dry?.disconnect();
    input = dry = output = null;
  }

  function speed() {
    if (!motion) return 1;
    const {from,to,start,duration} = motion;
    return from + (to-from)*smooth(Math.min(1,(performance.now()-start)/duration));
  }

  function run(playing, stop, finish) {
    const from = motion ? speed() : playing ? 0 : 1;
    const duration = (playing ? 950 : 1750) * Math.max(.18, playing ? 1-from : from);
    clearTimeout(stopTimer);
    clearTimeout(finishTimer);
    if (input) {
      const ctx = input.context;
      openSpace(ctx);
      const now = ctx.currentTime;
      // Re-anchor at the actual gain if Space reverses a transition in flight.
      function ramp(param, points, initial = param.value) {
        param.cancelScheduledValues(now);
        param.setValueAtTime(initial, now);
        for (const [at,value] of points) param.linearRampToValueAtTime(value,now+at*duration/1000);
      }
      const level = playing && !motion ? 0 : dry.gain.value;
      ramp(dry.gain, playing
        ? [[.22,level+.09*(1-level)],[.78,level+.94*(1-level)],[1,1]]
        : [[.16,.45*level],[.34,0]], level);
      if (space) {
        const peak = motion ? Math.max(space.wet.gain.value,1.7*Math.abs(Number(playing)-from)) : 1.7;
        ramp(space.wet.gain, playing
          ? [[.32,peak],[.7,.35*peak],[1,0]]
          : [[.2,peak],[.45,.85*peak],[.82,.18*peak],[1,0]]);
        ramp(space.filter.frequency, [[1,playing ? 8500 : 900]], motion ? space.filter.frequency.value : playing ? 900 : 8500);
      }
    }
    motion = {from,to:playing ? 1 : 0,start:performance.now(),duration};
    // Stop consuming the track when the direct sound vanishes. Let the
    // convolver ring out while the stage coasts to a halt.
    if (!playing && input) stopTimer = setTimeout(stop, duration*.36);
    finishTimer = setTimeout(() => {
      clear();
      finish?.();
    }, duration);
  }

  return {connect,disconnect,clear,run,speed,
    get input() { return input; },
    get pausing() { return motion?.to === 0; }
  };
}
