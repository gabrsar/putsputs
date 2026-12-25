// Rabiscos. A figure is a collection of inkable regions with a common
// placement and pigment. Contours use paper coordinates, positive Y down.
const inkSketchThemes={
  village:['house','tree','tower','pine','cloud','sun','boat','rainbow'],
  farm:['pig','cow','horse','dog','cat','bird'],
  outing:['plane','car','person','soccer','basketball','sneaker','planet'],
  party:['cake','chocolate','iceCream','smile'],
  herbarium:['flower','leaf','mushroom','tree','cactus','butterfly','snail'],
  workshop:['cup','vase','bottle','sphere','kite','umbrella','boat','key'],
  creatures:['cat','bird','fish','eye','snail','butterfly'],
  type:['capital','number','lower','number','capital','symbol'],
  solids:['cube','prism','pyramid','crystal','octahedron','cylinder','cone'],
  landscape:['mountains','bridge','church','castle','wave','tree','boat'],
  studio:['guitar','chair','face','hand','monster','ribbon'],
  cutouts:['star','cross','moon','splash','spiral','frame','petals','steps','drop','nested','polygon']
};

// The draft and the finish share one author, except on occasional exchanged
// drawings. Tempo still comes from the seven independent musical registers.
function inkArtist(random,skill=random(),finish){
  if(finish==null){
    const exchange=random()<.065;
    if(exchange)skill=skill<.5?.06:.95;
    finish=exchange?1-skill:skill;
  }
  return {skill,finish,exchange:skill!==finish,lean:(random()-.5)*(.28-.24*skill),
    angle:(random()-.5)*2.2,phase:random()*Math.PI*2,hue:(random()-.5)*(42-32*finish),
    medium:random(),pressure:.82+.35*random(),roughness:(1-skill)**1.4};
}

// A second, independent draw models how well this particular attempt went.
// Changing the mistake or retracing it must not reroll the pose, view or palette.
function inkExecution(artist){
  let state=(Math.floor((artist.phase??0)*0x20000000)^0xc4621f5b)>>>0;
  const draw=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  const unpractised=1-(artist.skill??.5);
  const miss=draw()<.08+.73*unpractised;
  const reach=miss?(.13+.87*unpractised)*(.22+.78*draw()**.66):.085*unpractised*draw();
  artist.error??=(draw()<.32?-1:1)*reach;
  artist.feature??=draw()<.65?'muzzle':'ears';
  const severity=Math.abs(artist.error);
  artist.correct??=severity>.15&&draw()<Math.min(.8,.35+.62*severity);
}

function inkAnimalVariant(kind,artist,random,names){
  const fresh=names.filter(name=>!artist.recentVariants?.some(r=>r.kind===kind&&r.variant===name));
  const pool=fresh.length?fresh:names;
  const choice=pool[Math.floor(random()*pool.length)];
  if(!names.includes(artist.variant))artist.variant=choice;
  return artist.variant;
}

// Fit each oval inside a disc on the flank. A few large markings can
// share the coat with smaller ones without forming a row or touching.
function inkCowSpots(rump,belly,back,calf,random){
  const count=1+Math.floor(random()*(calf?5:7));
  const spots=[];
  // Follow the curved back and keep the neck free for a tilted head.
  const flank=[...rump,[back-4,belly],[-58,belly],[-58,belly*.62]];
  const edges=flank.map(([x,y],i)=>{
    const [u,v]=flank[(i+1)%flank.length],length=Math.hypot(u-x,v-y);
    return [x,y,(y-v)/length,(u-x)/length];
  });
  const scale=Math.min(belly*.65,(calf?27:34)/Math.sqrt(count+1));
  for(let i=0;i<count;i++){
    const target=scale*(i===0?1.08:.58+.6*random());
    let best;
    for(let j=0;j<40;j++){
      const x=-54+(back+50)*random(),y=belly*(2*random()-1);
      let r=target;
      for(const [u,v,nx,ny] of edges)r=Math.min(r,(x-u)*nx+(y-v)*ny-3.5);
      for(const p of spots)r=Math.min(r,Math.hypot(x-p.x,y-p.y)-p.r-4);
      if(!best||r>best.r)best={x,y,r};
      if(r===target)break;
    }
    if(best.r>=4)spots.push(best);
  }
  return spots.map(({x,y,r})=>
    inkExerciseArc(x,y,r,r*(.66+.34*random()),Math.PI*random(),0,2*Math.PI,37).slice(0,-1));
}

