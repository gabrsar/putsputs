(() => {
  'use strict';

  const WINDOW_SIZE = 4096;
  const HOP_SIZE = 512;
  const HALF_SIZE = WINDOW_SIZE / 2;
  const RING_MASK = WINDOW_SIZE - 1;
  const FIRST_HZ = 20;
  const LAST_HZ = 20000;
  const DIVISIONS = [250, 2000];
  const CLASS_COUNT = 32;
  const PEAK_FLOOR_DB = -75;
  const PEAK_PROMINENCE_DB = 9;
  const PEAK_RADIUS = 3;
  const peakFloor = 10 ** (PEAK_FLOOR_DB / 10);
  const peakRatio = 10 ** (PEAK_PROMINENCE_DB / 10);

  function levelClass(db) {
    if (db >= 0) return CLASS_COUNT - 1;
    if (db < -90) return 0;
    return Math.min(CLASS_COUNT - 2, CLASS_COUNT - 1 + Math.floor(db / 3));
  }

  function bandEdges(lastHz, binHz) {
    const segments = [FIRST_HZ, ...DIVISIONS.filter(hz => hz < lastHz), lastHz];
    const logStep = Math.log(lastHz / FIRST_HZ) / 68;
    const minimumWidth = 2 * binHz;
    const edges = [FIRST_HZ];
    for (let segment = 1; segment < segments.length; segment++) {
      const low = segments[segment - 1];
      const high = segments[segment];
      const divisions = Math.max(1, Math.round(Math.log(high / low) / logStep));
      for (let index = 1; index < divisions; index++) {
        const edge = low * (high / low) ** (index / divisions);
        if (edge - edges[edges.length - 1] >= minimumWidth && high - edge >= minimumWidth) {
          edges.push(edge);
        }
      }
      edges.push(high);
    }
    return edges;
  }

  function hannFFT(WINDOW_SIZE) {
    const HALF_SIZE = WINDOW_SIZE / 2, RING_MASK = WINDOW_SIZE - 1;
    const hann = new Float64Array(WINDOW_SIZE);
    const cos = new Float64Array(HALF_SIZE);
    const sin = new Float64Array(HALF_SIZE);
    const reversal = new Uint16Array(HALF_SIZE);
    let windowSquared = 0;
    for (let index = 0; index < WINDOW_SIZE; index++) {
      const angle = 2 * Math.PI * index / WINDOW_SIZE;
      const weight = 0.5 - 0.5 * Math.cos(angle);
      hann[index] = weight;
      windowSquared += weight * weight;
      if (index < HALF_SIZE) {
        cos[index] = Math.cos(angle);
        sin[index] = Math.sin(angle);
        reversal[index] = (reversal[index >> 1] >> 1) | ((index & 1) * (HALF_SIZE / 2));
      }
    }
    const powerScale = 1 / (WINDOW_SIZE * windowSquared);

    return function realSpectrum(ring, start, real, imag, powers, components) {
      // The even and odd samples share a half-length complex FFT.
      const even0 = ring[start & RING_MASK], odd0 = ring[(start + 1) & RING_MASK];
      let alternating = true;
      for (let index = 0; index < HALF_SIZE; index++) {
        const even = 2 * index;
        const a = ring[(start + even) & RING_MASK];
        const b = ring[(start + even + 1) & RING_MASK];
        if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
        if (a !== even0 || b !== odd0) alternating = false;
        real[reversal[index]] = a * hann[even];
        imag[reversal[index]] = b * hann[even + 1];
      }
      // A period-two sequence contains only DC and Nyquist. The periodic
      // Hann puts exactly one third of each one's power in its adjacent bin.
      // Use that identity so roundoff outside the domain cannot produce a
      // fictitious centroid. No magnitude threshold is applied to other PCM.
      if (alternating) {
        const dc = ((even0 + odd0) / 2) ** 2, nyquist = ((even0 - odd0) / 2) ** 2;
        if (components) {
          const a = (even0 + odd0) / 2, b = (even0 - odd0) / 2;
          components.fill(0);
          components[0] = a / 2;
          components[2] = -a / 2;
          components[WINDOW_SIZE - 2] = -b / 2;
          components[WINDOW_SIZE] = b / 2;
        }
        powers.fill(0);
        powers[0] = 2 * dc / 3;
        powers[1] = dc / 3;
        powers[HALF_SIZE] = 2 * nyquist / 3;
        powers[HALF_SIZE - 1] = nyquist / 3;
        return true;
      }
      for (let half = 1; half < HALF_SIZE; half *= 2) {
        const span = 2 * half;
        const stride = WINDOW_SIZE / span;
        // At each stage, all butterflies with the same phase reuse its weights.
        for (let phase = 0; phase < half; phase++) {
          const c = cos[phase * stride];
          const s = sin[phase * stride];
          for (let left = phase; left < HALF_SIZE; left += span) {
            const right = left + half;
            const re = c * real[right] + s * imag[right];
            const im = c * imag[right] - s * real[right];
            real[right] = real[left] - re;
            imag[right] = imag[left] - im;
            real[left] += re;
            imag[left] += im;
          }
        }
      }

      const dc = real[0] + imag[0];
      const nyquist = real[0] - imag[0];
      if (components) {
        components[0] = dc / WINDOW_SIZE;
        components[WINDOW_SIZE] = nyquist / WINDOW_SIZE;
      }
      powers[0] = dc * dc * powerScale;
      powers[HALF_SIZE] = nyquist * nyquist * powerScale;
      for (let bin = 1; bin < HALF_SIZE; bin++) {
        const mirror = HALF_SIZE - bin;
        const evenReal = real[bin] + real[mirror];
        const evenImag = imag[bin] - imag[mirror];
        const oddReal = imag[bin] + imag[mirror];
        const oddImag = real[mirror] - real[bin];
        const re = evenReal + cos[bin] * oddReal + sin[bin] * oddImag;
        const im = evenImag + cos[bin] * oddImag - sin[bin] * oddReal;
        // re + i im is twice the complex DFT coefficient here. Store the
        // one-sided synthesis terms of the actual Hann-windowed signal.
        if (components) {
          components[2 * bin] = re / WINDOW_SIZE;
          components[2 * bin + 1] = im / WINDOW_SIZE;
        }
        powers[bin] = (re * re + im * im) * (powerScale / 2);
      }
      return true;
    };
  }
  const realSpectrum = hannFFT(WINDOW_SIZE);
  const shortSpectrum = hannFFT(1024);
  const registers = [20, 60, 250, 500, 2000, 4000, 6000, 20000];
  function register(hz) {
    let index = 0;
    while (index < registers.length - 2 && hz >= registers[index + 1]) index++;
    return index;
  }

  // Positive L2 spectral flux on the raw mono tap. Local peaks are confirmed
  // one hop later and dated at the centre of the candidate (not the paint).
  class Attacks {
    constructor() {
      this.ring = new Float32Array(1024);
      this.real = new Float64Array(512);
      this.imag = new Float64Array(512);
      this.powers = new Float64Array(513);
      this.prior = [];
      this.group = new Float64Array(7);
      this.interrupt();
    }
    interrupt() {
      this.count = this.mean = this.square = this.last = 0;
      this.prior.length = 0;
      this.detected = -Infinity;
      this.candidate = null;
    }
    sample(x, index, rate) {
      this.ring[this.count++ & 1023] = x;
      if (this.count < 1024 || this.count % 256) return;
      shortSpectrum(this.ring, this.count, this.real, this.imag, this.powers);
      const first = Math.ceil(20 * 1024 / rate), end = Math.min(512, Math.floor(20000 * 1024 / rate));
      this.group.fill(0);
      const full = this.prior.length >= Math.ceil(rate * .04 / 256);
      const prior = this.prior;
      const current = full ? prior.shift() : new Float64Array(513);
      const priorCount = prior.length;
      let delta = 0, power = 0;
      for (let k = first; k <= end; k++) {
        power += this.powers[k];
        const amplitude = Math.sqrt(this.powers[k]);
        // A short peak hold rejects amplitude ripple from bass cycles that
        // span more than the Hann window. A lower value can re-arm a bin.
        let ref = current[k];
        for (let i = 0; i < priorCount; i++) ref = Math.max(ref, prior[i][k]);
        const rise = Math.max(0, amplitude - ref);
        current[k] = amplitude;
        this.group[register(k * rate / 1024)] += rise * rise;
        delta += rise * rise;
      }
      prior.push(current);
      if (!full) {
        this.power = power;
        return;
      }
      const flux = Math.sqrt(delta);
      const peak = this.candidate && this.last >= flux ? this.candidate : null;
      if (peak) this.detected = peak.t;
      const t = (index + 1 - 512) / rate;
      const floor = Math.max(.001, .05 * Math.sqrt(this.power), this.mean + 2 * Math.sqrt(Math.max(0, this.square - this.mean ** 2)));
      this.candidate = flux > this.last && flux >= floor && power >= this.power &&
        t - this.detected >= .06 ? { t, group: this.group.indexOf(Math.max(...this.group)) } : null;
      // Causal exponential first and second moments, time constant 200 ms.
      const a = 1 - Math.exp(-256 / (rate * .2));
      this.mean += a * (flux - this.mean);
      this.square += a * (delta - this.square);
      this.last = flux;
      this.power = power;
      return peak;
    }
  }

  function prominent(powers, bin) {
    const power = powers[bin];
    if (power < peakFloor || power <= powers[bin - 1] || (bin < HALF_SIZE && power < powers[bin + 1])) {
      return false;
    }
    // Compare with the higher of the two troughs in the stated neighborhood.
    let left = power;
    let right = bin === HALF_SIZE ? 0 : power;
    for (let offset = 1; offset <= PEAK_RADIUS; offset++) {
      left = Math.min(left, powers[Math.max(0, bin - offset)]);
      if (bin + offset <= HALF_SIZE) right = Math.min(right, powers[bin + offset]);
    }
    return power >= peakRatio * Math.max(left, right);
  }

  class AnteseAnalysis {
    constructor({ seconds = 16 } = {}) {
      this.seconds = 16;
      this.ring = new Float32Array(WINDOW_SIZE);
      this.real = new Float64Array(HALF_SIZE);
      this.imag = new Float64Array(HALF_SIZE);
      this.powers = new Float64Array(HALF_SIZE + 1);
      this.components = new Float64Array(WINDOW_SIZE + 2);
      this.reset();
      this.setSeconds(seconds);
    }

    reset() {
      this.source = undefined;
      this.sampleRate = 0;
      this.binHz = 0;
      this.edges = [];
      this.frames = [];
      this.counts = [];
      this.firstCenter = null;
      this.oldestSlot = 0;
      this.latestCenter = null;
      this.latestCenterSample = null;
      this.end = null;
    }

    begin(start, sampleRate, source) {
      this.reset();
      this.source = source;
      this.sampleRate = sampleRate;
      this.binHz = sampleRate / WINDOW_SIZE;
      const lastHz = Math.min(LAST_HZ, sampleRate / 2);
      this.edges = bandEdges(lastHz, this.binHz);
      this.counts = Array.from({ length: this.edges.length - 1 }, () => new Uint32Array(CLASS_COUNT));
      this.firstBin = Math.ceil(FIRST_HZ / this.binHz);
      // Interior boundaries belong to the upper band. The domain's last edge is included.
      this.lastBin = Math.floor(lastHz / this.binHz);
      this.binBands = new Uint8Array(this.lastBin + 1);
      // Bin-center chroma, 12-TET, A4=440. Require at least one FFT bin
      // between semitone centers; the Hann lobe can still span several classes.
      this.chromaFloorHz = Math.max(260, this.binHz / (2 ** (1 / 12) - 1));
      this.binClasses = new Int8Array(this.lastBin + 1).fill(-1);
      let band = 0;
      for (let bin = this.firstBin; bin <= this.lastBin; bin++) {
        const hz = bin * this.binHz;
        while (band + 1 < this.counts.length && hz >= this.edges[band + 1]) band++;
        this.binBands[bin] = band;
        if (hz >= this.chromaFloorHz && hz < 4186) {
          this.binClasses[bin] = Math.round(69 + 12 * Math.log2(hz / 440)) % 12;
        }
      }
      this.end = start;
      this.firstWindowEnd = start + WINDOW_SIZE;
      this.nextWindowEnd = this.firstWindowEnd;
      this.firstCenter = (this.firstWindowEnd - HALF_SIZE) / sampleRate;
    }

    setSeconds(seconds) {
      if (Number.isFinite(seconds)) this.seconds = Math.max(16, Math.min(64, seconds));
      this.expire();
    }

    expire() {
      if (this.latestCenterSample === null) return;
      const cutoff = this.latestCenterSample - this.seconds * this.sampleRate;
      // Expired slots stay retired if the reader later expands the history.
      this.oldestSlot = Math.max(this.oldestSlot, 1 + Math.floor((cutoff + HALF_SIZE - this.firstWindowEnd) / HOP_SIZE));
      let expired = 0;
      while (expired < this.frames.length && this.frames[expired].center <= cutoff) {
        this.count(this.frames[expired], -1);
        expired++;
      }
      if (expired) this.frames.splice(0, expired);
    }

    get missing() {
      if (this.latestCenterSample === null) return 0;
      const latestSlot = (this.latestCenterSample + HALF_SIZE - this.firstWindowEnd) / HOP_SIZE;
      return latestSlot + 1 - this.oldestSlot - this.frames.length;
    }

    // The next window must be wholly on the new side of a capture boundary,
    // even when a paused media clock has advanced by zero samples.
    interrupt(at = this.end) {
      const skip = Math.ceil((at + WINDOW_SIZE - this.nextWindowEnd) / HOP_SIZE);
      if (skip > 0) this.nextWindowEnd += skip * HOP_SIZE;
    }

    count(frame, delta) {
      for (let band = 0; band < this.counts.length; band++) {
        this.counts[band][levelClass(frame.db[band])] += delta;
      }
    }

    // Source identifies a continuous transport session. Change it on seek or source change.
    // Overlap is idempotent. Missing or non-finite samples yield no measurement.
    push({ samples, sampleRate, start, source }) {
      if (!(samples instanceof Float32Array)) throw new TypeError('Expected Float32Array PCM');
      if (!Number.isSafeInteger(start) || !Number.isSafeInteger(start + samples.length)) {
        throw new RangeError('Expected an integer sample index');
      }
      if (!Number.isFinite(sampleRate) || sampleRate <= 2 * FIRST_HZ) {
        throw new RangeError('Sample rate must permit analysis above 20 Hz');
      }
      if (!samples.length) return 0;
      if (this.sampleRate !== sampleRate || this.source !== source) this.begin(start, sampleRate, source);

      const end = start + samples.length;
      if (end <= this.end) return 0;
      let cursor = Math.max(this.end, start);
      if (cursor > this.end) {
        // Skip every window touched by the gap while preserving the first packet's hop phase.
        this.interrupt(cursor);
      }
      if (end >= this.firstWindowEnd) {
        const hops = Math.floor((end - this.firstWindowEnd) / HOP_SIZE);
        this.latestCenterSample = this.firstWindowEnd + hops * HOP_SIZE - HALF_SIZE;
        this.latestCenter = this.latestCenterSample / sampleRate;
      }

      this.expire();
      const cutoff = this.latestCenterSample === null ? -Infinity : this.latestCenterSample - this.seconds * sampleRate;
      let measured = 0;
      while (cursor < end) {
        const ringOffset = cursor & RING_MASK;
        const stop = Math.min(end, this.nextWindowEnd, cursor + WINDOW_SIZE - ringOffset);
        this.ring.set(samples.subarray(cursor - start, stop - start), ringOffset);
        cursor = stop;
        if (cursor === this.nextWindowEnd) {
          this.nextWindowEnd += HOP_SIZE;
          const center = cursor - HALF_SIZE;
          if (center > cutoff) {
            const frame = this.measure(center);
            if (frame) {
              this.frames.push(frame);
              this.count(frame, 1);
              measured++;
            }
          }
        }
      }
      this.end = end;
      return measured;
    }

    // Occupancy of measured hop slots, not the overlapping Hann window lengths.
    // current ends at the last supplied slot; a missing slot interrupts a run.
    static sustain(frames, band, cutoffDb, sampleRate) {
      let occupied = 0, longest = 0, current = 0, runs = 0, previous = null;
      if (!(sampleRate > 0) || !Number.isFinite(sampleRate)) return { total: 0, longest, current, runs };
      for (const frame of frames) {
        if (frame.center - previous !== HOP_SIZE) current = 0;
        if (frame.db[band] >= cutoffDb) {
          if (!current) runs++;
          occupied++;
          current++;
          longest = Math.max(longest, current);
        } else {
          current = 0;
        }
        previous = frame.center;
      }
      const hop = HOP_SIZE / sampleRate;
      return { total: occupied * hop, longest: longest * hop, current: current * hop, runs };
    }

    measure(center) {
      const { powers, binHz, firstBin, lastBin, binBands } = this;
      if (!realSpectrum(this.ring, center - HALF_SIZE, this.real, this.imag, powers, this.components)) return null;

      const power = new Float64Array(this.counts.length);
      const chroma = new Float64Array(12);
      const parts = [0, 0, 0], groups = new Float64Array(7);
      const peaks = [];
      let weighted = 0;
      let peakHz = null;
      let peakPower = 0;
      let fullPower = 0;
      for (let bin = 0; bin < powers.length; bin++) fullPower += powers[bin];
      for (let bin = firstBin; bin <= lastBin; bin++) {
        const hz = bin * binHz;
        const value = powers[bin];
        power[binBands[bin]] += value;
        const pitchClass = this.binClasses[bin];
        if (pitchClass >= 0) chroma[pitchClass] += value;
        parts[hz < DIVISIONS[0] ? 0 : hz < DIVISIONS[1] ? 1 : 2] += value;
        groups[register(hz)] += value;
        weighted += hz * value;
        if (value > peakPower) {
          peakPower = value;
          peakHz = hz;
        }
        if (prominent(powers, bin)) peaks.push([hz, 10 * Math.log10(value)]);
      }
      const total = parts[0] + parts[1] + parts[2];
      const db = power.map(value => 10 * Math.log10(value));
      const centroid = total > 0 ? weighted / total : null;
      const previous = this.frames.at(-1);
      const contiguousSince = previous?.center === center - HOP_SIZE ? previous.contiguousSince : center;
      return { center, contiguousSince, t: center / this.sampleRate, chroma, power, db, total, fullPower, centroid, peak: peakHz, peaks, parts, groups };
    }
  }

  Object.assign(AnteseAnalysis, { hannFFT, WINDOW_SIZE, HOP_SIZE, PEAK_FLOOR_DB, PEAK_PROMINENCE_DB, PEAK_RADIUS, levelClass, registers, register, Attacks });
  if (typeof module !== 'undefined' && module.exports) module.exports = AnteseAnalysis;
  else globalThis.AnteseAnalysis = AnteseAnalysis;
})();
