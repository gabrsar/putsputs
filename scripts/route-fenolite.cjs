#!/usr/bin/env node
// Offline, single-sided through-hole layout. All coordinates and widths are mm.
// node scripts/route-fenolite.cjs < board.json > routes.json
// node scripts/route-fenolite.cjs --write  (regenerate fenolite-circuit.js in place)
// Input {width,height,holes:[[x,y]],pads:[{x,y,net}],keepouts:[[x1,y1,x2,y2]]}.
// The origin is the board centre. Keepouts describe parts on the jumper side.
// Output {traces,jumpers,bus}. Jumper endpoints are new pads. The two LED
// supply buses connect existing resistor leads directly. Diagnostics go to stderr.
'use strict';
const fs=require('node:fs');
const update=process.argv[2]==='--write';
if(process.argv.length!==(update?3:2))throw Error('Usage: node scripts/route-fenolite.cjs [--write]');
const file=require('node:path').join(__dirname,'..','fenolite-circuit.js');
const start='/*ROUTES*/',end='/*END*/';
const source=update?fs.readFileSync(file,'utf8'):null;
function currentBoard(){
 if(source.split(start).length!==2||source.split(end).length!==2||source.indexOf(start)>source.indexOf(end)){
  throw Error('Expected a single pair of routing markers in '+file);
 }
 require(file);
 const {width,height,holes,pads,keepouts,jumpers,buses}=globalThis.FenoliteCircuit;
 const generated=new Set(jumpers.flatMap(({a,b})=>[a,b]));
 if(!Array.isArray(keepouts)||!Array.isArray(buses)||!Array.from(generated).every(p=>pads.includes(p))){
  throw Error('Missing part outlines, bus or jumper pads');
 }
 return {width,height,holes,pads:pads.filter(p=>!generated.has(p)),keepouts,buses};
}
function writeRoutes(traces,jumpers){
 const lines=list=>list.map(o=>'  '+JSON.stringify(o)).join(',\n');
 const block=['{',' traces:[',lines(traces),' ],',' jumpers:[',lines(jumpers),' ]',' }']
  .join('\n').replaceAll('\n',source.includes('\r\n')?'\r\n':'\n');
 const next=source.slice(0,source.indexOf(start)+start.length)+block+source.slice(source.indexOf(end));
 if(fs.readFileSync(file,'utf8')!==source)throw Error('Board changed during routing. Run again.');
 if(next===source)return;
 const temp=file+'.'+process.pid+'.tmp';
 fs.writeFileSync(temp,next,{flag:'wx'});
 try{fs.renameSync(temp,file)}
 catch(error){fs.unlinkSync(temp);throw error}
}
const {width,height,holes=[],pads,keepouts=[],buses}=update?currentBoard():JSON.parse(fs.readFileSync(0,'utf8'));

if(!(width>0&&height>0&&Array.isArray(pads)))throw Error('Invalid board');
const pitch=1.27/4,padRadius=.88,clearance=.32,traceRadius=.25,screwRadius=3.85;
const edge=.5,wireRadius=.28;
const nx=Math.ceil(width/2/pitch)+1,ny=Math.ceil(height/2/pitch)+1;
const stride=2*nx+1,size=stride*(2*ny+1);
const X=i=>i%stride-nx,Y=i=>Math.floor(i/stride)-ny;
const cell=(x,y)=>(y+ny)*stride+x+nx;
const snap=({x,y})=>cell(Math.round(x/pitch),Math.round(y/pitch));
const mm=n=>Math.round(n*pitch*10000)/10000;
const point=i=>[mm(X(i)),mm(Y(i))];
const directions=[1,stride+1,stride,stride-1,-1,-stride-1,-stride,1-stride];
const supply=net=>/^(GND|VCC|[+-]\d+V)$/.test(net);
const ids=new Map();
for(const {x,y,net} of pads){
 if(!Number.isFinite(x)||!Number.isFinite(y)||net==null||
    Math.abs(x)+padRadius+edge>width/2||Math.abs(y)+padRadius+edge>height/2){
  throw Error('Invalid pad '+JSON.stringify({x,y,net}));
 }
 if(!ids.has(net))ids.set(net,ids.size+1);
}