// Coordinates belong to the subject, including holes and pen-only details.
// These paths are transformed together so a smile never floats off its face.
function inkIllustration(kind,random,artist){
  const {skill}=artist,parts=[],tau=2*Math.PI;
  const range=(a,b)=>a+(b-a)*random();
  const samples=(n,f)=>Array.from({length:n},(_,i)=>f(i/(n-1),i));
  const arc=(x,y,w,h,a,b,n=20)=>samples(n,t=>[x+w*Math.cos(a+(b-a)*t),y+h*Math.sin(a+(b-a)*t)]);
  const oval=(x,y,w,h=w)=>arc(x,y,w,h,0,tau,37).slice(0,-1);
  const rect=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
  const curve=([x,y],[u,v],[a,b])=>samples(15,t=>[
    x*(1-t)**2+2*u*t*(1-t)+a*t*t,y*(1-t)**2+2*v*t*(1-t)+b*t*t]);
  const part=(role,points,tone,holes=[])=>{
    const p={role,points,tone,holes,lines:[]};
    parts.push(p);
    return p;
  };
  const dot=(x,y,r)=>[...oval(x,y,r),[x+r,y],[x-r,y]];
  const smile=(face,x,y,r)=>{
    const d=r*range(.3,.42);
    for(const side of [-1,1]){
      const u=x+side*d,v=y-r*range(.04,.24);
      face.lines.push(dot(u,v,r*.065));
    }
    face.lines.push(curve([x-r*.47,y+r*.19],[x,y+r*range(.61,.98)],[x+r*.46,y+r*.13]));
  };
  const chooseView=(variants,views)=>{
    const choices=variants.flatMap(variant=>views.map(view=>({variant,view}))).filter(({variant,view})=>
      (!variants.includes(artist.variant)||variant===artist.variant)&&
      (!views.includes(artist.view)||view===artist.view));
    const fresh=choices.filter(({variant,view})=>!artist.recentVariants?.some(entry=>
      entry.kind===kind&&entry.variant===variant&&entry.view===view));
    const pool=fresh.length?fresh:choices;
    const variant=pool[Math.floor(random()*pool.length)].variant;
    const viewsOfVariant=pool.filter(choice=>choice.variant===variant);
    Object.assign(artist,viewsOfVariant[Math.floor(random()*viewsOfVariant.length)]);
  };
  const exception={house:'window',cow:'leg',car:'wheel'}[kind];
  if(exception){
    const chosen=random()<.025+.05*(1-skill);
    artist.omission=artist.omission===exception||artist.omission==null&&chosen?exception:false;
  }
  switch(kind){
    case 'house':{
      const sizes={slab:[88,116,66,86],townhouse:[43,62,125,160],chalet:[74,98,60,95],
        porch:[83,113,98,129],stilt:[63,91,72,105],'l-plan':[63,88,88,124]};
      chooseView(Object.keys(sizes),['front','quarter']);
      const {variant,view,error=0}=artist;
      const [wMin,wMax,hMin,hMax]=sizes[variant];
      const w=range(wMin,wMax),h=range(hMin,hMax);
      const depth=view==='front'?0:range(.29,.58)*w;
      const retreat=depth*range(.16,.33),base=variant==='stilt'?-range(29,53):0;
      const top=base-h,edge=range(5,12);
      const doorW=Math.min(w*.64,range(27,36))*(1-error*(error>0?.68:.8));
      const regularDoorH=Math.min(h*.54,range(38,55));
      const tallDoorH=Math.min(regularDoorH*1.7,h*(variant==='porch'?.62:.68));
      const doorH=error>0?regularDoorH*(1-.68*error):regularDoorH+(regularDoorH-tallDoorH)*error;
      const dx=range(-.27,.27)*w-doorW/2;
      const wall=part('wall',[[-w,top],[w,top],[w,base],[dx+doorW,base],
        [dx+doorW,base-doorH],[dx,base-doorH],[dx,base],[-w,base]],'ochre');
      const peak=range(-.22,.22)*w;
      const rise=variant==='chalet'?w*range(.85,1.22):variant==='slab'||variant==='l-plan'?range(8,14):
        variant==='townhouse'?range(18,32):w*range(.32,.53);
      const left=-w-edge,right=w+edge;
      const flat=variant==='slab'||variant==='l-plan';
      const roof=part('roof',flat?rect(left,top-rise,right-left,rise):[[left,top],[peak,top-rise],[right,top]],'red');
      if(skill>.57&&!flat){
        for(let i=1;i<5;i++){
          const t=i/5;
          roof.lines.push([[left*(1-t)+peak*t,top-rise*t],[right*(1-t)+peak*t,top-rise*t]]);
        }
      }
      const door=part('door',[[dx,base-doorH],[dx+doorW,base-doorH],[dx+doorW,base],[dx,base]],'red');
      door.lines.push(dot(dx+.76*doorW,base-.48*doorH,Math.min(2.5,doorW*.19,doorH*.19)));
      const glazing=(wall,x,y,rx,ry,project=(x,y)=>[x,y])=>{
        const round=random()<.24, tone=random()<.3?'sky':'paper';
        if(artist.omission==='window')return;
        const opening=(round?oval(x,y,rx,ry):rect(x-rx,y-ry,2*rx,2*ry)).map(([u,v])=>project(u,v));
        wall.holes.push(opening);
        const pane=part('window',opening,tone);
        pane.lines.push([project(x-rx,y),project(x+rx,y)],[project(x,y-ry),project(x,y+ry)]);
      };
      const rows=variant==='townhouse'?2:1,cols=variant==='slab'||variant==='porch'?3:2;
      const rowH=(h-doorH)*.86/rows;
      const centered=variant==='porch'?.32:.5,paneHeight=variant==='porch'?.7:1;
      const awningY=base-doorH-4,awningTop=awningY-9;
      const windowWidthScale=1+error*(error>0?.42:.36),windowHeightScale=1+.38*error;
      for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
        const y=top+h*.065+(j+centered)*rowH;
        const rx=range(.43,.64)*w/cols*windowWidthScale;
        const ry=Math.min(range(.27,.38)*rowH*paneHeight*windowHeightScale,.47*rowH);
        glazing(wall,w*((2*i+1)/cols-1),y,rx,variant==='porch'?Math.min(ry,awningTop-2-y):ry);
      }
      if(depth){
        const side=(x,y)=>[w+depth*x,y-retreat*x];
        const sideWall=part('wall',[[0,top],[1,top],[1,base],[0,base]].map(([x,y])=>side(x,y)),'earth');
        if(variant!=='l-plan')glazing(sideWall,.5,top+h*.31,.2*windowWidthScale,h*.125*windowHeightScale,side);
        const high=flat?right:peak;
        part('roofSide',[[right,top],[right+depth,top-retreat],[high+depth,top-rise-retreat],[high,top-rise]],'earth');
        if(flat)part('roofPlane',[[left,top-rise],[right,top-rise],[right+depth,top-rise-retreat],[left+depth,top-rise-retreat]],'ochre');
      }
      if(variant==='l-plan'){
        const wing=range(.67,.94)*w,wingTop=top+h*.39,wingBase=-retreat;
        const wingX=w+depth*.72;
        const end=wingX+wing;
        const wingWall=part('wall',rect(wingX,wingTop,wing,wingBase-wingTop),'earth');
        part('roofWing',[[wingX-2,wingTop],[end+edge,wingTop],[end-edge,wingTop-rise*1.65],[wingX-2,wingTop-rise*1.65]],'red');
        glazing(wingWall,wingX+wing*.53,wingTop+(wingBase-wingTop)*.52,
          wing*.25*windowWidthScale,(wingBase-wingTop)*.19*windowHeightScale);
      }
      if(variant==='porch'){
        const span=w+edge+depth*.24;
        for(const x of [-span+10,span-10])part('post',rect(x-4,awningY,8,base-awningY),'earth');
        part('awning',[[-span,awningY],[-w+9,awningTop],[w-5,awningTop],[span,awningY]],'earth');
        part('deck',rect(-span,base,2*span,7),'earth');
      }
      if(variant==='stilt'){
        for(const x of [-w+12,w-12])part('post',rect(x-5,base,10,-base),'earth');
        const stairX=dx+doorW*.36;
        const stairs=[[stairX,base]];
        for(let i=1;i<=5;i++)stairs.push([stairX+i*7,base*(1-(i-1)/5)],[stairX+i*7,base*(1-i/5)]);
        part('stairs',[...stairs,[stairX+18,0],[stairX-16,base]],'earth');
      }
      break;
    }
    case 'boat':{
      const dimensions={canoe:[130,16,14,0],rowboat:[103,36,25,.56],motorboat:[106,31,27,.88],
        fishing:[115,35,35,.88],tug:[87,38,40,1.08],sailboat:[115,27,28,.46]};
      const views={bow:[.25,.93,.21,.29,.88],profile:[1,.09,.17,.025,1],
        top:[.91,.19,.94,.2,.54],quarter:[.78,.56,.41,.16,.91]};
      chooseView(Object.keys(dimensions),Object.keys(views));
      const {variant,view}=artist;
      const [hullLength,hullBeam,hullDepth,stern]=dimensions[variant];
      const length=hullLength*range(.9,1.1),beam=hullBeam*range(.86,1.11),depth=hullDepth*range(.85,1.14);
      const [along,across,deckPitch,yaw,upright]=views[view];
      const project=([x,y,z])=>[x*along-z*across,y*upright+x*yaw+z*deckPitch];
      const railHeight=t=>-7-16*t**6-10*stern*(1-t)**5;
      const spread=t=>beam*Math.sqrt(1-t)*Math.sqrt(stern*stern+(4-stern*stern)*t);
      const edge=(side,inset=1)=>samples(25,u=>{
        const t=.5+(u-.5)*inset,x=length*(2*t-1);
        return project([x,railHeight(t)+(1-inset)*24,side*spread(t)*inset]);
      });
      const keel=[-1,1].flatMap(side=>samples(17,t=>
        project([length*(1.64*t-.79),depth*(.21+2.85*t*(1-t)),side*spread(t)*.59])));
      const hullPoints=[...edge(-1),...edge(1),...keel];
      const cross=([x,y],[u,v],[a,b])=>(u-x)*(b-y)-(v-y)*(a-x);
      const hullChain=points=>{
        const chain=[];
        for(const point of points){
          while(chain.length>1&&cross(chain.at(-2),chain.at(-1),point)<=0)chain.pop();
          chain.push(point);
        }
        return chain.slice(0,-1);
      };
      hullPoints.sort(([x,y],[u,v])=>x-u||y-v);
      const waterLine=Math.max(...hullPoints.map(p=>p[1]));
      const contact=hullPoints.find(p=>p[1]===waterLine)[0];
      const rim=[...edge(-1,.9),...edge(1,.9).reverse()];
      const hull=part('hull',[...hullChain(hullPoints),...hullChain(hullPoints.slice().reverse())],
        variant==='canoe'||variant==='rowboat'?'earth':variant==='tug'?'blue':'red',[rim]);
      hull.lines.push(edge(1),[[contact-26,waterLine],[contact+22,waterLine]]);
      if(skill>.5)hull.lines.push(samples(24,t=>project([length*(1.82*t-.91),
        railHeight(t)+.36*depth,spread(t)*.82])));
      const deck=part('deck',rim,variant==='canoe'||variant==='rowboat'?'ochre':'paper');
      const onDeck=(role,geometry,tone)=>part(role,geometry.map(project),tone);
      const plate=(x,y,z,w,h)=>[[x,y,z],[x+w,y,z],[x+w,y,z+h],[x,y,z+h]];
      const floor=(x,y,z,w,h)=>[[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z]];
      const gear=variant==='canoe'||variant==='rowboat';
      if(gear){
        const stations=variant==='canoe'?[.29,.68]:[.23,.49,.77];
        for(const t of stations){
          const width=spread(t)*.63;
          onDeck('thwart',plate(length*(2*t-1)-5,-13,-width,variant==='canoe'?8:14,2*width),'earth');
        }
        if(variant==='rowboat'){
          for(const side of [-1,1]){
            const oarPoint=(x,z)=>{
              const [u,v]=project([x,-12,side*beam*z]);
              return [u,v-Math.max(0,v-waterLine+3)*z/1.72];
            };
            const grip=oarPoint(-16,.45),blade=oarPoint(16,1.71);
            const oar=part('oar',[grip,oarPoint(16,1.35),oarPoint(25,1.63),blade,oarPoint(9,1.4)],'earth');
            oar.lines.push([grip,blade]);
          }
        }
      }else if(variant==='sailboat'){
        const mast=length*range(-.12,.06),height=range(90,129);
        const sail=onDeck('sail',[[mast,-height,0],[mast,-14,0],[-length*.77,-14,beam*.17]],'paper');
        sail.lines.push([project([mast,-height-7,0]),project([mast,-8,0])]);
        onDeck('sail',[[mast+4,-height*.77,0],[length*.74,-14,-beam*.18],[mast+4,-14,0]],'sky');
      }else if(variant==='motorboat'){
        const motorX=-length*.92;
        onDeck('motor',floor(motorX,-33,beam*.23,length*.19,26),'umber');
        onDeck('motorTop',plate(motorX,-33,-beam*.23,length*.19,beam*.46),'earth');
        onDeck('windshield',[[0,-12,-beam*.54],[0,-12,beam*.54],[17,-30,beam*.49],[17,-30,-beam*.49]],'sky');
        onDeck('cover',plate(length*.16,-12,-beam*.46,length*.48,beam*.92),'ochre');
      }else{
        const tug=variant==='tug';
        const x=length*(tug?-.25:-.61),w=length*(tug?.65:.51),z=beam*.55;
        const y=-range(35,52)-(tug?12:0);
        const cabin=onDeck('cabin',floor(x,y,z,w,-10-y),'paper');
        const bowFace=onDeck('cabinFront',[[x+w,y,z],[x+w,y,-z],[x+w,-10,-z],[x+w,-10,z]],'ochre');
        onDeck('cabinRoof',plate(x-4,y,-z-3,w+8,2*z+6),'earth');
        const pane=floor(x+6,y+6,z,w-12,(-10-y)*.33);
        cabin.holes.push(pane.map(project));
        onDeck('window',pane,'sky');
        const frontPane=[[x+w,y+6,z*.72],[x+w,y+6,-z*.72],[x+w,y+17,-z*.72],[x+w,y+17,z*.72]];
        bowFace.holes.push(frontPane.map(project));
        onDeck('window',frontPane,'sky');
        if(tug){
          const stack=onDeck('stack',floor(x+8,y-34,1,15,34),'umber');
          stack.lines.push([project([x+8,y-26,1]),project([x+23,y-26,1])]);
          hull.lines.push(oval(project([length*.42,1,beam*.7])[0],project([length*.42,1,beam*.7])[1],5,6));
        }else{
          const boom=length*.38,basket=length*.62;
          deck.lines.push([[boom,-10,0],[boom,-68,0],[basket,-68,0],[basket,-46,0]].map(project));
          const net=onDeck('net',[[basket-13,-46,0],[basket+13,-46,0],[basket+7,-22,0],[basket-7,-22,0]],'ochre');
          net.lines.push([[basket-11,-39,0],[basket+7,-22,0]].map(project),
            [[basket+11,-39,0],[basket-7,-22,0]].map(project));
        }
      }
      break;
    }
    case 'pig':case 'cow':case 'horse':case 'dog':case 'cat':{
      // Keep the animal's gesture on its own stream so a repair can use the same pose.
      const drawGesture=inkPoseRandom(Math.floor((artist.phase??0)*0x20000000)^0x785ee321);
      const gesture=(a=0,b=1)=>a+(b-a)*drawGesture();
      const tailProfiles={
        dropped:[[[21,-5],[38,54],[27,90]]],
        swept:[[[34,-19],[73,9],[104,-8]]],
        raised:[[[29,-5],[54,-53],[39,-84]]],
        hooked:[[[33,2],[62,-23],[60,-46]],[[58,-69],[38,-75],[30,-62]]],
        flicked:[[[20,1],[27,46],[53,46]],[[72,46],[76,31],[69,24]]],
        curled:[[[25,8],[65,-4],[65,-26]],[[65,-50],[31,-50],[30,-26]],
          [[29,-8],[48,-11],[48,-25]]]
      };
      const cubic=([x,y],[u,v],[a,b],[m,n])=>samples(21,t=>{
        const s=1-t;
        return [s**3*x+3*s*s*t*u+3*s*t*t*a+t**3*m,s**3*y+3*s*s*t*v+3*s*t*t*b+t**3*n];
      });
      const drawTail=(body,[x,y],length,height,ground,poses,hair,sweep=0)=>{
        const choice=poses[Math.floor(gesture(0,poses.length))];
        const pose=Object.hasOwn(tailProfiles,artist.tailPose)?artist.tailPose:choice;
        const controls=tailProfiles[pose];
        const width=length*gesture(.78,1.23);
        const drop=Math.max(1,...controls.flat().map(point=>point[1]));
        const lift=Math.min(height*gesture(.8,1.24),(ground-y-11)/drop);
        const center=[[x,y]];
        for(const segment of controls){
          const points=segment.map(([u,v])=>[x+width*u+Math.max(0,lift*v)*sweep,y+lift*v]);
          center.push(...cubic(center.at(-1),...points).slice(1));
        }
        const stop=gesture()<.1?Math.floor(center.length*gesture(.58,.88)):center.length;
        const spine=center.slice(0,stop);
        body.lines.push(spine);
        for(let strand=0;strand<hair;strand++){
          if(gesture()<.23)continue;
          const start=Math.floor(spine.length*gesture(hair===2?.65:.04,hair===2?.8:.27));
          const spread=(strand%2===0?-1:1)*gesture(2.4,hair>2?8.4:4.6);
          const end=Math.max(start+3,Math.floor(spine.length*gesture(.82,1)));
          body.lines.push(spine.slice(start,end).map(([u,v],i)=>{
            const [a,b]=spine[Math.max(0,start+i-1)];
            const [c,d]=spine[Math.min(spine.length-1,start+i+1)];
            const offset=spread*Math.sin(i/(end-start-1)*Math.PI*.61)/Math.hypot(c-a,d-b);
            return [u-(d-b)*offset,v+(c-a)*offset];
          }));
        }
        body.tailCount=body.lines.length;
      };
      if(kind==='pig'){
        const variant=inkAnimalVariant(kind,artist,random,['letters','piglet','boar']);
        const error=artist.error??0;
        const poses=['curled','curled','hooked','swept','raised','flicked'];
        if(variant==='letters'){
          // M ears, E snout, two W feet and a cursive tail.
          const back=range(52,71),nose=range(102,120)+24*error,leg=range(13,29)*(1-.55*error);
          const tip=Math.max(95,nose),rump=curve([-28,-back+2],[85,-back-9],[87,-3]);
          const pig=part('pig',[[-tip,-12],[-tip,-32],[-77,-32],[-71,-back-20],
            [-52,-back+2],[-33,-back-21],[-28,-back+2],
            ...rump,
            ...curve([87,-3],[88,26],[68,29]),[62,29+leg],[52,32],[43,29+leg],[33,30],
            [-31,30],[-36,29+leg],[-45,32],[-56,29+leg],[-63,22],
            ...curve([-63,22],[-88,15],[-90,-12])],'rose');
          drawTail(pig,rump[13],.53,.57,34,poses,0);
          pig.lines.push([[-tip,-22],[-tip+13,-22]],dot(-65,-22,gesture(2.9,4.2)),
            curve([-89,-5],[-73,gesture(2,15)],[-66,-4]));
        }else{
          const wild=variant==='boar',w=wild?91:67,h=wild?43:52;
          const y=wild?-12:-17,r=wild?32:42,x=-w+7;
          const tone=wild?'earth':'rose';
          const torso=part('body',oval(0,0,w,h),tone);
          drawTail(torso,torso.points[34],wild?.45:.53,wild?.46:.57,h+5,poses,0);
          const ground=h+range(13,21)*(1-.58*error);
          for(const side of [-1,1]){
            const u=w*.53*side;
            part('leg',[[u-7,h*.78],[u+7,h*.78],[u+9,ground],[u-8,ground]],tone);
            part('ear',[[x+side*.35*r,y-.8*r],[x+side*r,y-1.47*r],[x+side*.88*r,y-.42*r]],tone);
          }
          const head=part('head',oval(x,y,r),tone);
          const noseX=x-(wild?.88:.26)*r,noseY=y+.4*r;
          const width=r*(wild?.61:.56)*(1+.65*error);
          const snout=part('muzzle',oval(noseX,noseY,width,width*.61),'peach');
          for(const sign of [-1,1]){
            head.lines.push(dot(x+sign*r*.4,y-.34*r,r*gesture(.054,.091)));
            snout.lines.push(dot(noseX+width*.38*sign,noseY,Math.max(1.3,width*.11)));
          }
          if(wild){
            torso.furFrom=torso.lines.length;
            for(let i=-5;i<5;i++)torso.lines.push([[i*10,-33],[i*10+11,-51+Math.abs(i)]]);
            snout.lines.push([[noseX,noseY+6],[noseX-14,noseY+9],[noseX-23,noseY-9]]);
          }
        }
        break;
      }
      const horse=kind==='horse',cow=kind==='cow',cat=kind==='cat',dog=kind==='dog';
      const variant=cat?artist.variant:inkAnimalVariant(kind,artist,random,
        horse?['pony','stallion','gallop']:cow?['calf','dairy','highland']:['hound','shepherd','dachshund','terrier']);
      const error=artist.error??0;
      const long=variant==='dachshund',pointy=variant==='shepherd',beard=variant==='terrier';
      const pony=variant==='pony',gallop=variant==='gallop',calf=variant==='calf',shaggy=variant==='highland';
      const focus=artist.feature==='ears';
      const earError=focus?error:0,snoutError=focus?0:error;
      const legFactor=focus?1:1-.68*error;
      const legLength=(horse?range(62,94):cow?range(41,63):range(29,54))*
        (long?.53:pointy?1.36:pony?.57:calf?.68:1);
      const tall=legLength*legFactor;
      const belly=range(27,40)*(long?.66:calf?.82:shaggy?1.19:1);
      const neck=horse?range(62,89)*(pony?.68:gallop?.46:1):range(18,39);
      const faceX=-83,faceY=-belly-neck*.62;
      const size=(cow?38:horse?31:36)*range(.9,1.17)*(calf||beard?1.12:long?.86:1);
      const ry=horse?size*1.24:size;
      const joint=arc(faceX,faceY,size,ry,1.35,-.56,17);
      const coat=cat?'ochre':cow&&!shaggy?'paper':pointy?'ochre':beard?'paper':'earth';
      const back=long?133:calf?59:86;
      const rise=variant==='arched'?97:gallop?3:20;
      const base=belly+tall,reach=gallop?38:0;
      const hind=back-5;
      const legs=[[hind+reach,base],[hind-17+reach,base],
        [hind-20,belly],[hind-33,belly],[hind-39+reach*.36,base],[hind-54+reach*.36,base],[hind-51,belly],
        [-31,belly],[-32-reach*.36,base],[-47-reach*.36,base],[-48,belly],[-60,belly],
        [-63-reach,base],[-79-reach,base]];
      const neckTop=[-45,-belly-neck+3],neckBase=[-24,-belly];
      const rump=curve(neckBase,[back+3,-belly-rise],[back,1]);
      const body=part('body',[...joint,neckTop,neckBase,...rump,
        ...(cow?[[back-4,belly],[-77,belly]]:legs),[-76,0]],coat);
      body.neckCount=joint.length;
      if(!cow)body.frontFoot=body.points.length-3;
      const poses=horse?(gallop?['swept','swept','raised','flicked','hooked']:['dropped','dropped','swept','raised','flicked']):
        cow?['dropped','dropped','flicked','swept','hooked']:
          cat?['raised','raised','hooked','curled','flicked','swept']:
            ['raised','hooked','curled','swept','dropped','flicked'];
      const length=horse?(pony?.66:.91):cow?.62:cat?.7:pointy?.67:.5;
      const height=horse?(pony?.77:1):cow?.77:cat?1:.7;
      const hair=horse?Math.floor(gesture(3,9)):cow?2:pointy||beard?Math.floor(gesture(1,4)):0;
      // The tail, mane and coat marks share a pencil draft with the rest
      // of the animal. Keep the hair separate from eyes, horns and whiskers.
      body.furFrom=body.lines.length;
      drawTail(body,rump[gesture()<.54?13:14],length,height,belly+legLength*.32,poses,hair,gallop?.43:0);
      if(cow){
        const missing=Math.floor(range(0,4));
        const joints=[[back-4,back-21],[back-37,back-52],[-29,-46],[-60,-77]];
        for(let i=0;i<joints.length;i++){
          const [right,left]=joints[i],swing=range(-2,2)-4;
          if(artist.omission==='leg'&&i===missing)continue;
          const leg=part('leg',[[right,belly],[left,belly],[left+swing,base],[right+swing-1,base]],coat);
          leg.lines.push([[left+swing,base-tall*.18],[right+swing,base-tall*.18]]);
        }
      }
      if(cat){
        for(let x=-10;x<=48;x+=19){
          if(gesture()<.18)continue;
          body.lines.push(curve([x,-belly],[x+gesture(2,7),-belly+gesture(17,30)],[x+8,-belly]));
        }
      }
      if(dog||shaggy){
        // Small groups follow the lie of the coat. A short-haired dog
        // sometimes only needs a few strokes along the shoulder.
        const tuft=inkPoseRandom(Math.floor((artist.phase??0)*0x20000000)^0x3d272047);
        const groups=shaggy||beard?3+Math.floor(tuft()*3):Math.floor(tuft()*3);
        for(let j=0;j<groups;j++){
          const x=-22+(back-14)*(j+.27+.4*tuft())/groups,y=belly*(tuft()*.94-.73);
          const count=2+Math.floor(tuft()*(shaggy?6:3)),length=(shaggy?.85:.53)*belly;
          for(let i=0;i<count;i++){
            const u=x+i*3.1,v=y+tuft()*4,dx=length*(shaggy?.24:.8)*(.74+.38*tuft());
            const dy=Math.min(belly-v-3,length*(.57+.46*tuft()));
            body.lines.push(curve([u,v],[u+dx*.18,v+dy*.72],[u+dx,v+dy]));
          }
        }
      }
      const head=part('head',oval(faceX,faceY,size,ry),coat);
      for(const side of [-1,1]){
        const x=faceX+side*size*.57,y=faceY-ry*.77;
        const earScale=1+earError*(side===1?.86:-.48);
        if(dog&&!pointy&&!beard){
          const length=(long?43:60)*earScale;
          part('ear',[[x-side*6,y],[x+side*23,y-9],
            ...curve([x+side*23,y-9],[x+side*41,y+length],[x+side*17,y+length]),
            [x+side*9,y+10]],'umber');
        }else{
          const length=(pointy?36:beard?18:range(14,30))*earScale;
          part('ear',[[x-side*10,y-3],[x+side*(beard?24:12),y-length],[x+side*9,y+9]],cow?'umber':coat);
        }
        const eyeX=faceX+side*size*.39,eyeY=faceY-ry*.21;
        head.lines.push(dot(eyeX,eyeY,size*gesture(.064,.096)));
        if(horse&&gesture()<.55){
          head.lines.push(curve([eyeX-5,eyeY-6],[eyeX,eyeY-gesture(7,13)],[eyeX+5,eyeY-7]));
        }
        if(cat)for(let i=-1;i<=1;i++){
          if(i!==0&&gesture()<.22)continue;
          head.lines.push(curve([faceX+side*9,faceY+9],
            [faceX+side*size*.7,faceY+9+i*gesture(4,9)],
            [faceX+side*size*(gesture(1.33,1.72)+.75*snoutError),faceY+11+i*10]));
        }
        if(cow&&!calf)head.lines.push(curve([x,y],[x+side*(shaggy?56:22),y-6],[x+side*(shaggy?67:25),y-26]));
      }
      if(cat){
        head.lines.push([[faceX-6,faceY+4],[faceX+6,faceY+4],[faceX,faceY+10],[faceX-6,faceY+4]],
          curve([faceX-13,faceY+13],[faceX,faceY+25],[faceX+13,faceY+13]));
      }else{
        const sr=size*(dog?(long?.72:.57):.79)*(1+(dog&&snoutError>0?1.17:.84)*snoutError);
        const sy=size*(dog?.41:.46)*(1+.68*snoutError);
        const cx=faceX-(long?.41*size:0),cy=faceY+ry*.08+sy;
        const snout=part('muzzle',oval(cx,cy,sr,sy),cow?'rose':dog?'paper':'ochre');
        if(dog){
          const nw=sr*.32;
          snout.lines.push([[cx-nw,cy-sy*.49],[cx+nw,cy-sy*.49],[cx,cy-.04*sy],[cx-nw,cy-sy*.49]],
            [[cx,cy],[cx,cy+.23*sy]],curve([cx-.54*sr,cy+.17*sy],
              [cx+sr*gesture(-.13,.13),cy+sy*gesture(.47,.88)],[cx+.54*sr,cy+.17*sy]));
          if(beard){
            snout.furFrom=snout.lines.length;
            for(let j=-3;j<=3;j++)snout.lines.push([[cx+j*sr*.23,cy+sy*.62],[cx+j*sr*.27,cy+sy*(1.38-.1*Math.abs(j))]]);
          }
        }else{
          for(const side of [-1,1])snout.lines.push(dot(cx+side*sr*.44,cy,sr*gesture(.065,.105)));
        }
        if(cow&&!shaggy){
          // A correction replays the coat. Trying another placement must
          // never change the pose or the next subject in the scene.
          const seed=Math.floor(random()*4294967296)^Math.floor((artist.phase??0)*0x20000000);
          body.holes=inkCowSpots(rump,belly,back,calf,inkPoseRandom(artist.coatSeed??seed));
          for(const spot of body.holes)part('spot',spot,'umber');
        }
        if(shaggy){
          head.furFrom=head.lines.length;
          for(let i=-5;i<=5;i++){
            const tip=faceY-size*.37+range(-6,6);
            const high=Math.abs(i*5+3)>size*.19;
            head.lines.push([[faceX+i*5,faceY-size*.89],
              [faceX+i*5+3,high?Math.min(tip,faceY-size*.39):tip]]);
          }
        }
        if(horse){
          const tufts=Math.floor(gesture(6,14)),flow=gesture(-.18,.87),curl=gesture(-.32,.29);
          body.maneStart=body.lines.length;
          for(let i=0;i<tufts;i++){
            if(gesture()<.17)continue;
            const t=(i+gesture(.04,.62))/tufts;
            const [x,y]=neckTop.map((value,j)=>value+(neckBase[j]-value)*t);
            const w=gesture(11,30)*(1-.38*t),h=w*flow;
            body.lines.push(cubic([x,y],[x+w*.36,y-w*.49],[x+w*.82,y+h-w*.56],[x+w,y+h+w*curl]));
          }
          body.maneCount=body.lines.length-body.maneStart;
        }
      }
      break;
    }
    case 'sun':case 'smile':case 'person':{
      const person=kind==='person',sun=kind==='sun',r=person?range(28,52)*(1.2-.47*skill):50;
      const ry=r*range(.9,1.12);
      const head=part('face',oval(0,0,r,ry),person?'peach':'yellow');
      if(!sun||random()<.53)smile(head,0,0,r);
      if(sun){
        const n=Math.floor(range(9,19));
        for(let i=0;i<n;i++){
          const a=tau*(i+range(-.16,.16))/n,ray=range(64,96);
          head.lines.push([[Math.cos(a)*r*.99,Math.sin(a)*ry*.99],[Math.cos(a)*ray,Math.sin(a)*ray]]);
        }
      }
      if(person){
        const y=ry*.94,h=range(32,68)+skill*22,legs=range(18,58)+skill*29,w=range(16,39);
        const shirt=part('shirt',[[-14,y],[14,y],[w,y+h],[-w,y+h]],random()<.5?'red':'blue');
        for(const side of [-1,1]){
          const x=side*range(48,78),v=y+range(-36,48),foot=side*range(14,36);
          shirt.lines.push([[14*side,y+8],[x,v]],[[side*w*.6,y+h],[foot,y+h+legs],[foot+side*11,y+h+legs]]);
          for(let i=-1;i<2;i++)shirt.lines.push([[x,v],[x+side*9,v+i*7]]);
        }
        for(let i=-3;i<=3;i++)head.lines.push([[r*i*.19,-ry*.81],[r*i*.24,-ry*range(1.1,1.49)]]);
      }
      break;
    }
    case 'rainbow':{
      const bands=skill<.3?4:7,rise=range(.56,.93);
      const edge=r=>arc(0,0,r,r*rise,Math.PI,2*Math.PI,52);
      for(let i=0;i<bands;i++){
        const r=100-i*54/bands;
        part('arch',[...edge(r),...edge(r-54/bands).reverse()],['red','orange','yellow','green','sky','blue','violet'][i]);
      }
      break;
    }
    case 'plane':{
      const x=range(-28,17);
      if(random()<.48){
        part('wing',[[-113,-37],[118,-13],[x,2]],'paper');
        part('fold',[[x,2],[118,-13],[x+2,56]],'blue');
        part('wing',[[-76,29],[118,-13],[x+4,13]],'sky');
      }else{
        const plane=part('fuselage',[[-95,-5],[-117,-47],[-96,-47],[-66,-13],[69,-13],
          ...curve([69,-13],[152,13],[64,15]),[-75,15]],'sky');
        part('wing',[[x-24,-13],[x-60,-54],[x-37,-54],[x+23,-13]],'blue');
        part('wing',[[x-16,9],[x-69,55],[x-36,55],[x+38,9]],'red');
        for(let i=-5;i<=6;i++)plane.lines.push(dot(i*12,-2,2.4));
      }
      break;
    }
    case 'car':{
      const roof=range(35,59),hood=range(47,72),r=range(17,24);
      const windows=[rect(-46,-roof+9,35,roof-17),[[0,-roof+9],[24,-roof+9],[hood-15,-8],[0,-8]]];
      const sillY=34,error=artist.error??0;
      const axles=[-61,62].map(x=>{
        const bias=Math.sign(x)*error;
        // The larger wheel leaves room for its arch below the hood.
        const radius=r*(1+bias*(bias>0?.075:.48));
        return {x,y:sillY+(r-radius),radius};
      });
      const arches=axles.slice().reverse().flatMap(({x,y,radius})=>{
        const clearance=radius+3;
        const angle=Math.asin((sillY-y)/clearance);
        return arc(x,y,clearance,clearance,angle,-Math.PI-angle,21);
      });
      const body=part('body',[[-98,0],[-72,0],[-55,-roof],[31,-roof],[hood,0],[92,3],[102,18],[99,sillY],
        ...arches,[-98,sillY]],random()<.5?'red':'blue',windows);
      body.lines.push([[-5,1],[-5,32]],[[7,8],[18,8]]);
      for(const pane of windows)part('glass',pane,'sky');
      const missing=axles[Math.floor(range(0,2))];
      for(const axle of axles){
        const {x,y,radius}=axle;
        const hub=oval(x,y,radius*.43);
        const wheel=part('wheel',oval(x,y,radius),'umber',[hub]);
        if(artist.omission==='wheel'&&axle===missing)wheel.outlineOnly=true;
      }
      break;
    }
    case 'planet':{
      const r=range(48,62),tilt=range(-.36,.36);
      const ball=part('planet',oval(0,0,r),random()<.5?'ochre':'sky');
      const ring=(radius,start,end)=>arc(0,0,radius,radius*.21,start,end,49).map(([x,y])=>[x,y+tilt*x]);
      for(let i=-2;i<=2;i++){
        const y=i*r*.3,x=Math.sqrt(r*r-y*y)*.95;
        ball.lines.push(curve([-x,y],[0,y+r*.24],[x,y]));
      }
      for(const width of [1.49,1.67]){
        const stop=Math.acos(.87/width);
        ball.lines.push(ring(width*r,-stop,Math.PI+stop));
      }
      break;
    }
    case 'soccer':case 'basketball':{
      const ball=part('ball',oval(0,0,60),kind==='soccer'?'paper':'orange');
      if(kind==='soccer'){
        const angle=random()*tau,center=range(17,23);
        const point=(i,r)=>[r*Math.cos(angle+i*tau/5),r*Math.sin(angle+i*tau/5)];
        const patch=Array.from({length:5},(_,i)=>point(i,center));
        ball.holes.push(patch);
        part('patch',patch,'umber');
        for(let i=0;i<5;i++){
          const p=point(i,42);
          ball.lines.push([point(i,center),p],[point(i-.23,58),p,point(i+.23,58)]);
          const edge=[p,point(i-.23,58),point(i,59),point(i+.23,58)];
          ball.holes.push(edge);
          part('patch',edge,'umber');
        }
      }else{
        const bias=range(-19,19);
        ball.lines.push(curve([-60,0],[0,bias],[60,0]),curve([0,-60],[bias,0],[0,60]));
        for(const d of [-1,1])ball.lines.push(curve([d*42,-42],[d*9,0],[d*42,42]));
      }
      break;
    }
    case 'iceCream':{
      const w=range(36,47),h=range(92,132);
      const tip=range(-6,6),cone=part('cone',[[-w,0],[w,0],[tip,h]],'ochre');
      for(const d of [-1,1])for(let i=1;i<6;i++){
        const t=i/6;
        cone.lines.push([[d*w*(1-t),0],[tip*(1-t)-d*w*t,h*(1-t)]]);
      }
      const n=1+Math.floor(3*random());
      for(let i=0;i<n;i++){
        const y=-i*w*.78;
        part('scoop',[...arc(0,y,w+5,w+6,Math.PI,tau),...curve([w+5,y],[0,y+10],[-w-5,y])],['rose','earth','green'][i]);
      }
      break;
    }
    case 'cake':{
      const w=range(64,94),h=range(36,66),lift=skill*20;
      const rim=y=>arc(0,y,w,lift,0,Math.PI);
      const frosting=samples(56,t=>[w*Math.cos(t*Math.PI),16+lift*Math.sin(t*Math.PI)+5*Math.sin(t*31.416)]);
      const cake=part('cake',[...rim(h),...frosting.slice().reverse()],'earth');
      cake.lines.push(rim(h*.69));
      part('icing',[...frosting,...arc(0,0,w,lift,Math.PI,tau)],'rose');
      const n=1+Math.floor(4*random());
      for(let i=0;i<n;i++){
        const x=(i-(n-1)*.5)*26;
        const candle=part('candle',rect(x-4,-39,8,39),'blue');
        candle.lines.push([ [x,-40],...curve([x,-40],[x-14,-46],[x+1,-61]),...curve([x+1,-61],[x+12,-45],[x,-40]) ]);
      }
      break;
    }
    case 'sneaker':{
      const high=range(38,78),sole=range(12,21);
      const shoe=part('upper',[[-96,0],[-94,-high],[-61,-high+10],[-38,-high-6],[19,-26],
        ...curve([19,-26],[107,-27],[102,0])],'blue');
      part('sole',[[-96,0],[102,0],[95,sole],[-94,sole]],'paper');
      shoe.lines.push(curve([-88,-17],[-32,-35],[8,0]),curve([50,-24],[74,-16],[72,0]));
      for(let i=0;i<5;i++){
        const x=-42+i*12,y=(-high+2)*(1-i/5)-26*i/5;
        shoe.lines.push([[x,y],[x-9,y+15]],dot(x-9,y+15,2.3));
      }
      break;
    }
    case 'chocolate':{
      const h=range(24,38),bite=range(49,78);
      const crimp=samples(15,(t,i)=>[-103+i%2*7,h*(2*t-1)]);
      const bar=part('wrapper',[...crimp,[bite-13,h],[bite,0],[bite-16,-h]],'earth');
      part('chocolate',[[bite-16,-h],[103,-h],[111,-8],[99,0],[109,9],[99,h],[bite-13,h],[bite,0]],'umber');
      const label=[[-77,-h*.64],[bite-22,-h*.64],[bite-28,h*.64],[-82,h*.64]];
      bar.holes.push(label);
      const name=part('label',label,'paper');
      name.lines.push(samples(15,(t,i)=>[-70+t*(bite+29),i%2?9:-9]));
      break;
    }
  }
  return parts;
}

