import { t } from './i18n';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { bands } from './engine';
import type { Telemetry } from './telemetry';

function drawWave(ctx: CanvasRenderingContext2D, width: number, height: number, samples: Uint8Array) {
  ctx.clearRect(0, 0, width, height);
  if (!samples.length) return;

  const points = Math.min(width, 320);
  const windowSize = samples.length / 2;
  const baseline = height / 2;
  ctx.beginPath();
  for (let i = 0; i <= points; i++) {
    const sample = samples[Math.floor(i * windowSize / points)];
    const x = i * width / points;
    const y = baseline + (sample - 128) * height * (.62 / 128);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = '#aee674';
  ctx.lineWidth = 1.25;
  ctx.stroke();
}

function drawSpectrum(ctx: CanvasRenderingContext2D, width: number, height: number, values: Float32Array) {
  ctx.clearRect(0, 0, width, height);
  if (!values.length) return;

  const count = Math.min(55, Math.max(1, Math.floor(width / 3)));
  const spacing = width / count;
  const barWidth = Math.max(1, spacing - 2);
  ctx.fillStyle = '#ace764';

  let low = 0;
  for (let i = 0; i < count; i++) {
    const end = Math.floor(((i + 1) / count) ** 2 * values.length);
    let peak = values[low];
    for (let j = low + 1; j < end; j++) peak = Math.max(peak, values[j]);
    const strength = Math.min(1, Math.log1p(peak) * .17);
    const barHeight = Math.max(1, strength * height);
    ctx.globalAlpha = .28 + strength * .62;
    ctx.fillRect(i * spacing, height - barHeight, barWidth, barHeight);
    low = end;
  }
  ctx.globalAlpha = 1;
}

export function AudioScopes({ feed }: { feed: Telemetry['audio'] }) {
  const waveform = useRef<HTMLCanvasElement>(null);
  const spectrum = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wave = waveform.current!;
    const fft = spectrum.current!;
    const waveContext = wave.getContext('2d');
    const fftContext = fft.getContext('2d');
    if (!waveContext || !fftContext) return;

    const paint: Parameters<typeof feed.subscribe>[0] = frame => {
      if (!frame) return;
      if (wave.width && wave.height) drawWave(waveContext, wave.width, wave.height, frame.waveform);
      if (fft.width && fft.height) drawSpectrum(fftContext, fft.width, fft.height, frame.spectrum);
    };
    // Cache the drawing dimensions outside the frame loop. A hidden panel has a zero-sized surface.
    const observer = new ResizeObserver(entries => {
      for (const { target, contentRect } of entries) {
        const canvas = target as HTMLCanvasElement;
        const width = Math.round(contentRect.width);
        const height = Math.round(contentRect.height);
        if (canvas.width !== width) canvas.width = width;
        if (canvas.height !== height) canvas.height = height;
      }
      paint(feed.get());
    });
    observer.observe(wave);
    observer.observe(fft);
    const unsubscribe = feed.subscribe(paint);
    return () => { observer.disconnect(); unsubscribe(); };
  }, [feed]);

  return <div className="scopes">
    <div><span>{t('Forma de onda')}</span><canvas ref={waveform} aria-label={t('Forma de onda')}/></div>
    <div><span>{t('Espectro')}</span><canvas ref={spectrum} aria-label={t('Espectro de frequências')}/></div>
  </div>;
}

type BandsProps = {
  feed: Telemetry['levels'];
  manualMode: boolean;
  onManual: (values: number[]) => void;
  onBand: (band: typeof bands[number]) => void;
};

export function AudioBands({ feed, manualMode, onManual, onBand }: BandsProps) {
  const levels = useSyncExternalStore(feed.subscribe, feed.get);
  const [manual, setManual] = useState([1, .8, .6]);

  return <div className="bands">{bands.map((band, i) => {
    const value = levels[i];
    return <div className={'band band-' + i} key={band}>
      <button className="band-name" title={t(['Graves','Médios','Agudos'][i])} onClick={() => onBand(band)}>{band}</button>
      <strong>{Number.isFinite(value) ? value.toFixed(2) : '—'}</strong>
      {manualMode
        ? <input aria-label={band} type="range" min="0" max="3" step=".01" value={manual[i]} onChange={event => {
          const values = manual.map((level, index) => index === i ? Number(event.target.value) : level);
          setManual(values);
          onManual(values);
        }}/>
        : <div className="meter"><i style={{ transform: `scaleX(${Math.min(1, Math.max(0, (value || 0) * .38))})` }}/></div>}
    </div>;
  })}</div>;
}
