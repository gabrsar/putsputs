// Indexed relief meshes and machined parts share a private depth target.
// World coordinates are measured in central plate widths, with Z pointing up.
const ChladniStage=(()=>{
 function hardware(part){
  const vertices=[];
  function triangle(a,b,c,material){
   const u=b.map((v,i)=>v-a[i]),v=c.map((x,i)=>x-a[i]);
   const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
   const length=Math.hypot(...n)||1;
   for(const p of [a,b,c])vertices.push(...p,material,...n.map(x=>x/length));
  }
  function quad(a,b,c,d,material){
   triangle(a,b,c,material);triangle(a,c,d,material);
  }
  // Revolve a section of a turned fitting, or a rounded square chassis.
  function shell(profile,segments=96,x=0,y=0,square=false){
   const point=([r,z],i)=>{
    const a=2*Math.PI*i/segments;
    let dx=r*Math.cos(a),dy=r*Math.sin(a);
    if(square){
     const corner=Math.min(.021,r*.5),side=i/(segments/4)|0;
     dx=corner*Math.cos(a)+(side%4===0||side%4===3?1:-1)*(r-corner);
     dy=corner*Math.sin(a)+(side%4<2?1:-1)*(r-corner);
    }
    return [x+dx,y+dy,z];
   };
   for(let j=1;j<profile.length;j++)for(let i=0;i<segments;i++){
    const lower=profile[j-1],upper=profile[j];
    quad(point(lower,i),point(lower,i+1),point(upper,i+1),point(upper,i),upper[2]);
   }
  }
  // 1 anodized, 2 nickel, 3 brass, 4 rubber, 5 enamel. The driver has
  // a woven diaphragm (6), roll surround (7), dome (8), coil (9) and sleeve (10).
  if(part==='vessel'){
   shell([[.398,-.26],[.442,-.233,4],[.456,-.18,1],[.474,-.145,2],[.487,-.034,1],
    [.492,-.031,3],[.493,-.018,1],[.50,-.011,2],[.50,.016,1],[.494,.025,2],
    [.48,.029,2],[.471,.027,1],[.464,.02,2],[.458,-.04,1],[.435,-.07,2],[0,-.07,5]],160);
   shell([[.31,-.52],[.33,-.51,4],[.33,-.49,1],[.30,-.48,2],
    [.28,-.47,1],[.28,-.29,1],[.32,-.28,2],[.38,-.26,1],[.399,-.26,1]]);
  }else if(part==='plate'){
   shell([[0,-.021],[.493,-.021,5],[.499,-.017,2],[.5,-.013,1],[.5,-.007,1],
    [.499,-.005,3],[.498,-.002,2],[.493,.0006,2],[.486,.0006,1],[.485,0,2]],64,0,0,true);
  }else{
   // Motor and rubber foot, with air between the ribs of the open basket.
   shell([[.15,-.52],[.165,-.514,4],[.165,-.505,4],[.181,-.501,1],
    [.184,-.496,2],[.184,-.487,1],[.178,-.484,2],[.178,-.451,5],
    [.185,-.447,1],[.185,-.44,2],[.181,-.437,1],[.145,-.437,1],
    [.145,-.417,5],[.133,-.409,1],[.092,-.409,1],[.082,-.424,4],[0,-.424,4]],112);
   shell([[.082,-.423],[.082,-.367,9]],96);
   for(let i=0;i<10;i++){
    const angle=i*Math.PI/5;
    const rib=(r,z,w)=>[r*Math.cos(angle)-w*Math.sin(angle),r*Math.sin(angle)+w*Math.cos(angle),z];
    const section=[[.158,-.437,.023],[.193,-.418,.018],[.292,-.34,.025],[.30,-.325,.029]];
    for(let j=1;j<section.length;j++){
     const [r0,z0,w0]=section[j-1],[r,z,w]=section[j];
     for(const side of [-1,1]){
      quad(rib(r0,z0,side*w0),rib(r,z,side*w),rib(r-.012,z+.004,side*w),rib(r0-.012,z0+.004,side*w0),1);
      const d=side>0?0:-.012,h=side>0?0:.004;
      quad(rib(r0+d,z0+h,-w0),rib(r0+d,z0+h,w0),rib(r+d,z+h,w),rib(r+d,z+h,-w),1);
     }
    }
   }
   // Fixed machined rim and copper inlay.
   shell([[.266,-.327],[.29,-.336,5],[.306,-.334,1],[.311,-.33,2],
    [.311,-.322,1],[.313,-.321,3],[.313,-.317,3],[.311,-.316,1],
    [.311,-.301,1],[.309,-.297,2],[.304,-.296,1],[.288,-.296,1],[.282,-.303,4]],144);
   // One continuous profile from the clamped suspension to the voice coil.
   const diaphragm=[[.282,-.303]];
   for(let k=1;k<=14;k++){
    const a=Math.PI*k/14;
    diaphragm.push([.26+.022*Math.cos(a),-.303+.021*Math.sin(a),7]);
   }
   diaphragm.push([.233,-.303,6],[.224,-.307,6],[.091,-.367,6],[.082,-.367,6]);
   for(let k=1;k<=14;k++){
    const a=k*Math.PI/28;
    diaphragm.push([.082*Math.cos(a),-.367+.064*Math.sin(a),8]);
   }
   shell(diaphragm,144);
   // A telescoping coupling terminates on the underside, leaving the bed flat.
   shell([[.024,-.321],[.024,-.3,10],[.015,-.289,10],[.015,-.2,10],[.013,-.197,10],[0,-.197,10]],64);
   shell([[.01,-.26],[.01,-.058,2],[.02,-.053,1],[.022,-.041,1],
    [.043,-.037,2],[.046,-.033,1],[.046,-.022,4],[.049,-.021,1]],64);
  }
  return new Float32Array(vertices);
 }

 // Reject a complete instrument only when its bounding sphere clears a
 // frustum plane. This avoids tessellating both liquids during a sand macro.
 function visible(camera,id,aspect,size,tx=0,ty=0,block=false){
  const [x,y,zoom]=camera.view;
  if(zoom<1.3)return true;
  const [tilt,,c,s]=camera.lens,[focal,bank,,height]=camera.optics;
  const offset=(id===0?0:id===1?-.779:.779)*size;
  const scale=size*(id===0?1:.476);
  const dx=(aspect>=1?offset:0)+tx*scale-x,dy=(aspect<1?offset:0)+ty*scale-y;
  const dz=(block?.003*scale:-.22*size)-height;
  const side=dx*c+dy*s,along=dy*c-dx*s;
  const up=along*Math.cos(tilt)+dz*Math.sin(tilt);
  const depth=focal/zoom+along*Math.sin(tilt)-dz*Math.cos(tilt);
  // One eighth of a plate plus a guard band for the next camera sample.
  const r=block?.115*scale:size*(id===0?.81:.46);
  const halfW=.5*Math.max(1,aspect)/focal,halfH=.5*Math.max(1,1/aspect)/focal;
  const cb=Math.cos(bank),sb=Math.sin(bank);
  return Math.abs(side*cb+up*sb)<=depth*halfW+r*Math.sqrt(1+halfW*halfW)
      && Math.abs(up*cb-side*sb)<=depth*halfH+r*Math.sqrt(1+halfH*halfH);
 }

 // Project a cylinder enclosing the driver onto the bed from the eye.
 // If even its lowest point projects inside the plate, it is fully hidden.
 function driverVisible(camera,id,aspect,size){
  const [x,y,zoom]=camera.view,[tilt,,c,s]=camera.lens;
  const distance=camera.optics[0]/zoom,reach=distance*Math.sin(tilt);
  const height=camera.optics[3]+distance*Math.cos(tilt);
  if(height<=0)return true;
  const offset=(id===0?0:id===1?-.779:.779)*size;
  const dx=x+s*reach-(aspect>=1?offset:0),dy=y-c*reach-(aspect<1?offset:0);
  const scale=size*(id===0?1:.476);
  return Math.max(Math.abs(dx),Math.abs(dy))>scale*(.46+(.46-.314)*height/(.52*size));
 }

 function create(gl,location){
  const buffers=[],arrays=[];
  function attribute(index,components,stride,offset){
   gl.enableVertexAttribArray(index);
   gl.vertexAttribPointer(index,components,gl.FLOAT,false,stride,offset);
  }
  function mesh(data,layout){
   const vao=gl.createVertexArray(),buffer=gl.createBuffer();
   arrays.push(vao);buffers.push(buffer);
   gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
   if(data)gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
   attribute(0,4,layout,0);
   if(layout===28)attribute(1,3,layout,16);
   else attribute(2,2,layout,16);
   return {vao,buffer,count:data?.length/7};
  }
  const plates=[mesh(hardware('plate'),28),mesh(hardware('vessel'),28)];
  const speaker=mesh(hardware('speaker'),28);
  const particles=mesh(null,Chladni.grainStride*4);
  // The grid is indexed so neighbouring triangles use the same displaced vertex.
  function grid(n){
   const vao=gl.createVertexArray(),buffer=gl.createBuffer();
   arrays.push(vao);buffers.push(buffer);
   gl.bindVertexArray(vao);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buffer);
   const data=new Uint32Array(n*n*6);
   const cells=n/8;
   let k=0;
   for(let y=0;y<n;y+=cells)for(let x=0;x<n;x+=cells){
    for(let j=y;j<y+cells;j++)for(let i=x;i<x+cells;i++){
     const a=j*(n+1)+i,b=a+n+1;
     data[k++]=a;data[k++]=a+1;data[k++]=b;
     data[k++]=b;data[k++]=a+1;data[k++]=b+1;
    }
   }
   gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,data,gl.STATIC_DRAW);
   return {vao,n,count:data.length};
  }
  const large=grid(256),small=grid(128);
  const inCloseup=[false,false,false];
  function drawSurface(surface,camera,i,aspect,size,dish){
   gl.bindVertexArray(surface.vao);
   // Keep the same resolution and shared vertices at every tile boundary.
   // Merge adjacent visible ranges so most frames still take one draw.
   const zoom=camera.view[2];
   inCloseup[i]=zoom>(inCloseup[i]?1.65:2.05);
   if(dish||!inCloseup[i]){
    gl.drawElements(gl.TRIANGLES,surface.count,gl.UNSIGNED_INT,0);
    return;
   }
   const count=surface.count/64;
   let start=-1;
   for(let tile=0;tile<=64;tile++){
    if(tile<64&&visible(camera,i,aspect,size,((tile%8)-3.5)*.122,((tile>>3)-3.5)*.122,true)){
     if(start<0)start=tile;
    }else if(start>=0){
     gl.drawElements(gl.TRIANGLES,(tile-start)*count,gl.UNSIGNED_INT,start*count*4);
     start=-1;
    }
   }
  }
  gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,null);
  const pass=location('iPart'),id=location('iInstrument'),steps=location('iGrid');
  const fbo=gl.createFramebuffer(),depth=gl.createRenderbuffer(),scene=gl.createTexture();
  const sampler=location('iImage'),optics=location('iSandOptics');
  const powder=gl.createTexture(),vibration=location('iVibration'),cone=location('iCone');
  gl.uniform1i(location('iSandPowder'),10);
  gl.uniform1i(sampler,9);
  gl.activeTexture(gl.TEXTURE0+9);gl.bindTexture(gl.TEXTURE_2D,scene);
  for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
  for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
  gl.activeTexture(gl.TEXTURE0);
  // Bake one seamless, mipmapped tile per stage. It shares the scene FBO
  // before the scene color and depth attachments are installed.
  function bakePowder(w,h){
   const side=1024;
   gl.bindTexture(gl.TEXTURE_2D,powder);
   gl.texStorage2D(gl.TEXTURE_2D,11,gl.RGBA8,side,side);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,powder,0);
   gl.bindTexture(gl.TEXTURE_2D,null);
   gl.viewport(0,0,side,side);
   gl.uniform1i(pass,6);gl.drawArrays(gl.TRIANGLES,0,3);
   gl.viewport(0,0,w,h);
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,null,0);
   gl.bindTexture(gl.TEXTURE_2D,powder);
   gl.generateMipmap(gl.TEXTURE_2D);
  }
  let width=0,height=0;
  function draw(w,h,sand,options,surface){
   gl.uniform4fv(optics,sand.camera.optics);
   gl.uniform3fv(vibration,sand.vibration);
   gl.uniform3fv(cone,sand.cone);
   gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
   gl.activeTexture(gl.TEXTURE0+10);
   if(!width)bakePowder(w,h);
   else gl.bindTexture(gl.TEXTURE_2D,powder);
   gl.activeTexture(gl.TEXTURE0+9);
   if(w!==width||h!==height){
    gl.bindTexture(gl.TEXTURE_2D,scene);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
    gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,scene,0);
    gl.bindRenderbuffer(gl.RENDERBUFFER,null);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Chladni 3D framebuffer');
    width=w;height=h;
   }
   gl.bindTexture(gl.TEXTURE_2D,null);
   gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT);
   // Match plateSize() in the shader, including the full-width solo plate.
   const size=options.Palco?Math.min(.86,Math.max(w/h,h/w)*.433):1;
   // Instrument geometry writes depth before the table to avoid shading covered pixels.
   for(let i=0;i<(options.Palco?3:1);i++){
    if(options.Palco&&!visible(sand.camera,i,w/h,size))continue;
    gl.uniform1i(id,i);
    const dish=i>0&&options.Palco===2,hardware=plates[Number(dish)];
    gl.uniform1i(pass,1);gl.bindVertexArray(hardware.vao);
    gl.drawArrays(gl.TRIANGLES,0,hardware.count);
    // From above, the opaque plate covers the entire driver. At low
    // angles draw it behind the surface so the depth buffer rejects overlap.
    const surface=i===0||dish&&sand.camera.view[2]>1.3?large:small;
    gl.uniform1i(pass,dish?3:2);gl.uniform1i(steps,surface.n);
    drawSurface(surface,sand.camera,i,w/h,size,dish);
    if(!dish){
     if(driverVisible(sand.camera,i,w/h,size)){
      gl.bindVertexArray(speaker.vao);gl.uniform1i(pass,1);
      gl.drawArrays(gl.TRIANGLES,0,speaker.count);
     }
     const data=sand.grains(i);
     gl.bindVertexArray(particles.vao);gl.bindBuffer(gl.ARRAY_BUFFER,particles.buffer);
     gl.bufferData(gl.ARRAY_BUFFER,data,gl.STREAM_DRAW);
     // One simulated trajectory carries three smaller grains on the GPU.
     gl.uniform1i(pass,4);gl.drawArraysInstanced(gl.POINTS,0,data.length/Chladni.grainStride,4);
    }
   }
   gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,null);
   gl.uniform1i(pass,0);gl.drawArrays(gl.TRIANGLES,0,3);
   gl.disable(gl.DEPTH_TEST);
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);
   gl.bindTexture(gl.TEXTURE_2D,scene);gl.activeTexture(gl.TEXTURE0);
   if(surface?.outputMode!=null)gl.uniform1i(surface.outputMode,surface.output);
   gl.uniform1i(pass,5);gl.drawArrays(gl.TRIANGLES,0,3);
  }
  function dispose(){
   for(const vao of arrays)gl.deleteVertexArray(vao);
   for(const buffer of buffers)gl.deleteBuffer(buffer);
   gl.deleteTexture(powder);gl.deleteTexture(scene);gl.deleteFramebuffer(fbo);gl.deleteRenderbuffer(depth);
  }
  return {draw,dispose};
 }
 return {create};
})();