// Replay just the construction choices of this pose. The initial mark can
// be too large (or small) while the finished version still fits its cutout.
// The second attempt retains some of the error and consumes no new randomness.
function inkSketchShape(kind,random,artist=inkArtist(random),rehearse=false){
  inkExecution(artist);
  if(!rehearse||!artist.correct||!inkRepeatable(kind)||kind==='cube'){
    return inkSketchModel(kind,random,artist);
  }
  const choices=[],retry={...artist,error:artist.error*.27};
  const rough=inkSketchModel(kind,()=>{const n=random();choices.push(n);return n},artist);
  let cursor=0;
  const parts=inkSketchModel(kind,()=>choices[cursor++],retry);
  // Find one visibly missed feature, without retracing the entire subject.
  const focus={house:'door',car:'wheel',dog:artist.feature==='ears'?'ear':'muzzle',
    horse:artist.feature==='ears'?'ear':'muzzle',cow:artist.feature==='ears'?'ear':'muzzle'};
  let best;
  function compare(part,old,line,closed){
    if(!old||old.length!==line.length)return;
    let miss=0;
    for(let j=0;j<line.length;j++){
      miss=Math.max(miss,Math.hypot(old[j][0]-line[j][0],old[j][1]-line[j][1]));
    }
    if(miss>1e-6&&(!best||miss>best.miss))best={part,old,line,closed,miss};
  }
  parts.forEach((part,i)=>{
    if(focus[kind]&&part.role!==focus[kind])return;
    compare(part,rough[i].points,part.points,true);
    part.lines?.forEach((line,j)=>compare(part,rough[i].lines[j],line,false));
  });
  if(!best)return rough;
  const {part,old,line,closed}=best;
  part.mistakes=[closed?[...old,old[0]]:old];
  part.corrections=[closed?[...line,line[0]]:line];
  return parts;
}

function inkRepeatable(kind){
  return inkSketchThemes.farm.includes(kind)||['fish','butterfly','snail','car','house','cube'].includes(kind);
}

function inkSketchModel(kind,random,artist){
  if(kind==='cat'&&inkAnimalVariant(kind,artist,random,['tabby','arched','portrait'])==='portrait'){
    return inkCreature(kind,random,artist);
  }
  if(kind==='house'||kind==='boat'||kind==='sun'||kind==='rainbow'||inkSketchThemes.outing.includes(kind)||
    inkSketchThemes.party.includes(kind)||inkSketchThemes.farm.includes(kind)&&kind!=='bird'){
    return inkIllustration(kind,random,artist);
  }
  const tau=2*Math.PI,cos=Math.cos,sin=Math.sin;
  const between=(a,b)=>a+(b-a)*random();
  const parts=[];
  const add=(points,accent=false,holes=[],tone,lines=[])=>parts.push({points,holes,accent,tone,lines});
  const loop=(n,point)=>Array.from({length:n},(_,i)=>point(i*tau/n,i));
  const radial=(n,radius)=>loop(n,(a,i)=>{
    const r=radius(a,i);
    return [r*sin(a),-r*cos(a)];
  });
  const ellipse=(x,y,w,h=w)=>loop(36,a=>[x+w*cos(a),y+h*sin(a)]);
  const box=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
  const arch=(x,y,w,h)=>[[x-w,y],[x+w,y],...Array.from({length:17},(_,i)=>{
    const a=i*Math.PI/16;
    return [x+w*cos(a),y-h+w*(1-sin(a))];
  })];
  if(inkSketchThemes.solids.includes(kind))return inkSolid(kind,random,artist);
  if(inkSketchThemes.creatures.includes(kind))return inkCreature(kind,random,artist);
  if(inkSketchThemes.type.includes(kind)){
    const set=inkSketchLetters[kind];
    const char=set[Math.floor(random()*set.length)];
    const [points,...holes]=inkLetter(char,random);
    return [{points,holes,char}];
  }
  switch(kind){
    case 'tower':{
      const peak=between(-.3,.3),dial=ellipse(0,-.44,.31);
      const entrance=arch(0,1.12,.32,1.04);
      add([[-.6,-1],[.6,-1],[.72,1.3],[-.72,1.3]],false,[dial,entrance]);
      add([[-.79,-1],[peak,-2.1],[.79,-1]],true);
      add(dial);add(entrance);
      break;
    }
    case 'tree':case 'pine':{
      const lean=between(-.17,.17);
      const trunk=[[-.23,1.5],[lean-.09,.17],[lean+.09,.17],[.25,1.5]];
      add(trunk,false,[],'earth');
      if(kind==='pine'){
        const width=between(.83,1.17);
        add([[-width,.17],[-.4,-.41],[-.8,-.4],[-.26,-1.03],[-.56,-1.01],[lean,-1.9],
          [.61,-1.01],[.34,-1.03],[.82,-.4],[.44,-.41],[width,.17]],true,[],'green');
      }else{
        const phase=between(0,tau),lobes=5+Math.floor(5*random());
        const crown=radial(90,a=>1+.086*cos(lobes*a+phase)+.054*sin(3*a+phase));
        const bottom=Math.max(...crown.map(p=>p[1]));
        add(crown.map(([x,y])=>[x+lean,y-bottom+.26]),true,[],'green',
          artist.skill>.52?[-1,1].map(side=>[[lean,.23],[lean+side*.18,-.26],[lean+side*.49,-.54]]):[]);
      }
      break;
    }
    case 'flower':{
      const n=5+Math.floor(random()*5),phase=random()*tau;
      const core=between(.22,.36);
      add(ellipse(0,0,core),true);
      for(let i=0;i<n;i++){
        const a=phase+i*tau/n,reach=between(.85,1.18);
        add(loop(32,t=>{
          const angle=a+sin(t)*2.98/n;
          const r=core+(reach-core)*(.5+.5*cos(t));
          return [r*cos(angle),r*sin(angle)];
        }));
      }
      break;
    }
    case 'leaf':{
      const bend=between(-.18,.18),width=between(.38,.74);
      for(const side of [-1,1]){
        add(loop(48,t=>{
          const y=cos(t),v=1-y*y;
          return [bend*v+side*width*Math.max(0,sin(t))**1.45*(1+.22*y),y];
        }));
      }
      break;
    }
    case 'cactus':{
      const lift=between(.3,.84);
      add([[-.27,1.42],[-.24,.4],[-.76,.4],[-1,.19],[-1,-.52],[-.67,-.52],[-.67,.02],[-.25,.02],
        [-.25,-1.11],[-.14,-1.3],[.05,-1.36],[.24,-1.14],[.24,-.28],[.59,-.28],[.59,-.28-lift],
        [.94,-.28-lift],[.94,-.14],[.67,.08],[.23,.08],[.27,1.42]]);
      break;
    }
    case 'mushroom':{
      const spots=[ellipse(-.42,-.28,.15),ellipse(.12,-.51,.17),ellipse(.52,-.24,.11)];
      add(loop(60,t=>[cos(t),sin(t)*(sin(t)<0?.84:.08)]),true,spots);
      add([[-.19,.08],[.19,.08],[.34,.87],[.19,1],[-.23,1],[-.34,.87]]);
      break;
    }
    case 'cloud':{
      const puffs=3+Math.floor(3*random()),cloud=[[-1,.23]];
      for(let i=0;i<puffs;i++){
        const height=between(.19,.34)+.26*sin(Math.PI*i/puffs);
        for(let k=0;k<=16;k++){
          const t=k*Math.PI/16;
          const x=-1+(2*i+1-cos(t))/puffs;
          const arch=.26*Math.max(0,1-x*x);
          cloud.push([x,.09-arch-height*sin(t)*.78]);
        }
      }
      cloud.push([1.08,.12],[1.04,.2],[.6,.24],[.21,.26],[-.4,.23]);
      add(cloud,false,[],'sky');
      break;
    }
    case 'star':case 'petals':{
      const n=5+Math.floor(random()*5);
      const inner=between(.35,.64);
      const points=kind==='petals'?radial(108,a=>.78+.22*cos(n*a)):radial(2*n,(_,i)=>i%2?inner:between(.91,1.1));
      add(points);
      break;
    }
    case 'cup':{
      add([[-1,-.6],[.53,-.6],[.51,-.4],[.99,-.4],[1.2,-.14],[1.09,.24],[.84,.43],[.36,.43],
        [.2,.7],[-.71,.7],[-.94,.32]],false,[[[.48,-.16],[.86,-.16],[.92,.01],[.75,.2],[.41,.2]]]);
      add(ellipse(-.22,.86,1.03,.1),true);
      break;
    }
    case 'sphere':{
      // The ground shadow is behind the ball, with more graphite at contact.
      const lines=[],length=between(1.36,1.86);
      for(let i=0;i<57;i++){
        const t=i/56,y=.59+.47*t;
        const reach=(length*.5+.18)*Math.sqrt(4*t*(1-t));
        const start=Math.max(Math.sqrt(Math.max(0,1-y*y)),length*.5-reach);
        const end=length*.5+reach;
        if(end<=start)continue;
        lines.push([[start,y],[end,y]]);
        if(y>.83&&y<1.01)lines.push([[start,y+.004],[start+(end-start)*.53,y+.004]]);
      }
      add(ellipse(0,0,1),false,[],'graphite',lines);
      parts.at(-1).shadowCount=lines.length;
      break;
    }
    case 'vase':case 'bottle':{
      const neck=between(.2,.39);
      if(kind==='bottle'&&artist.skill>.72){
        const shoulder=between(-.72,-.5),h=between(1.22,1.52);
        const edge=[[neck*1.08,-h],[neck*1.1,-h+.14],[neck,-h+.16],[neck,shoulder]];
        for(let i=1;i<=16;i++){
          const t=i/16;
          edge.push([neck+(.62-neck)*t*t*(3-2*t),shoulder+.46*t]);
        }
        edge.push([.62,1.01],[.6,1.08]);
        const foot=Array.from({length:21},(_,i)=>[.6*cos(i*Math.PI/20),1.08+.105*sin(i*Math.PI/20)]);
        const shine=[[-.44,-.02],[-.4,-.08],[-.41,.86],[-.45,.99]];
        const lines=[ellipse(0,-h,neck*1.07,.051),ellipse(0,1.03,.595,.086),
          [[-neck*.64,-h+.22],[-neck*.64,shoulder],[-.38,shoulder+.27]]];
        const rimLines=lines.length;
        for(let i=0;i<22;i++){
          const t=i/21;
          lines.push([[.6,1.04+t*.08],[.61+1.03*Math.sin(Math.PI*t),.94+t*.22]]);
        }
        add([...edge,...foot,...edge.slice().reverse().map(([x,y])=>[-x,y])],false,[shine],'glass',lines);
        parts.at(-1).shadowCount=lines.length-rimLines;
        break;
      }
      const rim=kind==='vase'?[[.48,-1],[neck,-.68],[.71,-.23],[.84,.21],[.68,.7],[.42,1]]:
        [[neck*1.2,-1.3],[neck*1.2,-1.12],[neck,-1.12],[neck,-.58],[.6,-.28],[.6,1.15]];
      const label=box(-.44,-.09,.88,.63);
      add([...rim,...rim.map(([x,y])=>[-x,y]).reverse()],false,[label],'green',
        kind==='bottle'?[[[-.5,.84],[-.5,-.21],[-neck,-.48]],ellipse(0,-1.25,neck*1.16,.06)]:[]);
      add(label,true,[],'ochre');
      break;
    }
    case 'umbrella':{
      const pole=between(-.11,.11);
      for(let i=0;i<4;i++){
        const l=i*.5-1,r=l+.5;
        const edge=x=>[x,Math.sqrt(Math.max(0,1-x*x))*.12];
        const top=x=>[x,-Math.sqrt(Math.max(0,1-x*x))*.74];
        const arc=Array.from({length:13},(_,k)=>top(l+k/24));
        add([...arc,...(i===3?[]:[edge(r)]),[(l+r)/2,-.08],...(i===0?[]:[edge(l)])],i===2);
      }
      add([[-.045,.125],[.045,.125],[pole+.045,.96],[pole-.06,1.11],[pole-.36,1.07],[pole-.38,.9],[pole-.26,.9],[pole-.19,.97],[pole-.045,.94]]);
      break;
    }
    case 'key':{
      add([[-.12,-.04],[.12,-.04],[.12,.68],[.53,.68],[.53,.91],[.32,.91],[.32,1.08],[.56,1.08],[.56,1.34],[-.12,1.34]]);
      add(ellipse(0,-.67,.63),true,[ellipse(0,-.67,.33)]);break;
    }
    case 'kite':{
      const p=[[0,-1],[.89,-.12],[0,1.52],[-.89,-.12]];
      for(let i=0;i<4;i++)parts.push({points:[p[i],p[(i+1)%4],[0,-.12]],remodel:true,accent:i===2});
      break;
    }
    case 'castle':{
      const battlement=(x,y,w)=>{
        const top=[];
        for(let i=0;i<3;i++){
          const u=x+i*w*.4;
          top.push([u,y],[u+w*.2,y]);
          if(i<2)top.push([u+w*.2,y+.17],[u+w*.4,y+.17]);
        }
        return [...top,[x+w,1],[x,1]];
      };
      const gate=arch(0,.91,.29,.84);
      add(battlement(-.6,-.42,1.2),false,[gate]);add(gate,true);
      for(const side of [-1,1]){
        const x=side*.91;
        add(battlement(x-.31,between(-1.22,-.92),.62),false,[arch(x,-.19,.104,.49)]);
      }
      break;
    }
    case 'church':{
      const door=arch(-.45,.91,.23,.7);
      add(box(-1,-.14,1.1,1.14),false,[door]);
      add([[-1.13,-.14],[-.49,-.84],[.1,-.14]],true);
      add(box(.1,-.83,.73,1.83),false,[arch(.465,-.05,.16,.55)]);
      add([[.03,-.83],[.47,-1.89],[.9,-.83]],true);
      add(door);break;
    }
    case 'bridge':{
      const n=2+Math.floor(random()*3),deck=[[-n,-.56],[n,-.56],[n,1]];
      for(let i=0;i<n;i++){
        const center=n-1-2*i;
        for(let j=0;j<=16;j++){
          const a=Math.PI*j/16;
          deck.push([center+.79*cos(a),1-1.21*sin(a)]);
        }
      }
      add(deck);add(box(-n-.19,-.84,2*n+.38,.28),true);break;
    }
    case 'mountains':{
      const peak=between(-.42,.42);
      add([[-1.4,.88],[peak,-1.05],[.18,.32],[.69,-.14],[1.43,.88]],false,[],'green');
      add([[peak,-1.05],[.51,-.78],[.18,.32]],true,[],'sky');
      break;
    }
    case 'wave':{
      const shift=random()*tau;
      const crest=k=>Array.from({length:48},(_,i)=>{
        const x=i/47;
        return [x,.086*sin(tau*x+shift)+.048*sin(tau*x*2.3)+.155*k];
      });
      for(let i=0;i<3;i++)add([...crest(i),...crest(i+1).reverse()],i===1);
      break;
    }
    case 'guitar':{
      const soundHole=ellipse(0,-.02,.205);
      const side=Array.from({length:33},(_,i)=>{
        const a=i*Math.PI/32;
        return [sin(a)*(.72+.23*cos(a)+.23*cos(4*a)),.2+cos(a)];
      });
      side[0][0]=side[32][0]=0;
      add([...side,...side.slice(1,-1).reverse().map(([x,y])=>[-x,y])],false,[soundHole]);
      add(box(-.106,-2.15,.212,1.35),true);
      add([[-.105,-2.15],[-.23,-2.71],[.23,-2.71],[.105,-2.15]]);
      break;
    }
    case 'chair':{
      add([[-.79,.25],[-.79,-1.2],[.79,-1.2],[.79,.25],[.56,.25],[.56,-.92],[-.56,-.92],[-.56,.25]]);
      add(box(-.95,.25,1.9,.26),true);
      for(const x of [-.7,.7])add([[x-.12,.51],[x+.12,.51],[x*1.17+.085,1.5],[x*1.17-.085,1.5]]);
      break;
    }
    case 'face':case 'monster':{
      const distance=between(.28,.4);
      const eyes=[-1,1].map(d=>ellipse(d*distance,-.18,.175,between(.14,.25)));
      const grin=loop(32,a=>[.42*cos(a),.38+.16*sin(a)**2+.095*sin(a)]);
      const head=kind==='face'?ellipse(0,0,.87,1.07):
        radial(96,a=>.93+.1*cos(7*a)+.066*sin(5*a));
      add(head,false,[...eyes,grin]);
      for(const eye of eyes)add(eye,true);
      add(grin);break;
    }
    case 'hand':{
      const palm=[[-.6,.98],[-.7,.29],[-1.16,-.16],[-1.12,-.36],[-.98,-.39],[-.6,-.14]];
      for(let i=0;i<4;i++){
        const x=i*.34-.45,y=-[.94,1.18,1.02,.66][i]*between(.9,1.12);
        for(let j=0;j<=8;j++)palm.push([x-.145*cos(j*Math.PI/8),y-.145*sin(j*Math.PI/8)]);
        if(i<3)palm.push([x+.17,-.27]);
      }
      add([...palm,[.69,.36],[.48,.98]]);break;
    }
    case 'ribbon':{
      add([[-1.23,-.96],[.52,-.96],[1,-.34],[-.74,-.34]]);
      add([[1,-.34],[-.59,.4],[-1,.4],[.1,-.34]],true);
      add([[-1,.4],[.74,.4],[1.23,1],[-.51,1]]);break;
    }
    case 'cross':{
      const r=between(.24,.53);
      add([[-r,-1],[r,-1],[r,-r],[1,-r],[1,r],[r,r],[r,1],[-r,1],[-r,r],[-1,r],[-1,-r],[-r,-r]]);break;
    }
    case 'moon':{
      const inner=between(.27,.64);
      add(loop(64,t=>[sin(t)*(sin(t)>0?-inner:1),cos(t)]));break;
    }
    case 'spiral':{
      const turns=between(1.55,2.6),band=.54/turns;
      const edge=d=>Array.from({length:105},(_,i)=>{
        const t=i/104,a=t*turns*tau,r=.12+t+d;
        return [cos(a)*r,sin(a)*r];
      });
      add([...edge(0),...edge(band).reverse()]);break;
    }
    case 'frame':case 'nested':{
      const sides=4+Math.floor(random()*5);
      const ring=r=>radial(sides,()=>r);
      add(ring(1),false,[ring(.72)]);
      if(kind==='nested'){add(ring(.6),true,[ring(.39)]);add(ring(.28));}
      break;
    }
    case 'steps':{
      const n=3+Math.floor(random()*6),steps=[[0,0]];
      for(let i=0;i<n;i++)steps.push([i,i+1],[i+1,i+1]);
      steps.push([n,0]);add(steps);break;
    }
    case 'drop':add(loop(56,a=>[sin(a)*(.69-.45*cos(a)),-cos(a)]));break;
    case 'splash':{
      const k=between(0,tau);
      add(radial(80,a=>.77+.17*sin(3*a+k)+.1*sin(7*a-k)+.11*cos(4*a)));break;
    }
    case 'polygon':{
      // Fold a paper shape along one seam. The two planes can later
      // be joined again or split without changing its silhouette.
      const n=3+Math.floor(random()*6),ring=radial(n,()=>1),mid=Math.floor(n/2);
      const seam=ring[mid].map((v,k)=>(v+ring[mid+1][k])/2);
      parts.push({points:[...ring.slice(0,mid+1),seam],remodel:true},
        {points:[ring[0],seam,...ring.slice(mid+1)],remodel:true});
      break;
    }
  }
  return parts;
}

const inkSketchLetters={capital:'ABCDEFGHIJKLMNOPQRSTUVWXYZ',lower:'abdeghimnopqrsu',number:'0123456789',symbol:'+?!'};

