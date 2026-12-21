// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// Braseiro experimental. ?fire=gpu selects WebGPU. WebGL 2 is the baseline.
if(!s.fire){
  s.fire=window.createFirePilot(new URLSearchParams(location.search).get('fire')==='gpu');
  s.dispose=s.fire.dispose;
}
s.fire.draw(p,a);
