#version 300 es
precision highp float;
uniform float estuaryBankSwell; // @slider -1.275 1.325 0.01 0.14
uniform float estuaryBankFreq; // @slider -6 10 0.1 1.1
uniform float estuaryBankSpeed; // @slider -4 4 0.01 0.23
uniform float estuaryBankSlope; // @slider -2 2 0.01 0.11
uniform float estuarySwellFreq; // @slider -110 210 0.1 39
uniform float estuarySwellSpeed; // @slider -16 16 0.1 1.6
uniform float estuaryRippleFreq; // @slider -177.5 362.5 0.1 85
uniform float estuaryRippleSpeed; // @slider -16 16 0.1 1.1
uniform float estuaryCurrentSpeed; // @slider -8 8 0.1 0.82
uniform float estuaryFog; // @slider -0.225 0.375 0.001 0.029
uniform float estuaryReflectionFade; // @slider -4.5 7.5 0.01 0.6
uniform float estuaryCausticFade; // @slider -6 10 0.1 1.65
uniform float estuaryBankCoolR; // @slider -1.5 2.5 0.01 0.19
uniform float estuaryBankCoolG; // @slider -1.5 2.5 0.01 0.08
uniform float estuaryBankCoolB; // @slider -1.5 2.5 0.01 0.51
uniform float estuaryBankBrightR; // @slider -1.5 2.5 0.01 0.16
uniform float estuaryBankBrightG; // @slider -1.5 2.5 0.01 0.78
uniform float estuaryBankBrightB; // @slider -1.5 2.5 0.01 0.84
uniform float estuaryCircuitR; // @slider -1.5 2.5 0.01 0.42
uniform float estuaryCircuitG; // @slider -1.5 2.5 0.01 0.18
uniform float estuaryCircuitB; // @slider -1.5 2.5 0.01 0.04
uniform float estuarySeamR; // @slider -1.5 2.5 0.01 1
uniform float estuarySeamG; // @slider -1.5 2.5 0.01 0.45
uniform float estuarySeamB; // @slider -1.5 2.5 0.01 0.3
uniform float estuaryBackdropR; // @slider -1.5 2.5 0.01 0.014
uniform float estuaryBackdropG; // @slider -1.5 2.5 0.01 0.009
uniform float estuaryBackdropB; // @slider -1.5 2.5 0.01 0.041
uniform vec4 iLook;
bool hasOption(int id){return (int(iLook.x)&(1<<(id-1)))!=0;}
uniform vec3 iResolution;
uniform vec3 iBands;
uniform float iTime;
uniform sampler2D iAudio;
uniform float relief; // @slider 0 1.5 0.05 0.8
uniform float causticas; // @slider 0 1.5 0.05 0.8
uniform float sceneZoom; // @slider 0.65 1.8 0.01 1
uniform float waterline; // @slider -0.7 0.6 0.01 -0.12
uniform float waterChop; // @slider 0 2 0.01 1
out vec4 color;

float gridLine(float coordinate, float footprint) {
  float distanceToEdge = abs(fract(coordinate + .5) - .5);
  float pixel = max(footprint, .001);
  return (1. - smoothstep(.3, 1.25, distanceToEdge / pixel))
    * (1. - smoothstep(.28, .7, pixel));
}