function inkLetter(char, random) {
  // The first outline is the silhouette. Subsequent outlines are counters.
  const glyphs = {
    A: ['0 10 2.8 0 5.9 0 8.8 10 6.2 10 5.6 7.7 3 7.7 2.4 10', '3.5 5.8 5.1 5.8 4.3 2.6'],
    B: ['.3 0 5.1 0 7.3 .8 8 2.5 7.6 4 6.7 4.8 7.8 5.6 8.3 7.2 7.7 9.1 5.4 10 .2 10', '2.7 1.8 2.7 3.9 4.8 3.9 5.6 3.4 5.6 2.4 4.8 1.8', '2.7 5.9 2.7 8.1 5 8.1 5.8 7.5 5.8 6.5 5 5.9'],
    C: ['7.9 1.1 6.7 3 5.2 2.1 3.7 2.2 2.7 3.1 2.4 5.1 2.8 7.2 4 8 5.4 8 7 7 8.1 8.9 5.9 10 3.3 10 1.3 9 .2 6.9 .1 3.9 .8 1.8 2.9 0 5.8 0'],
    D: ['.2 0 4.7 0 7.1 1 8.3 3.1 8.5 5.5 7.8 8.1 6.7 9.4 4.5 10 .2 10', '2.7 2.1 2.7 7.9 4.3 7.9 5.4 7.2 5.9 5.1 5.6 3.3 4.4 2.1'],
    E: ['.2 0 7.6 0 7.6 2.2 2.8 2.2 2.8 3.9 6.9 3.9 6.9 6 2.8 6 2.8 7.8 7.8 7.8 7.8 10 .2 10'],
    F: ['.2 0 7.7 0 7.7 2.2 2.9 2.2 2.9 4.3 6.8 4.3 6.8 6.5 2.9 6.5 2.9 10 .2 10'],
    G: ['8 1.1 6.7 3 5.3 2.2 3.8 2.2 2.8 3.2 2.5 5.4 2.9 7.1 4 8 5.7 8 6.2 7.5 6.2 6.4 4.5 6.4 4.5 4.7 8.5 4.7 8.5 8.6 6.5 10 3.4 10 1.4 9.1 .3 6.9 .1 4.1 .8 1.7 3 0 5.9 0'],
    H: ['.2 0 2.8 0 2.8 3.7 5.9 3.7 5.9 0 8.4 0 8.4 10 5.9 10 5.9 6 2.8 6 2.8 10 .2 10'],
    I: ['.5 0 7 0 7 2 5 2 5 8 7 8 7 10 .5 10 .5 8 2.4 8 2.4 2 .5 2'],
    J: ['2.3 0 7.9 0 7.9 6.9 7.5 8.7 6.1 9.9 3.7 10.2 1.5 9.4 .3 7.6 2.2 6.4 3.3 7.7 4.6 7.9 5.2 7.3 5.2 2.1 2.3 2.1'],
    K: ['.2 0 2.8 0 2.8 4 5.9 0 8.8 0 5.4 4.4 9 10 6.1 10 3.8 6.3 2.8 7.5 2.8 10 .2 10'],
    L: ['.2 0 2.9 0 2.9 7.6 7.7 7.6 7.7 10 .2 10'],
    M: ['.2 10 .2 0 3 0 4.9 4.1 6.9 0 9.6 0 9.6 10 7.2 10 7.2 4.3 5.8 7.3 4 7.3 2.6 4.3 2.6 10'],
    N: ['.2 10 .2 0 2.7 0 6 5.7 6 0 8.5 0 8.5 10 6 10 2.7 4.3 2.7 10'],
    O: ['2.6 0 6 0 7.7 1.1 8.6 3 8.7 6.8 7.8 8.8 6 10 2.7 10 .8 8.8 .1 6.6 .1 3.3 .9 1.2', '3.6 2.2 2.8 3 2.6 5 2.9 7.1 3.7 7.8 5.2 7.8 6 7 6.2 4.9 5.9 2.9 5.2 2.2'],
    P: ['.2 10 .2 0 5.4 0 7.5 .8 8.3 2.5 8.2 4.6 7.1 5.9 5.2 6.5 2.8 6.5 2.8 10', '2.8 2 2.8 4.5 4.9 4.5 5.7 3.9 5.7 2.6 5 2'],
    Q: ['2.6 0 6 0 7.7 1.1 8.6 3 8.7 6.7 8.1 8.1 9.2 9.2 7.7 10.9 6.6 9.8 5.8 10 2.7 10 .8 8.8 .1 6.6 .1 3.3 .9 1.2', '3.6 2.2 2.8 3 2.6 5 2.9 7.1 3.7 7.8 4.8 7.8 4 7 5.1 5.8 6 6.5 6.2 4.9 5.9 2.9 5.2 2.2'],
    R: ['.2 10 .2 0 5.5 0 7.5 .8 8.3 2.5 8.2 4.3 7.3 5.6 6.2 6.1 8.7 10 5.7 10 3.7 6.5 2.8 6.5 2.8 10', '2.8 2 2.8 4.5 4.9 4.5 5.7 3.9 5.7 2.6 5 2'],
    S: ['8 1.1 6.8 3 4.9 2 3.5 2 2.9 2.5 3.2 3.3 6.7 4.5 8 5.7 8.3 7.1 7.7 8.8 6 9.9 3.2 10.1 .3 8.9 1.3 6.9 3.3 8 5.1 8.1 5.7 7.5 5.4 6.7 2 5.5 .5 4.2 .3 2.5 1.1 .9 3 0 5.7 0'],
    T: ['0 0 8.6 0 8.6 2.3 5.6 2.3 5.6 10 3 10 3 2.3 0 2.3'],
    U: ['.2 0 2.8 0 2.8 6.6 3.2 7.6 4.3 8 5.5 7.6 5.9 6.7 5.9 0 8.5 0 8.5 6.9 7.8 8.9 6.2 9.9 2.9 10.1 1 9 .2 7.1'],
    V: ['0 0 2.7 0 4.6 7 6.5 0 9.1 0 6.1 10 3 10'],
    W: ['0 0 2.6 0 3.6 6.7 5 1.9 7.1 1.9 8.5 6.7 9.5 0 12.1 0 10.2 10 7.4 10 6 5.5 4.7 10 1.9 10'],
    X: ['.1 0 3 0 4.5 2.8 6 0 8.8 0 5.9 4.7 9.1 10 6.1 10 4.4 6.8 2.7 10 0 10 3 4.9'],
    Y: ['0 0 2.9 0 4.5 3.5 6.2 0 9 0 5.8 6.1 5.8 10 3.2 10 3.2 6.1'],
    Z: ['.4 0 8.2 0 8.2 2 3.5 7.7 8.3 7.7 8.3 10 .2 10 .2 8.1 4.9 2.3 .4 2.3'],
    0: ['2.5 0 5.7 0 7.4 1 8.2 2.9 8.2 7 7.4 9.1 5.7 10 2.5 10 .8 9 .1 7 .1 3 .8 1.1', '3.4 2.1 2.8 2.8 2.6 5.8 4.8 2.2', '5.7 4.1 3.5 7.8 4.8 7.9 5.5 7.2'],
    1: ['.8 2.5 3.5 0 5.8 0 5.8 7.9 7.7 7.9 7.7 10 1.1 10 1.1 7.9 3.3 7.9 3.3 3 2 4'],
    2: ['.2 1.4 2.1 .2 4.7 0 6.8 .7 7.9 2.2 7.7 4.1 6.7 5.5 3.6 7.8 8 7.8 8 10 .2 10 .2 8.1 4.9 4.2 5.4 3.3 5 2.4 4 2.1 2.7 2.3 1.5 3.2'],
    3: ['.3 1.2 2.4 0 5.2 0 7.4 .9 8 2.5 7.5 4.1 6.4 4.8 7.8 5.7 8.2 7.2 7.6 8.9 5.8 10 2.6 10 .2 8.8 1.3 7 3 7.9 4.9 7.9 5.7 7.2 5.4 6.4 4.7 6 2.8 6 2.8 4 4.5 4 5.3 3.6 5.4 2.7 4.6 2.1 3 2.1 1.5 3'],
    4: ['4.8 0 7.6 0 7.6 6 8.8 6 8.8 8 7.6 8 7.6 10 5.2 10 5.2 8 .1 8 .1 6.1', '2.8 6 5.2 6 5.2 2.8'],
    5: ['.8 0 7.7 0 7.7 2.2 3.1 2.2 2.9 3.9 4.8 3.6 6.7 4.1 7.9 5.5 8 7.5 7.1 9.1 5.3 10 2.4 10 .1 8.8 1.3 7 3 7.9 4.6 7.9 5.4 7.3 5.4 6.4 4.7 5.8 3.3 5.7 2.3 6.1 .5 5.3'],
    6: ['7.8 1.1 6.4 2.8 5.1 2.1 3.7 2.1 2.8 2.9 2.5 4.2 4.3 3.7 6.3 4 7.7 5 8.1 6.7 7.6 8.6 6.3 9.7 4.2 10.1 2.1 9.8 .7 8.6 .1 6.6 .2 3.6 1.1 1.5 2.8 .2 5.5 0', '2.6 6.2 2.7 7.3 3.3 8 4.8 8 5.5 7.4 5.5 6.4 4.8 5.8 3.5 5.8'],
    7: ['.1 0 8.1 0 8.1 2 4.4 10 1.7 10 5.4 2.3 .1 2.3'],
    8: ['2.4 .1 5.8 0 7.4 .9 8 2.4 7.6 3.8 6.6 4.7 7.8 5.7 8.2 7.1 7.7 8.7 6.4 9.7 4.1 10.1 1.8 9.7 .5 8.7 0 7.3 .4 5.7 1.6 4.7 .6 3.8 .3 2.4 .9 1', '2.8 2.4 2.8 3.3 3.5 3.9 4.7 3.9 5.5 3.3 5.5 2.4 4.7 1.9 3.5 1.9', '2.6 6.6 2.6 7.6 3.4 8.2 4.9 8.2 5.7 7.6 5.7 6.6 4.9 5.9 3.4 5.9'],
    9: ['2.1 .3 4.2 0 6.3 .3 7.7 1.5 8.3 3.5 8.2 6.5 7.3 8.6 5.6 9.9 2.9 10.1 .7 9 2.1 7.3 3.3 8 4.7 8 5.6 7.2 5.9 5.9 4.1 6.4 2.1 6.1 .7 5.1 .3 3.4 .8 1.5', '2.9 2.7 2.9 3.7 3.6 4.3 4.9 4.3 5.8 3.9 5.7 2.8 5.1 2.1 3.6 2.1'],
    '+': ['2.8 1.3 5.1 1.3 5.1 3.9 7.8 3.9 7.8 6.1 5.1 6.1 5.1 8.9 2.8 8.9 2.8 6.1 .2 6.1 .2 3.9 2.8 3.9'],
    '?': ['.3 1.4 2.3 .2 5.2 0 7.4 .8 8.2 2.3 8 4 6.8 5.4 4.9 6.5 4.9 7.6 5.8 7.8 5.8 10 3.2 10 3.2 7.8 4 7.6 4 6.8 3.1 6.8 3.1 5.5 5.2 4 5.6 3 5.1 2.3 3.8 2.2 2.4 2.5 1.5 3.2'],
    '!': ['.2 0 3.4 0 2.8 6.9 2.2 7.1 2.2 7.7 3.2 7.9 3.2 10 .4 10 .4 7.9 1.5 7.7 1.5 7.1 .9 6.9'],
    a: ['.6 3.2 2.7 2.3 5.3 2.3 7 3.1 7.6 4.8 7.6 10 5.5 10 5.3 9.4 4.2 10.1 2 10.1 .6 9.3 .2 8 .6 6.5 2 5.7 5.1 5.5 5 4.7 4.3 4.4 3 4.4 1.6 5', '2.7 7.6 2.7 8.3 3.4 8.7 4.3 8.5 5.1 7.9 5.1 7.1 3.4 7.2'],
    b: ['.2 0 2.7 0 2.7 3.1 4.1 2.3 5.9 2.3 7.4 3.1 8.1 4.6 8.2 7.4 7.6 9 6.1 10 4.2 10.1 2.5 9.3 2.4 10 .2 10', '2.7 5.1 2.7 7.3 3.6 8.1 4.7 8.1 5.6 7.2 5.6 5.2 4.8 4.4 3.6 4.4'],
    d: ['5.6 0 8.1 0 8.1 10 5.9 10 5.8 9.3 4.1 10.1 2.2 10 .7 9 .1 7.4 .2 4.6 .9 3.1 2.4 2.3 4.2 2.3 5.6 3.1', '2.7 5.2 2.7 7.2 3.6 8.1 4.7 8.1 5.6 7.3 5.6 5.1 4.7 4.4 3.5 4.4'],
    e: ['2.6 2.4 5.6 2.4 7.2 3.4 7.9 5.1 7.9 6.9 2.7 6.9 3.2 7.8 4.3 8.1 5.6 8 6.8 7.4 7.8 8.9 5.8 10 2.9 10 1 9 .2 7.2 .2 4.9 1 3.4', '2.8 5.4 5.5 5.4 5.2 4.5 4.2 4.1 3.2 4.5'],
    g: ['5.8 2.4 8.2 2.4 8.2 10.5 7.7 11.8 6 12.9 3.3 13 1 12.1 2 10.4 3.5 11 4.9 11 5.6 10.5 5.7 9 4.1 9.8 2.4 9.7 .8 8.8 .2 7.3 .2 4.9 .9 3.2 2.5 2.3 4.2 2.3 5.7 3', '2.7 5.3 2.7 7 3.5 7.8 4.7 7.8 5.6 7.1 5.6 5.1 4.7 4.4 3.5 4.4'],
    h: ['.2 0 2.7 0 2.7 3.2 4 2.3 5.9 2.3 7.3 3.1 7.8 4.8 7.8 10 5.3 10 5.3 5.5 5 4.7 4 4.4 2.7 5.2 2.7 10 .2 10'],
    i: ['.1 .2 2.9 .2 2.9 2 1.9 2.1 1.9 2.8 2.8 2.9 2.8 10 .2 10 .2 2.9 1.1 2.8 1.1 2.1 .1 2'],
    m: ['.2 2.4 2.5 2.4 2.6 3.2 3.8 2.3 5.4 2.3 6.6 3.2 7.9 2.3 9.8 2.3 11.2 3.2 11.7 4.9 11.7 10 9.2 10 9.2 5.3 8.8 4.6 8 4.5 7.2 5.2 7.2 10 4.7 10 4.7 5.3 4.3 4.6 3.5 4.5 2.7 5.2 2.7 10 .2 10'],
    n: ['.2 2.4 2.5 2.4 2.6 3.2 4 2.3 5.9 2.3 7.3 3.1 7.8 4.8 7.8 10 5.3 10 5.3 5.5 5 4.7 4 4.4 2.7 5.2 2.7 10 .2 10'],
    o: ['2.7 2.3 5.6 2.3 7.4 3.3 8.1 5.1 8.1 7.3 7.4 9.1 5.6 10.1 2.7 10.1 .9 9.1 .2 7.3 .2 5.1 .9 3.3', '3.6 4.4 2.8 5.2 2.7 7.1 3.5 8 4.8 8 5.6 7.1 5.6 5.3 4.8 4.4'],
    p: ['.2 2.4 2.5 2.4 2.6 3.2 4.1 2.3 5.9 2.3 7.4 3.1 8.1 4.6 8.2 7.4 7.6 9 6.1 10 4.2 10.1 2.7 9.4 2.7 12.9 .2 12.9', '2.7 5.1 2.7 7.3 3.6 8.1 4.7 8.1 5.6 7.2 5.6 5.2 4.8 4.4 3.6 4.4'],
    q: ['5.8 2.4 8.1 2.4 8.1 12.9 5.6 12.9 5.6 9.4 4.1 10.1 2.2 10 .7 9 .1 7.4 .2 4.6 .9 3.1 2.4 2.3 4.2 2.3 5.7 3.2', '2.7 5.2 2.7 7.2 3.6 8.1 4.7 8.1 5.6 7.3 5.6 5.1 4.7 4.4 3.5 4.4'],
    r: ['.2 2.4 2.5 2.4 2.6 3.5 3.6 2.6 4.7 2.3 6 2.6 5.6 4.9 4.4 4.6 3.4 5 2.7 5.8 2.7 10 .2 10'],
    s: ['7 3.2 6 4.8 4.5 4.2 3.2 4.2 2.8 4.6 3.1 5.1 5.9 5.9 7 6.7 7.2 7.9 6.7 9.1 5.3 9.9 2.9 10.1 .2 9.2 1.2 7.5 2.9 8.2 4.4 8.3 4.8 7.9 4.5 7.4 1.7 6.7 .6 5.8 .4 4.6 .9 3.4 2.3 2.5 4.7 2.3'],
    u: ['.2 2.4 2.7 2.4 2.7 6.9 3 7.7 4 8 5.3 7.2 5.3 2.4 7.8 2.4 7.8 10 5.5 10 5.4 9.2 4 10.1 2.1 10.1 .7 9.3 .2 7.6'],
  };

  const shapes = glyphs[char] || glyphs[String(char).toUpperCase()] || glyphs['?'];
  const slant = (random() - 0.5) * 0.18;
  const width = 0.9 + random() * 0.2;
  const height = 0.96 + random() * 0.08;
  const rounding = 0.12 + random() * 0.2;
  return shapes.map((shape, index) => {
    const values = shape.split(' ').map(Number);
    const points = [];
    for (let i = 0; i < values.length; i += 2) points.push([values[i], values[i + 1]]);

    const outline = points.flatMap(([x, y], i) => {
      const before = points[(i + points.length - 1) % points.length];
      const after = points[(i + 1) % points.length];
      const cut = (neighbor) => {
        const dx = neighbor[0] - x;
        const dy = neighbor[1] - y;
        const ratio = Math.min(0.22, rounding / Math.hypot(dx, dy));
        return [x + dx * ratio, y + dy * ratio];
      };
      const start = cut(before);
      const end = cut(after);
      const midpoint = [(start[0] + 2 * x + end[0]) / 4, (start[1] + 2 * y + end[1]) / 4];
      return [start, midpoint, end].map(([px, py]) => [px * width + slant * (5 - py), py * height]);
    });

    // Opposite winding makes counters work with either standard fill rule.
    const area = outline.reduce((sum, [x, y], i) => {
      const [nextX, nextY] = outline[(i + 1) % outline.length];
      return sum + x * nextY - y * nextX;
    }, 0);
    return (area > 0) === (index === 0) ? outline : outline.reverse();
  });
}

