// @putsputs-direct-webgl
// @putsputs-blendable
// SEU PRIMEIRO SHADER — edite e pressione Ctrl+Enter para aplicar.
// O rascunho é salvo neste navegador, neste computador.
// Use Salvar local para guardar um preset e Exportar para fazer backup.
// Experimente trocar as duas cores da fita ou o número de ondas no seno.
// iResolution: tamanho da tela. iAudio: intensidade por frequência.
// Cada ângulo lê uma frequência. O espectro empurra e alarga o aro.
// O restante prepara a tela WebGL e envia o áudio para o shader.
const fragment = `#version 300 es
precision highp float;
uniform float iTime;       // segundos
uniform vec3 iResolution;  // framebuffer width, height, pixel ratio
uniform sampler2D iAudio;  // red channel: linear FFT bins, amplitudes 0..1
out vec4 fragColor;
void main() {
  vec2 point = (gl_FragCoord.xy - .5 * iResolution.xy) / iResolution.y;
  float angle = atan(point.y, point.x);
  // Espelha a leitura para juntar as pontas do espectro sem emenda.
  float band = abs(angle) / 3.14159265;
  float bin = band * float(textureSize(iAudio, 0).x - 1);
  int left = int(floor(bin)), right = min(left + 1, textureSize(iAudio, 0).x - 1);
  float amplitude = mix(texelFetch(iAudio, ivec2(left, 0), 0).r,
                        texelFetch(iAudio, ivec2(right, 0), 0).r, fract(bin));
  // Três ondas percorrem o aro; a música abre o raio e engrossa a fita.
  float radius = .24 + .027 * sin(angle * 3.0 - iTime * 1.3) + .14 * amplitude;
  float distance = abs(length(point) - radius);
  float width = .005 + .039 * amplitude;
  width *= 1. + .11 * sin(iTime * .19 + point.x * 2.);
  float ribbon = 1.0 - smoothstep(width, width + 2.0 / iResolution.y, distance);
  float glow = exp(-distance * 25.0) * (.13 + .29 * amplitude);
  vec3 color = mix(vec3(.1, .85, 1.), vec3(1., .24, .57), .5 + .5 * cos(angle - iTime * .3));
  fragColor = vec4(vec3(.01, .015, .04) + color * (ribbon * .68 + glow), 1.0);
}`;
if (!s.surface) {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', {alpha:false, antialias:false});
  if (!gl) throw Error('Meu primeiro shader precisa de WebGL 2.');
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
  s.surface = {canvas, gl, program, texture, time:uniform('iTime'), resolution:uniform('iResolution'), audio:uniform('iAudio')};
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
const fft = a.spectrum?.length ? a.spectrum : new Float32Array(1);
gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, fft.length, 1, 0, gl.RED, gl.FLOAT, fft);
gl.uniform1i(audio, 0); gl.uniform1f(time, a.time || 0);
gl.uniform3f(resolution, canvas.width, canvas.height, 1);
gl.drawArrays(gl.TRIANGLES, 0, 3);
if (a.directWebGL && a.presentWebGL) a.presentWebGL(canvas);
else p.drawingContext.drawImage(canvas, 0, 0, p.width, p.height);