// Kruskal's tree gives short, local connections first. In each pass we may
// connect anywhere along the two existing copper trees, including mid-trace.
function forest(n=pads.length){
 const parent=Array.from({length:n},(_,i)=>i);
 const root=i=>parent[i]===i?i:parent[i]=root(parent[i]);
 return {root,join:(a,b)=>parent[root(b)]=root(a)};
}
const jobs=[];
for(let i=0;i<pads.length;i++)for(let j=0;j<i;j++){
 const a=pads[i],b=pads[j];
 if(a.net===b.net)jobs.push({i,j,net:a.net,d:Math.hypot(a.x-b.x,a.y-b.y)});
}
// Populate each bare +9 V bus before selecting the spanning tree. The ends
// are the outer leads of a 12-resistor row with 7.62 mm pitch.
const bus=[];
const rows=buses??[-20.32,20.32].map(y=>
 pads.filter(p=>p.net==='+9V'&&Math.abs(p.y-y)<1e-6).sort((a,b)=>a.x-b.x)
).filter(pins=>pins.length===12&&pins.every((p,k)=>Math.abs(p.x-(k-5.5)*7.62)<1e-6));
for(const pins of rows){
 const a=pins[0],b=pins.at(-1);
 if(pins.length<2||pins.some(p=>!pads.includes(p)||p.net!==a.net||p.y!==a.y||p.x<a.x||p.x>b.x)){
  throw Error('Expected an ordered row of supply pads');
 }
 bus.push({net:a.net,a,b});
 for(const job of jobs)if(pins.includes(pads[job.i])&&pins.includes(pads[job.j]))job.bus=true;
}
const sets=forest();
const edges=jobs.sort((a,b)=>(b.bus||0)-(a.bus||0)||a.d-b.d).filter(({i,j})=>{
 if(sets.root(i)===sets.root(j))return false;
 sets.join(i,j);
 return true;
});

// A mask cell can be free (0), reserved by a single net or fully blocked (-1).
// Stamp discs around the sampled paths, allowing for the worst distance from
// the midpoint of a 45 degree step to either sample.
const inflated=r=>Math.hypot(r,pitch/Math.SQRT2);
function stamp(mask,x,y,r,id=-1){
 const left=Math.max(-nx,Math.ceil((x-r)/pitch)),right=Math.min(nx,Math.floor((x+r)/pitch));
 const bottom=Math.max(-ny,Math.ceil((y-r)/pitch)),top=Math.min(ny,Math.floor((y+r)/pitch));
 for(let b=bottom;b<=top;b++)for(let a=left;a<=right;a++){
  if((a*pitch-x)**2+(b*pitch-y)**2>=r*r)continue;
  const i=cell(a,b);
  mask[i]=mask[i]&&mask[i]!==id?-1:id;
 }
}
function board(){
 const copper=new Int32Array(size),landing=new Int32Array(size),top=new Int32Array(size);
 for(let i=0;i<size;i++){
  const margin=Math.min(width/2-Math.abs(X(i)*pitch),height/2-Math.abs(Y(i)*pitch))-edge;
  if(margin<traceRadius)copper[i]=-1;
  if(margin<padRadius)landing[i]=-1;
  if(margin<wireRadius)top[i]=-1;
 }
 for(const [x,y] of holes){
  stamp(copper,x,y,inflated(screwRadius+traceRadius));
  stamp(landing,x,y,screwRadius+padRadius);
  stamp(top,x,y,inflated(screwRadius+wireRadius));
 }
 for(const [x,y,u,v] of keepouts){
  const margin=wireRadius+clearance;
  for(let j=Math.max(-ny,Math.ceil((y-margin)/pitch));j<=Math.min(ny,Math.floor((v+margin)/pitch));j++){
   top.fill(-1,cell(Math.max(-nx,Math.ceil((x-margin)/pitch)),j),cell(Math.min(nx,Math.floor((u+margin)/pitch)),j)+1);
  }
 }
 function pad({x,y,net}){
  stamp(copper,x,y,inflated(padRadius+traceRadius+clearance),ids.get(net));
  stamp(landing,x,y,2*padRadius+clearance);
  stamp(top,x,y,inflated(padRadius+wireRadius+clearance));
 }
 for(const p of pads)pad(p);
 return {copper,top,landing};
}
// Two counters measure how many routed objects would conflict with a trace
// or a landing. A reference count lets us withdraw one net at a time.
const occupancy=new Int32Array(size),nearby=new Int32Array(size),heat=new Float64Array(size);
const layout=board();
// DIP pins are too close for tracks in the gaps. Prefer escaping outwards
// so the inner channel is available to nets that genuinely need it.
for(const [a,b,c,d] of keepouts)if(c-a>18){
 for(let i=0;i<size;i++){
  const x=X(i)*pitch,y=Y(i)*pitch;
  if(x>a&&x<c&&y>b+1&&y<d-1)heat[i]=50;
 }
}