function inkCreature(kind, random, artist = {}) {
  const parts = [];
  const path = (start, ...segments) => {
    const points = [start];
    let [x, y] = start;
    for (const segment of segments) {
      if (segment.length === 2) {
        points.push(segment);
        [x, y] = segment;
        continue;
      }
      const [a, b, c, d, endX, endY] = segment;
      for (let i = 1; i <= 12; i += 1) {
        const t = i / 12;
        const u = 1 - t;
        points.push([
          u ** 3 * x + 3 * u ** 2 * t * a + 3 * u * t ** 2 * c + t ** 3 * endX,
          u ** 3 * y + 3 * u ** 2 * t * b + 3 * u * t ** 2 * d + t ** 3 * endY
        ]);
      }
      x = endX;
      y = endY;
    }
    if (x === start[0] && y === start[1]) points.pop();
    return points;
  };
  const oval = (x, y, rx, ry, tilt = 0) => Array.from({ length: 28 }, (_, i) => {
    const t = i * Math.PI / 14;
    const u = rx * Math.cos(t);
    const v = ry * Math.sin(t);
    return [x + u * Math.cos(tilt) - v * Math.sin(tilt),
      y + u * Math.sin(tilt) + v * Math.cos(tilt)];
  });
  const add = (points, accent = false, holes = []) => parts.push({ points, holes, accent });
  const vary = (min, max) => min + (max - min) * random();
  const error = artist.error || 0;

  if (kind === 'fish') {
    const variant = inkAnimalVariant(kind, artist, random, ['perch', 'minnow', 'angelfish']);
    const eye = oval(45, -8, vary(8, 10), 8);
    const finHeight = vary(-63, -51);
    const profiles = {
      perch: {
        body: [[-50, -25, -44, -29, -34, -31], [24, -33],
          [62, -35, 80, -15, 88, 0], [73, 22, 42, 40, 8, 39],
          [-25, 39, -50, 26, -64, 14]],
        tail: [[-86, 31, -108, 39, -111, 31],
          [-95, 15, -92, -6, -112, -31], [-100, -38, -76, -23, -64, -12]],
        fin: [[-22, -44, -7, -54, 11, finHeight], [19, -61, 11, -43, 24, -33]],
      },
      minnow: {
        body: [[-52, -18, -45, -21, -34, -23], [24, -25],
          [56, -27, 93, -14, 108, -4], [68, 15, 35, 22, 5, 22],
          [-28, 23, -54, 19, -64, 14]],
        tail: [[-80, 29, -99, 44, -124, 45], [-105, 31, -98, 14, -92, 2],
          [-101, -13, -113, -25, -127, -39], [-105, -38, -78, -23, -64, -12]],
        fin: [[-14, -28, 1, -40, 17, finHeight + 12], [13, -35, 18, -29, 24, -25]],
      },
      angelfish: {
        body: [[-48, -31, -39, -42, -34, -49], [24, -50],
          [45, -48, 56, -18, 80, -2], [59, 6, 45, 35, 15, 51],
          [0, 63, -40, 31, -64, 14]],
        tail: [[-83, 20, -103, 41, -116, 37], [-123, 24, -125, -21, -116, -34],
          [-106, -40, -81, -18, -64, -12]],
        fin: [[-31, -69, -7, -80, -5, finHeight - 32],
          [0, -87, 9, -72, 24, -50]],
      },
    };
    const { body, tail, fin } = profiles[variant];
    add(path([-64, -12], ...body), false, [eye]);
    add(path([-64, 14], ...tail).map(([x, y]) => [-64 + (x + 64) * (1 + error * 0.68), y]), true);
    add(path(body[0].slice(-2), ...fin), true);
    add(eye, true);
  } else if (kind === 'bird') {
    const variant = inkAnimalVariant(kind, artist, random, ['songbird', 'swallow', 'duck']);
    const eye = oval(56, -35, 7, 7);
    const wing = path([-52, -3], [-24, -19, 12, -14, 32, 4],
      [18, 29, -23, 35, -52, -3]);
    const crown = vary(-74, -61);
    const profiles = {
      songbird: {
        body: [[81, 3, 64, 25, 34, 38], [-10, 57, -48, 34, -62, 19],
          [-90, 19, -111, 11, -117, -2], [-94, 4, -76, 3, -60, -3],
          [-34, -23, -7, -15, 21, -24], [38, -64, 68, crown, 82, -43]],
        beak: [[101, -42, 108, -36, 111, -32], [102, -30, 92, -29, 82, -28]],
      },
      swallow: {
        body: [[82, -3, 63, 23, 34, 31], [-8, 44, -46, 29, -68, 16],
          [-88, 23, -106, 33, -130, 40], [-113, 27, -100, 15, -92, 8],
          [-112, 0, -130, -15, -138, -22], [-105, -13, -86, -5, -61, -6],
          [-46, -20, -1, -24, 27, -32], [44, -60, 72, crown + 5, 82, -43]],
        beak: [[98, -43], [93, -37, 87, -32, 82, -28]],
      },
      duck: {
        body: [[74, -15, 63, -4, 77, 9], [70, 35, 26, 49, -13, 44],
          [-49, 43, -88, 35, -108, 11], [-120, -7], [-100, -3, -90, -5, -75, -10],
          [-57, -24, -12, -28, 23, -19], [26, -48, 38, crown, 56, -62],
          [72, -61, 80, -54, 82, -43]],
        beak: [[101, -45, 117, -46, 120, -39], [125, -28, 103, -25, 82, -28]],
      },
    };
    const { body, beak } = profiles[variant];
    add(path([82, -43], [82, -28], ...body), false, [wing, eye]);
    add(path([82, -43], ...beak).map(([x, y]) => [82 + (x - 82) * (1 + error * 0.75), y]), true);
    add(wing, true);
    add(eye, true);
  } else if (kind === 'cat') {
    const leftEye = oval(-30, 2, 9+6*(artist.error??0), 12+5*(artist.error??0), -0.2);
    const rightEye = oval(30, 1, 9, 12, 0.17);
    const nose = path([-11, 18], [-8, 13, 8, 13, 11, 18], [8, 24, 3, 26, 0, 26],
      [-3, 26, -8, 24, -11, 18]);
    add(path([-67, -27], [-32, -36], [-15, -44, 13, -45, 31, -36], [64, -28],
      [76, -11, 81, 10, 73, 26], [62, 54, 25, 59, 0, 57],
      [-32, 59, -65, 50, -76, 27], [-84, 10, -82, -12, -67, -27]),
    false, [leftEye, rightEye, nose]);
    add(path([-67, -27], [-73, -46, -67, -66, -61, vary(-77, -68)],
      [-50, -69, -38, -47, -32, -36]), true);
    add(path([31, -36], [43, -52, 55, -68, 65, vary(-80, -69)],
      [71, -67, 72, -48, 64, -28]), true);
    add(leftEye, true);
    add(rightEye, true);
    add(nose, true);
  } else if (kind === 'butterfly') {
    const variant = inkAnimalVariant(kind, artist, random, ['roundwing', 'swallowtail', 'commas']);
    const profiles = {
      roundwing: {
        upper: [[22, -67, 53, -81, 78, -71], [108, -59, 103, -25, 74, -9]],
        lower: [[28, 3, 70, 5, 77, 28], [89, 53, 63, 72, 38, 65]],
      },
      swallowtail: {
        upper: [[24, -71, 64, -88, 107, -91], [111, -59, 100, -32, 74, -9]],
        lower: [[29, 5, 72, 5, 75, 31], [78, 44, 62, 45, 56, 54],
          [51, 63, 60, 76, 52, 91], [48, 78, 45, 70, 38, 65]],
      },
      commas: {
        upper: [[17, -60, 36, -73, 58, -77], [61, -70, 82, -71, 92, -62],
          [91, -52, 105, -48, 102, -36], [93, -32, 92, -19, 74, -9]],
        lower: [[28, 3, 62, 4, 69, 18], [58, 24, 77, 37, 68, 48],
          [55, 48, 58, 70, 38, 65]],
      },
    };
    const profile = profiles[variant];
    for (const side of [-1, 1]) {
      const width = vary(0.87, 1.12);
      const loft = vary(0.86, 1.12);
      const place = (points, span = 1) => points.map(([x, y]) => [side * (8 + x * width * span), y]);
      const lofted = (segments) => segments.map(segment =>
        segment.map((value, i) => i % 2 ? value * loft : value));
      const upper = path([0, -32], ...lofted(profile.upper), [56, -2 * loft, 28, -4 * loft, 0, -3]);
      const lower = path([0, 2], ...lofted(profile.lower), [16, 61 * loft, 7, 46 * loft, 0, 34]);
      add(place(upper, side === -1 ? 1 + error * 0.64 : 1));
      add(place(lower), true);
    }
    add(path([-8, -37], [8, -47, 8, -38, 8, -37], [8, 35],
      [8, 52, -8, 54, -8, 35]), true);
  } else if (kind === 'eye') {
    const iris = oval(2, -1, vary(27, 33), 31, -0.22);
    const pupil = oval(4, -1, 13, 18, 0.12);
    add(path([-95, 4], [-67, -15, -44, -48, -4, -47],
      [37, -50, 64, -21, 95, -5], [74, 21, 34, 44, -3, 43],
      [-44, 44, -74, 21, -95, 4]), false, [iris]);
    add(iris, true, [pupil]);
    add(pupil);
  } else if (kind === 'snail') {
    const variant = inkAnimalVariant(kind, artist, random, ['dome', 'spire', 'flat-coil']);
    const eye = oval(68, 5, 8, 7);
    const profiles = {
      dome: [[-99, 14, -98, -33, -66, -56], [-34, -78, 8, -58, 23, -31],
        [41, -4, 35, 21, 19, 35]],
      spire: [[-93, 19, -96, -7, -79, -40], [-61, -73, -49, -66, -38, -101],
        [-26, -82, 4, -73, 21, -43], [45, -17, 42, 18, 19, 35]],
      'flat-coil': [[-112, 29, -107, 2, -90, -9], [-62, -27, 7, -32, 26, -5],
        [40, 14, 31, 30, 19, 35]],
    };
    const shell = path([-75, 35], ...profiles[variant]);
    const spiral = [];
    const reach = vary(1.02, 1.19) * Math.PI * 2;
    for (const edge of [1, -1]) {
      for (let i = 0; i <= 48; i += 1) {
        const t = edge > 0 ? i / 48 : 1 - i / 48;
        const angle = 0.2 + reach * t;
        const radius = 4 + 39 * t + edge * (2.4 + 2.6 * t);
        const curlY = radius * Math.sin(angle);
        const y = variant === 'flat-coil' ? 4 + curlY * 0.48 : -14 + curlY;
        spiral.push([-33 + radius * Math.cos(angle), y]);
      }
    }
    const height = 1 + error * 0.56;
    const resize = (points) => points.map(([x, y]) => [x, 35 + (y - 35) * height]);
    const curl = resize(spiral);
    add(resize(shell), false, [curl]);
    add(curl, true);
    add(path([-75, 35], [19, 35], [35, 35, 37, 16, 45, 2],
      [56, -17, 84, -19, 94, -2], [106, 17, 84, 42, 61, 51],
      [28, 64, -30, 58, -67, 55], [-84, 54, -100, 48, -108, 39],
      [-95, 41, -84, 38, -75, 35]), true, [eye]);
    add(eye);
  }

  const width = vary(0.88, 1.13);
  const height = vary(0.85, 1.16);
  const lean = vary(-0.1, 0.1);
  const transform = (points) => points.map(([x, y]) => [x * width + y * lean, y * height]);
  return parts.map(({ points, holes, accent }) => ({
    points: transform(points),
    holes: holes.map(transform),
    accent
  }));
}

function inkSolid(kind, random, artist={}) {
  const cone = kind === 'cone';
  const round = cone || kind === 'cylinder';
  const vertices = [], faces = [];
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
  const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0],
  ];
  const unit = (a) => a.map((v) => v / Math.hypot(...a));
  const add = (x, y, z) => vertices.push([x, y, z]) - 1;
  const ring = (count, y, radius, offset = 0) => Array.from({ length: count }, (_, i) => {
    const angle = offset + 2 * Math.PI * i / count;
    return add(radius * Math.cos(angle), y, radius * Math.sin(angle));
  });
  const strip = (a, b) => a.forEach((v, i) => {
    const j = (i + 1) % a.length;
    faces.push([v, a[j], b[j], b[i]]);
  });
  const fan = (a, tip) => a.forEach((v, i) => faces.push([v, a[(i + 1) % a.length], tip]));

  if (kind === 'prism') {
    const a = [add(-0.91, -0.64, -0.87), add(0.91, -0.64, -0.87), add(0, 0.97, -0.87)];
    const b = a.map((i) => add(vertices[i][0], vertices[i][1], 0.87));
    faces.push(a, b);
    strip(a, b);
  } else if (kind === 'pyramid') {
    const base = ring(4, -0.76, 1.24, Math.PI / 4);
    faces.push(base);
    fan(base, add(0, 1.08, 0));
  } else if (kind === 'crystal') {
    const a = ring(5, -0.66, 0.68), b = ring(5, 0.47, 0.68);
    strip(a, b);
    fan(a, add(0, -1.02, 0));
    fan(b, add(0, 1.13, 0));
  } else if (kind === 'octahedron') {
    const equator = ring(4, 0, 1.08);
    fan(equator, add(0, -1.13, 0));
    fan(equator, add(0, 1.13, 0));
  } else if (!round) {
    const a = ring(4, -0.85, 1.2, Math.PI / 4), b = ring(4, 0.85, 1.2, Math.PI / 4);
    faces.push(a, b);
    strip(a, b);
  }

  // The origin is interior, so each face normal can be oriented without relying on winding.
  const mesh = faces.map((indices) => {
    const [a, b, c] = indices.map((i) => vertices[i]);
    const normal = unit(cross(sub(b, a), sub(c, a)));
    return dot(normal, a) > 0 ? { indices, normal } : {
      indices: [...indices].reverse(), normal: normal.map((v) => -v),
    };
  });
  const shadowLines = (points, outline, floor, light, project) => {
    const footprint = inkHull(points.map(p => project(p.map((v, i) => v - (p[1] - floor) * light[i] / light[1]))));
    const scan = (polygon, y) => {
      const hits = [];
      polygon.forEach(([x, v], i) => {
        const [u, b] = polygon[(i + 1) % polygon.length];
        if ((v > y) !== (b > y)) hits.push(x + (u - x) * (y - v) / (b - v));
      });
      return hits;
    };
    const ys = footprint.map(p => p[1]), lines = [];
    for (let y = Math.min(...ys); y < Math.max(...ys); y += .024) {
      const hits = scan(footprint, y);
      const l = Math.min(...hits), r = Math.max(...hits);
      const solid = outline.flatMap(polygon => scan(polygon, y));
      const a = Math.min(...solid), b = Math.max(...solid);
      if (l < Math.min(a, r)) lines.push([[l, y], [Math.min(a, r), y]]);
      if (b > -Infinity && Math.max(l, b) < r) lines.push([[Math.max(l, b), y], [r, y]]);
    }
    return lines;
  };
  let best = [], bestScore = -Infinity;
  for (let attempt = 0; attempt < 20; attempt++) {
    const yaw = random() * 2 * Math.PI + attempt * Math.PI * (3 - Math.sqrt(5));
    const elevation = (cone ? 0.14 : 0.25) + random() * (cone ? 0.33 : 0.38);
    const roll = (random() - 0.5) * 0.29;
    const distance = 4.3 + random() * 1.7;
    const view = [Math.cos(elevation) * Math.cos(yaw), Math.sin(elevation), Math.cos(elevation) * Math.sin(yaw)];
    const eye = view.map((v) => v * distance);
    const right = unit(cross([0, 1, 0], view));
    const up = cross(view, right);
    const project = (p) => {
      const scale = distance / (distance - dot(p, view));
      const x = dot(p, right) * scale, y = -dot(p, up) * scale;
      return [Math.cos(roll) * x - Math.sin(roll) * y, Math.sin(roll) * x + Math.cos(roll) * y];
    };
    const light = up.map((v, i) => .68 * v - .53 * right[i] + .5 * view[i]);
    const shade = brightness => Math.max(0, Math.min(1, .48 + brightness * .50));
    if (round) {
      const floor = cone ? -.76 : -.85, top = cone ? 1.08 : .85;
      const radius = cone ? 1 : .93;
      const slope = cone ? radius / (top - floor) : 0;
      // At either silhouette generator the surface normal is perpendicular to the sight line.
      const reach = Math.acos((cone ? slope * (top - eye[1]) : radius) / Math.hypot(eye[0], eye[2]));
      const start = yaw - reach, end = yaw + reach;
      const arc = (height, from, to) => {
        const count = Math.ceil((to - from) * 96 / Math.PI);
        return Array.from({ length: count + 1 }, (_, i) => {
          // Foreshortened rims turn most sharply by the silhouette generators.
          const angle = from + (to - from) * (1 - Math.cos(Math.PI * i / count)) / 2;
          return [radius * Math.cos(angle), height, radius * Math.sin(angle)];
        });
      };
      const nearBase = arc(floor, start, end);
      const farBase = arc(floor, end, start + 2 * Math.PI).slice(1, -1);
      const foot = project([0, floor, 0]), crown = project([0, top, 0]);
      const side = {
        points: nearBase.map(project),
        angle: Math.atan2(foot[1] - crown[1], foot[0] - crown[0]),
      };
      const average = Math.sin(reach) / reach;
      const normal = [average * Math.cos(yaw), slope, average * Math.sin(yaw)];
      side.shade = shade(dot(normal, light) / Math.hypot(1, slope));
      const regions = [side];
      const shadow = [...nearBase, ...farBase];
      if (cone) {
        side.points.push(crown);
        shadow.push([0, top, 0]);
      } else {
        const nearTop = nearBase.map(([x, , z]) => [x, top, z]);
        const farTop = farBase.map(([x, , z]) => [x, top, z]);
        const rim = nearTop.map(project);
        side.points.push(...rim.slice().reverse());
        regions.push({ points: [...rim, ...farTop.map(project)], angle: roll, shade: shade(light[1]) });
        shadow.push(...nearTop, ...farTop);
      }
      side.lines = shadowLines(shadow, regions.map(region => region.points), floor, light, project);
      return regions;
    }
    const projected=vertices.map(project);
    const visible = [];
    let score = Infinity;
    for (const { indices, normal } of mesh) {
      if (dot(normal, sub(eye, vertices[indices[0]])) <= 0) continue;
      const points = indices.map((i) => projected[i]);
      let area2 = 0, length2 = 0, angle = 0;
      points.forEach(([x, y], i) => {
        const [u, v] = points[(i + 1) % points.length];
        area2 += x * v - y * u;
        const edge2 = (u - x) ** 2 + (v - y) ** 2;
        if (edge2 > length2) {
          length2 = edge2;
          angle = Math.atan2(v - y, u - x);
        }
      });
      const width = Math.abs(area2) / length2;
      score = Math.min(score, width);
      if (width < 0.008) continue;
      const brightness = 0.68 * dot(normal, up) - 0.53 * dot(normal, right) + 0.5 * dot(normal, view);
      visible.push({ points, angle, shade: shade(brightness) });
    }
    if (kind === 'cube' && visible.length !== 3) score -= 1;
    if (visible.length > 1 && score > bestScore) {
      // Project the same directional light that shades the facets onto
      // the support plane. Hatch only the part outside the silhouette.
      const floor = Math.min(...vertices.map(p => p[1]));
      visible[0].lines = shadowLines(vertices, [inkHull(projected)], floor, light, project);
      best = visible;
      bestScore = score;
      if (score > (kind === 'crystal' ? 0.19 : 0.30)) break;
    }
  }
  if(artist.error)inkMisplaceCorner(best,artist);
  return best;
}

// Move one junction shared by the visible faces. Keep the outside silhouette
// and its cast shadow. Discard directions that would turn a face inside out.
function inkMisplaceCorner(faces,artist){
  const joints=new Map();
  for(const {points} of faces)for(const v of points)joints.set(v,(joints.get(v)??0)+1);
  const joint=[...joints.keys()].find(v=>joints.get(v)>=3);
  if(!joint)return;
  const neighbours=new Set(),incident=[];
  const turn=([x,y],[a,b],[u,v])=>(a-x)*(v-y)-(b-y)*(u-x);
  for(const {points} of faces){
    const i=points.indexOf(joint),n=points.length;
    if(i<0)continue;
    neighbours.add(points[(i+n-1)%n]);neighbours.add(points[(i+1)%n]);
    incident.push(points);
  }
  // A boundary vertex has one more neighbour than incident faces.
  if(neighbours.size!==incident.length)return;
  const [x,y]=joint;
  const reach=.66*Math.min(...Array.from(neighbours,([a,b])=>Math.hypot(a-x,b-y)));
  const valid=q=>incident.every(points=>points.every((a,i)=>{
    const b=points[(i+1)%points.length],c=points[(i+2)%points.length];
    const before=turn(a,b,c),after=turn(a===joint?q:a,b===joint?q:b,c===joint?q:c);
    return after/before>.15;
  }));
  // Choose a safe full excursion first. Lesser errors on this attempt
  // follow the same direction, including the slight mistakes of experts.
  const phase=(artist.phase??0)+(artist.error<0?Math.PI:0);
  for(let n=0;n<24;n++){
    const angle=phase+n*2.39996323,length=reach*(n<12?1:.5);
    const dx=length*Math.cos(angle),dy=length*Math.sin(angle);
    if(!valid([x+dx,y+dy]))continue;
    joint[0]+=dx*Math.abs(artist.error);joint[1]+=dy*Math.abs(artist.error);
    if(artist.correct){
      // Keep the misplaced junction for the first pencil drawing. After
      // the eraser returns, all adjoining fills must meet at the new tip.
      for(const face of faces){
        if(face.points.includes(joint))face.paintPoints=face.points.map(p=>p===joint?[x,y]:p);
      }
      const last=faces.at(-1);
      last.mistakes=Array.from(neighbours,point=>[point,joint]);
      last.corrections=Array.from(neighbours,point=>[point,[x,y]]);
    }
    break;
  }
}

// Probabilities apply to complete figures, never to an individual petal
// or facet. Volume only biases the position within a size class.
function inkSketchFraction(random,level){
  const u=random();
  const [low,high]=u<.55?[.01,.05]:u<.83?[.05,.15]:u<.95?[.15,.50]:u<.99?[.5,1]:[1,2];
  return low*(high/low)**(random()**(1.35-.7*Math.min(1,level)));
}
function inkSketchArea(points){
  return Math.abs(points.reduce((sum,[x,y],i)=>{
    const [u,v]=points[(i+1)%points.length];
    return sum+x*v-y*u;
  },0))*.5;
}

// Move the head as one piece, including its trial marks and the seam at
// the throat. The mane follows the back of the neck, not the face.
function inkAnimalStance(kind,parts,artist,random){
  const body=parts.find(p=>p.neckCount);
  if(!body)return;
  const head=parts.find(p=>p.role==='head');
  const [a,b]=head.points[0],[u,v]=head.points[head.points.length/2];
  const x=(a+u)/2,y=(b+v)/2;
  const horse=kind==='horse',size=(a-u)/2;
  const nod=horse?-.14+random()*.89:(random()-.45)*.57;
  const pitch=artist.headTilt??nod;
  const c=Math.cos(pitch),s=Math.sin(pitch);
  const dx=(horse?-.72+random()*.82:(random()-.6)*.41)*size;
  const dy=(random()-.5)*size*(horse?.64:.36);
  const turn=([p,q])=>[x+dx+c*(p-x)-s*(q-y),y+dy+s*(p-x)+c*(q-y)];
  for(const part of parts){
    if(!['ear','head','muzzle'].includes(part.role))continue;
    part.points=part.points.map(turn);
    for(const field of ['lines','holes','mistakes','corrections']){
      if(part[field])part[field]=part[field].map(line=>line.map(turn));
    }
  }
  const n=body.neckCount;
  const top=body.points[n],base=body.points[n+1];
  const shift=([p,q],t)=>[p+dx*.64*t,q+dy*.6*t];
  for(let j=0;j<body.maneCount;j++){
    const i=body.maneStart+j,line=body.lines[i];
    const t=(line[0][1]-base[1])/(top[1]-base[1]);
    body.lines[i]=line.map(p=>shift(p,t));
  }
  body.points[n]=shift(top,1);
  // A change of stride moves the feet horizontally, keeping them grounded.
  const belly=-base[1],front=random()-.5,hind=random()-.5;
  if(kind==='cow'&&body.holes.length){
    // Only a head that actually reaches the markings needs extra room.
    // Fit the same coat toward an interior point near the rump. At this
    // stage each spot and its cutout still share their original vertices.
    const muzzle=parts.find(p=>p.role==='muzzle');
    const edge=Math.max(...head.points.map(p=>p[0]),...muzzle.points.map(p=>p[0]))+3;
    const left=Math.min(...body.holes.flat().map(p=>p[0]));
    if(edge>left){
      const anchor=body.points.at(-3)[0]-5;
      const fit=(anchor-edge)/(anchor-left);
      for(const spot of body.holes)for(const p of spot){
        p[0]=anchor+(p[0]-anchor)*fit;
        p[1]*=fit;
      }
    }
  }
  const step=([p,q])=>[p+Math.max(0,q-belly)*(p<0?front:hind)*.45,q];
  // Sometimes the leading leg is caught mid-step. Fold at the knee
  // while leaving the other three feet on the same support line.
  const lift=random()<(horse?.48:.23);
  if(body.frontFoot!=null&&(artist.stepping??lift)){
    const i=body.frontFoot,[inner,floor]=body.points[i],[outer]=body.points[i+1];
    const stride=floor-belly;
    const joint=belly+stride*(.27+.18*random());
    const toe=belly+stride*(.54+.26*random());
    const bend=stride*(.2+random()*.38);
    const reach=bend*(.16+random()*.68);
    body.points.splice(i,2,[inner-bend,joint],[inner-reach,toe],
      [outer-reach,toe],[outer-bend,joint]);
  }
  // Sink both ends of the neck inside the head's inscribed circle.
  // The foreground mask trims them to the actual tilted jaw. Extending a
  // fixed arc up the cheek can fold the throat back on a short neck.
  body.points.splice(0,n,[x+dx-size*.12,y+dy+size*.42],[x+dx+size*.21,y+dy-size*.46]);
  body.neckCount=2;
  if(body.frontFoot!=null)body.frontFoot-=n-2;
  body.points=body.points.map(step);
  for(const leg of parts.filter(p=>p.role==='leg')){
    leg.points=leg.points.map(step);
    leg.lines=leg.lines.map(line=>line.map(step));
  }
}

