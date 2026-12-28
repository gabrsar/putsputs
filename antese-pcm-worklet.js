// A parallel PCM tap. No node in the playback path depends on this processor.
class AntesePCMProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.credits = 8;
    this.length = 0;
    this.port.onmessage = () => { this.credits++; };
  }

  process(inputs) {
    const channels = inputs[0], input = inputs[1][0];
    if (!channels.length || !input) {
      this.length = 0;
      return true;
    }
    if (this.channelCount !== channels.length || this.start + this.length !== currentFrame) this.length = 0;
    this.channelCount = channels.length;
    const stereo = channels.length === 2;

    let offset = 0;
    while (offset < input.length && this.credits > 0) {
      if (!this.length) {
        this.samples ||= new Float32Array(1024);
        if (stereo) {
          this.left ||= new Float32Array(1024);
          this.right ||= new Float32Array(1024);
        }
        this.start = currentFrame + offset;
      }
      const count = Math.min(input.length - offset, this.samples.length - this.length);
      this.samples.set(input.subarray(offset, offset + count), this.length);
      if (stereo) {
        this.left.set(channels[0].subarray(offset, offset + count), this.length);
        this.right.set(channels[1].subarray(offset, offset + count), this.length);
      }
      this.length += count;
      offset += count;
      if (this.length === this.samples.length) {
        this.credits--;
        const chunk = { samples: this.samples, frame: this.start };
        const buffers = [this.samples.buffer];
        if (stereo) {
          chunk.left = this.left;
          chunk.right = this.right;
          buffers.push(this.left.buffer, this.right.buffer);
          this.left = this.right = null;
        }
        this.port.postMessage(chunk, buffers);
        this.samples = null;
        this.length = 0;
      }
    }
    // Frames rendered without a credit remain absent. The next frame index
    // exposes the gap without guessing how many blocks the browser rendered.
    return true;
  }
}

registerProcessor('putsputs-antese-pcm', AntesePCMProcessor);
