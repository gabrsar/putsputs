import type { AudioFrame, RenderMetrics } from './engine';
import type { Values } from './preset';

class Feed<T> {
  private listeners = new Set<(value: T) => void>();

  constructor(private value: T) {}

  get = () => this.value;

  subscribe = (listener: (value: T) => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };

  get observed() { return this.listeners.size > 0; }

  publish(value: T) {
    this.value = value;
    for (const listener of this.listeners) listener(value);
  }
}

export function createTelemetry() {
  return {
    audio: new Feed<AudioFrame | undefined>(undefined),
    metrics: new Feed<RenderMetrics>({ fps: 0, width: 0, height: 0 }),
    levels: new Feed<readonly number[]>([NaN, NaN, NaN]),
    variables: new Feed<Values>({}),
  };
}

export type Telemetry = ReturnType<typeof createTelemetry>;