// A shared affine frame keeps corners, openings and perspective aligned.
// The gesture belongs to the pen, not to a displacement field on the paper.
function inkSketchFigure(kind,area,random,artist=inkArtist(random),upright=false,variation={}){
  const study=inkExerciseNames.includes(kind)||kind==='portrait';
  const {previous}=variation;
  if(previous)artist.recentVariants=[previous];
  const parts=kind==='portrait'?inkTwoViews(random):study?inkExercise(kind,random,artist):
    inkSketchShape(kind,random,artist,true);
  if(previous)delete artist.recentVariants;
  const solid=inkSketchThemes.solids.includes(kind);
  const structural=solid||kind==='house'||kind==='boat'||kind==='car'||study;
  // Changing orientation must not reroll the model or the next drawing.
  const pose=inkPoseRandom((Math.floor(artist.phase*0x20000000)^0xa15c3017)>>>0);
  const animal=inkSketchThemes.farm.includes(kind)||['fish','snail','butterfly'].includes(kind);
  const directional=animal||['plane','boat','car','house','person','sneaker','kite','guitar','chair','cup'].includes(kind);
  const facing=pose()<.5;
  const mirror=directional&&(artist.mirror??facing);
  if(animal)inkAnimalStance(kind,parts,artist,pose);
  const flying=['bird','plane','butterfly','fish','kite'].includes(kind);
  const span=inkSketchThemes.cutouts.includes(kind)?3.7:flying?1.68:structural?.17:animal?.69:.46;
  const tilt=upright||kind==='harbor'?0:variation.tilt??(random()-.5)*span;
  const c=Math.cos(tilt),s=Math.sin(tilt);
  const range=solid||study?.075:.16+.46*artist.roughness;
  let width=variation.width??1+(random()-.5)*range;
  // Even a fixed template gets a different proportion on its next outing.
  // Move the whole construction together, including the holes and guides.
  if(previous&&variation.width==null&&Math.abs(previous.width-width)<range*.21){
    width+=(width<1?1:-1)*range*.43;
  }
  artist.width=width;
  const choice=random();
  artist.gesture??=choice<(structural?.43:.1)?'ruler':choice>.84?'search':'single';
  const lean=artist.gesture==='ruler'?0:artist.lean*(structural?.48:1);
  const bend=path=>path.map(([x,y])=>{
    const u=(x*width+lean*y)*(mirror?-1:1);
    return [c*u-s*y,s*u+c*y];
  });
  let mass=0,left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
  for(const part of parts){
    part.points=bend(part.points);
    if(part.paintPoints)part.paintPoints=bend(part.paintPoints);
    part.holes=(part.holes??[]).map(h=>bend(h));
    part.lines=(part.lines??[]).map(bend);
    part.guides=(part.guides??[]).map(bend);
    if(part.corrections){
      part.mistakes=part.mistakes.map(bend);
      part.corrections=part.corrections.map(bend);
    }
    if(part.angle!=null)part.angle=tilt+Math.atan2(Math.sin(part.angle),width*Math.cos(part.angle));
    part.area=inkSketchArea(part.points)-part.holes.reduce((n,h)=>n+inkSketchArea(h),0);
    mass+=part.area;
    for(const path of [part.points,...part.lines])for(const [x,y] of path){
      left=Math.min(left,x);right=Math.max(right,x);
      top=Math.min(top,y);bottom=Math.max(bottom,y);
    }
  }
  const scale=Math.sqrt(area/mass);
  const resize=points=>points.map(([x,y])=>[(x-(left+right)/2)*scale,(y-(top+bottom)/2)*scale]);
  for(const part of parts){
    part.points=resize(part.points);
    if(part.paintPoints)part.paintPoints=resize(part.paintPoints);
    part.holes=part.holes.map(resize);
    part.lines=part.lines.map(resize);
    part.guides=part.guides.map(resize);
    if(part.corrections){
      part.mistakes=part.mistakes.map(resize);
      part.corrections=part.corrections.map(resize);
    }
    part.area*=scale*scale;
  }
  const w=(right-left)*scale,h=(bottom-top)*scale;
  if(!study&&!parts[0].remodel&&(artist.guided??(random()<(structural?.22:.08)))){
    const dx=w*.58,dy=h*(upright?.485:.59);
    parts[0].guides.push([[-dx,0],[dx,0]],[[0,-dy],[0,dy]]);
    if(structural&&random()<.53)parts[0].guides.push([[-dx,-dy],[dx,dy]]);
  }
  return {kind,area,parts,w,h,artist,solid,scale,mirror};
}

function inkPlaceFigure(slots,fig,generation,W,H,x,y,scale=1,overlay=false){
  const {kind,artist,solid}=fig;
  const shape={id:fig.id,kind,mirror:fig.mirror,area:fig.area*scale*scale,accent:fig.accent,overlay,artist,solid,
    retry:fig.retry,scene:fig.scene,anchor:fig.anchor,baseline:fig.baseline,extent:Math.min(fig.w,fig.h)*scale};
  const project=([u,v])=>[u*scale+x,v*scale+y];
  // Start a page-sized study at its smaller features. A paused bass
  // stroke on the outer contour could otherwise reserve the entire sheet.
  // Reserve the muzzle and ears before drawing the cheek and chest.
  // A giant snout can extend across both, even past the original jaw.
  const foreground=inkSketchThemes.farm.includes(kind)?
    fig.parts.filter(p=>p.role==='muzzle'||p.role==='ear'):[];
  const hesitate=artist.correct&&!solid&&!fig.parts.some(p=>p.corrections)&&
    fig.parts.reduce((large,p)=>p.area>large.area?p:large);
  const parts=fig.w>=W&&fig.h>=H?[...fig.parts].sort((a,b)=>a.area-b.area):fig.parts;
  for(const part of parts){
    const slot=inkCell(part.points.map(project),generation);
    const local=path=>path.map(([u,v])=>[u*scale+x-slot.x,v*scale+y-slot.y]);
    const [l,t,r,b]=slot.box;
    if(l>=W||t>=H||r<=0||b<=0)continue;
    if(foreground.length&&['body','head','ear'].includes(part.role)){
      const blockers=foreground.filter(p=>p.role==='muzzle'||part.role!=='ear');
      if(part.role==='body')blockers.push(...fig.parts.filter(p=>p.role==='head'));
      slot.behind=blockers.map(p=>local(p.points));
    }
    slot.holes=part.holes.map(local);
    if(part.paintPoints)slot.paintPoints=local(part.paintPoints);
    slot.lines=part.lines.map(local);
    slot.shadowCount=solid?slot.lines.length:part.shadowCount??0;
    slot.guides=part.guides.map(local);
    if(part.corrections){
      slot.mistakes=part.mistakes.map(local);
      slot.corrections=part.corrections.map(local);
    }
    if(part===hesitate&&!part.lineOnly)slot.hesitate=true;
    slot.lineOnly=part.lineOnly;
    if(part.pencilCount)slot.pencilCount=part.pencilCount;
    slot.outlineOnly=part.outlineOnly;
    slot.weight=part.weight;
    if(part.tailCount)slot.tailCount=part.tailCount;
    if(part.furFrom!=null)slot.furFrom=part.furFrom;
    for(const line of [...slot.lines,...slot.guides,...(slot.mistakes??[]),...(slot.corrections??[])])for(const [u,v] of line){
      slot.box[0]=Math.min(slot.box[0],u+slot.x);slot.box[1]=Math.min(slot.box[1],v+slot.y);
      slot.box[2]=Math.max(slot.box[2],u+slot.x);slot.box[3]=Math.max(slot.box[3],v+slot.y);
    }
    Object.assign(slot,{figure:shape,angle:part.angle,shade:part.shade,area:part.area*scale*scale,
      accent:part.accent,remodel:part.remodel,role:part.role,tone:part.tone});
    slots.push(slot);
  }
}

// Replay a pose with a fresh execution. The rest of the score and the
// other six hands do not depend on the number of points in this drawing.
function inkPoseRandom(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}

function inkSketchSignature({kind,artist}){
  const {variant,view,width}=artist;
  return {kind,variant,view,width};
}

// Directed comparisons in the sketchbook use the same hand, camera, paper
// scale and model. A pose override lets a study compare two gestures instead.
function inkAttemptsLayout(W,H,generation,random,options){
  const {kind,attempts}=options;
  const seed=Math.floor(random()*4294967296);
  const hand=inkArtist(random,options.skill??.39,options.finish??options.skill??.39);
  const figures=attempts.map(({error,correct=false,pose},i)=>{
    const artist={...hand,omission:false,guided:false,gesture:'single',...options.artist,...pose,error,correct};
    const fig=inkSketchFigure(kind,1,inkPoseRandom(seed),artist,true);
    return Object.assign(fig,{id:generation*64+i,scene:'attempts'});
  });
  const vertical=H>W;
  const w=vertical?W:W/figures.length,h=vertical?H/figures.length:H;
  const width=Math.max(...figures.map(f=>f.w/f.scale)),height=Math.max(...figures.map(f=>f.h/f.scale));
  const scale=.87*Math.min(w/width,h/height);
  const slots=[];
  figures.forEach((f,i)=>{
    const x=w*(vertical?.5:i+.5),base=h*(vertical?i+.5:.5)+height*scale*.5;
    inkPlaceFigure(slots,f,generation,W,H,x,base-f.h*scale/(2*f.scale),scale/f.scale);
  });
  return slots;
}

// Each row has a support surface, or a stretch of sky. Fit complete figures
// into disjoint intervals, sharing the baseline even when proportions vary.
const inkSceneNames=['coast','pasture','street','playground','party','village','orbit','studio'];
function inkSceneLayout(W,H,generation,random,theme,options={}){
  if(options.attempts)return inkAttemptsLayout(W,H,generation,random,options);
  if(options.series)return inkSeriesLayout(W,H,generation,random,options);
  const seen=new Map(options.history);
  const pick=list=>list[Math.floor(random()*list.length)];
  const slots=[],portrait=H>W*1.16;
  const pad=Math.min(W,H)*.039;
  const school=options.skill??(theme==='studio'?.88+.12*random():
    theme==='village'||theme==='playground'?.05+.34*random():.04+.9*random());
  let serial=0;
  function row(anchor,top,base,items){
    const ground=anchor!=='sky';
    const weights=items.map(item=>item[1]*(.86+.28*random()));
    const unit=(W-2*pad)/weights.reduce((a,b)=>a+b,0);
    let left=pad;
    const y=base*H;
    for(const [i,[kind,,height=1]] of items.entries()){
      const width=weights[i]*unit;
      const skill=options.skill??Math.max(.02,Math.min(1,school+(random()-.5)*.32));
      const artist=kind==='portrait'?inkArtist(random,.96,.99):inkArtist(random,skill,options.finish);
      if(options.artist)Object.assign(artist,options.artist);
      const upright=ground||kind==='rainbow'||kind==='sphere'||kind==='bottle';
      const fig=inkSketchFigure(kind,1,random,artist,upright,{previous:seen.get(kind)});
      seen.set(kind,inkSketchSignature(fig));
      const scale=Math.min(width*.93/fig.w,(base-top)*H*height/fig.h);
      const slack=width-fig.w*scale;
      const x=left+width*.5+slack*(random()-.5)*.54;
      const bottom=ground?y:y-random()*Math.max(0,(base-top)*H-fig.h*scale);
      Object.assign(fig,{id:generation*64+serial++,scene:theme,anchor,baseline:bottom});
      inkPlaceFigure(slots,fig,generation,W,H,x,bottom-fig.h*scale*.5,scale);
      left+=width;
    }
    if(!ground)return;
    // Short, overlapping strokes leave a broken edge along the grass or water.
    const lines=[],water=anchor==='water',count=water?4:2;
    for(let j=0;j<count;j++){
      const phase=random()*Math.PI*2;
      for(let x=pad;x<W-pad;){
        const end=Math.min(W-pad,x+(.1+.31*random())*W);
        const slope=(random()-.5)*3;
        const path=Array.from({length:33},(_,k)=>{
          const u=x+(end-x)*k/32;
          return [u,y+j*(water?10:4)+(water?3.4*Math.sin(phase+u*.05):slope*k/32)];
        });
        lines.push(path);
        if(!j&&anchor==='land'){
          for(let u=x+21;u<end-18;u+=38+random()*118){
            const h=4+random()*10;
            lines.push([[u-7,y-h*.65],[u-2,y],[u,y-h],[u+1,y],[u+6,y-.72*h]]);
          }
        }
        x=end+(j?random()*28:0);
      }
    }
    // Reserve every ripple below the waterline when fitting a vignette.
    const last=Math.max(y+3,...lines.flat().map(point=>point[1]));
    const q=inkCell([[pad,y],[W-pad,y],[W-pad,last],[pad,last]],generation);
    q.lines=lines.map(line=>line.map(([x,y])=>[x-q.x,y-q.y]));
    q.figure={id:serial++,kind:'ground',artist:inkArtist(random,school,school),scene:theme,anchor,extent:160};
    q.lineOnly=true;q.pencilCount=q.lines.length;q.area=0;q.tone=water?'blue':anchor==='land'?'green':'earth';
    slots.push(q);
  }
  const sky=(limit,skyItems)=>row('sky',.04,limit,skyItems);
  if(options.kind){
    const half=.42*(options.scale??1);
    row('sky',.5-half,.5+half,[[options.kind,1]]);
  }
  else switch(theme){
    case 'pasture':case 'village':case 'street':{
      const farm=theme==='pasture',street=theme==='street';
      const buddy=pick(farm?['pig','cow','horse']:street?['car','person']:['dog','cat','person']);
      const trees=pick(['tree','tree','pine']);
      const weather=pick(['rainbow','cloud','plane']);
      const horizon=portrait?.64:.84;
      const homes=[['house',1.28], [trees,.83,.88]];
      if(!portrait)homes.splice(random()<.5?0:2,0,[buddy,1,.65]);
      if(!portrait&&W/H>1.48){
        const extras=farm?['horse','pig','cow']:street?['car','person']:['person','dog','cat'];
        homes.push([pick(extras.filter(kind=>kind!==buddy)),.72,.51]);
      }
      if(random()<.5)homes.reverse();
      row('land',portrait?.29:.35,horizon,homes);
      const high=[['sun',.72,.82],[weather,1.45],[pick(['bird','cloud']),.94,.72]];
      if(random()<.5)high.reverse();
      sky(portrait?.26:.31,high);
      if(portrait)row('land',.69,.93,[[buddy,1],[farm?'cow':street?'car':'person',1]]);
      break;
    }
    case 'coast':
      row('water',.5,.89,[['boat',1],['boat',.68,.72]]);
      row('land',.25,.47,[['mountains',1],['pine',.34,.84],['mountains',1.5]]);
      sky(.23,[['sun',.65],['cloud',1],['bird',.68,.63]]);
      break;
    case 'party':
      row('table',.39,.87,[['cake',1.38],['iceCream',.62,.96],['bottle',.48,.88]]);
      sky(.33,[['smile',.73],['chocolate',1.32,.8],['smile',.73]]);
      break;
    case 'playground':
      row('land',.34,.84,[['person',.92],['soccer',.64,.39],['person',1],['basketball',.64,.43]]);
      sky(.29,[['plane',1.38],['cloud',1],['sun',.7]]);
      break;
    case 'orbit':
      sky(.49,[['planet',1.3],['star',.4,.38],['moon',.84,.68]]);
      row('sky',.52,.94,[['star',.6,.49],['planet',1.5],['planet',.73,.69]]);
      break;
    case 'studio':{
      const solid=pick(['cube','prism','pyramid','cylinder','cone']);
      if(portrait){
        row('table',.08,.46,[[solid,1]]);
        row('table',.54,.91,[['bottle',.6],['sphere',1]]);
      }else row('table',.12,.82,[[solid,1.28],['bottle',.84],['sphere',1,.77]]);
      break;
    }
  }
  // Share the opening gestures between subjects before filling small parts.
  const queue=new Map();
  for(const slot of slots){
    if(!queue.has(slot.figure))queue.set(slot.figure,[]);
    queue.get(slot.figure).push(slot);
  }
  const ordered=[];
  while(ordered.length<slots.length)for(const group of queue.values())if(group.length)ordered.push(group.shift());
  return ordered;
}

// A short run belongs to one hand. Build each member from scratch so the
// wings, markings, windows, etc. can change without moving their cutouts.
const inkSeriesKinds=['fish','bird','butterfly','cloud','star','leaf','flower','smile','planet',
  'tree','pine','bottle','house','boat','car','cow','horse','dog','cat','snail'];
function inkSeriesLayout(W,H,generation,random,options){
  const {kind}=options,count=Math.max(2,Math.min(4,options.series));
  const hand=inkArtist(random,options.skill,options.finish);
  const grounded=['tree','pine','bottle','house','boat','car','cow','horse','dog','cat','snail'].includes(kind);
  const vertical=H>W&&!grounded;
  const mirror=random()<.5,tilt=(random()-.5)*.55;
  const slope=(random()-.5)*.86,bow=(random()-.5)*.88;
  const previous=options.history?.get(kind);
  const direction=previous?(previous.width>1?1:-1):(random()<.5?1:-1);
  // A row may grow along the page or have a smaller member in the middle.
  const order=Array.from({length:count},(_,i)=>direction*(2*i/(count-1)-1));
  if(count>2&&random()<.56)[order[1],order[2]]=[order[2],order[1]];
  const figures=[];
  let cursor=0,low=Infinity,high=-Infinity;
  for(let i=0;i<count;i++){
    const t=i/(count-1),drift=order[i];
    const turn=i>0&&random()<.16;
    const artist={...hand,phase:random()*Math.PI*2,mirror:turn?!mirror:mirror,guided:false,
      hue:hand.hue+drift*6,angle:hand.angle+(random()-.5)*.24,...options.artist};
    const variation={width:1+.11*drift+(random()-.5)*.03,tilt:tilt+(random()-.5)*.36};
    if(!i)variation.previous=previous;
    const size=.9+.09*drift+.2*random();
    const fig=inkSketchFigure(kind,size*size,random,artist,grounded,variation);
    if(!i){
      // Keep the same breed and viewpoint, with a fresh execution each time.
      hand.variant=artist.variant;hand.view=artist.view;hand.gesture=artist.gesture;
    }
    fig.id=generation*64+i;
    fig.scene='series';
    const along=vertical?fig.h:fig.w,across=vertical?fig.w:fig.h;
    const offset=grounded?-across/2:slope*(2*t-1)+bow*4*t*(1-t)+(random()-.5)*.23;
    if(i)cursor+=.09+.17*random();
    figures.push({fig,center:cursor+along/2,offset});
    cursor+=along;
    low=Math.min(low,offset-across/2);high=Math.max(high,offset+across/2);
  }
  const scale=.92*Math.min((vertical?H:W)/cursor,(vertical?W:H)/(high-low));
  const slots=[];
  for(const {fig,center,offset} of figures){
    const a=(center-cursor/2)*scale,b=(offset-(low+high)/2)*scale;
    inkPlaceFigure(slots,fig,generation,W,H,W/2+(vertical?b:a),H/2+(vertical?a:b),scale);
  }
  return slots;
}