function offsets(r){
 const out=[],n=Math.ceil(r/pitch);
 for(let y=-n;y<=n;y++)for(let x=-n;x<=n;x++)if(Math.hypot(x,y)*pitch<r)out.push(x+y*stride);
 return out;
}
const spacing=offsets(inflated(2*traceRadius+clearance));
const approach=offsets(inflated(traceRadius+padRadius+clearance));
const via=offsets(clearance+2*padRadius);
const over=offsets(inflated(wireRadius+padRadius+clearance));
const cross=offsets(inflated(2*wireRadius+clearance));
function mark(mask,i,stencil,sign){
 for(const d of stencil)mask[i+d]+=sign;
}
function wire(a,b,sign){
 for(const i of [a,b]){
  mark(layout.top,i,over,-sign);
  mark(layout.landing,i,via,-sign);
 }
 const step=X(a)===X(b)?stride:1;
 for(let i=Math.min(a,b);i<=Math.max(a,b);i+=step){
  mark(layout.top,i,cross,-sign);
  mark(layout.landing,i,over,-sign);
 }
}
function reserve({paths,jumps},sign,includeWires=true){
 for(const path of paths)for(const i of path){
  mark(occupancy,i,spacing,sign);
  mark(nearby,i,approach,sign);
 }
 for(const pair of jumps)for(const i of pair){
  mark(occupancy,i,approach,sign);
  mark(nearby,i,via,sign);
 }
 if(includeWires)for(const [a,b] of jumps)wire(a,b,sign);
}
for(const {a,b} of bus)wire(snap(a),snap(b),1);
let penalty=50;
// Indexed min-heap, reused by all searches. Only touched cells need resetting.
const heap=new Int32Array(size+1),position=new Int32Array(size),f=new Float64Array(size);
const cost=new Float64Array(size),prev=new Int32Array(size),move=new Int8Array(size);
const lastJump=new Int32Array(size),target=new Uint8Array(size),touched=[];
let count=0;
function put(i){
 let k=position[i];
 if(!k){k=++count;touched.push(i)}
 while(k>1&&f[i]<f[heap[k>>1]]){
  heap[k]=heap[k>>1];position[heap[k]]=k;k>>=1;
 }
 heap[k]=i;position[i]=k;
}
function pop(){
 const first=heap[1],last=heap[count--];
 let k=1;
 while(2*k<=count){
  let child=2*k;
  if(child<count&&f[heap[child+1]]<f[heap[child]])child++;
  if(f[last]<=f[heap[child]])break;
  heap[k]=heap[child];position[heap[k]]=k;k=child;
 }
 heap[k]=last;position[last]=k;position[first]=-1;
 return first;
}
// Multi-source A* on eight compass directions, with an octile-distance
// heuristic to the other tree. A jump is a single straight edge on top.
function search({copper,top,landing},id,from,to,allowJump,limit){
 for(const i of touched)position[i]=0;
 count=touched.length=0;
 let left=nx,right=-nx,bottom=ny,high=-ny;
 for(const i of to){
  left=Math.min(left,X(i));right=Math.max(right,X(i));
  bottom=Math.min(bottom,Y(i));high=Math.max(high,Y(i));
  target[i]=1;
 }
 function visit(i,p,dir,g){
  if(!Number.isFinite(g)||position[i]<0||position[i]&&cost[i]<=g)return;
  const x=X(i),y=Y(i);
  const dx=Math.max(0,x-right,left-x),dy=Math.max(0,y-high,bottom-y);
  const h=10*Math.max(dx,dy)+4*Math.min(dx,dy);
  if(g+h>limit)return;
  lastJump[i]=p<0?-1:dir<0?i:lastJump[p];prev[i]=p;move[i]=dir;cost[i]=g;f[i]=g+1.12*h;
  put(i);
 }
 for(const i of from)visit(i,-1,-1,0);
 let path;
 while(count){
  const i=pop();
  if(target[i]){
   path=[];
   for(let j=i;j>=0;j=prev[j])path.push(j);
   break;
  }
  for(let d=0;d<8;d++){
   const j=i+directions[d];
   if(copper[j]&&copper[j]!==id||position[j]<0)continue;
   const turn=move[i]<0?0:Math.abs(d-move[i]);
   const bend=!turn?0:turn===1||turn===7?30:65;
   visit(j,i,d,cost[i]+(d%2?14:10)+bend+heat[j]+(occupancy[j]?penalty:0));
  }
  if(!allowJump||top[i]||landing[i])continue;
  const prevJump=lastJump[i];
  if(prevJump>=0&&Math.hypot(X(i)-X(prevJump),Y(i)-Y(prevJump))*pitch<2*padRadius+clearance)continue;
  // Only bridge actual barriers. Leave room for bends at both ends.
  for(let d=0;d<8;d+=2){
   let barrier=false;
   for(let j=i,n=1;n<=144;n++){
    j+=directions[d];
    if(top[j])break;
    if(occupancy[j]||heat[j]||copper[j]&&copper[j]!==id)barrier=true;
    if(!barrier||n<11||landing[j])continue;
    visit(j,i,-1,cost[i]+(penalty===Infinity?1650:650)+12*n+heat[j]+(nearby[i]?penalty*9:0)+(nearby[j]?penalty*9:0));
   }
  }
 }
 for(const i of to)target[i]=0;
 return path;
}

