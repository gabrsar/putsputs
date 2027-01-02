window.PutsVoos=(()=>{
// The supplied Mk4 GLB is static: ten identity nodes, shared UV maps and
// indexed primitives. Keep the vertex data on the GPU across camera changes.
async function readMk4(signal){
 const response=await fetch('assets/models/pyro-gx-mk4-2.glb',{signal});
 if(!response.ok)throw Error('Mk4 HTTP '+response.status);
 const file=await response.arrayBuffer(),header=new DataView(file);
 if(header.getUint32(0,true)!==0x46546c67||header.getUint32(4,true)!==2)throw Error('Invalid Mk4 GLB');
 const size=header.getUint32(12,true);
 const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(file,20,size)));
 const bin=new Uint8Array(file,28+size,doc.buffers[0].byteLength);
 const maps=await Promise.all(['alloy','relief','wear'].map(name=>{
  const image=doc.images.find(i=>i.name===name),v=doc.bufferViews[image.bufferView];
  const start=v.byteOffset||0;
  return createImageBitmap(new Blob([bin.subarray(start,start+v.byteLength)],{type:image.mimeType}),
   {colorSpaceConversion:'none',premultiplyAlpha:'none'});
 }));
 return {bin,doc,maps};
}
function uploadMk4(gl,program,{bin,doc,maps}){
 const uniform=name=>gl.getUniformLocation(program,name);
 const loc=['bodyAxes','bodyOrigin','finish','surface','emissive','burns[0]','temperature','alloyMap','reliefMap','wearMap'].map(uniform);
 const textures=maps.map((image,i)=>{
  gl.activeTexture(gl.TEXTURE2+i);
  const texture=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texImage2D(gl.TEXTURE_2D,0,i?gl.RGBA8:gl.SRGB8_ALPHA8,gl.RGBA,gl.UNSIGNED_BYTE,image);
  gl.generateMipmap(gl.TEXTURE_2D);
  return texture;
 });
 gl.activeTexture(gl.TEXTURE0);
 // WebGL keeps element and attribute buffers separate. Group triangles
 // by material so the ten parts need only twelve draw calls.
 const groups=doc.materials.map(()=>[]);
 let vertexCount=0,indexCount=0;
 for(const node of doc.nodes)for(const p of doc.meshes[node.mesh].primitives){
  groups[p.material].push(p);
  vertexCount+=doc.accessors[p.attributes.POSITION].count;
  indexCount+=doc.accessors[p.indices].count;
 }
 const vertices=new Float32Array(vertexCount*8),indices=new Uint32Array(indexCount);
 let cursor=0,index=0;
 function read(i,width){
  const a=doc.accessors[i],v=doc.bufferViews[a.bufferView];
  const Type=a.componentType===5126?Float32Array:Uint16Array;
  return new Type(bin.buffer,bin.byteOffset+(v.byteOffset||0)+(a.byteOffset||0),width*a.count);
 }
 const parts=groups.map((group,i)=>{
  const m=doc.materials[i],p=m.pbrMetallicRoughness,start=index;
  for(const part of group){
   const {POSITION,NORMAL,TEXCOORD_0}=part.attributes,base=cursor/8;
   const pos=read(POSITION,3),normal=read(NORMAL,3),uv=read(TEXCOORD_0,2);
   for(let k=0,j=0;k<pos.length;k+=3,j+=2){
    vertices[cursor++]=pos[k];vertices[cursor++]=pos[k+1];vertices[cursor++]=pos[k+2];
    vertices[cursor++]=normal[k];vertices[cursor++]=normal[k+1];vertices[cursor++]=normal[k+2];
    vertices[cursor++]=uv[j];vertices[cursor++]=uv[j+1];
   }
   for(const k of read(part.indices,1))indices[index++]=base+k;
  }
  const strength=m.extensions?.KHR_materials_emissive_strength?.emissiveStrength??1;
  return {offset:start*4,count:index-start,base:p.baseColorFactor,
   surface:[p.metallicFactor??1,p.roughnessFactor??1,m.normalTexture?1:0],
   emission:(m.emissiveFactor||[0,0,0]).map(v=>v*strength)};
 });
 const vao=gl.createVertexArray(),vbo=gl.createBuffer(),ibo=gl.createBuffer();
 gl.bindVertexArray(vao);
 gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
 gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo);
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
 for(const [index,width,offset] of [[0,3,0],[1,3,12],[3,2,24]]){
  gl.enableVertexAttribArray(index);
  gl.vertexAttribPointer(index,width,gl.FLOAT,false,32,offset);
 }
 gl.bindVertexArray(null);
 const scars=new Float32Array(28);
 return {
  hull:{vertices,indices},
  draw({origin,axes,marks,hot,t}){
   gl.bindVertexArray(vao);
   gl.uniformMatrix3fv(loc[0],false,axes.flat());gl.uniform3fv(loc[1],origin);
   scars.fill(0);
   marks.forEach(({side,u,v,surface,at,point:hit},i)=>{
    const point=surface==='engine'?[side*.88,.75,-2.35+v]:
     surface==='nose'?[side*(.18+.53*u),.38,4.1+v]:
     [side*(2.12+2*u),-.23-1.52*u,-.85+1.1*u+v];
    scars.set([...(hit||point),1+Math.exp(-3*(t-at))],4*i);
   });
   gl.uniform4fv(loc[5],scars);
   gl.uniform4fv(loc[6],hot.map(at=>Math.exp(-2.4*Math.max(0,t-at))));
   for(let i=0;i<3;i++)gl.uniform1i(loc[7+i],2+i);
   for(const part of parts){
    gl.uniform4fv(loc[2],part.base);gl.uniform3fv(loc[3],part.surface);gl.uniform3fv(loc[4],part.emission);
    gl.drawElements(gl.TRIANGLES,part.count,gl.UNSIGNED_INT,part.offset);
   }
   gl.bindVertexArray(null);
  },
  dispose(){
   gl.deleteVertexArray(vao);gl.deleteBuffer(vbo);gl.deleteBuffer(ibo);
   for(const tex of textures)gl.deleteTexture(tex);
  }
 };
}
function makeWorld(scene){
 const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.sqrt(dot(a,a)),norm=a=>mul(a,1/(len(a)||1)),mix=(a,b,k)=>add(mul(a,1-k),mul(b,k));
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 // Cache spatial batches in model space. Indexed GLB and procedural
 // hulls both store xyz in the first three of eight floats per vertex.
 const hulls=new WeakMap();
 function batches(mesh){
  if(hulls.has(mesh))return hulls.get(mesh);
  const cells=new Map(),v=mesh.vertices||mesh,indices=mesh.indices;
  const count=indices?indices.length:v.length/8;
  for(let i=0;i<count;i+=3){
   const a=8*(indices?indices[i]:i),b=8*(indices?indices[i+1]:i+1),c=8*(indices?indices[i+2]:i+2);
   const cell=k=>Math.floor((v[a+k]+v[b+k]+v[c+k])*.67);
   const key=cell(0)*65536+cell(1)*256+cell(2);
   let group=cells.get(key);
   if(!group){
    group={lo:[Infinity,Infinity,Infinity],hi:[-Infinity,-Infinity,-Infinity],faces:[]};
    cells.set(key,group);
   }
   group.faces.push(a,b,c);
   for(let k=0;k<3;k++){
    group.lo[k]=Math.min(group.lo[k],v[a+k],v[b+k],v[c+k]);
    group.hi[k]=Math.max(group.hi[k],v[a+k],v[b+k],v[c+k]);
   }
  }
  const groups=Array.from(cells.values());
  hulls.set(mesh,groups);return groups;
 }
 function closest(p,a,b,c){
  const ab=sub(b,a),ac=sub(c,a),ap=sub(p,a),d1=dot(ab,ap),d2=dot(ac,ap);
  if(d1<=0&&d2<=0)return a;
  const bp=sub(p,b),d3=dot(ab,bp),d4=dot(ac,bp);
  if(d3>=0&&d4<=d3)return b;
  const vc=d1*d4-d3*d2;
  if(vc<=0&&d1>=0&&d3<=0&&d1>d3)return mix(a,b,d1/(d1-d3));
  const cp=sub(p,c),d5=dot(ab,cp),d6=dot(ac,cp);
  if(d6>=0&&d5<=d6)return c;
  const vb=d5*d2-d1*d6;
  if(vb<=0&&d2>=0&&d6<=0&&d2>d6)return mix(a,c,d2/(d2-d6));
  const va=d3*d6-d5*d4,x=d4-d3,y=d5-d6;
  if(va<=0&&x>=0&&y>=0&&x+y>0)return mix(b,c,x/(x+y));
  const sum=va+vb+vc;
  return sum>0?add(a,mul(add(mul(ab,vb),mul(ac,vc)),1/sum)):a;
 }
 function traceMesh(mesh,start,end,radius){
  if(!mesh)return null;
  const d=sub(end,start),v=mesh.vertices||mesh,point=i=>[v[i],v[i+1],v[i+2]];
  let hit=null,best=1;
  for(const {lo,hi,faces} of batches(mesh)){
   let enter=0,exit=best;
   for(let k=0;k<3;k++){
    const l=lo[k]-radius-start[k],h=hi[k]+radius-start[k];
    if(!d[k]){if(l>0||h<0)exit=-1;continue}
    enter=Math.max(enter,(d[k]>0?l:h)/d[k]);
    exit=Math.min(exit,(d[k]>0?h:l)/d[k]);
   }
   if(enter>exit)continue;
   for(let i=0;i<faces.length;i+=3){
    const a=point(faces[i]),b=point(faces[i+1]),c=point(faces[i+2]);
    // Advance to the supporting plane of the rounded triangle. This
    // also tests grazing contacts along edges and at individual vertices.
    let u=enter;
    for(let n=0;n<14&&u<=Math.min(best,exit)+1e-8;n++){
     const p=add(start,mul(d,u)),delta=sub(p,closest(p,a,b,c)),dist=len(delta);
     if(dist<=radius+1e-6){
      best=u;hit={u,p,normal:dist?norm(delta):norm(mul(d,-1))};break;
     }
     const closing=-dot(delta,d);
     if(closing<=0)break;
     u+=(dist-radius)*dist/closing;
    }
   }
  }
  return hit;
 }
 const rand=i=>{const v=Math.sin(i*127.1+311.7)*43758.5453;return v-Math.floor(v)};
 const identity=[[1,0,0],[0,1,0],[0,0,1]],colors=new Map();
 function rgb(c){
  if(typeof c!=='string')return c;
  if(colors.has(c))return colors.get(c);
  let h=c.slice(1);if(h.length===3)h=h.split('').map(x=>x+x).join('');
  const n=parseInt(h,16),v=[(n>>16)/255,((n>>8)&255)/255,(n&255)/255];
  if(colors.size<2048)colors.set(c,v);return v;
 }
 let air,silhouette=false;
 // Reserve the upper gloss range for objects that can cross the solar disc.
 function solarSilhouette(enabled){silhouette=enabled}
 function atmosphere(layers){air=layers}
 let data=new Float32Array(8*3*30000),at=0,flares=[],cam,skyData,skyEffect,gemTime;
 function vertex(p,c,e,s){
  data[at++]=p[0];data[at++]=p[1];data[at++]=p[2];
  data[at++]=c[0];data[at++]=c[1];data[at++]=c[2];data[at++]=e;data[at++]=s;
 }
 function tri(x,y,z,c,e=0,s=0){
  if(at+24>data.length){const next=new Float32Array(data.length*2);next.set(data);data=next}
  if(silhouette)s+=4;
  c=rgb(c);vertex(x,c,e,s);vertex(y,c,e,s);vertex(z,c,e,s);
 }
 // A polished sphere uses the material channels for a projected disc.
 // Reserve y in [-4,-2] for this material, outside the gloss range.
 function gem(center,right,up,front,color,phase){
  const rings=10,sides=40;
  let last;
  for(let j=0;j<=rings;j++){
   const theta=j*Math.PI/(2*rings),radius=Math.sin(theta);
   const row=circle(sides).map(([x,y])=>{
    const u=x*radius,v=y*radius;
    return [point(center,right,up,front,u,v,Math.cos(theta)),u,v-3];
   });
   if(last)for(let k=0;k<sides;k++){
    const l=(k+1)%sides;
    if(at+48>data.length){const next=new Float32Array(data.length*2);next.set(data);data=next}
    for(const [pos,u,v] of [last[k],row[k],row[l],last[k],row[l],last[l]])vertex(pos,color,u,v);
   }
   last=row;
  }
  gemTime=phase;
 }
 function quad(x,y,z,w,c,e=0,s=0){tri(x,y,z,c,e,s);tri(x,z,w,c,e,s)}
 // Octahedral vertex normals fit in the existing gloss slot. Mark
 // only smooth patches, leaving the flat facets of scales and eaves.
 function shade(p,n,cliff=false){
  const m=1/(Math.abs(n[0])+Math.abs(n[1])+Math.abs(n[2])||1);
  let x=n[0]*m,y=n[1]*m;
  if(n[2]<0){
   const u=x;x=(1-Math.abs(y))*(x<0?-1:1);y=(1-Math.abs(u))*(y<0?-1:1);
  }
  p.shade=-16-Number(cliff)*1048576-Math.round((x+1)*511.5)-1024*Math.round((y+1)*511.5);
  return p;
 }
 function softQuad(a,b,c,d,tint,e=0){
  if(at+48>data.length){const next=new Float32Array(data.length*2);next.set(data);data=next}
  const col=rgb(tint);
  vertex(a,a.tint||col,e,a.shade);vertex(b,b.tint||col,e,b.shade);vertex(c,c.tint||col,e,c.shade);
  vertex(a,a.tint||col,e,a.shade);vertex(c,c.tint||col,e,c.shade);vertex(d,d.tint||col,e,d.shade);
 }
 const point=(p,u,v,w,x,y,z)=>[p[0]+u[0]*x+v[0]*y+w[0]*z,p[1]+u[1]*x+v[1]*y+w[1]*z,p[2]+u[2]*x+v[2]*y+w[2]*z];
 function box(p,size,c,e=0,s=0,axes=identity){
  const [u,v,w]=axes||identity,b=[];
  for(let i=0;i<8;i++)b.push(point(p,u,v,w,(i&1?.5:-.5)*size[0],(i&2?.5:-.5)*size[1],(i&4?.5:-.5)*size[2]));
  for(const q of [[0,1,3,2],[4,5,7,6],[0,4,6,2],[1,5,7,3],[0,1,5,4],[2,3,7,6]])quad(b[q[0]],b[q[1]],b[q[2]],b[q[3]],c,e,s)
 }
 const rings=new Map();
 function circle(n){
  if(!rings.has(n))rings.set(n,Array.from({length:n},(_,i)=>[Math.cos(6.283185307*i/n),Math.sin(6.283185307*i/n)]));return rings.get(n)
 }
 function ball(p,r,c,e=0,s=0,axes=identity,n=10){
  if(typeof axes==="number"){n=axes;axes=identity}const [u,v,w]=axes||identity,m=Math.max(3,Math.ceil(n/2)),ring=circle(n);
  let prev;
  for(let j=0;j<=m;j++){
   const a=Math.PI*(j/m-.5),f=Math.cos(a),y=r[1]*Math.sin(a);
   const row=ring.map(([x,z])=>point(p,u,v,w,r[0]*x*f,y,r[2]*z*f));
   if(j)for(let i=0;i<n;i++){const k=(i+1)%n;
    if(j!==1)tri(prev[i],prev[k],row[i],c,e,s);
    if(j!==m)tri(prev[k],row[k],row[i],c,e,s);
   }prev=row;
  }
 }
 function rod(a,b,ra,rb,c,e=0,s=0,n=6){
  const dir=norm(sub(b,a)),u=norm(cross(dir,Math.abs(dir[1])<.9?identity[1]:identity[0])),v=cross(dir,u),ring=circle(n);
  let prev,last;
  for(let i=0;i<=n;i++){
   const [x,y]=ring[i%n],r=add(mul(u,x),mul(v,y)),A=add(a,mul(r,ra)),B=add(b,mul(r,rb));
   if(i){if(ra)tri(prev,A,B,c,e,s);if(rb)tri(prev,B,last,c,e,s)}
   prev=A;last=B;
  }
 }
 // Record rigid geometry once in object space. Only positions need updating
 // each frame. The cached vertices live as long as this scene's renderer.
 const solids=new Map();
 function rigid(key,origin,[u,v,w],build){
  let mesh=solids.get(key);
  if(!mesh){
   const start=at;
   build();
   mesh=data.slice(start,at);
   // Decode smooth normals once per unique direction. They must turn
   // with the airframe, while ordinary gloss values stay untouched.
   const normals=new Map();
   for(let i=7;i<mesh.length;i+=8){
    if(mesh[i]>-16)continue;
    const key=-16-mesh[i];
    if(!normals.has(key)){
     let x=(key%1024)/511.5-1,y=Math.floor(key/1024)/511.5-1;
     const z=1-Math.abs(x)-Math.abs(y);
     x-=Math.sign(x)*Math.max(0,-z);y-=Math.sign(y)*Math.max(0,-z);
     normals.set(key,{x,y,z,indices:[]});
    }
    normals.get(key).indices.push(i);
   }
   mesh.normals=Array.from(normals.values());
   solids.set(key,mesh);
   at=start;
  }
  if(at+mesh.length>data.length){
   const next=new Float32Array(Math.max(data.length*2,at+mesh.length));
   next.set(data);data=next;
  }
  data.set(mesh,at);
  if(mesh.normals.length){
   const tmp=[];
   for(const {x,y,z,indices} of mesh.normals){
    for(let j=0;j<3;j++)tmp[j]=u[j]*x+v[j]*y+w[j]*z;
    shade(tmp,tmp);
    for(const index of indices)data[at+index]=tmp.shade;
   }
  }
  for(let i=0;i<mesh.length;i+=8){
   const x=mesh[i],y=mesh[i+1],z=mesh[i+2];
   for(let j=0;j<3;j++)data[at+j]=origin[j]+u[j]*x+v[j]*y+w[j]*z;
   at+=8;
  }
 }
 // Four instanced batches, ordered by apparent radius. Object coordinates
 // drive both the silhouette and the fragment texture through every LOD.
 // Cache a stationary valley feature once. The origin scroll is the
 // only transform. Drop entries as soon as they leave the active set.
 const features=new Map(),chunks=[];
 let generation=0;
 function stationary(id,z0,build){
  let item=features.get(id);
  if(!item){
   const start=at,n=flares.length;
   build();
   item={origin:z0,mesh:data.slice(start,at),lights:flares.slice(n)};
   features.set(id,item);at=start;flares.length=n;
  }
  item.shift=item.origin-z0;item.seen=generation;chunks.push(item);
  const f=item.lights;
  for(let i=0;i<f.length;i+=8)flares.push(f[i],f[i+1],f[i+2]+item.shift,f[i+3],f[i+4],f[i+5],f[i+6],f[i+7]);
 }
 const rocks=Array.from({length:4},()=>[]);
 function asteroid(center,radius,seed,spin,tone,pulse,apparent){
  const level=apparent>.12?3:apparent>.045?2:apparent>.015?1:0;
  rocks[level].push(...center,radius,seed,spin,tone,pulse);
 }
 // Six local projectors, two vec4s each. The buffer is reused per frame.
 const lamps=new Float32Array(6*8);
 let lampCount=0;
 function spotlight(pos,dir,range,power){
  if(lampCount>=6||power<=0)return;
  lamps.set([...pos,range,...dir,power],8*lampCount++);
 }
 function glow(p,r,c,i=1){if(r>0&&i>0)flares.push(...p,r,...rgb(c),i)}
 function camera(eye,target,up=[0,1,0],fov=52){
  const front=norm(sub(target,eye)),right=norm(cross(up,front)),vertical=cross(front,right);
  cam=[...eye,...front,...right,...vertical,1/Math.tan(fov*Math.PI/360)]
 }
 function sky(top,horizon,bottom,sun,color,distance,stars=0,r=.055,effect=0,time=0,ascent=0,altitude=0){
  skyEffect=[effect,time,ascent,altitude];
  skyData=[...rgb(top),...rgb(horizon),...rgb(bottom),...norm(sun),...rgb(color),distance,stars,r]
 }
 return function frame({t,dt,T,bass,mid,hi,hit,energy,wide,phase,reduced,variant,mem,rhythm,mk4Ready=false,modelHull}){
  let mk4;
  const pyroModel=pose=>{mk4=pose;return mk4Ready};
  generation++;chunks.length=0;lampCount=0;
  at=0;silhouette=false;air=null;gemTime=0;flares.length=0;for(const batch of rocks)batch.length=0;
  {
   scene({pyroModel,hullTrace:(key,a,b,r)=>traceMesh(key===null?modelHull:solids.get(key),a,b,r),add,sub,mul,dot,len,norm,mix,cross,rand,tri,quad,shade,softQuad,box,ball,gem,rod,rigid,stationary,asteroid,glow,spotlight,camera,sky,atmosphere,solarSilhouette,t,dt,T,bass,mid,hi,hit,energy,wide,phase,reduced,variant,mem,rhythm});
  }
  for(const [key,item] of features)if(item.seen!==generation)features.delete(key);
  return {mk4,chunks,rocks,lamps,lampCount,air,skyEffect,gemTime,params:[...cam,...skyData],mesh:data.subarray(0,at),flares:new Float32Array(flares)}
 }
}
function create(canvas){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'});
 if(!gl)throw Error('Voos 3D requer WebGL 2');
 // One indexed geodesic sphere per resolution. Midpoints are shared so
 // neighboring faces cannot open cracks when the vertex shader displaces them.
 const lods=[];
 function rockMesh(level){
  const points=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
  let faces=[[2,0,4],[2,4,1],[2,1,5],[2,5,0],[3,4,0],[3,1,4],[3,5,1],[3,0,5]];
  for(let step=0;step<level+2;step++){
   const edges=new Map();
   function mid(a,b){
    const key=Math.min(a,b)*65536+Math.max(a,b);
    if(!edges.has(key)){
     const v=points[a].map((x,i)=>x+points[b][i]),length=Math.hypot(...v);
     edges.set(key,points.push(v.map(x=>x/length))-1);
    }
    return edges.get(key);
   }
   const next=[];
   for(const [a,b,c] of faces){
    const d=mid(a,b),e=mid(b,c),f=mid(c,a);
    next.push([a,d,f],[b,e,d],[c,f,e],[d,e,f]);
   }
   faces=next;
  }
  const vao=gl.createVertexArray(),vertices=gl.createBuffer(),indices=gl.createBuffer(),instances=gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER,vertices);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(points.flat()),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,12,0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(faces.flat()),gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER,instances);
  for(let i=1;i<=2;i++){
   gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,(i-1)*16);gl.vertexAttribDivisor(i,1);
  }
  gl.bindVertexArray(null);
  return {vao,vertices,indices,instances,count:faces.length*3};
 }
 const stoneNoise=`float stoneHash(vec3 p){
 p=fract(p*vec3(.1031,.103,.0973));p+=dot(p,p.yxz+33.33);
 return fract((p.x+p.y)*p.z);
}
float stone(vec3 p){
 vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 vec3 x=vec3(1,0,0),y=x.zxy,z=x.yzx;
 return mix(mix(mix(stoneHash(i),stoneHash(i+x),f.x),mix(stoneHash(i+y),stoneHash(i+y+x),f.x),f.y),
            mix(mix(stoneHash(i+z),stoneHash(i+x+z),f.x),mix(stoneHash(i+y+z),stoneHash(i+1.),f.x),f.y),f.z);
}
`;
 const program=gl.createProgram();
 for(const [type,src] of [[gl.VERTEX_SHADER,`#version 300 es
precision highp float;
precision highp int;
layout(location=0) in vec4 pos;
layout(location=1) in vec4 tint;
layout(location=2) in vec4 rock;
layout(location=3) in vec2 corner;
uniform vec4 U[8];
uniform int pass;
uniform vec4 air[20];
uniform float shiftZ;
uniform mat3 bodyAxes;
uniform vec3 bodyOrigin;
${stoneNoise}
out vec3 P;
out vec3 C;
out vec2 mat;
out vec3 softNormal;
out vec2 uv;
void main(){
 vec3 eye=U[0].xyz,F=vec3(U[0].w,U[1].xy),R=vec3(U[1].zw,U[2].x),V=U[2].yzw;
 float lens=U[3].x,aspect=U[7].w;
 C=vec3(pos.w,tint.xy);mat=tint.zw;uv=vec2(0.);
 softNormal=vec3(0.);
 if(pass==1&&mat.y<=-16.){
  float key=-mat.y-16.;
  mat.y=key>=2097152.?-8.:(key>=1048576.?-1.:.61);
  vec2 oct=mod(vec2(key,floor(key/1024.)),1024.)*(2./1023.)-1.;
  vec3 v=vec3(oct,1.-abs(oct.x)-abs(oct.y));
  v.xy-=sign(v.xy)*max(0.,-v.z);
  softNormal=normalize(v);
 }
 if(pass==0){
  vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
  P=F*lens+R*p.x*aspect+V*p.y;
  gl_Position=vec4(p,.999999,1.);return;
 }
 P=pos.xyz-eye;
 if(pass==5){
  P=bodyOrigin+bodyAxes*pos.xyz-eye;
  softNormal=bodyAxes*tint.xyz;
  C=pos.xyz;uv=corner;
 }
 if(shiftZ!=0.){
  P.z+=shiftZ;
  if(mat.y<-.5)mat.x-=shiftZ;
 }
 if(pass==3){
  vec3 q=pos.xyz,offset=vec3(rock.x,rock.x*.37,rock.x*.71);
  float h=stone(q*1.75+offset)*.39+stone(q*4.8+offset)*.15+stone(q*12.+offset)*.065;
  vec3 local=q*(.66+h)*vec3(.86+.14*cos(rock.x),.77+.18*sin(rock.x),.94);
  vec3 axis=normalize(vec3(cos(rock.x),.72,sin(rock.x)));
  float co=cos(rock.y),si=sin(rock.y);
  P=tint.xyz-eye+tint.w*(local*co+cross(axis,local)*si+axis*dot(axis,local)*(1.-co));
  // Carry a continuous radial normal across the belt's rock triangles.
  // The fragment stage retains the mineral ridges and some face relief.
  softNormal=normalize(P+eye-tint.xyz);
  C=local*3.7+offset;mat=rock.zw;uv=vec2(h,tint.w);
 }
 vec3 v=vec3(dot(P,R),dot(P,V),dot(P,F));
 if(pass==4){
  // Screen-aligned disc. Preserve normal depth testing against the world.
  uv=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
  vec3 center=air[7].xyz-eye;
  v=vec3(dot(center,R),dot(center,V),dot(center,F));
  // Pull only the fragment depth forward. Keep the projected centre
  // attached to the pearl at oblique angles.
  v.xy+=uv*air[5].x;
  v*=1.-min(.26,air[5].x*.35/max(.1,v.z));
  P=center;
 }
 if(pass==2){
  uv=corner;
  v.xy+=uv*pos.w;
  C=tint.rgb*tint.w;
  v.z-=min(pos.w*.14,v.z*.05);
 }
 gl_Position=vec4(v.xy*lens/vec2(aspect,1.),v.z*1.000008-.160001,v.z);
}
`],[gl.FRAGMENT_SHADER,`#version 300 es
precision highp float;
precision highp int;
uniform vec4 U[8];
uniform int pass;
uniform vec4 skyEffect;
uniform float gemTime;
uniform vec4 air[20];
uniform highp sampler3D vapor;
uniform sampler2D behind;
${stoneNoise}
in vec3 P;
in vec3 C;
in vec2 mat;
in vec3 softNormal;
in vec2 uv;
out vec4 frag;
uniform int lampCount;
uniform vec4 lamps[12];
uniform vec4 finish,burns[7],temperature;
uniform vec3 surface,emissive;
uniform sampler2D alloyMap,reliefMap,wearMap;
vec3 headlight(vec3 n,vec3 albedo){
 if(lampCount==0)return vec3(0.);
 vec3 point=P+U[0].xyz;
 float intensity=0.;
 for(int i=0;i<lampCount;i++){
  vec4 source=lamps[i*2],axis=lamps[i*2+1];
  vec3 d=point-source.xyz;
  float z=dot(d,axis.xyz);
  if(z<=0.||z>=source.w)continue;
  vec3 off=d-z*axis.xyz;
  float radius=.44+.31*z;
  float r2=dot(off,off)/(radius*radius);
  float cone=1.-smoothstep(.04,1.,r2);
  float face=max(0.,-dot(n,d)*inversesqrt(max(.001,dot(d,d))));
  intensity+=axis.w*face*cone*(1.-smoothstep(.22,1.,z/source.w));
 }
 return vec3(.71,.88,1.)*(.11+albedo)*min(1.75,intensity);
}
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
// Reuse the resident 3-D noise volume. Hardware interpolation replaces
// eight hashes per octave without moving the pattern with the camera.
float grassNoise(vec3 p){
 vec3 f=fract(p);
 return textureLod(vapor,(floor(p)+f*f*(3.-2.*f)+.5)/32.,0.).r;
}
// Segment from the pearl to the wall in unit ellipsoid coordinates.
// Stop before the receiver so a buttress cannot shadow its own lit face.
float pearlVisibility(vec3 receiver){
 vec3 ray=receiver-air[2].xyz;
 float visible=1.;
 for(int i=8;i<17;i++){
  vec3 radii=i==8?vec3(6.5,31.,10.):i<11?vec3(7.5,12.,10.):vec3(max(.25,air[i].w));
  vec3 center=air[i].xyz;
  if(i==9||i==10)center.y-=10.;
  vec3 a=(air[2].xyz-center)/radii,b=ray/radii;
  float t=clamp(-dot(a,b)/max(.0001,dot(b,b)),0.,1.);
  float penumbra=smoothstep(.76,1.07,length(a+t*b));
  visible=min(visible,mix(penumbra,1.,smoothstep(.92,1.,t)));
 }
 return visible;
}
// Intersect the ray with each cloud layer, in depth order. Sample
// only inside the slab and stop at the first visible surface, even
// while the camera is in the vapour. Air aloft has a hard white key.
vec3 highClouds(vec3 col,vec3 D,float depth,vec3 sun,vec3 light){
 vec3 eye=U[0].xyz,scatter=vec3(0.);
 float dy=abs(D.y)<.001?.001:D.y;
 float f=max(0.,dot(sun,D)),glare=.18+.56*pow(f,6.)+.69*pow(f,32.);
 float trans=1.;
 for(int i=0;i<3;i++){
  int layer=dy>0.?i:2-i;
  float center=layer==0?55.:(layer==1?145.:239.);
  float width=layer==0?23.:(layer==1?22.:15.);
  float mid=(center-eye.y)/dy,span=width/abs(dy);
  float nearT=max(3.,mid-span),farT=min(min(depth,395.),mid+span);
  if(farT<=nearT||trans<.07)continue;
  float count=air[6].w>6.?5.:3.;
  float stepSize=(farT-nearT)/count;
  float stretch=layer==0?1.14:(layer==1?.84:1.54);
  for(int k=0;k<6;k++){
   if(float(k)>=count||trans<.07)break;
   float dist=nearT+(float(k)+.5)*stepSize;
   vec3 q=eye+D*dist;
   vec3 uvw=(q+vec3(air[0].w*stretch,0.,air[0].z))*vec3(.00107,.00163,.00107)*stretch;
   float broad=textureLod(vapor,uvw,0.).r;
   float mist=textureLod(vapor,uvw*3.17,0.).r;
   float h=(q.y-center)/width;
   float level=h+.62*(mist-.5);
   float n=.69*broad+.31*mist;
   float density=smoothstep(.26,.69,n-.42*level*level);
   density*=1.-smoothstep(225.,395.,dist);
   if(density<.005)continue;
   vec3 delta=q-air[1].xyz,p=q-air[2].xyz;
   float channel=min(dot(delta,delta),dot(p,p));
   density*=.06+.94*smoothstep(15.,319.,channel);
   // Leave a window down the dive corridor as the ground approaches.
   density*=1.-.87*air[17].y*smoothstep(.32,.88,-D.y);
   float opacity=1.-exp(-min(19.,stepSize)*density*(layer==2?.066:.092));
   float shade=textureLod(vapor,uvw+sun*.019,0.).r;
   float rim=clamp(.56+.39*h+.41*mist-.61*shade,0.,1.);
   vec3 tint=mix(vec3(.19,.27,.49),vec3(.95,.965,1.),rim);
   tint+=light*(.12+.62*glare)*(.78-.52*density)*(.99-.36*shade);
   tint+=air[4].xyz*.53/(1.+.06*dot(p,p))+air[3].xyz*.32/(1.+.027*dot(delta,delta));
   scatter+=trans*opacity*tint;
   trans*=1.-opacity;
  }
 }
 return mix(col,col*trans+scatter,skyEffect.z);
}
// Integrate a finite cloud bank only up to the visible surface. World
// coordinates survive station changes. The wake opens around the spine.
vec3 clouds(vec3 col,vec3 ray,float depth,vec3 sun,vec3 light,vec3 sky){
 if(air[0].x<=0.||depth<4.)return col;
 if(air[17].x>0.)depth=mix(depth,skyEffect.z>0.?395.:200.,smoothstep(122.,218.,length(ray.xz)*depth));
 vec3 upper=col;
 if(skyEffect.z>0.)upper=highClouds(col,ray,depth,sun,light);
 if(air[8].w>0.){
  // Integrate the lit dust between the eye and the first opaque surface.
  // Both vertical shafts are clipped to the physical roof openings.
  for(int i=18;i<20;i++){
   vec3 origin=U[0].xyz-air[i].xyz;
   vec2 d=ray.xz;
   float inv=1./max(.0001,dot(d,d));
   float mid=-dot(origin.xz,d)*inv;
   float distanceToAxis=length(origin.xz+d*mid);
   float halfSpan=sqrt(max(0.,30.-distanceToAxis*distanceToAxis)*inv);
   float segment=max(0.,min(depth,mid+halfSpan)-max(0.,mid-halfSpan));
   float y=origin.y+ray.y*clamp(mid,0.,depth);
   float lit=smoothstep(-15.,19.,y)*(1.-smoothstep(30.,48.,y));
   upper+=vec3(.58,.76,1.)*lit*air[8].w*(1.-exp(-.021*segment));
  }
 }
 if(depth<10.||air[8].w>.999)return upper;
 vec3 eye=U[0].xyz;
 float h=air[0].y;
 float dy=abs(ray.y)<.001?.001:ray.y;
 float a=(h-21.-eye.y)/dy,b=(h+21.-eye.y)/dy;
 float begin=max(8.,min(a,b)),end=min(min(depth,195.),max(a,b));
 if(end<=begin)return upper;
 float facing=max(0.,dot(ray,sun)),scatter=.09+.74*pow(facing,6.)+.9*pow(facing,35.);
 float trans=1.;
 vec3 sum=vec3(0.);
 float count=air[6].w;
 float stride=(end-begin)/count;
 vec3 axis=air[6].xyz-air[1].xyz;
 float invLen=1./max(1.,dot(axis,axis));
 for(int k=0;k<9;k++){
  if(float(k)>=count||trans<.09)break;
  vec3 pos=eye+ray*(begin+(float(k)+.5)*stride);
  vec3 uvw=(pos+vec3(air[0].w,0.,air[0].z))*vec3(.00125,.0019,.00125);
  float n=textureLod(vapor,uvw,0.).r*.7+textureLod(vapor,uvw*2.79,0.).r*.3;
  float level=(pos.y-h)/21.;
  float density=smoothstep(.32,.72,n-.49*level*level);
  vec3 delta=pos-air[1].xyz;
  float along=clamp(dot(delta,axis)*invLen,0.,1.);
  vec3 wake=delta-axis*along;
  density*=mix(.16,1.,smoothstep(4.,85.,dot(wake,wake)+along*18.));
  float alpha=1.-exp(-stride*.059*density*air[0].x);
  vec3 pearl=pos-air[2].xyz;
  vec3 glow=air[3].xyz*(air[1].w/(1.+.014*dot(delta,delta)))+
   air[4].xyz*(air[2].w/(1.+.028*dot(pearl,pearl)));
  // A short sunward sample separates the shadowed base from the
  // silver lining. Use the same advected volume for both samples.
  float shadow=textureLod(vapor,uvw+sun*.016,0.).r;
  float edge=clamp(.74+.39*level-.24*density-.35*smoothstep(.34,.77,shadow),.09,1.);
  float lining=(1.-density)*(.19+.57*scatter)*smoothstep(.16,.79,n);
  vec3 tint=sky*(.39+.53*edge)+light*((.18+scatter)*edge+lining)+glow;
  tint*=1.-.23*air[3].w;
  sum+=trans*alpha*tint;trans*=1.-alpha;
 }
 return upper*trans+sum;
}
// Periapsis. The sky is in angular coordinates, beyond the last belt
// sector. Intersect the globe and inclined ring plane in planet radii.
vec3 orbitalSky(vec3 space,vec3 ray,vec3 sun){
 vec3 field=ray*vec3(4.,7.,4.);
 float folds=stone(field),veils=stone(field*3.4+folds*1.6);
 float lat=dot(ray,normalize(vec3(.31,1.,-.16)))+.19*(folds-.5)+.067*(veils-.5);
 float lane=exp(-abs(lat)*6.);
 float threads=stone(field*13.+veils*2.5);
 float cloud=lane*(.25+veils*veils*2.2)*(.42+.86*threads);
 vec3 ink=mix(vec3(.045,.178,.34),vec3(.34,.12,.16),smoothstep(.18,.82,folds));
 space+=ink*cloud*(skyEffect.x==3.?.22:1.)*(.96-.8*exp(-abs(lat+.026*(threads-.5))*62.));
 vec3 center=vec3(-.98,.49,3.69);
 vec3 pole=normalize(vec3(.29,.94,-.32));
 float front=dot(center,ray);
 if(front<3.14)return space;
 float b2=dot(center,center)-front*front;
 float edge=sqrt(max(0.,b2))-1.;
 vec3 outline=front*ray-center;
 float key=smoothstep(-.52,.79,dot(outline,sun));
 vec3 air=mix(vec3(.17,.29,.56),vec3(1.,.58,.28),key);
 space+=air*(.045+.32*key)*exp(-abs(edge)*16.);
 float surface=front-sqrt(max(0.,1.-b2));
 if(b2<1.){
  vec3 n=normalize(surface*ray-center);
  float y=dot(n,pole);
  vec3 flow=n*vec3(5.,12.,5.);
  float band=y+.037*(stone(flow+3.)-.5)+.012*(stone(flow*3.5)-.5);
  float vortices=.52+.2*sin(24.*band+sin(8.*band))+.084*sin(143.*band)+.14*sin(53.*band);
  float sunward=dot(n,sun);
  float day=smoothstep(-.12,.75,sunward);
  vec3 ice=mix(vec3(.29,.103,.16),vec3(1.,.71,.44),vortices);
  float shadowDist=-y/dot(sun,pole);
  float ringDist=length(n+sun*shadowDist);
  float shadow=step(0.,shadowDist)*smoothstep(1.13,1.26,ringDist)*(1.-smoothstep(1.51,1.65,ringDist));
  vec3 planet=ice*(.066+.96*day)*(1.-.51*shadow)+vec3(.024,.032,.082);
  planet+=air*pow(max(0.,1.+dot(ray,n)),3.)*(.49+.53*key);
  space=mix(space,planet,smoothstep(0.,.004,-edge));
 }
 space+=air*(.12+.52*key)*exp(-abs(edge)*152.);
 float facing=dot(ray,pole);
 if(facing<-.001){
  float hit=dot(center,pole)/facing;
  vec3 pt=hit*ray-center;
  float radius=length(pt);
  if((b2>=1.||hit<surface)&&radius<1.77&&radius>1.12){
   float shadow=length(pt-sun*min(0.,dot(pt,sun)));
   float dust=smoothstep(1.12,1.31,radius)*(1.-smoothstep(1.55,1.75,radius));
   float gap=smoothstep(.019,.027,abs(radius-1.49));
   float bands=.6+.14*sin(109.*radius)+.09*cos(233.*radius);
   float rim=.48*exp(-abs(radius-1.706)*142.)+.51*exp(-abs(radius-1.533)*110.);
   vec3 ring=mix(vec3(.49,.38,.46),vec3(1.,.79,.59),bands);
   ring*=.17+.83*smoothstep(.95,1.04,shadow);
   space=mix(space,ring,clamp(dust*gap*bands+rim,0.,1.));
  }
 }
 return space;
}
void main(){
 vec3 top=U[3].yzw,hor=U[4].xyz,ground=vec3(U[4].w,U[5].xy),sun=vec3(U[5].zw,U[6].x),light=U[6].yzw;
 vec3 D=normalize(P);
 float d=length(P)/max(U[7].x,.1),r=length(sun-D),vis=exp(-d*d);
 vec3 haze=hor+light*.27*exp(-r*4.);
 if(pass==5){
  // Use the Mk4's UV derivatives to recover its tangent frame. The export
  // provides smooth normals and mirrored UVs but no tangent accessor.
  vec3 n=normalize(softNormal);
  vec3 dx=dFdx(P),dy=dFdy(P);
  vec2 du=dFdx(uv),dv=dFdy(uv);
  vec3 tx=cross(dy,n),ty=cross(n,dx);
  vec3 T=tx*du.x+ty*dv.x,B=tx*du.y+ty*dv.y;
  float scale=inversesqrt(max(1e-14,max(dot(T,T),dot(B,B))));
  vec3 paint=finish.rgb;
  float metal=surface.x,rough=surface.y;
  if(surface.z>.5){
   paint*=texture(alloyMap,uv).rgb;
   vec3 normal=texture(reliefMap,uv).xyz*2.-1.;
   n=normalize(n*normal.z+(T*normal.x+B*normal.y)*scale);
   vec3 wear=texture(wearMap,uv).rgb;
   rough*=wear.g;metal*=wear.b;
  }
  if(dot(n,D)>0.)n=-n;
  vec3 H=normalize(sun-D);
  float nl=max(0.,dot(n,sun)),nv=max(.001,dot(n,-D));
  float nh=max(0.,dot(n,H)),a2=pow(max(.19,rough),4.);
  float denom=nh*nh*(a2-1.)+1.;
  float distribution=a2/(3.14159*denom*denom);
  vec3 f0=mix(vec3(.04),paint,metal);
  vec3 fresnel=f0+(1.-f0)*pow(1.-max(0.,dot(-D,H)),5.);
  float k=(rough+1.)*(rough+1.)*.125;
  float visibility=.25/(mix(nl,1.,k)*mix(nv,1.,k));
  vec3 diffuse=paint*(1.-metal)*(1.-fresnel);
  vec3 lit=light*nl*(diffuse*1.49+distribution*visibility*fresnel);
  float rim=pow(1.-nv,3.);
  lit+=paint*vec3(.024,.036,.059)+(.018+rim*.18)*(f0+.045)*vec3(.51,.72,1.);
  lit+=headlight(n,paint)*.38;
  vec3 hot=emissive;
  for(int i=0;i<7;i++){
   vec4 mark=burns[i];
   float d=length(C-mark.xyz);
   float charred=step(.5,mark.w)*(1.-smoothstep(.11,.32,d));
   lit*=1.-.89*charred;
   hot+=vec3(.9,.18,.024)*charred*max(0.,mark.w-1.);
  }
  if(abs(C.x)>2.23){
   bool outboard=abs(C.x)>3.6;
   float tip=outboard?4.214:3.538;
   float heat=outboard?(C.x<0.?temperature.x:temperature.y):(C.x<0.?temperature.z:temperature.w);
   hot+=vec3(1.,.16+.34*heat,.018)*heat*smoothstep(tip-.42,tip,C.z);
  }
  vec3 color=pow(max(vec3(0.),lit+hot),vec3(.45455));
  frag=vec4(mix(haze,color,vis),1.);
  return;
 }
 // Road cities reserve a fully obscured band before geometry is culled.
 bool skyline=skyEffect.x==5.&&skyEffect.z>0.;
 float mistEnd=skyline?skyEffect.z:270.;
 if(skyEffect.x==5.&&(pass==1||pass==2)){
  if(pass==1&&length(P)>=270.)discard;
  vis*=1.-smoothstep(95.,mistEnd,length(P));
 }
 if(pass==4){
  float age=air[5].y,impact=air[5].z,opacity=air[5].w;
  float angle=atan(uv.y,uv.x+.00001);
  float side=cos(angle-air[7].w);
  float contact=pow(max(0.,side),12.)*impact;
  float u=length(uv)*(1.+.155*contact);
  if(u>=1.)discard;
  vec2 screen=gl_FragCoord.xy/vec2(textureSize(behind,0));
  float edge=smoothstep(.32,1.,u);
  float rim=1.-smoothstep(.008,.044,abs(u-.95));
  float inner=1.-smoothstep(.005,.018,abs(u-.855));
  float wave=sin(u*34.-age*21.)*edge;
  vec2 bend=uv*(edge*.021+.004*wave+.023*contact)*vec2(1./U[7].w,1.);
  vec3 glass=texture(behind,screen-bend*opacity).rgb;
  vec3 film=.57+.43*cos(vec3(1.1,3.5,5.1)+angle*2.+u*5.-age*6.);
  float ripple=exp(-abs(u-fract(age*1.67))*35.)*impact;
  vec2 hex=uv*5.6;
  hex.y+=.38*sin(age*3.);
  vec2 grid=vec2(1.,1.73205);
  vec2 a=mod(hex,grid)-.5*grid,b=mod(hex+.5*grid,grid)-.5*grid;
  vec2 g=abs(dot(a,a)<dot(b,b)?a:b);
  float wall=max(g.x,dot(g,vec2(.5,.866025)));
  float honey=smoothstep(.456,.497,wall)*(.29+.71*edge);
  float seam=abs(sin(angle*6.+sin(19.*u+2.*angle)*.71));
  float crack=(1.-smoothstep(.02,.11,seam))*smoothstep(.25,.71,u)*impact;
  vec3 ice=mix(vec3(.09,.81,1.),film,.49);
  float halo=.85*exp(-abs(u-.947)*16.);
  vec3 color=mix(glass,vec3(.02,.056,.21),.44*edge+.28*halo);
  color+=ice*(halo+.84*inner+.48*honey+.17*edge)+
    vec3(1.,.97,.79)*(1.19*rim+.67*ripple+.83*crack+.83*contact*edge);
  // A dark intervening band keeps the two rims legible over fire,
  // a backlit cloud, or a snowfield at midday.
  float band=1.-smoothstep(.012,.032,abs(u-.9));
  color=mix(color,vec3(.014,.066,.19),band*.78*(1.-.7*crack));
  frag=vec4(mix(glass,color,opacity),1.);
  return;
 }
 if(pass==2){
  float rr=dot(uv,uv);
  if(air[17].x>0.)vis*=1.-smoothstep(122.,218.,length(P.xz));
  frag=vec4(C*vis*max(0.,(1.-rr))*(.14/(.14+rr)),1.);return;
 }
 vec3 col;
 // Distant road surfaces converge on the actual sky along the viewing ray.
 // No stippled coverage or filtering of neighbouring pixels.
 // Fade radially inside the narrowest tile boundary. Use the same
 // sky ray and cloud depth on both sides of the mesh silhouette.
 bool valley=air[17].x>0.&&pass==1;
 float rimFog=valley?smoothstep(122.,218.,length(P.xz)):0.;
 if(valley&&rimFog>=1.)discard;
 vis*=1.-rimFog;
 bool seaMist=skyEffect.x==5.&&pass==1;
 // Distant silhouettes must stop masking the sky as they disappear.
 // Nearby roofs retain full occlusion, including the crescent and halo.
 float skyLight=seaMist?(skyline?smoothstep(mistEnd-64.,mistEnd,length(P)):0.):1.;
 if(pass==0||(seaMist&&length(P)>125.)||rimFog>0.){
  col=mix(D.y>0.?top:ground,haze,exp(-3.2*abs(D.y)));
  float radius=U[7].z;
  if(skyEffect.x==1. && D.y>0. && skyEffect.w<1.){
   float x=atan(D.x,D.z),t=skyEffect.y;
   for(int i=0;i<2;i++){
    float u=x+float(i)*1.35;
    float fold=u*7.+1.35*sin(u*4.+t*.31)+t*.24;
    float y=D.y-.135-.055*sin(fold)-.036*sin(2.3*fold+t*.23)-float(i)*.12;
    float rays=.78+.14*sin(19.*fold+t)+.08*sin(43.*fold);
    vec3 tint=mix(vec3(.025,.72,.44),vec3(.36,.09,.68),smoothstep(0.,.24,y+float(i)*.09));
    col+=(1.-skyEffect.w)*tint*rays*smoothstep(-.045,.018,y)*exp(-max(y,0.)*9.)*smoothstep(0.,.1,D.y);
   }
  }
  float vacuum=skyEffect.w;
  if(vacuum>0.){
   float horizon=D.y+.16;
   vec3 rim=vec3(.26,.52,.95)*exp(-abs(horizon)*14.);
   vec3 stratum=mix(vec3(.19,.32,.51),vec3(.003,.006,.022),smoothstep(-.31,.09,horizon));
   col=mix(col,stratum+rim+vec3(.5,.68,.9)*exp(-abs(horizon)*85.),vacuum);
  }
  if(radius>0.){
   float disc=1.-smoothstep(radius-.0015,radius+.0015,r);
   float halo=.33*exp(-r*6.)+.32*exp(-abs(r-radius)*42.);
   if(vacuum>0.){
    // A small unfiltered photosphere, corona and six diffraction rays.
    vec3 S=D-sun;
    float phi=atan(S.y,S.x*sun.z-S.z*sun.x);
    float rays=pow(abs(cos(phi*3.+.24)),56.)+.27*pow(abs(sin(phi*3.+.24)),76.);
    float corona=exp(-abs(r-radius)*61.)+.53*exp(-r*9.)+.6*rays*exp(-r*7.);
    halo=mix(halo,corona,vacuum);
   }
   col+=light*(disc+halo)*skyLight;
  }
  if(skyLight>0.&&U[7].y>0.){
   vec2 st=vec2(atan(D.x,D.z),asin(clamp(D.y,-1.,1.)))*133.;
   float id=hash(floor(st));
   col+=skyLight*U[7].y*smoothstep(.94,1.,id)*exp(-length(fract(st)-.5)*17.)*vec3(.8,.92,1.);
  }
  if(skyEffect.x==5.){
   float time=skyEffect.y;
   col+=light*(.22*exp(-r*2.9)+.18*exp(-abs(D.y)*8.));
   vec2 uvSky=D.xy/max(.22,D.z);
   if(skyLight>0.&&U[7].y>.5){
    // A pale crescent and an occasional short streak, fixed to the sky.
    vec2 moon=uvSky-vec2(-.38,.225);
    float rim=1.-smoothstep(.041,.043,length(moon));
    col+=skyLight*vec3(.74,.83,1.)*(rim*smoothstep(.036,.039,length(moon-vec2(.015,.008)))+.12*exp(-length(moon)*14.));
    float age=mod(time+18.,31.);
    vec2 trail=uvSky-vec2(.52-age*.67,.34-age*.21);
    float line=abs(trail.y-.3134*trail.x);
    col+=skyLight*vec3(.7,.87,1.)*exp(-line*720.-abs(trail.x)*14.)*smoothstep(-.008,0.,trail.x)*(1.-smoothstep(.62,.98,age))*smoothstep(0.,.12,age);
   }
   if(D.y>.015){
    vec2 p=D.xz/(.08+D.y)*vec2(1.45,3.)+vec2(.023*time,0.);
    float cloud=0.;
    for(int j=0;j<3;j++){
     vec2 u=fract(p),id=floor(p);
     u=u*u*(3.-2.*u);
     cloud+=mix(mix(hash(id),hash(id+vec2(1,0)),u.x),mix(hash(id+vec2(0,1)),hash(id+1.),u.x),u.y)*(.56/exp2(float(j)));
     p=p*2.13+13.;
    }
    float veil=smoothstep(.42,.78,cloud)*smoothstep(.015,.17,D.y);
    col=mix(col,mix(top,hor,.58)+light*(.12+.39*exp(-r*5.)),veil*.66);
   }
  }
  if(skyEffect.x==3.||skyEffect.x==4.)col=orbitalSky(col,D,sun);
  if(skyEffect.x==2.&&skyEffect.w<1.){
   float edge=r-radius;
   vec3 eclipse=mix(vec3(.032,.008,.044),col,smoothstep(-.004,.002,edge));
   eclipse+=vec3(1.,.37,.085)*exp(-abs(edge)*172.);
   col=mix(eclipse,col,smoothstep(.04,.62,skyEffect.w));
  }
  if(rimFog>0.)haze=mix(haze,col,rimFog);
  if(seaMist){
   haze=mix(haze,col,smoothstep(125.,mistEnd,length(P)));
  }
 }
 if(pass!=0){
  vec3 n=normalize(cross(dFdx(P),dFdy(P)));if(dot(n,D)>0.)n=-n;
  if((pass!=3||skyEffect.x==3.)&&dot(softNormal,softNormal)>.01){
   vec3 rounded=normalize(softNormal);
   if(dot(rounded,D)>0.)rounded=-rounded;
   n=normalize(mix(n,rounded,pass==3?.46:(mat.y<0.?.83:.97)));
  }
  if(pass==3){
   // Mineral strata, fractured seams and fine grit locked to the rock.
   float broad=stone(C*1.9),grain=stone(C*12.),dust=stone(C*39.);
   float ridge=abs(stone(C*4.7+broad*.65)-.5);
   float height=.45*broad+.27*ridge+.16*grain+.07*dust;
   vec3 dx=dFdx(P),dy=dFdy(P),tx=cross(dy,n),ty=cross(n,dx);
   float det=dot(dx,tx);
   vec3 grad=dFdx(height)*tx+dFdy(height)*ty;
   n=normalize(n-.046*uv.y*sign(det)*grad/max(abs(det),.000001));
   float lightSide=max(0.,dot(n,sun)),edge=pow(1.-clamp(dot(n,-D),0.,1.),3.);
   vec3 ore=mix(vec3(.30,.32,.39),vec3(.56,.39,.29),mat.x);
   float fracture=smoothstep(.012,.081,ridge);
   float albedo=(.43+.63*broad+.42*grain+.32*dust)*(.58+.42*fracture);
   vec3 bounce=vec3(.20,.21,.29)+.15*max(n.y,0.);
   if(skyEffect.x==3.)bounce=vec3(.025,.03,.054);
   col=ore*albedo*(bounce+lightSide*light*(skyEffect.x==3.?1.26:1.17))*clamp(.47+1.7*uv.x,.5,1.24);
   vec3 oreGlow=mat.y*(1.-fracture)*smoothstep(.61,.82,broad)*vec3(.48,.27,.13);
   if(skyEffect.x==3.){
    // The back of a rock only receives a faint fill. Keep the bright
    // limb on the same side as the stellar disc, even during a bank.
    col+=edge*light*(.013+.19*lightSide)+oreGlow*.36;
    col=mix(col,vec3(.012,.015,.033),.52*smoothstep(138.,815.,length(P)));
   }else col+=edge*vec3(.12,.115,.14)+oreGlow;
   col+=headlight(n,ore*albedo);
   frag=vec4(mix(haze,col,vis),1.);return;
  }
  if(skyEffect.x==4.&&mat.y < -9.5){
   // Rectangular armour at two scales. Project onto the dominant face so
   // panels stay anchored during scrolling and across static mesh batches.
   vec3 Q=P+U[0].xyz;
   vec3 w=Q+vec3(0.,0.,mat.x);
   vec3 an=abs(n);
   vec2 st=an.y>max(an.x,an.z)?w.xz:an.z>an.x?w.xy:w.zy;
   bool arc=mat.y< -10.5&&mat.y> -11.5;
   bool hull=mat.y< -11.5;
   st*=arc?.18:(hull?1.72:1.);
   vec2 cell=st/vec2(9.,5.);
   cell.x+=.5*mod(floor(cell.y),2.);
   vec2 id=floor(cell),ab=fract(cell);
   float tile=hash(id),block=hash(floor(id*.25));
   vec2 diff=min(ab,1.-ab)*vec2(9.,5.);
   float seam=min(diff.x,diff.y);
   float aa=max(.014,length(fwidth(st))*.48);
   float cut=1.-smoothstep(.052-aa,.067+aa,seam);
   float lip=1.-smoothstep(.13-aa,.19+aa,seam);
   vec2 uv=fract(ab*vec2(3.,2.));
   vec2 slot=min(uv,1.-uv)*vec2(3.,2.5);
   float groove=(1.-smoothstep(.02-aa,.044+aa,min(slot.x,slot.y)))*smoothstep(.34,.73,tile);
   float detail=1.-smoothstep(.08,1.8,aa);
   float strip=step(.66,block)*step(an.y,.78)*(1.-smoothstep(.014,.035,abs(ab.y-.78)));
   float win=strip*step(.28,fract(ab.x*7.))*step(.42,hash(id+floor(ab.x*7.)));
   // Raised access covers, groups of radiator fins and worn patches.
   vec2 hatch=abs(ab-.5);
   float plate=1.-smoothstep(.29-aa*.14,.31+aa*.14,max(hatch.x,hatch.y));
   float vent=step(.71,tile)*plate*(.55+.32*sin(65.*ab.x));
   float worn=hash(floor(st*vec2(.52,1.8)));
   float grain=.53+.32*tile+.19*block+detail*(.21*lip-.63*cut-.31*groove-.35*vent+.095*worn);
   vec3 albedo=C*grain;
   float safety=step(.87,block)*step(.84,ab.y)*step(.47,fract(5.*ab.x+2.*ab.y));
   albedo=mix(albedo,vec3(.87,.45,.11),.75*safety*detail);
   float sunward=max(0.,dot(n,sun));
   float spec=pow(max(0.,dot(reflect(D,n),sun)),33.);
   float localZ=mod(w.z,2816.);
   float interior=smoothstep(883.,909.,localZ)*(1.-smoothstep(1700.,1745.,localZ));
   float slotZ=abs(fract((w.z+Q.y*.28-Q.x*.21)/64.)-.5);
   float skylight=1.-smoothstep(.22,.33,slotZ);
   float eclipse=1.-smoothstep(84.,120.,abs(Q.z-(skyEffect.z-1290.)*.68));
   float tunnel=arc||hull?0.:interior*(1.-smoothstep(41.,79.,Q.y));
   float key=mix(1.,.05+.67*skylight*(1.-eclipse),tunnel);
   float shade=.41+.59*smoothstep(-42.,41.,Q.y);
   float rib=1.-smoothstep(3.,12.,abs(mod(w.z-Q.y*.41,64.)-32.));
   if(!arc&&!hull)shade*=1.-.51*rib;
   vec3 ambient=vec3(.21,.294,.43)*(.79+.26*n.y);
   vec3 lit=albedo*(ambient+key*shade*sunward*light*.97);
   lit+=.37*spec*key*light+.09*vec3(.48,.69,1.)*pow(1.-abs(dot(n,D)),3.);
   lit+=win*detail*(tile>.6?vec3(.54,.78,1.):vec3(1.,.62,.27));
   lit+=albedo*tunnel*(.55*skylight*(1.-eclipse)*vec3(.42,.63,.91)+.12);
   float depth=length(P);
   float veil=arc?.09+.21*smoothstep(1900.,5200.,depth):.67*smoothstep(50.,1600.,depth);
   lit=mix(lit+headlight(n,albedo),vec3(.095,.15,.257),veil);
   frag=vec4(lit+.009*(hash(gl_FragCoord.xy)-.5),1.);return;
  }
  // Negative gloss -1 marks eroded valley rock. Reconstruct world
  // coordinates so the grain stays attached during an orbit.
  if(mat.y < -.5 && mat.y > -1.5){
   vec3 q=P+U[0].xyz+vec3(0.,0.,mat.x);
   float broad=stone(q*vec3(.33,.09,.33));
   float layers=stone(q*vec3(.35,1.58,.35)+broad*2.);
   float grain=stone(q*3.7);
   // Bump detail is locked to the cliff, independent of camera speed.
   float relief=.48*broad+.24*layers+.06*grain;
   vec3 dx=dFdx(q),dy=dFdy(q),tx=cross(dy,n),ty=cross(n,dx);
   float det=dot(dx,tx);
   n=normalize(n-.52*sign(det)*(dFdx(relief)*tx+dFdy(relief)*ty)/max(.000001,abs(det)));
   float rim=pow(1.-max(dot(n,-D),0.),3.);
   float ledge=smoothstep(.62,.8,layers+.13*grain);
   vec3 face=C*(.6+.56*broad+.24*grain+.45*ledge);
   face*=.62+.19*n.y+.48*max(dot(n,sun),0.);
   float crack=1.-smoothstep(.006,.064,abs(layers+broad*.17-.52));
   float moss=smoothstep(.48,.76,broad+.32*n.y-.13*grain);
   face=mix(face,face*vec3(.62,1.36,.87),moss*.62)*(1.-.34*crack);
   face+=hor*(.06*layers+.22*rim)+light*.12*ledge*max(n.y+.2,0.);
   vec3 offset=P+U[0].xyz-air[2].xyz;
   face+=air[4].xyz*air[2].w*.64/(1.+.08*dot(offset,offset));
   face+=headlight(n,C);
   if(air[8].w>0.){
    float falloff=1./(1.+.009*dot(offset,offset));
    float diffuse=max(0.,dot(n,normalize(-offset)));
    float shadow=pearlVisibility(P+U[0].xyz);
    vec3 lamp=mix(air[4].xyz,vec3(1.),.24)*air[2].w;
    vec2 surface=P.xz+U[0].xz;
    float well=min(length(surface-air[18].xz),length(surface-air[19].xz));
    float shaft=(1.-smoothstep(0.,11.,well))*max(n.y,0.);
    vec3 local=C*(.17+.12*broad+shaft*.8)+lamp*(C+.18)*falloff*diffuse*shadow*3.15;
    face=mix(face,local,air[8].w);
   }
   frag=vec4(clouds(mix(haze,face,vis),D,length(P),sun,light,hor),1.);return;
  }
  if(mat.y < -7.5){
   // Swards of bent grass in world space. Break the bands into fine
   // stalks nearby and merge them into broad patches at a distance.
   vec3 q=P+U[0].xyz+vec3(0.,0.,mat.x);
   float patchwork=grassNoise(q*.145)+.42*grassNoise(q*vec3(.44,.08,.29));
   float swath=sin(.87*q.z+.56*q.x+3.3*patchwork);
   float blades=grassNoise(q*vec3(5.,.66,2.9)+vec3(.36*swath,0.,0.));
   float t=.14*swath+.9*patchwork+.3*blades;
   vec3 field=C*mix(vec3(.51,.71,.72),vec3(1.39,1.18,.89),smoothstep(.42,1.31,t));
   float edge=1.-smoothstep(.034,.21,abs(patchwork-.68));
   field+=vec3(.087,.062,.026)*edge;
   field=mix(field,vec3(.26,.216,.24)*(.66+.57*blades),.83*smoothstep(.31,.86,1.-abs(n.y)));
   field*=.58+.49*max(0.,dot(n,sun))+.14*n.y+.19*blades;
   vec3 Q=P+U[0].xyz-air[2].xyz;
   field+=air[4].xyz*.52*air[2].w/(1.+.054*dot(Q,Q));
   frag=vec4(clouds(mix(haze,field,vis),D,length(P),sun,light,hor),1.);return;
  }
  if(mat.y < -4.5){
   vec3 Q=P+U[0].xyz;
   vec3 p=Q+vec3(0.,0.,mat.x);
   float time=air[4].w;
   if(mat.y < -5.5 && mat.y > -6.5){
    // Crust rafts drift at different speeds over molten channels.
    vec3 x=p*vec3(.092,.21,.092)+vec3(.043,0.,-.017)*time;
    float warp=stone(x*.59+time*.021);
    x.xz+=.83*vec2(warp,stone(x*.64+12.-time*.036));
    float rock=stone(x)+.29*stone(x*2.78)+.091*stone(x*8.5);
    float vein=abs(rock-.655);
    float edge=1.-smoothstep(.014,.095,vein);
    float hot=(1.-smoothstep(.002,.037,vein))*(.37+.63*warp);
    float clinker=stone(x*14.)+.53*stone(x*27.);
    vec3 lava=mix(vec3(.036,.019,.036),vec3(.205,.044,.039),clinker*.7);
    lava+=vec3(.48,.046,.008)*exp(-vein*9.);
    lava+=edge*vec3(.92,.144,.012)+hot*vec3(1.,.81,.24);
    lava+=.084*hor*clinker;
    frag=vec4(clouds(mix(haze,lava,vis),D,length(P),sun,light,hor),1.);return;
   }
   if(mat.y < -6.5){
    // Streaks follow gravity, with persistent channels at the lip.
    vec3 current=vec3(p.x*1.21,(p.y+time*17.)*.13,p.z*1.36);
    float flow=stone(current)+.39*stone(current*2.8);
    float mist=stone(current*vec3(3.7,1.4,3.7));
    float glint=pow(1.-abs(dot(n,D)),3.);
    vec3 falls=mix(C*.41,hor*.42+vec3(.48,.65,.75),smoothstep(.41,1.19,flow+.13*mist));
    falls*=.67+.31*max(0.,dot(n,sun))+.25*glint;
    falls+=.22*light*smoothstep(.72,.95,mist);
    frag=vec4(clouds(mix(haze,falls,vis),D,length(P),sun,light,hor),1.);return;
   }
   vec3 moving=p*vec3(.067,.1,.19)+vec3(time*.35,0.,-time*.41);
   float wave=stone(moving)+.38*stone(moving*2.9);
   vec2 chop=p.xz*vec2(.41,.72)+vec2(-.87,.53)*time;
   float scales=stone(p*vec3(.64,.2,1.17)+vec3(time*.35,0.,time*.89));
   float ripple=sin(chop.x+2.*wave+scales)+.45*cos(chop.y*2.+wave)+2.4*(scales-.5);
   vec3 N=normalize(vec3(.19*(wave-.66)+.066*ripple,1.,.21*(stone(moving+6.)-.5)+.076*sin(chop.y+ripple)));
   vec2 wake=(Q-air[1].xyz).xz;
   float rWake=length(wake),immersed=1.-smoothstep(3.,11.,abs(Q.y-air[1].y));
   N.xz+=wake/(1.+rWake)*.17*immersed*(1.-smoothstep(3.,15.,rWake))*cos(3.*rWake-time*9.+2.*wave);
   N=normalize(N);
   float fresnel=.07+.88*pow(1.-clamp(abs(dot(N,D)),0.,1.),3.);
   vec3 R=reflect(D,N);
   float shine=pow(max(0.,dot(R,sun)),59.);
   vec3 reflected=mix(hor,top,smoothstep(.03,.71,R.y));
   vec3 water=mix(C*(.21+.41*wave)+vec3(.002,.057,.093),reflected,fresnel);
   water+=light*(shine+.46*pow(max(0.,dot(R,sun)),218.));
   water+=vec3(.14,.36,.41)*smoothstep(.86,1.28,wave+.063*ripple);
   water+=vec3(.27,.46,.49)*smoothstep(.81,.98,scales+.048*ripple);
   vec3 toGem=air[2].xyz-Q,toHead=air[1].xyz-Q;
   float pearlLight=1.;
   if(air[8].w>0.){
    float shadow=pearlVisibility(Q);
    pearlLight=mix(1.,shadow,air[8].w);
    water=mix(water,C*.37+air[4].xyz*(.12+.4*wave)*shadow/(1.+.008*dot(toGem,toGem)),air[8].w);
   }
   water+=pearlLight*air[4].xyz*pow(max(0.,dot(R,normalize(toGem))),168.)*air[2].w;
   water+=air[3].xyz*pow(max(0.,dot(R,normalize(toHead))),47.)*air[1].w;
   // Only the close flight pools use -5.25. The pressure ripples
   // follow the two travellers. Longer foam trails live in world space.
   if(mat.y < -5.1 && mat.y > -5.4){
    float d=length(toHead.xz),g=length(toGem.xz);
    float swell=(1.-smoothstep(2.,8.,abs(toHead.y)))*(1.-smoothstep(4.,14.,d));
    float cut=(1.-smoothstep(1.,4.,abs(toGem.y)))*(1.-smoothstep(0.,6.,g));
    float crest=sin(2.85*d-time*11.+6.3*wave);
    float ring=sin(7.*g-time*15.+1.6*wave);
    water=mix(water,C*(.39+.22*wave),.33);
    water+=vec3(.49,.78,.88)*swell*smoothstep(.62,.98,crest)*(.13+.54*wave);
    water+=air[4].xyz*cut*(.11+.76*smoothstep(.6,1.,ring));
   }

   frag=vec4(clouds(mix(haze,water,vis),D,length(P),sun,light,hor),1.);return;
  }
  if(mat.y < -1.5){
   vec2 q=mat+vec2(0.,3.);
   float r=length(q),z=sqrt(max(0.,1.-r*r));
   float a=atan(q.y,q.x+.00001)+gemTime;
   float swirl=sin(a*2.+z*8.+.65*sin(a*3.-gemTime));
   float vein=exp(-abs(r-.52-.11*swirl)*18.);
   float heart=exp(-dot(q,q)*10.);
   vec3 ink=vec3(.012,.021,.062)+C*.045;
   vec3 pigment=C*C*C;
   vec3 jade=mix(ink,pigment,.2+.37*z+.24*swirl*z-.24*q.y);
   jade+=C*(.32*vein+.55*heart+.53*exp(-abs(r-.85)*17.));
   jade+=vec3(1.,.99,.83)*(.91*heart*heart+.74*smoothstep(.91,.99,r));
   vec2 glint=q-vec2(-.36,.48);
   glint=vec2(glint.x+.68*glint.y,glint.y-.68*glint.x);
   jade+=vec3(.92,1.,1.)*(1.3*exp(-dot(glint*vec2(4.,10.),glint*vec2(4.,10.)))
    +.85*exp(-300.*dot(q-vec2(-.09,.69),q-vec2(-.09,.69))));
   // Preserve a narrow, cool rim against bright cloud banks and ochre grass.
   jade=mix(jade,vec3(.045,.069,.17),air[17].w*.88*smoothstep(.75,.95,r));
   frag=vec4(mix(haze,jade,vis),1.);return;
  }
  float lam=max(0.,dot(n,sun)),rim=pow(1.-max(0.,dot(-D,n)),4.);
  vec3 refl=reflect(D,n);
  vec3 lit=C*(.44+.18*n.y+.07*top+lam*(.32+.54*light));
  bool backlit=seaMist&&mat.y>=4.;
  float gloss=backlit?mat.y-4.:mat.y;
  float spec=pow(max(0.,dot(refl,sun)),38.);
  float emission=mat.x;
  if(skyEffect.x==3.){
   lit=C*(vec3(.047,.058,.089)+lam*light*1.31);
   lit+=gloss*(light*(spec*.94+rim*lam*.32)+rim*vec3(.024,.032,.053));
   // Reduce baked fill on paint without dimming lenses, exhaust or shots.
   emission*=mix(.22,1.,smoothstep(.25,.72,mat.x));
  }else lit+=gloss*(light*spec*.84+rim*(.18+.44*hor)+.17*max(refl.y,0.)*top);
  col=mix(lit,C,min(1.,emission))+C*max(0.,emission-1.)*.5;
  if(skyEffect.x==4.){
   // A moving shadow sweeps over the flight deck and the escort together.
   float bay=skyEffect.z+P.z+U[0].z;
   float inside=smoothstep(882.,914.,bay)*(1.-smoothstep(1700.,1736.,bay));
   float opening=smoothstep(.12,.38,abs(fract(bay/64.)-.5));
   float occult=1.-smoothstep(82.,130.,abs(bay-skyEffect.z-(skyEffect.z-1290.)*.68));
   col*=mix(vec3(1.),vec3(.59,.73,.96)+.19*(1.-opening)*(1.-occult),inside*(1.-min(1.,mat.x)));
  }
  col+=headlight(n,C)*(1.-clamp(mat.x,0.,1.));
  if(air[8].w>0.){
   vec3 L=air[2].xyz-P-U[0].xyz;
   float diffuse=max(0.,dot(n,normalize(L)));
   col=mix(col,col*.43+C*air[4].xyz*air[2].w*diffuse*2.6/(1.+.012*dot(L,L)),air[8].w);
  }
  col=mix(haze,col,vis);
  if(backlit){
   float disc=1.-smoothstep(U[7].z,U[7].z+.012,r);
   col*=1.-disc*smoothstep(.015,.36,vis);
  }
 }
 if(air[0].x>0.){
  col=clouds(col,D,pass==0?(skyEffect.z>0.?395.:200.):length(P),sun,light,hor);
  if(pass==1){
   vec3 Q=P+U[0].xyz,delta=Q-air[2].xyz,nearHead=Q-air[1].xyz;
   col+=vis*(air[4].xyz*air[2].w*.54/(1.+.23*dot(delta,delta))
       +air[3].xyz*air[1].w*.1/(1.+.07*dot(nearHead,nearHead)));
  }
 }
 frag=vec4(col+.006*(hash(gl_FragCoord.xy)-.5),1.);
}
`]]){
  const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
  gl.attachShader(program,shader);gl.deleteShader(shader);
 }
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 const shiftLoc=gl.getUniformLocation(program,'shiftZ'),resident=new Map();
 function releasePart(part){
  gl.deleteBuffer(part.vbo);gl.deleteVertexArray(part.vao);
 }
 function drawStationary(chunks){
  for(const [key,part] of resident)if(!part.active){
   releasePart(part);resident.delete(key);
  }
  for(const part of resident.values())part.active=false;
  for(const item of chunks){
   let part=resident.get(item);
   if(!part){
    part={vao:gl.createVertexArray(),vbo:gl.createBuffer()};
    resident.set(item,part);
    gl.bindVertexArray(part.vao);gl.bindBuffer(gl.ARRAY_BUFFER,part.vbo);
    gl.bufferData(gl.ARRAY_BUFFER,item.mesh,gl.STATIC_DRAW);
    for(let i=0;i<2;i++){
     gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,i*16);
    }
   }else gl.bindVertexArray(part.vao);
   part.active=true;
   gl.uniform1f(shiftLoc,item.shift);
   gl.drawArrays(gl.TRIANGLES,0,item.mesh.length/8);
  }
  gl.uniform1f(shiftLoc,0);
  gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 }
 const airLoc=gl.getUniformLocation(program,'air[0]');
 const vaporLoc=gl.getUniformLocation(program,'vapor'),behindLoc=gl.getUniformLocation(program,'behind');
 // Last twelve vectors belong to Ryū. Clear them when rendering another scene.
 const dry=new Float32Array(80);
 let noiseTex,glassTex,glassW,glassH;
 function setAtmosphere(layers){
  dry.fill(0);
  if(layers)dry.set(layers);
  gl.uniform4fv(airLoc,dry);
  gl.uniform1i(vaporLoc,1);gl.uniform1i(behindLoc,0);
  if(!layers||noiseTex)return;
  const noise=new Uint8Array(32**3);
  let seed=17373;
  for(let i=0;i<noise.length;i++)noise[i]=(seed=Math.imul(1664525,seed)+1013904223|0)>>>24;
  gl.activeTexture(gl.TEXTURE1);
  noiseTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_3D,noiseTex);
  gl.texImage3D(gl.TEXTURE_3D,0,gl.R8,32,32,32,0,gl.RED,gl.UNSIGNED_BYTE,noise);
  gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.activeTexture(gl.TEXTURE0);
 }
 const gemLoc=gl.getUniformLocation(program,'gemTime');
 const lampLoc=gl.getUniformLocation(program,'lamps[0]');
 const countLoc=gl.getUniformLocation(program,'lampCount');
 const effectLoc=gl.getUniformLocation(program,"skyEffect");
 const uniform=gl.getUniformLocation(program,'U[0]'),pass=gl.getUniformLocation(program,'pass');
 // Each flare has one position and tint. Share a triangle so even
 // implementations requiring a per-vertex attribute can instance it.
 const spriteVAO=gl.createVertexArray(),corners=gl.createBuffer(),lights=gl.createBuffer();
 gl.bindVertexArray(spriteVAO);
 gl.bindBuffer(gl.ARRAY_BUFFER,corners);
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 gl.enableVertexAttribArray(3);gl.vertexAttribPointer(3,2,gl.FLOAT,false,0,0);
 gl.bindBuffer(gl.ARRAY_BUFFER,lights);
 for(let i=0;i<2;i++){
  gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,i*16);
  gl.vertexAttribDivisor(i,1);
 }
 gl.bindVertexArray(null);
 const buffer=gl.createBuffer(),vectors=new Float32Array(32);
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 for(let i=0;i<2;i++){
  gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,i*16);
 }
 gl.blendFunc(gl.ONE,gl.ONE);
 let model,loading;
 function requestMk4(){
  loading=new AbortController();
  const {signal}=loading;
  readMk4(signal).then(asset=>{
   try{
    if(!signal.aborted&&!gl.isContextLost())model=uploadMk4(gl,program,asset);
   }finally{
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    for(const map of asset.maps)map.close();
   }
  }).catch(error=>{if(!signal.aborted)console.warn('Periapsis: procedural fallback',error)});
 }
 return {
  get mk4Ready(){return !!model},
  get modelHull(){return model?.hull},
  dispose(){
   loading?.abort();model?.dispose();
   for(const lod of lods)if(lod){
    gl.deleteVertexArray(lod.vao);
    for(const b of [lod.vertices,lod.indices,lod.instances])gl.deleteBuffer(b);
   }
   for(const part of resident.values())releasePart(part);
   resident.clear();
   gl.deleteVertexArray(spriteVAO);gl.deleteBuffer(corners);gl.deleteBuffer(lights);
   if(noiseTex)gl.deleteTexture(noiseTex);
   if(glassTex)gl.deleteTexture(glassTex);
   gl.deleteBuffer(buffer);gl.deleteProgram(program);gl.getExtension('WEBGL_lose_context')?.loseContext()},
  render({mk4,params,mesh,flares,rocks,lamps,lampCount,skyEffect,gemTime,air,chunks}){
   gl.viewport(0,0,canvas.width,canvas.height);gl.useProgram(program);
   setAtmosphere(air);
   gl.uniform1i(countLoc,lampCount);
   if(lampCount)gl.uniform4fv(lampLoc,lamps,0,lampCount*8);
   gl.uniform1f(gemLoc,gemTime);
   gl.uniform4fv(effectLoc,skyEffect);
   vectors.set(params);vectors[31]=canvas.width/canvas.height;gl.uniform4fv(uniform,vectors);
   gl.disable(gl.BLEND);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STREAM_DRAW);
   // The sky triangle is already on the far plane. In Ryū the opaque
   // valley can reject hidden fragments before the volumetric cloud pass.
   const skyLast=air?.[68]===1;
   if(!skyLast){
    gl.disable(gl.DEPTH_TEST);gl.uniform1i(pass,0);gl.drawArrays(gl.TRIANGLES,0,3);
   }
   gl.enable(gl.DEPTH_TEST);gl.uniform1i(pass,1);gl.drawArrays(gl.TRIANGLES,0,mesh.length/8);
   if(chunks.length||resident.size)drawStationary(chunks);
   if(skyLast){gl.uniform1i(pass,0);gl.drawArrays(gl.TRIANGLES,0,3)}
   for(let i=0;i<rocks.length;i++){
    const batch=rocks[i];if(!batch.length)continue;
    const lod=lods[i]??=rockMesh(i);
    gl.bindVertexArray(lod.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,lod.instances);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(batch),gl.STREAM_DRAW);
    gl.uniform1i(pass,3);
    gl.drawElementsInstanced(gl.TRIANGLES,lod.count,gl.UNSIGNED_SHORT,0,batch.length/8);
    gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
   }
   if(mk4){
    if(!loading)requestMk4();
    if(model){
     gl.uniform1i(pass,5);model.draw(mk4);
     gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    }
   }
   if(flares.length){
    gl.enable(gl.BLEND);gl.depthMask(false);gl.uniform1i(pass,2);
    gl.bindVertexArray(spriteVAO);gl.bindBuffer(gl.ARRAY_BUFFER,lights);
    gl.bufferData(gl.ARRAY_BUFFER,flares,gl.STREAM_DRAW);
    gl.drawArraysInstanced(gl.TRIANGLES,0,3,flares.length/8);
    gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
   }
   if(air&&air[20]>.01){
    gl.disable(gl.BLEND);gl.depthMask(false);
    glassTex??=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,glassTex);
    if(glassW!==canvas.width||glassH!==canvas.height){
     glassW=canvas.width;glassH=canvas.height;
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,glassW,glassH,0,gl.RGB,gl.UNSIGNED_BYTE,null);
    }
    gl.copyTexSubImage2D(gl.TEXTURE_2D,0,0,0,0,0,glassW,glassH);
    gl.uniform1i(pass,4);gl.drawArrays(gl.TRIANGLES,0,3);
   }
  }
 };
}
const sat=x=>Math.max(0,Math.min(1,x||0));
function draw(p,a,s,scene,scale,steadyFlight=false){
 if(!s.flight){
  const canvas=document.createElement('canvas');
  const engine=create(canvas);
  const flight=s.flight={canvas,engine,build:makeWorld(scene),mem:{},t:0,T:0,levels:[0,0,0],energy:0,wide:0,hit:0,phase:0,quality:1,avg:1/60,window:0};
  const reset=e=>e.preventDefault(),restore=()=>{flight.engine=create(canvas)};
  canvas.addEventListener('webglcontextlost',reset);canvas.addEventListener('webglcontextrestored',restore);
  s.dispose=()=>{canvas.removeEventListener('webglcontextlost',reset);canvas.removeEventListener('webglcontextrestored',restore);flight.engine.dispose();canvas.remove();s.flight=null};
 }
 const f=s.flight,variant=a.presetParams?.model??0;
 // Keep trajectories and flight history across palette and camera changes.
 const reduced=!!(a.reducedMotion||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches||document.getElementById('reduce-stage-motion')?.checked);
 // Periapsis uses the transport clock without the shared rhythm multiplier.
 const time=steadyFlight?(a.steadyTime??a.time):a.time;
 const dt=Math.max(0,Math.min(steadyFlight?.1:.08,time-(f.previous??time)));
 f.previous=time;
 const wall=Math.min(.08,Math.max(0,a.analysisDt??a.dt??dt));
 if(wall>0&&dt>0){
  f.avg+=(wall-f.avg)*.04; f.window+=wall;
  if(f.window>2){
   f.quality=Math.min(1,Math.max(.54,f.quality+(f.avg>.025?-.12:f.avg<.018?.06:0)));
   f.window=0;
  }
 }
 const raw=[sat(1.27*a.bass),sat(1.93*a.mid),sat(2.67*a.treble)];
 const onset=Math.max(a.rhythm?.onset||0,...raw.map((x,i)=>(x-f.levels[i])*(3+i)));
 f.levels.forEach((v,i)=>f.levels[i]+=(raw[i]-v)*(1-Math.exp(-wall/(raw[i]>v?.04:.18))));
 const [bass,mid,hi]=f.levels;
 f.hit=Math.max(f.hit*Math.exp(-wall*10),sat(onset));
 f.energy+=((.47*bass+.34*mid+.19*hi)-f.energy)*(1-Math.exp(-wall*3));
 f.wide+=(sat(a.stereo?.width)-f.wide)*(1-Math.exp(-wall*6));
 f.phase=a.rhythm?.phaseConfidence>.42?a.rhythm.beatPhase:(f.phase+dt*.95)%1;
 f.t+=dt;f.T+=dt*(steadyFlight?1:.75+.5*f.energy);
 const ratio=Math.min(scale||1,f.quality,Math.sqrt(3200000/Math.max(1,p.width*p.height)));
 const w=Math.max(1,Math.round(p.width*ratio)),h=Math.max(1,Math.round(p.height*ratio));
 if(f.canvas.width!==w)f.canvas.width=w;
 if(f.canvas.height!==h)f.canvas.height=h;
 const packet=f.build({rhythm:a.rhythm,mk4Ready:f.engine.mk4Ready,modelHull:f.engine.modelHull,t:f.t,dt,T:f.T,bass,mid,hi,hit:f.hit,energy:f.energy,wide:f.wide,phase:f.phase,reduced,variant,mem:f.mem});
 f.engine.render(packet);
 if(a.directWebGL&&a.presentWebGL)a.presentWebGL(f.canvas);
 else p.drawingContext.drawImage(f.canvas,0,0,p.width,p.height);
}

return {draw};
})();