// Plan just the next idea for one register. A vignette or small run
// occupies only one corner of the paper and one musical voice.
function inkSketchLayout(W,H,generation,random,level,options={}){
  const {recent=[],reserved=[],paper,retry,history}=options;
  const pick=list=>list[Math.floor(random()*list.length)];
  const roll=random();
  const scene=!retry&&!options.kind&&generation>=7&&roll<.025;
  const study=roll<.175;
  const series=!retry&&!options.kind&&generation>=5&&!study&&roll<.235;
  let w,h,fig,slots=[];
  if(scene){
    w=W*(.34+.25*random());h=H*(.32+.21*random());
    slots=inkSceneLayout(w,h,generation,random,pick(inkSceneNames),{history});
  }else if(series){
    const kind=pick(inkSeriesKinds.filter(k=>!recent.some(r=>r.kind===k)));
    const count=random()<.47?2:random()<.77?3:4;
    w=W*(.32+.2*random());h=H*(.2+.12*random());
    slots=inkSeriesLayout(w,h,generation,random,{kind,series:count,history});
  }else{
    const themes=Object.values(inkSketchThemes);
    const pool=study?inkExerciseNames:pick(themes);
    const kinds=pool.filter(k=>!recent.some(r=>r.kind===k));
    const chosen=pick(kinds.length?kinds:pool);
    const kind=retry?.kind??options.kind??(chosen==='harbor'&&random()<.47?'portrait':chosen);
    const hero=kind==='harbor'||kind==='portrait';
    const artist=retry?{...retry.artist}:hero?inkArtist(random,.97,.98):inkArtist(random);
    if(retry){
      // Try the same design once more. Some second attempts overshoot.
      const aim=(random()<.78?.12:-.68)*artist.error;
      artist.error=Math.max(-1,Math.min(1,aim+(random()-.5)*(.18+.48*(1-artist.skill))));
      artist.correct=false;
    }
    if(kind==='rail-circles')artist.connect=random()<.28;
    const raw=options.fraction??(hero?.31:inkSketchFraction(random,level));
    // Leave room for adjacent voices, including during an oversized study.
    const fraction=options.fraction??(hero?raw:study?Math.min(raw,.084):raw);
    const repeatable=inkRepeatable(kind);
    const pose=retry?.pose??(repeatable?Math.floor(random()*4294967296):null);
    const previous=retry?inkSketchSignature(retry):history?.get(kind)??recent.findLast(r=>r.kind===kind);
    fig=inkSketchFigure(kind,W*H*fraction,pose==null?random:inkPoseRandom(pose),artist,false,{previous});
    if(!retry&&repeatable&&Math.abs(artist.error)>.26&&random()<.19){
      fig.retry={kind,pose,artist:{...artist}};
    }
    fig.id=generation*64;fig.accent=random()<.17;
    w=fig.w;h=fig.h;
  }
  const pad=.012*Math.min(W,H);
  let best;
  const oversized=fig&&fig.area>W*H*.5;
  const fit=options.fraction?1:Math.min(1,.82*W/w,.8*H/h,fig&&fig.kind!=='harbor'&&fig.kind!=='portrait'?
    Math.sqrt(W*H*.18/fig.area):1);
  // Stop on the first quiet patch. Do not pack marks in density order.
  for(let i=0;i<66;i++){
    // A cropped giant can enter from an edge. Keep the middle open for
    // other registers. If that edge is busy, fit the motif into a gap.
    const crop=oversized&&generation>=7&&reserved.length>=2&&!options.fraction&&i<3;
    const scale=crop?1:fit*(options.fraction?1:i<14?1:i<28?.72:i<42?.48:.28);
    const dx=w*scale,dy=h*scale;
    let x=pad+random()*(W-dx-2*pad),y=pad+random()*(H-dy-2*pad);
    if(crop){
      if(dx/W>dy/H)x=random()<.5?W*.24-dx:W*.76;
      else y=random()<.5?H*.24-dy:H*.76;
    }
    const margin=fig?.parts[0].guides.length?.095:0;
    const box=[x-dx*margin,y-dy*margin,x+dx*(1+margin),y+dy*(1+margin)];
    if(reserved.some(([l,t,r,b])=>box[2]>l&&box[0]<r&&box[3]>t&&box[1]<b))continue;
    const load=paper?.density(box)??0;
    const score=load+.035*(1-scale);
    if(!best||score<best.score)best={x,y,scale,score};
    if(load<.115)break;
  }
  if(!best)return [];
  const {x,y,scale}=best;
  const seen=new Set();
  if(fig){
    inkPlaceFigure(slots,fig,generation,W,H,x+w*scale/2,y+h*scale/2,scale);
    if(slots.length)seen.add(slots[0].figure);
  }
  else{
    for(const q of slots){
      q.x=q.x*scale+x;q.y=q.y*scale+y;q.r*=scale;q.area*=scale*scale;
      q.box=q.box.map((n,i)=>n*scale+(i%2?y:x));
      const resize=path=>path.map(([a,b])=>[a*scale,b*scale]);
      q.points=resize(q.points);
      if(q.paintPoints)q.paintPoints=resize(q.paintPoints);
      for(const k of ['holes','lines','guides','mistakes','corrections','behind'])if(q[k])q[k]=q[k].map(resize);
      if(!seen.has(q.figure)){
        q.figure.extent*=scale;
        if(q.figure.baseline!=null)q.figure.baseline=q.figure.baseline*scale+y;
        seen.add(q.figure);
      }
    }
  }
  // Failed placements and repairs on an existing contour aren't new drawings.
  // Keep one compact signature per subject, even after it leaves the recent six.
  for(const shape of seen){
    if(shape.kind==='ground')continue;
    const signature=inkSketchSignature(shape);
    history?.set(shape.kind,signature);
    if(scene||shape!==slots.at(-1).figure)continue;
    recent.push(signature);
    if(recent.length>6)recent.shift();
  }
  return slots;
}

// The studies are assembled out of separate strokes in local paper coordinates.
const inkExerciseNames=['aim','graphite','rail-circles','negative-space','continuous-motion',
  'textures','planar-volume','rotation','pawn','hands','harbor'];

function inkExerciseSamples(count,point){
  return Array.from({length:count},(_,i)=>point(i/(count-1),i));
}
function inkExerciseLerp([x,y],[u,v],t){
  return [x+(u-x)*t,y+(v-y)*t];
}
function inkExerciseCurve(a,b,c,count=13){
  return inkExerciseSamples(count,t=>inkExerciseLerp(inkExerciseLerp(a,b,t),inkExerciseLerp(b,c,t),t));
}
function inkExerciseArc(x,y,w,h=w,angle=0,start=0,end=2*Math.PI,count=29){
  const c=Math.cos(angle),s=Math.sin(angle);
  return inkExerciseSamples(count,t=>{
    const a=start+(end-start)*t,u=w*Math.cos(a),v=h*Math.sin(a);
    return [x+c*u-s*v,y+s*u+c*v];
  });
}
function inkExerciseLine(lines,tone='graphite',weight=1,guides=[],role){
  let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity;
  for(const path of [...lines,...guides])for(const [x,y] of path){
    l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
  }
  return {points:[[l-1,t-1],[r+1,t-1],[r+1,b+1],[l-1,b+1]],lines,tone,weight,
    guides,role,lineOnly:true};
}

function inkExercise(kind,random,artist={}){
  const range=(min,max)=>min+(max-min)*random();
  const lerp=inkExerciseLerp,arc=inkExerciseArc,curve=inkExerciseCurve;
  const sample=inkExerciseSamples,line=inkExerciseLine;
  const tau=2*Math.PI;
  switch(kind){
    case 'aim':{
      const lines=[],faint=[],n=Math.floor(range(19,29)),center=[range(-13,13),range(-8,8)];
      const phase=range(0,tau),width=range(95,122),height=range(53,79);
      for(let i=0;i<n;i++){
        const a=phase+Math.PI*(3-Math.sqrt(5))*i+range(-.13,.13);
        const d=[Math.cos(a),Math.sin(a)],outer=[d[0]*width*range(.66,1),d[1]*height*range(.68,1)];
        const stop=i%9===2?range(-14,-6):range(7,21);
        const target=[center[0]+d[0]*stop,center[1]+d[1]*stop];
        (i%4===1?faint:lines).push([outer,target]);
      }
      return [line(faint,'graphite',.54),line(lines,'graphite',1.3)];
    }

    case 'graphite':{
      const parts=[],reverse=random()<.5,bow=range(0,33);
      const left=y=>-105+bow*(1-(y/56)**2),right=y=>111-bow*y*y/3136;
      const guides=[curve([left(-57),-57],[-105+2*bow,0],[left(57),57]),
        curve([right(-57),-57],[111+bow,0],[right(57),57])];
      for(let step=0;step<6;step++){
        const depth=reverse?5-step:step,lines=[];
        for(let j=0;j<3+depth;j++){
          const y=-47+step*17+(j+.4)*15/(3+depth),a=[left(y)+range(0,2),y],b=[right(y)-range(0,2),y];
          lines.push(j%2===0?[a,b]:[b,a]);
          if(depth>=4&&j%2===0)lines.push([lerp(a,b,range(.03,.16)),lerp(a,b,range(.81,.96))]);
        }
        parts.push(line(lines,'graphite',.32+.27*depth,step===0?guides:[]));
      }
      return parts;
    }

    case 'rail-circles':{
      const radius=range(17,25),left=range(-75,-61),right=range(59,74),y=4;
      const wheels=[arc(left,y,radius),arc(right,y,radius)];
      const rails=[[[-108,y-radius],[108,y-radius]],[[-113,y+radius],[111,y+radius]]];
      const parts=[line(wheels,'graphite',1.35,rails,'railWheels')];
      const h=range(7,11),second=y+radius+22,slant=range(-.35,.35),rings=[];
      for(let i=0;i<6;i++){
        const x=-80+i*32,w=range(11,14),tilt=slant*(i/5);
        const depth=Math.sqrt(h*h-(w*Math.sin(tilt))**2)/Math.cos(tilt);
        rings.push(arc(x,second,w,depth,tilt));
        if(i%2===0)rings.push(arc(x+.85,second-.4,w-.5,depth-.45,tilt,.25,5.7,21));
        if(i===4)rings.push(arc(x-1,second+.3,w+.35,depth+.5,tilt,.6,5.1,17));
      }
      parts.push(line(rings,'graphite',.82,
        [[[-105,second-h],[108,second-h]],[[-105,second+h],[108,second+h]]],'railRings'));
      if(!artist.connect)return parts;
      // The wheel centers, radii and the points where the body meets them
      // all come from the existing exercise. No replacement wheel outlines.
      const [front,rear]=wheels,cap=y-radius,lines=[
        [front[14],[left-radius-12,y+1],[left-radius-12,y-12],[left-4,y-17],
          [left+28,cap-25],[right-25,cap-23],[right+2,y-17],[right+radius+11,y-9],
          [right+radius+12,y+1],rear[0]],
        [front[0],rear[14]],
        [[left+14,cap+6],[left+35,cap-19],[right-28,cap-18],[right-8,cap+6],[left+14,cap+6]],
        [[(left+right)/2,cap-18],[(left+right)/2-1,cap+6]],
        arc(left,y,radius*.19),arc(right,y,radius*.19)
      ];
      return [...parts,line(lines,'earth',1.06,[],'railCar')];
    }

    case 'negative-space':{
      const circles=[],lines=[],accents=[],dark=[];
      for(const [u,v,r] of [[-69,-17,31],[-12,-37,24],[12,17,34],[72,-14,24],[-61,36,21],[67,42,17]]){
        const x=u+range(-2,2),y=v+range(-2,2);
        circles.push([x,y,Math.min(r+range(-1,1),...circles.map(([a,b,c])=>Math.hypot(a-x,b-y)-c-1.8))]);
      }
      for(let i=0;i<66;i++){
        const x=range(-104,102),y=range(-54,61);
        const r=Math.min(range(3,12),...circles.map(([u,v,w])=>Math.hypot(u-x,v-y)-w-1.8));
        if(r<2.8)continue;
        circles.push([x,y,r]);
      }
      for(let i=0;i<circles.length;i++){
        const [x,y,r]=circles[i];
        const path=arc(x,y,r,r*(i>=6?range(.78,1):1),range(-.2,.2),0,tau,i<6?29:13);
        if(i>=6&&i%3===0)accents.push(path);
        else lines.push(path);
      }
      // Place hatching only where the interstice clears every circle.
      for(let i=0;i<34;i++){
        const u=-47+i*.64;
        for(const v of [-46,19,26]){
          const path=[[u,v],[u+4,v-4]],mid=lerp(...path,.5);
          if([path[0],mid,path[1]].every(([x,y])=>circles.every(([a,b,c])=>Math.hypot(x-a,y-b)>c+1)))dark.push(path);
        }
      }
      return [line(lines,'graphite',1.05),...(accents.length?[line(accents,'rose',1.07)]:[]),
        ...(dark.length?[line(dark,'violet',.7)]:[])];
    }

    case 'continuous-motion':{
      const phase=range(.15,1.2),turns=range(2.8,5.5),mode=Math.floor(range(0,3));
      const ink=mode===0?sample(133,t=>{
        const a=t*t*turns*tau+phase,r=4+92*t**1.37;
        return [r*Math.cos(a),.69*r*Math.sin(a)];
      }):mode===1?sample(141,t=>{
        const a=phase+t*t*turns*tau,r=17+17*t;
        return [-105+210*t+r*.75*Math.sin(a),r*Math.cos(a)+25*t-13];
      }):sample(142,t=>{
        const a=phase+t*t*turns*tau,r=22+39*t;
        return [(t-.55)*122+r*Math.cos(a),r*Math.sin(a)*(.8+.25*t)];
      });
      const returnPass=mode===0?curve(ink[0],[-3,-4],[16,11]):
        ink.slice(5,53).map(([x,y],i)=>[x+2.8*i/48,y-1.8*i/48]);
      return [line([returnPass],'graphite',.43),line([ink],'graphite',1.39)];
    }

    case 'textures':return inkExerciseTextures(random);
    case 'planar-volume':return inkExerciseVolume(random);
    case 'rotation':return inkExerciseRotation(random);
    case 'pawn':return inkExercisePawn(random);
    case 'hands':return inkExerciseHands(random,artist);
    case 'harbor':return inkExerciseHarbor(random);
    case 'kite':return [inkExerciseKite(random,[0,-23],1.5)];
    default:return [];
  }
}

function inkExerciseTextures(random){
  const names=['weave','grain','brick','stones','scales','stipple','hooks','crosshatch'];
  const parts=[];
  for(let k=0;k<6;k++){
    const x=-110+k%3*76+(random()-.5)*4,y=-55+Math.floor(k/3)*61+(random()-.5)*5;
    const texture=names.splice(Math.floor(random()*names.length),1)[0];
    const lines=[],curve=inkExerciseCurve,arc=inkExerciseArc;
    const w=62,h=45,edge=[[0,0],[w,0],[w,h],[0,h],[0,0]];
    switch(texture){
      case 'weave':
        for(let j=0;j<4;j++)for(let i=0;i<6;i++)for(let n=0;n<3;n++){
          const u=3+10*i,v=3+10*j,d=2+2*n;
          lines.push((i+j)%2===0?[[u,v+d],[u+9,v+d]]:[[u+d,v],[u+d,v+9]]);
        }
        break;
      case 'grain':
        for(let j=0;j<11;j++){
          const v=3+j*3.8;
          lines.push(curve([1,v],[24,v+(random()-.5)*12],[61,v+1],11));
        }
        for(let j=0;j<4;j++)lines.push(arc(35,23,3+j*2.7,2+j*.5,-.08,0,2*Math.PI,13));
        break;
      case 'brick':
        for(let j=0;j<5;j++){
          const v=j*10+3;
          lines.push([[2,v],[60,v+(j%2)*.8]]);
          for(let u=8+(j%2)*8;u<60;u+=16)lines.push([[u,v],[u-.5,Math.min(44,v+10)]]);
        }
        break;
      case 'stones':case 'scales':
        for(let j=0;j<4;j++)for(let i=0;i<5;i++){
          const u=6+i*11+j%2*4,v=6+j*11;
          lines.push(texture==='scales'?arc(u,v,5.9,5.8,0,.1,3.03,9):
            arc(u,v,3.5+random()*2.2,2.5+random()*2,random()-.5,0,2*Math.PI,10));
        }
        break;
      case 'stipple':
        for(let j=0;j<7;j++)for(let i=0;i<10;i++){
          if(random()>.35+i*.065)continue;
          const u=2+i*6+random()*3,v=2+j*5.8+random()*3;
          lines.push([[u,v],[u+.28+random(),v+.2]]);
        }
        if(!lines.length)lines.push([[32,19],[32.6,19.2]]);
        break;
      case 'hooks':
        for(let j=0;j<5;j++)for(let i=0;i<8;i++){
          const u=4+i*7.4+random(),v=3+j*8.8+random()*2.5,size=2.4+random()*2;
          lines.push(curve([u,v+size],[u+size,v],[u-1,v+.8],6));
        }
        break;
      case 'crosshatch':
        for(let u=5;u<60;u+=4.4){
          lines.push([[u,4],[Math.max(3,u-30),40]]);
          if(u>12)lines.push([[u-10,5],[Math.min(59,u+10),39]]);
        }
        break;
    }
    const place=path=>path.map(([u,v])=>[x+u,y+v]);
    parts.push(inkExerciseLine(lines.map(place),k%3===1?'earth':'graphite',.85,[place(edge)],texture));
  }
  return parts;
}

function inkExerciseVolume(random){
  const kind=Math.floor(random()*3),line=inkExerciseLine,lerp=inkExerciseLerp;
  const curve=inkExerciseCurve,shift=17+random()*23,drop=14+random()*15;
  if(kind===0){
    const front=[[-62,-64],[-31,-64],[-31,17],[50,17],[50,48],[-62,48],[-62,-64]];
    const back=front.map(([x,y])=>[x+shift,y-drop]);
    const guides=[[[-72,54],[57+shift,54]],[back[0],back[1],back[2],back[3]],[back[4],back[5]]];
    const marks=[];
    for(let i=1;i<=11;i++){
      const from=lerp(front[2],front[3],i/12),to=lerp(back[2],back[3],i/12);
      marks.push([lerp(from,to,.12),lerp(from,to,.88)]);
    }
    return [line([front,[front[0],back[0],back[1],front[1]],[back[1],back[2],back[3],front[3]],
      [back[3],back[4],front[4]]],'graphite',1.39,guides),line(marks,'earth',.76)];
  }
  if(kind===1){
    const a=[-102,33],b=[-22,-97],c=[93,2],s=[-shift*.7,drop*1.13];
    const first=curve(a,b,c,31),second=first.map(([x,y])=>[x+s[0],y+s[1]]);
    const ribs=[];
    for(let i=2;i<first.length;i+=2)ribs.push([first[i],second[i]]);
    return [line([first,second,[first[0],second[0]],[first.at(-1),second.at(-1)]],'graphite',1.22,
      [[a,b,c],[[-130,90],[119,-39]]]),line(ribs,'violet',.69)];
  }
  const left=[-104,-14],right=[101,13],top=curve(left,[-39,-91+shift],right,25);
  const bottom=curve(left,[25,96-drop],right,25),ribs=[];
  for(let i=3;i<22;i+=3){
    const a=top[i],c=bottom[i],mid=lerp(a,c,.52);
    ribs.push(curve(a,[mid[0]+(c[1]-a[1])*.49,mid[1]],c,12));
  }
  return [line([top,bottom],'graphite',1.35,[[[-112,-15],[108,14]]]),line(ribs,'blue',.86)];
}

function inkExerciseRotation(random){
  const mode=Math.floor(random()*3),pitch=.32+.16*random(),origin=random()*1.5;
  const arc=inkExerciseArc,line=inkExerciseLine,lerp=inkExerciseLerp,parts=[];
  for(let i=0;i<5;i++){
    const x=(i%3)*76-76,y=Math.floor(i/3)*75-37,theta=.16+origin+i*.34;
    const guides=[],visible=[],hidden=[];
    if(mode===0){
      const points=[],depth=[];
      for(const a of [-1,1])for(const b of [-1,1])for(const c of [-1,1]){
        const u=a*Math.cos(theta)-c*Math.sin(theta),v=a*Math.sin(theta)+c*Math.cos(theta);
        points.push([x+u*21,y+(b+v*pitch)*21]);
        depth.push(v-b*pitch);
      }
      const far=depth.indexOf(Math.min(...depth));
      for(let n=0;n<8;n++)for(const mask of [1,2,4]){
        const m=n^mask;
        if(m<n)continue;
        const edge=[points[n],points[m]];
        if(n!==far&&m!==far)visible.push(edge);
        else for(let j=0;j<4;j++)hidden.push([lerp(...edge,j/4),lerp(...edge,(j+.53)/4)]);
      }
      if(i===0)guides.push([points[0],points[7]],[points[1],points[6]]);
    }else if(mode===1){
      const angle=-.6+i*.39+origin*.16,r=15,len=13;
      const ax=Math.cos(angle),ay=Math.sin(angle);
      const a=[x+len*ax,y+len*ay],b=[x-len*ax,y-len*ay];
      const cross=4+i*1.7,face=angle+Math.PI/2;
      visible.push(arc(...a,r,cross,face),arc(...b,r,cross,face,Math.PI,2*Math.PI,18));
      for(const s of [-1,1])visible.push([[a[0]+s*r*ay,a[1]-s*r*ax],[b[0]+s*r*ay,b[1]-s*r*ax]]);
      for(let j=0;j<6;j++)hidden.push(arc(...b,r,cross,face,j*Math.PI/6,(j+.55)*Math.PI/6,4));
      guides.push([[x-len*1.52*ax,y-len*1.52*ay],[x+len*1.52*ax,y+len*1.52*ay]]);
    }else{
      const r=24,slant=-.9+i*.43+origin*.17;
      visible.push(arc(x,y,r),arc(x,y,r,4+i*3,slant,0,Math.PI,21));
      for(let j=0;j<8;j++)hidden.push(arc(x,y,r,4+i*3,slant,Math.PI+j*Math.PI/8,Math.PI+(j+.62)*Math.PI/8,4));
      if(i<2)guides.push([[x-30*Math.sin(slant),y+30*Math.cos(slant)],[x+30*Math.sin(slant),y-30*Math.cos(slant)]]);
    }
    parts.push(line(visible,'graphite',1.16,guides));
    if(hidden.length)parts.push(line(hidden,'earth',.48));
  }
  return parts;
}