void main() {
  vec2 p = (2. * gl_FragCoord.xy - iResolution.xy) / iResolution.y;
  p /= sceneZoom;
  float t = iTime;
  float horizon = waterline + estuaryBankSwell * sin(p.x * estuaryBankFreq + t * estuaryBankSpeed) + p.x * estuaryBankSlope;
  float delta = hasOption(3) ? smoothstep(-.9,1.1,p.x) : 0.;
  horizon += delta * .08 * sin(t * .31 + p.x * 2.6);
  float bankDistance = p.y - horizon;
  float reflectionDepth = max(0., -bankDistance);
  float reflected = 1. - smoothstep(-.035,.0,bankDistance);
  float ripple = 0.;
  if (reflected > 0.) {
    float swell = sin(reflectionDepth*estuarySwellFreq - t*estuarySwellSpeed + p.x*2.8);
    ripple = waterChop*(swell + (.23 + .13*swell)*sin(reflectionDepth*estuaryRippleFreq + t*estuaryRippleSpeed - p.x*5.));
  }
  p.x += reflected * (.007+.046*smoothstep(.03,1.,reflectionDepth)) * ripple;
  float water = .074 + .025 * sin(p.x * 2.3 + t * .4);
  water+=.12*iLook.y+.06*iLook.z*sin(7.*p.x)+delta*(.32+.19*iLook.y);
  float shoreDistance = abs(bankDistance) - water;
  float height = max(shoreDistance + reflected * .015 * ripple, .012);
  float z = 2.5 / (height + .105);
  float x = (p.x + .29 * sin(z * .23 + t * .3 + 1.)) * z;
  float bass = textureLod(iAudio, vec2(.005,.5), 0.).r;
  float mids = textureLod(iAudio, vec2(.08,.5), 0.).r;
  float treble = textureLod(iAudio, vec2(.29,.5), 0.).r;
  vec2 q = vec2(x * 1.9, z * .92 + t * estuaryCurrentSpeed);
  // The reflected current lags behind the upper mesh in the midrange.
  q.x += relief * .23 * iBands.y * sin(.41*q.y - t*.53 - reflected*.85);
  q += relief * vec2(.74 * sin(q.y * .46 + q.x * .48 + 1.),
                     (1.1 + bass * .85) * sin(q.x * .43 - q.y * .55)) * (.64 + .36 * sin(q.y * .27));
  vec2 dx = dFdx(q), dy = dFdy(q);
  vec2 footprint = abs(dx) + abs(dy);
  float diagonalFootprint = abs(dx.x + dx.y) + abs(dy.x + dy.y);
  float crossA = gridLine(q.x, footprint.x), crossB = gridLine(q.y, footprint.y);
  float diagonal = gridLine(q.x + q.y, diagonalFootprint);
  bool circuit=hasOption(4);
  float mesh = max(crossA, crossB);
  if(!circuit)mesh=max(mesh,diagonal * (.55+.45*iLook.w));
  if (reflected > 0.) {
    float blur = reflected * smoothstep(.045,.80,reflectionDepth);
    vec2 gridDistance = abs(fract(q+.5)-.5);
    float softLines = exp(-4.8*min(gridDistance.x,gridDistance.y));
    mesh = mix(mesh,softLines*.54,blur*.83+.12*reflected);
  }
  float node = crossA * crossB * (1.-reflected*.78);
  float pulse = .5 + .5 * sin(q.x * .35 - q.y * .44 + t * .69);
  float pulseSquared = pulse * pulse;
  float current = pulseSquared * pulseSquared;
  vec3 bank = mix(vec3(estuaryBankCoolR,estuaryBankCoolG,estuaryBankCoolB), vec3(estuaryBankBrightR,estuaryBankBrightG,estuaryBankBrightB), .80);
  if(circuit)bank=vec3(estuaryCircuitR,estuaryCircuitG,estuaryCircuitB);
  vec3 seam = mix(bank, vec3(estuarySeamR,estuarySeamG,estuarySeamB), current * .78);
  float fog = smoothstep(0., .16, shoreDistance) * exp(-estuaryFog * z);
  vec3 light = seam * (mesh * (.33 + .51 * current + .18 * mids) + node * (.35 + .45 * treble)) * fog;
  if(circuit){
    float gates=.5+.5*sin(dot(floor(q+.5),vec2(1.3,.73))-t*2.);
    light+=vec3(1.,.86,.42)*node*fog*smoothstep(.78,1.,gates)*(.55+.8*treble);
  }
  float shore = exp(-abs(shoreDistance) * 19.) * (.045 + .12 * current);
  float glint = exp(-abs(shoreDistance)*64.) * current * treble;
  light += vec3(.28,.59,.72) * glint;
  if (hasOption(1)) {
    vec2 tile = floor(q);
    vec2 cell = fract(q);
    float face = step(1., cell.x + cell.y);
    float facet = .5 + .5 * cos(tile.x * 1.23 + tile.y * .81 + face * 2.4);
    float detail = 1. - smoothstep(.22, .65, max(footprint.x, footprint.y));
    vec3 enamel = mix(bank * .4, mix(bank, vec3(1.,.48,.23), .58), facet);
    light = light * .56 + enamel * (.31 + .22 * current + .17 * mids) * fog * detail;
  }
  light *= mix(vec3(1.),vec3(.49,.70,.79),reflected) * exp(-reflectionDepth*estuaryReflectionFade);
  // Two crossing wave fronts concentrate light in the reflected grid.
  vec2 phase=vec2(p.x*12.+ripple*1.7-t*.46,reflectionDepth*24.+p.x*4.+t*.71);
  float fold=sin(phase.x+.8*sin(phase.y))+sin(phase.y+.62*cos(phase.x));
  float aa=max(.025,fwidth(fold));
  float caustic=(1.-smoothstep(.025,.10+aa,abs(fold)))*(.10/(.10+aa));
  float fresnel=.02+.98*pow(1.-clamp(reflectionDepth,0.,1.),5.);
  // Reflect the shoreline as a broken ribbon beneath the receding mesh.
  float glimmer=abs(reflectionDepth-water-.021*ripple);
  float ribbonWidth=45.+8.*ripple;
  light+=bank*reflected*exp(-glimmer*ribbonWidth)*(.048+.14*current)*causticas;
  float surface=reflected*causticas*exp(-reflectionDepth*estuaryCausticFade);
  light*=1.+surface*(.34*fresnel-.10);
  light+=mix(bank,vec3(.80,.95,1.),.32)*surface*caustic*(.11+.31*fresnel+.09*treble);
  color = vec4(vec3(estuaryBackdropR,estuaryBackdropG,estuaryBackdropB) + light + bank * shore, 1.);
}