function route(group){
 const {net,links}=group,id=ids.get(net),paths=[],jumps=[];
 const {join,root}=forest(),trees=[];
 for(const {i,j} of links){
  trees[i]=[snap(pads[i])];trees[j]=[snap(pads[j])];
 }
 for(const job of links){
  let a=root(job.i),b=root(job.j);
  if(a===b)continue;
  if(trees[a].length<trees[b].length)[a,b]=[b,a];
  if(!job.bus){
   const find=(jump,limit)=>search(layout,id,trees[a],trees[b],jump,limit);
   const path=find(false,(job.d+15)*10/pitch)||find(true,Infinity);
   if(!path){
    for(const [x,y] of jumps)wire(x,y,-1);
    return false;
   }
   for(let k=1;k<path.length;k++){
    if(!directions.includes(path[k]-path[k-1])){
     jumps.push([path[k-1],path[k]]);
     wire(path[k-1],path[k],1);
    }
   }
   paths.push(path);trees[a].push(...path.slice(1,-1));
  }
  trees[a].push(...trees[b]);
  join(a,b);
 }
 const result={paths,jumps};
 reserve(result,1,false);
 group.result=result;return true;
}
const groups=[];
for(const net of ids.keys()){
 const links=edges.filter(e=>e.net===net);
 if(links.length)groups.push({net,links});
}
groups.sort((a,b)=>a.links[0].d-b.links[0].d);
// Negotiate copper space. Each pass increases the cost of crossing another
// net, and remembers congested locations even after the blocker has moved.
// Only the trees with conflicts need to be built again.
let active=groups.slice();
for(let pass=0;pass<160;pass++){
 for(const group of active){
  if(group.result)reserve(group.result,-1);
  if(!route(group))throw Error('Unreachable '+group.net);
 }
 active=[];
 for(const group of groups){
  const {paths,jumps}=group.result;
  reserve(group.result,-1,false);
  let bad=0;
  for(const path of paths)for(const i of path)if(occupancy[i]){
   bad++;
   for(const d of spacing)heat[i+d]+=10;
  }
  for(const pair of jumps)for(const i of pair)if(nearby[i]){
   heat[i]+=80;bad++;
  }
  reserve(group.result,1,false);
  if(bad)active.push(group);
 }
 if(!active.length)break;
 penalty=Math.min(penalty+28,700);
 active.reverse();
}