function inkExercisePawn(random){
  const bottle=random()<.34,tall=.88+random()*.24,wide=.83+random()*.33,neck=13+random()*4;
  const arc=inkExerciseArc,curve=inkExerciseCurve,line=inkExerciseLine;
  const project=([x,y])=>[x*wide,y*tall],projectAll=paths=>paths.map(path=>path.map(project));
  const guides=[[[0,-94],[0,88]]],details=[],hatch=[];
  const steps=bottle?[[neck,-71,7],[neck,-30,5],[37,-3,9],[37,56,10]]:
    [[22,-43,6],[14,-8,5],[25,38,7],[38,59,9]];
  for(const [w,y,h] of steps)guides.push(arc(0,y,w,h,0,0,2*Math.PI,21));
  let profile;
  if(bottle){
    guides.push([[neck,-81],[neck,5]],[[-neck,-81],[-neck,5]]);
    profile=[[neck,-73],[neck,-33],...curve([neck,-33],[neck,-18],[31,-9]).slice(1),
      ...curve([31,-9],[39,-3],[39,11]).slice(1),[39,54],...curve([39,54],[40,69],[33,70]).slice(1),[0,74]];
    details.push(arc(0,-73,neck,4),arc(0,-65,neck,4,0,0,Math.PI,15),
      curve([-31,3],[-33,27],[-32,58]),curve([-21,9],[-23,21],[-22,38]),
      arc(0,61,37,9,0,.12,2.28,13));
  }else{
    details.push(arc(0,-63,20,20,0,.28,2*Math.PI-.28,39),
      arc(0,-37,22,5,0,0,Math.PI,16),arc(0,48,32,7,0,0,Math.PI,16),
      arc(0,58,38,8,0,0,Math.PI,17));
    guides.push(arc(0,-63,20,6,0,Math.PI,2*Math.PI,15));
    profile=[[9,-44],...curve([9,-44],[27,-44],[22,-36]).slice(1),
      ...curve([22,-36],[11,-30],[13,-15]).slice(1),
      ...curve([13,-15],[15,27],[30,43]).slice(1),
      ...curve([30,43],[41,48],[39,60]).slice(1),
      ...curve([39,60],[38,70],[0,71]).slice(1)];
  }
  const outline=[...profile,...profile.slice(0,-1).reverse().map(([x,y])=>[-x,y])];
  for(let i=2;i<profile.length-3;i+=2){
    const [x,y]=profile[i];
    if(!(x>11&&y>1))continue;
    hatch.push([[x-1.3,y-.5],[x-4-x*.24,y+2.4]]);
  }
  for(let i=0;i<10;i++)hatch.push([[1+i*4,73+i*.08],[17+i*4,77+i*.21]]);
  return [line(projectAll([outline,...details]),'graphite',1.46,projectAll(guides)),
    line(projectAll(hatch),'earth',.78)];
}

function inkExerciseHands(random,artist){
  const curve=inkExerciseCurve,lerp=inkExerciseLerp,line=inkExerciseLine;
  const open=random()<.54,glove=random()<.62,flip=random()<.5?-1:1;
  const tilt=(random()-.5)*.43,scale=.9+random()*.2;
  const wrist=[[-26,59],[-33,38],[-40,13]],thumbBase=[-36,-9];
  const thumbTip=[-69+(open?0:9),-12-(open?13:20)*random()];
  const fingers=[],guides=[],interior=[],creases=[];
  const thumbWeb=[-28,-17];
  const front=[...wrist,...curve(wrist.at(-1),[-52,0],[thumbTip[0]-3,thumbTip[1]+5]).slice(1),
    ...curve([thumbTip[0]-3,thumbTip[1]+5],[thumbTip[0]-5,thumbTip[1]-5],thumbTip).slice(1),
    ...curve(thumbTip,[thumbTip[0]+8,thumbTip[1]-6],thumbBase).slice(1),
    ...curve(thumbBase,[-30,-11],thumbWeb).slice(1)];
  const lengths=[54,70,60,43],radii=[8.8,9.3,8.45,6.85];
  for(let i=0;i<4;i++){
    const x=-24+i*18,y=-27+i*i*.45,len=lengths[i]*(.91+.17*random());
    const lean=(i-1.4)*(open?5.4:3.4)+(random()-.5)*3;
    const bend=open?-2+(random()-.5)*5:10+8*random();
    const pivot=[x+lean*.54,y-len*.57],tip=[x+lean-bend*.35,y-len+bend];
    const rad=radii[i];
    const leftBase=[x-rad,y],leftKnuckle=[pivot[0]-rad*.84,pivot[1]],leftTip=[tip[0]-rad*.73,tip[1]+1];
    const rightBase=[x+rad,y+2],rightKnuckle=[pivot[0]+rad*.8,pivot[1]+.8],rightTip=[tip[0]+rad*.72,tip[1]+1];
    fingers.push([...curve(leftBase,leftKnuckle,leftTip,10),
      ...curve(leftTip,[tip[0],tip[1]-rad*1.62],rightTip,12).slice(1),
      ...curve(rightTip,rightKnuckle,rightBase,10).slice(1)]);
    guides.push([[x,y+6],pivot,tip],
      curve(lerp(leftBase,leftTip,.56),[pivot[0],pivot[1]+4],lerp(rightBase,rightTip,.56),8));
    const crease=lerp([x,y],tip,.62);
    interior.push(curve([crease[0]-rad*.51,crease[1]],crease,[crease[0]+rad*.5,crease[1]-1],7));
    if(glove)interior.push(curve([tip[0]-rad*.49,tip[1]+4],[tip[0],tip[1]+.4],[tip[0]+rad*.42,tip[1]+4],6));
  }
  for(let i=0;i<fingers.length;i++){
    const finger=fingers[i],from=front.at(-1),to=finger[0];
    front.push(...curve(from,[(from[0]+to[0])*.5,Math.max(from[1],to[1])+4],to,7).slice(1),...finger.slice(1));
  }
  front.push(...curve(front.at(-1),[45,14],[22,37]).slice(1),[20,59]);
  guides.unshift([[-30,9],[-27,-19],[31,-18],[35,3],[16,31],[-24,31],[-30,9]]);
  interior.push(curve([-24,-13],[-6,3],[-12,29]),curve([-22,1],[4,-8],[26,-6]),
    curve([-14,12],[7,19],[21,3]),curve([-20,44],[-3,39],[14,44]));
  if((artist.skill??.7)>.5){
    for(let i=0;i<12;i++){
      const t=i/13,x=28-15*t,y=3+28*t;
      creases.push([[x-4,y],[x-10,y+4]]);
    }
  }
  const project=paths=>paths.map(path=>path.map(([u,v])=>{
    const x=u*flip;
    return [(x*Math.cos(tilt)-v*Math.sin(tilt))*scale,(x*Math.sin(tilt)+v*Math.cos(tilt))*scale];
  }));
  return [line(project([front,...interior]),'graphite',1.41,glove?project(guides):[]),
    ...(creases.length?[line(project(creases),'earth',.73)]:[])];
}

function inkExerciseKite(random,[x,y],size){
  // Four unequal corners, two spars and the trailing line. The spars
  // are reused as guides when another hand draws the kite above the harbor.
  const transform=([u,v])=>[x+size*u,y+size*v];
  const top=[-3,-18],left=[-15,-2],right=[17,1+random()*3],bottom=[2+random()*3,22];
  const tail=inkExerciseCurve(bottom,[19,41],[-8,59],21);
  const bows=[5,10,15].map(i=>{
    const [u,v]=tail[i],d=4.1+random()*1.7;
    return [[u-d,v-2],[u,v],[u+d,v-3],[u+d-1,v+3],[u,v],[u-d,v+2],[u-d,v-2]];
  });
  const kite=[[top,right,bottom,left,[-4,-17]],[top,bottom],[left,right],tail,...bows];
  return inkExerciseLine(kite.map(path=>path.map(transform)),'red',1.33,[],'childKite');
}

function inkExerciseHarbor(random){
  const line=inkExerciseLine,curve=inkExerciseCurve,arc=inkExerciseArc,lerp=inkExerciseLerp;
  const range=(a,b)=>a+(b-a)*random(),parts=[];
  // The first strokes of each structure describe its shape. Leave the
  // short hatch marks, light on the water and the child's kite for later.
  const add=(role,paths,tone,weight,pencilCount=0,guides)=>
    parts.push({...line(paths,tone,weight,guides,role),pencilCount});
  const kite=inkExerciseKite(random,[97,-73],.82);
  const guides=kite.lines.slice(1,3).map(([a,b])=>[lerp(a,b,-.28),lerp(a,b,1.28)]);
  const sun=range(22,46),sunY=range(-39,-32),clouds=[];
  for(let i=0;i<21;i++){
    const y=range(-83,-11),x=range(-139,115),w=range(5,43)*(y>-38?.65:1);
    if(x+w>75&&y<-49)continue;
    if(Math.abs(y-sunY)<13&&x+w>sun-14&&x<sun+14)continue;
    clouds.push(curve([x,y],[x+w*.5,y+range(-3,3)],[x+w,y-1],7));
  }
  clouds.push(arc(sun,sunY,13,12,0,.34,4.38,27),arc(sun,sunY,13,12,0,4.64,6.03,12));
  add('harborSky',clouds,'ochre',.63,clouds.length,guides);
  // Broken arcs catch the sunlight. Marks further west follow the wind
  // curling above the hills and never cross into the kite's quiet sky.
  const halo=[],sky=[],wind=[];
  for(let ring=0;ring<7;ring++){
    const r=15+ring*2.35;
    for(let i=0;i<15;i++){
      const a=i*.42+range(-.18,.13);
      if(random()<.2&&i%3)continue;
      const arcLength=range(.14,.35);
      halo.push(arc(sun,sunY,r,r*.94,0,a,a+arcLength,4));
    }
  }
  for(let j=0;j<10;j++){
    const y=-83+j*5.7;
    for(let x=-146;x<0;x+=range(10,19)){
      const length=range(6,18),slope=range(-.09,.13);
      const rise=u=>y+(x+u+85)**2*.0017+(j-5)*.55+slope*u;
      if(rise(length)>-25||Math.hypot(x+length/2+88,y+57)<18)continue;
      sky.push([[x,rise(0)],[x+length*.48,rise(length*.48)-1],[x+length,rise(length)]]);
    }
  }
  for(let i=0;i<63;i++){
    const a=i*.34,r=2+.29*i;
    wind.push(arc(-88,-57,r*1.25,r,-.11,a,a+.26,4));
  }
  add('harborDusk',sky,'blue',1.15);
  add('harborWind',wind,'violet',1.5);
  add('harborSun',halo,'orange',1.36);

  const horizon=[[-92,-5],[-83,-13],[-69,-12],[-59,-18],[-46,-14],[-38,-7],
    [-31,-8],[-17,4],[-5,9],[12,11]];
  const distantRight=[[58,11],[71,4],[83,4],[92,-3],[103,-2],[118,-9],[132,-6],[147,2]];
  const hills=[horizon,distantRight],hillShadow=[];
  for(const path of [horizon,distantRight])for(let i=1;i<path.length-1;i++){
    const [x,y]=path[i],peakY=Math.min(y+4,8);
    const [u,v]=path[i+1];
    hillShadow.push(curve([x-4,peakY],[x+2,peakY+1],[x+7,Math.min(11,peakY+2)],6));
    if(peakY<6)hillShadow.push([[x+1,peakY+4],[x+12,Math.min(11,peakY+5)]]);
    for(let j=2;j<Math.min(11,u-x);j+=2){
      const [hx,hy]=lerp([x,y],[u,v],j/(u-x));
      hillShadow.push([[hx,hy+1],[hx+3,Math.min(11,hy+4+range(0,3))]]);
    }
  }
  add('harborHills',hills,'violet',.53,hills.length);
  add('harborHillShadow',hillShadow,'blue',.39);

  const tide=[];
  for(let j=0;j<9;j++){
    const y=16+j*9.3,span=10+j*2.6;
    for(let i=0;i<4;i++){
      const x=range(-145,144),width=span*range(.44,1.41);
      if((y<62&&x>-91&&x<55)||(y>72&&x>60))continue;
      if(Math.abs(x-sun)<13+j*1.6)continue;
      tide.push(curve([x,y+range(-2,2)],[x+width*.57,y+range(-2.8,1)],[Math.min(152,x+width),y+1],6));
    }
  }
  tide.push([[-83,13],[-63,13]],[[-18,13],[sun-10,13]],[[sun+11,13],[93,12]]);
  add('harborTide',tide,'sky',.69,tide.length);
  const glints=[];
  for(let i=0;i<34;i++){
    const t=i/33,y=16+t*87,x=sun+(t>.52?-10:0)+range(-1,1)*(7+25*t),w=range(3,11)*(1+t);
    if(y>29&&y<55&&x<41)continue;
    glints.push([[x,y],[x+w,y+range(-.7,.7)]]);
  }
  add('harborLight',glints,'orange',.63);

  const village=[],roofs=[],pier=[[[-144,21],[-83,23],[-74,28],[-143,29]]];
  let left=-142;
  for(let i=0;i<5;i++){
    const w=range(8,12),h=range(11,22),y=19+i*.48,roof=range(3,7);
    village.push([[left,y],[left,y-h],[left+w,y-h+1],[left+w,y]]);
    roofs.push([[left-2,y-h+1],[left+w*.57,y-h-roof],[left+w+2,y-h+2]]);
    for(let j=0;j<2;j++)village.push([[left+w*.31,y-h+4+5*j],[left+w*.31,y-h+6+5*j]],
      [[left+w*.69,y-h+4+5*j],[left+w*.69,y-h+6+5*j]]);
    left+=w+1;
  }
  for(let i=0;i<13;i++){
    const x=-145+i*5.4,y=24+i*.16;
    pier.push([[x,y],[x-1.2,y+3.5]]);
  }
  add('harborVillage',village,'earth',.89,village.length);
  add('harborRoofs',roofs,'red',.94,roofs.length);
  add('harborSeawall',pier,'umber',.94,1);

  const lighthouse=range(111,124),outerY=22;
  const breakwater=[[[72,22],[89,17],[107,17],[152,8]],[[72,22],[89,25],[117,22],[152,15]]];
  for(let i=0;i<17;i++){
    const x=86+i*3.85,y=24-i*.49;
    breakwater.push([[x,y-3.7],[x-2,y]]);
  }
  add('harborBreakwater',breakwater,'blue',.89,2);
  const tower=[
    [[lighthouse-7,outerY-6],[lighthouse-4,-27],[lighthouse+4,-27],[lighthouse+7,outerY-7]],
    [[lighthouse-7,-25],[lighthouse-7,-32],[lighthouse+7,-32],[lighthouse+7,-25],[lighthouse-7,-25]],
    [[lighthouse-9,-33],[lighthouse,-40],[lighthouse+9,-33],[lighthouse-9,-33]],
    [[lighthouse-1,-32],[lighthouse-1,-25]],[[lighthouse+3,-32],[lighthouse+3,-25]],
    [[lighthouse,-13],[lighthouse,-7]],[[lighthouse,5],[lighthouse,12]]
  ];
  for(let i=0;i<11;i++){
    const y=-22+3*i,x=lighthouse+4+(y+27)*.058;
    tower.push([[x,y],[x-3,y+1.7]]);
  }
  add('harborLighthouse',tower,'umber',1.03,7);

  const stern=[-82,30],bow=[52,26],keel=[14,56];
  const hullTop=curve(stern,[-15,41],bow,23);
  const hullBase=[...curve(bow,[32,48],keel,16),...curve(keel,[-56,59],stern,22).slice(1)];
  const hullShade=[];
  const shadingEdge=curve(stern,[-54,57],keel,33);
  for(let i=0;i<29;i++){
    const u=.04+.92*i/28;
    const [x,y]=shadingEdge[Math.round(u*32)];
    hullShade.push([[x,y-1],[x+range(2,9),y-range(2,8)]]);
  }
  const rib=curve([-74,40],[-17,56],[44,35],24);
  add('harborHullLight',[hullTop,rib,curve([-51,49],[-16,55],[15,50],11)],'ochre',1.24,2);
  add('harborHull',[hullBase,curve([-77,39],[-18,53],[42,36],22),...hullShade],'umber',1.06,2);

  const mast=-11+range(-6,2),mastTop=[mast+3,-49];
  const mastBase=[mast-1,32],cabin=[
    [[-51,34],[-51,15],[-43,9],[-14,10],[-6,19],[-5,34]],
    [[-52,15],[-42,12],[-12,13],[-5,19]],[[0,34],[9,34],[9,26],[29,26],[34,31]],
    [[-52,31],[-74,29],[-74,24],[-58,26]],[[33,30],[43,28],[43,23],[36,22]]
  ];
  for(let i=0;i<3;i++){
    const x=-42+i*10;
    cabin.push([[x,17],[x+7,17],[x+7,25],[x,24],[x,17]],[[x+2,23],[x+5,20]]);
  }
  for(let i=0;i<6;i++)cabin.push([[-49+i*4.5,28],[-45+i*4.5,28.4]]);
  add('harborCabin',cabin,'earth',1.33,cabin.length);
  const rig=[[mastBase,mastTop],[[mastBase[0]+2.2,32],[mastTop[0]+1,-48]],
    [mastTop,[-67,27]],curve(mastTop,[11,-3],[34,24],15),[[mast,-23],[15,-22]],
    [[16,-22],[16,22]],curve([mast+2,-45],[mast+13,-47],[mast+23,-42],8),
    curve([mast+23,-42],[mast+9,-41],[mast+2,-40],8)];
  add('harborRigging',rig,'umber',.82,rig.length);

  const reflection=[];
  for(let j=0;j<8;j++){
    const y=58+j*3.3;
    for(let i=0;i<4;i++){
      if(j>2&&random()<.18)continue;
      const x=-64+j*2+i*22+range(-5,10),w=range(5,18)*(1-j*.056);
      reflection.push(curve([x,y],[x+w*.45,y+range(-1.8,1.8)],[x+w,y+.6],5));
    }
  }
  add('harborReflection',reflection,'blue',.88);
  const wake=[[[-113,63],[-108,62],[-101,63]]],shade=[];
  for(let i=0;i<84;i++){
    const x=range(-142,109),y=range(31,100);
    if(x>-89&&x<54&&y<58||x>48&&y>63||Math.abs(x-sun)<12)continue;
    const d=range(3,12);
    wake.push([[x,y],[x+d,y+range(-1.3,.9)],[x+d*1.42,y-.8]]);
  }
  for(let i=0;i<43;i++){
    const t=i/43,x=-55+77*t;
    shade.push([[x,51+5*t],[x+range(3,9),56+range(-.2,2.4)]]);
  }
  add('harborRipples',wake,'blue',1.3);
  add('harborWaterline',shade,'violet',1.24);

  const dock=[
    [[59,76],[95,70],[151,89]],[[59,76],[95,82],[151,108]],[[59,76],[59,83],[99,93],[133,110]],
    [[70,78],[69,62],[72,61],[74,79]],[[90,81],[90,60],[93,59],[96,82]],
    [[113,90],[113,65],[118,66],[120,93]],[[134,101],[134,72],[139,74],[142,106]],
    curve([71,64],[78,70],[91,62]),curve([94,62],[103,72],[116,68]),curve([118,70],[127,81],[137,76])
  ];
  const planks=[];
  for(let i=0;i<17;i++){
    const t=i/16,x=62+t*90,y=76+t*(23+8*t),len=4+9*t;
    planks.push([[x,y],[Math.min(153,x+len),y-2+(t*.6)]]);
    if(i%3===0&&i<14)planks.push([[x+1,y+6],[x+Math.max(2,len*.48),y+8]]);
  }
  add('harborDock',dock,'umber',1.26,dock.length);
  add('harborPlanks',planks,'earth',.68);
  return [...parts,kite];
}


// A frontal gaze and a turned profile share the same cheek in this study.
// Each section gets a separate hatch direction, with fine marks laid last.
function inkTwoViews(random){
  const parts=[],side=random()<.5?-1:1;
  const offset=(random()-.5)*12;
  const xy=([x,y])=>[side*x,y];
  const facet=(points,tone,angle,holes=[])=>{
    const part={points:points.map(xy),holes:holes.map(h=>h.map(xy)),lines:[],tone,angle:side*angle};
    parts.push(part);return part;
  };
  const at=(x,y,w,h,tilt=0)=>inkExerciseArc(x,y,w,h,tilt,0,Math.PI*2,29).slice(0,-1);
  const cheek=[7+offset,16],peak=[-4+offset,-76];
  const leftEye=at(-25,-22,15,8,-.27),rightEye=at(24+offset,-27,7,13,.2);
  facet([[-90,86],[-57,56],[-25,51],[-4,78],[28,55],[55,60],[86,86]],'blue',-.26);
  facet([[-24,36],[25,34],[21,58],[-4,78],[-26,53]],'earth',1.14);
  facet([[-68,-37],[-39,-66],peak,[-11,-44],[-48,-11],[-50,30],[-67,8]],'violet',.37);
  facet([peak,[44,-65],[58,-34],[44,-4],[46,26],[28,42],cheek],'sky',-.79,[rightEye]);
  facet([peak,[-47,-47],[-52,-3],[-40,22],cheek],'ochre',.46,[leftEye]);
  facet([[-40,22],cheek,[28,42],[-7,56]],'rose',-.38);
  facet([[-6+offset,-43],[9+offset,-15],[26+offset,0],cheek,[-5+offset,11]],'orange',1.26);
  facet([[-40,22],[-53,-8],[-64,26],[-40,46],[-7,56]],'green',.84);
  facet([[-17,29],[0,23],[14,30],[0,38],[-17,31]],'red',.24);
  for(const [x,y,eye] of [[-21,-22,leftEye],[24+offset,-26,rightEye]]){
    const pupil=at(x,y,4.1,4.1);
    facet(eye,'paper',0,[pupil]);
    facet(pupil,'umber',-.65);
  }
  const curls=[];
  for(let i=0;i<15;i++){
    const d=i*1.45;
    curls.push(inkExerciseCurve([-65+d,-28],[-47+d,-81+d*.6],[peak[0]-4,-74+d*.92],16));
  }
  for(let i=0;i<16;i++){
    const x=30+i*2.3;
    curls.push([[x,65+i*.8],[x-7,84]]);
  }
  curls.push([[-42,-31],[-28,-40],[-10,-41]],[[16+offset,-44],[35+offset,-50]],
    [[-16,30],[0,31],[12,30]],[[8,9],[14,5],[17,6]]);
  parts.push(inkExerciseLine(curls.map(l=>l.map(xy)),'umber',1.26));
  return parts;
}
