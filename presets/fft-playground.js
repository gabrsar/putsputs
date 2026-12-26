// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// FFT Playground: minimal editable WebGL 2 template. No finishing pass or history.
const fragment = `#version 300 es
precision highp float;
uniform float iTime;       // seconds, available for your own experiments
uniform vec3 iResolution;  // framebuffer width, height, pixel ratio
uniform sampler2D iAudio;  // red channel: linear FFT bins, amplitudes 0..1
uniform vec4 trace;
out vec4 fragColor;
void main() {
  vec2 uv = gl_FragCoord.xy / iResolution.xy;
  float bin = uv.x * float(textureSize(iAudio, 0).x - 1);
  int left = int(floor(bin)), right = min(left + 1, textureSize(iAudio, 0).x - 1);
  float amplitude = mix(texelFetch(iAudio, ivec2(left, 0), 0).r,
                        texelFetch(iAudio, ivec2(right, 0), 0).r, fract(bin));
  float y = trace.z + .84 * (trace.y * amplitude);
  // One white line with an antialiased edge. Everything else is pure black.
  float distance = abs(uv.y - y) * iResolution.y;
  float line = 1.0 - smoothstep(trace.x, trace.x + trace.w, distance);
  fragColor = vec4(vec3(line), 1.0);
}`;
if (!s.surface) {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', {alpha:false, antialias:false});
  if (!gl) throw Error('FFT Playground requires WebGL 2.');
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, `#version 300 es
void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}`],
    [gl.FRAGMENT_SHADER, fragment]
  ]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source); gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader); gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  for (const key of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, key, gl.NEAREST);
  for (const key of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, key, gl.CLAMP_TO_EDGE);
  const uniform = name => gl.getUniformLocation(program, name);
  s.surface = {canvas, gl, program, texture, textureWidth:0, silentSpectrum:new Float32Array(1),
    trace:uniform('trace'), time:uniform('iTime'), resolution:uniform('iResolution'), audio:uniform('iAudio')};
  s.dispose = () => {
    gl.deleteTexture(texture); gl.deleteProgram(program); canvas.remove();
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
}
const {canvas, gl, program, texture, time, resolution, audio} = s.surface;
const nativeWidth=Math.max(1,Math.round(p.width*(a.shaderScale??1)));
if(canvas.width!==nativeWidth)canvas.width=nativeWidth;
const nativeHeight=Math.max(1,Math.round(p.height*(a.shaderScale??1)));
if(canvas.height!==nativeHeight)canvas.height=nativeHeight;
gl.viewport(0, 0, canvas.width, canvas.height); gl.useProgram(program);
gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texture);
const fft = a.spectrum?.length ? a.spectrum : s.surface.silentSpectrum;
if (s.surface.textureWidth === fft.length) {
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, fft.length, 1, gl.RED, gl.FLOAT, fft);
} else {
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, fft.length, 1, 0, gl.RED, gl.FLOAT, fft);
  s.surface.textureWidth = fft.length;
}
gl.uniform4f(s.surface.trace,a.presetParams?.traceWidth??.65,a.presetParams?.traceGain??1,
  (a.presetParams?.fftBaseline??.08),(a.presetParams?.fftEdgeWidth??1.));
gl.uniform1i(audio, 0); gl.uniform1f(time, a.time || 0);
gl.uniform3f(resolution, canvas.width, canvas.height, 1);
gl.drawArrays(gl.TRIANGLES, 0, 3);
if (a.directWebGL && a.presentWebGL) a.presentWebGL(canvas);
else p.drawingContext.drawImage(canvas, 0, 0, p.width, p.height);
