// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// @putsputs-prepare-stage
// VFD | fixed plates share one optical assembly and audio history.
const engine=window.PutsVFD;
const id=engine.canonicalModel(engine.variantSlots[a.presetParams?.model??0])??'observatory';
const view=engine.ledModels.indexOf(id);
if(view>=0){
 if(!s.fenolite){
  const release=s.dispose;
  s.fenolite=window.PutsFenolite.create(s.isCurrent);
  s.dispose=()=>{s.fenolite.dispose();s.fenolite=null;release?.()};
 }
 if(s.preparing)return s.fenolite.ready;
 s.needsPausedRedraw??=o=>s.fenolite.changed(o);
 // Keep the previous frame visible until the board textures are ready.
 if(s.fenolite.draw(p,a,view)&&s.renderer&&!s.boardVisible){
  s.renderer.canvas.remove();
  s.renderer.hdr.canvas?.remove();
  s.boardVisible=true;
 }
 return;
}
if(s.fenolite&&s.needsPausedRedraw){
 s.fenolite.gl.canvas.remove();
 s.boardVisible=false;
 s.needsPausedRedraw=null;
}
if(s.preparing)return engine.prepare(p,a,s,id);
engine.draw(p,a,s,id,a.shaderScale??1);
