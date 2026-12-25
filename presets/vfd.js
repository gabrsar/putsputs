// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// @putsputs-prepare-stage
// VFD | fixed plates share one optical assembly and audio history.
const engine=window.PutsVFD;
const id=engine.canonicalModel(engine.modelSlots[a.presetParams?.model??0])??'observatory';
if(s.preparing)return engine.prepare(p,a,s,id);
engine.draw(p,a,s,id,a.shaderScale??1);