if(active.length)throw Error('Unresolved '+active.map(g=>g.net).join(', '));
// Re-route each tree against the finished board without historical costs.
// Keep a change only if it reduces the number of jumpers or the path cost.
function quality({paths,jumps}){
 let cost=0;
 for(const path of paths){
  let prev;
  for(let j=1;j<path.length;j++){
   const d=path[j]-path[j-1];
   if(prev&&d!==prev)cost+=32;
   cost+=Math.hypot(X(path[j])-X(path[j-1]),Y(path[j])-Y(path[j-1]))*10;
   prev=d;
  }
 }
 return cost+1800*jumps.length;
}
heat.fill(0);
penalty=Infinity;
for(let pass=0;pass<5;pass++){
 let changes=0;
 for(const group of groups){
  const old=group.result;
  reserve(old,-1);
  if(route(group)){
   if(quality(group.result)<quality(old)){
    changes++;continue;
   }
   reserve(group.result,-1);
  }
  group.result=old;
  reserve(old,1);
 }
 if(!changes)break;
}

// Collapse runs of identical steps. The raster endpoints lie inside the
// original pads, including LED locations which are slightly off-grid.
const traces=[],jumpers=[];
for(const {net,result:{paths,jumps}} of groups){
 for(const path of paths){
  let points=[],dir=0;
  for(let k=0;k<path.length;k++){
   const i=path[k],delta=i-path[k-1];
   if(k&&!directions.includes(delta)){
    if(points.length>1)traces.push({net,width:2*traceRadius,points});
    points=[];
   }else if(k&&delta===dir)points.pop();
   points.push(point(i));dir=delta;
  }
  if(points.length>1)traces.push({net,width:2*traceRadius,points});
 }
 for(const [i,j] of jumps){
  const make=i=>({x:mm(X(i)),y:mm(Y(i)),net});
  jumpers.push({net,a:make(i),b:make(j)});
 }
}
// Continuous geometry check on the actual output, independent of the raster.
// It also tells us where the supply rails can be widened without moving them.
function distance([x,y],[a,b],[c,d]){
 const u=c-a,v=d-b;
 const t=Math.min(1,Math.max(0,((x-a)*u+(y-b)*v)/(u*u+v*v||1)));
 return Math.hypot(x-a-u*t,y-b-v*t);
}
function apart([a,b],[c,d]){
 const side=([x,y],[u,v],[p,q])=>(u-x)*(q-y)-(v-y)*(p-x);
 if(side(a,b,c)*side(a,b,d)<0&&side(c,d,a)*side(c,d,b)<0)return 0;
 return Math.min(distance(a,c,d),distance(b,c,d),distance(c,a,b),distance(d,a,b));
}
function validate(traces,jumpers){
 const xy=({x,y})=>[x,y];
 const allPads=pads.concat(jumpers.flatMap(j=>[j.a,j.b]));
 const shapes=allPads.map(p=>({net:p.net,line:[xy(p),xy(p)],r:padRadius}));
 for(const t of traces)for(let k=1;k<t.points.length;k++){
  shapes.push({net:t.net,line:[t.points[k-1],t.points[k]],r:t.width/2,trace:t});
 }
 const {root,join}=forest(shapes.length);
 const maxWidth=new Map(traces.filter(t=>supply(t.net)).map(t=>[t,1]));
 function allow(t,r){
  if(maxWidth.has(t))maxWidth.set(t,Math.min(maxWidth.get(t),2*r));
 }
 function check(gap,msg){
  if(gap< -1e-7)throw Error(msg+' ('+gap.toFixed(4)+' mm)');
 }
 for(const [i,a] of shapes.entries()){
  let limit=Infinity;
  for(const [x,y] of a.line)limit=Math.min(limit,width/2-Math.abs(x)-edge,height/2-Math.abs(y)-edge);
  for(const h of holes)limit=Math.min(limit,distance(h,...a.line)-screwRadius);
  check(limit-a.r,'Board or screw clearance '+a.net+' '+a.line);
  allow(a.trace,limit);
  for(let j=0;j<i;j++){
   const b=shapes[j],d=apart(a.line,b.line);
   if(a.net===b.net){
    if(d<=a.r+b.r+1e-7)join(i,j);
    continue;
   }
   if(d<a.r+b.r+clearance)check(d-a.r-b.r-clearance,'Copper clearance '+a.net+' '+a.line+' / '+b.net+' '+b.line);
   const shared=maxWidth.has(a.trace)&&maxWidth.has(b.trace);
   allow(a.trace,shared?(d-clearance)/2:d-clearance-b.r);
   allow(b.trace,shared?(d-clearance)/2:d-clearance-a.r);
  }
 }
 for(const [t,w] of maxWidth)t.width=Math.floor(w*20+1e-6)/20;
 const wires=[];
 for(const {net,a,b} of bus){
  const line=[xy(a),xy(b)];
  for(const [i,p] of allPads.entries()){
   const d=distance(xy(p),...line);
   if(i<pads.length&&p.net===net&&d<1e-7)join(i,pads.indexOf(a));
   else check(d-padRadius-wireRadius-clearance,'Bus near pad '+p.net+' '+xy(p));
  }
  for(const h of holes)check(distance(h,...line)-wireRadius-screwRadius,'Bus over screw '+net);
  wires.push(line);
 }
 for(const [k,{a,b,net}] of jumpers.entries()){
  const i=pads.length+2*k,line=[xy(a),xy(b)];
  join(i,i+1);
  for(const [x,y,u,v] of keepouts){
   const dx=Math.max(0,x-Math.max(a.x,b.x),Math.min(a.x,b.x)-u);
   const dy=Math.max(0,y-Math.max(a.y,b.y),Math.min(a.y,b.y)-v);
   check(Math.hypot(dx,dy)-wireRadius-clearance,'Jumper over component '+net+' '+line);
  }
  for(const h of holes)check(distance(h,...line)-wireRadius-screwRadius,'Jumper over screw '+net);
  for(const w of wires)check(apart(line,w)-2*wireRadius-clearance,'Crossing jumpers '+net);
  for(const [j,p] of allPads.entries())if(j!==i&&j!==i+1){
   const gap=Math.min(distance(xy(p),...line)-wireRadius,Math.hypot(p.x-a.x,p.y-a.y)-padRadius,
    Math.hypot(p.x-b.x,p.y-b.y)-padRadius);
   check(gap-padRadius-clearance,'Jumper near pad '+net+' '+line+' / '+p.net+' '+xy(p));
  }
  wires.push(line);
 }
 const islands=new Map();
 for(const [i,{net}] of shapes.entries()){
  if(!islands.has(net))islands.set(net,new Set());
  islands.get(net).add(root(i));
 }
 return new Set([...islands].filter(([,s])=>s.size>1).map(([net])=>net));
}

const open=validate(traces,jumpers);
if(open.size){
 console.error('Disconnected nets',...open);
 process.exitCode=1;
}
console.error(pads.length,'pads,',traces.length,'traces,',jumpers.length,'jumpers,',open.size,'open');
if(update){
 if(!open.size)writeRoutes(traces,jumpers);
}else process.stdout.write(JSON.stringify({traces,jumpers,bus})+'\n');
