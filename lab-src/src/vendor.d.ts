declare module 'butterchurn' {
  const butterchurn: { createVisualizer(context: AudioContext, canvas: HTMLCanvasElement, options: object): unknown };
  export default butterchurn;
}

declare module 'milkdrop-preset-utils' {
  type Values = Record<string, number>;
  type Layer = { baseVals: Values; init_eqs_str: string; frame_eqs_str: string; point_eqs_str?: string };
  const utils: {
    splitPreset(text: string): {
      presetVersion: number; baseVals: Values; presetInit: string; perFrame: string;
      perVertex: string; warp: string; comp: string; shapes: Layer[]; waves: Layer[];
    };
    prepareShader(text: string): string;
    processUnOptimizedShader(text: string): string;
  };
  export default utils;
}

declare module 'hlslparser-js' {
  const parser: { convertHLSLShader(text: string, entry: string, stage: 'fs'): Promise<string> };
  export default parser;
}
