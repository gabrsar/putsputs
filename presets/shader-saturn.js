// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// @putsputs-prepare-program
// @putsputs-orbit-drag
// Saturno · Do tamanho do gelo. Global ephemerides in km, local flight in m.
if(!s.draw){
 const {sin,cos,sqrt,exp,abs,max,min,hypot,PI}=Math,tau=2*PI;
 const R=60268,polar=54364,mu=37931207.8;
 const add=(a,b,t=1)=>a.map((v,i)=>v+t*b[i]),mul=(a,t)=>a.map(v=>v*t);
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
 const unit=a=>mul(a,1/(hypot(...a)||1)),mix=(x,y,w)=>x+(y-x)*w;
 const clamp=(x,a=0,b=1)=>max(a,min(b,x));
 const smooth=(a,b,x)=>{const f=clamp((x-a)/(b-a));return f*f*(3-2*f)};
 const random=k=>{const v=sin(k*79.13+9.2)*53428.47;return v-Math.floor(v)};
 const turn=([x,y,z],a)=>[x*cos(a)+z*sin(a),y,z*cos(a)-x*sin(a)];
 const orbitRate=r=>sqrt(mu/r**3);
 const axis=[0,1,0],zero=[0,0,0];
// Geometric body-center states from NASA JPL Horizons at the UTC epoch below (km, km/s).
// Planet magnitudes are Horizons apparent V at Saturn's center.
// https://ssd-api.jpl.nasa.gov/doc/horizons.html
// Right-handed Saturn equatorial frame with +Y along the IAU pole. Axes are fixed at
// the epoch and rotated about +Y to put the Sun at a horizontal direction proportional
// to (0.88, 0.475) in X/Z. Vectors omit light-time and aberration corrections.
// https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/pck00011.tpc
// Radii are volume-equivalent means, with Daphnis estimated from the PDS mean diameter.
// https://ssd.jpl.nasa.gov/planets/phys_par.html
// https://ssd.jpl.nasa.gov/sats/phys_par/
// https://pds-rings.seti.org/saturn/saturn_satellites_table.html
const epoch = "2013-07-19T21:30:00Z";

const catalog = [
  {name: "Sun", radius: 695700, position: [1223546309.124, 484417223.122, 660436928.22], velocity: [3.660658721, 2.999243995, -8.050757498], mag: -21.777},
  {name: "Mercury", radius: 2439.4, position: [1213729366.815, 463916154.303, 717258115.848], velocity: [43.217221643, 24.367394789, -3.149636907], mag: 4.902},
  {name: "Venus", radius: 6051.8, position: [1164455658.245, 471311159.963, 571202264.844], velocity: [-21.323394186, -13.191082251, 10.62633878], mag: 2.807},
  {name: "Earth", radius: 6371.0084, position: [1141504008.37, 427816754.017, 775209407.955], velocity: [24.431781341, 11.461363031, 10.798261784], mag: 2.823},
  {name: "Moon", radius: 1737.4, position: [1141181964.357, 427662320.27, 775266703.031], velocity: [24.633343996, 11.524210941, 11.863571469], mag: 8.097},
  {name: "Mars", radius: 3389.5, position: [1420444985.501, 596196357.284, 615572057.736], velocity: [-0.083453908, 4.725364106, -31.518591256], mag: 5.192},
  {name: "Jupiter", radius: 69911, position: [1836315730.474, 835744463.291, 359707846.31], velocity: [-1.204548635, 2.315799171, -20.348136855], mag: 0.18},
  {name: "Uranus", radius: 25362, position: [2768379306.502, 934352739.292, 3190957044.773], velocity: [8.325644561, 5.891048685, -11.54564145], mag: 6.76},
  {name: "Neptune", radius: 24622, position: [1176915255.978, -141916942.038, 5101843534.624], velocity: [8.569941022, 5.328958709, -7.725143103], mag: 8.246},
];

const satellites = [
  {name: "Titan", radius: 2574.76, position: [-1208835.74, -6867.051, 157444.356], velocity: [0.87944345, -0.019661265, 5.515630949]},
  {name: "Enceladus", radius: 252.1, position: [212053.642, -35.779, -107738.908], velocity: [-5.778425575, -0.00012682, -11.245270093]},
  {name: "Mimas", radius: 198.2, position: [-33922.86, 3796.459, -178921.948], velocity: [-14.304772583, -0.26035484, 2.811511273]},
  {name: "Tethys", radius: 531.1, position: [279730.282, -5547.596, 92398.703], velocity: [3.563306305, 0.028923921, -10.778620036]},
  {name: "Dione", radius: 561.4, position: [-147655.966, -179.163, 347296.066], velocity: [9.238307618, 0.005067608, 3.903612235]},
  {name: "Rhea", radius: 763.5, position: [-150401.471, -1502.843, 504790.35], velocity: [8.137105304, 0.047878314, 2.421996041]},
  {name: "Pan", radius: 14.0, position: [-15764.507, -1.315, 132650.75], velocity: [16.775344742, 0.000121082, 1.993587193]},
  {name: "Daphnis", radius: 3.8, position: [102541.481, 9.246, -90107.204], velocity: [-11.029900144, -0.000044394, -12.552090831]},
  {name: "Prometheus", radius: 43.1, position: [139010.923, -15.242, 5119.538], velocity: [0.592167564, -0.000909707, -16.556896239]},
];

// Hipparcos bright stars (ESA 1997, NASA HEASARC copy of CDS I/239).
// Unit directions from J1991.25 ICRS astrometry, with Johnson V magnitudes.
// Proper motion, parallax and aberration are omitted for the background star field.
// https://heasarc.gsfc.nasa.gov/W3Browse/star-catalog/hipparcos.html
const brightStars = [
  [0.820068015, -0.232996474, -0.522686421, -1.44], // HIP 32349
  [0.609533344, -0.751635653, -0.252017753, -0.62], // HIP 30438
  [-0.816675602, 0.220968926, -0.533116961, -0.05], // HIP 69673
  [-0.34226781, -0.922525578, -0.178323591, -0.01], // HIP 71683
  [-0.722001913, 0.576736885, 0.382214342, 0.03], // HIP 91262
  [0.604289109, 0.775880718, -0.181228542, 0.08], // HIP 24608
  [0.980274392, -0.05401093, -0.190118216, 0.18], // HIP 24436
  [0.661292694, 0.120973746, -0.74030894, 0.4], // HIP 37279
  [0.47846091, -0.777053743, 0.408977551, 0.45], // HIP 7588
  [0.905761546, 0.20249132, -0.372281193, 0.45], // HIP 27989
  [-0.308160285, -0.918602376, -0.247400309, 0.61], // HIP 68702
  [-0.643677114, 0.12835671, 0.754456312, 0.76], // HIP 97649
  [-0.130166909, -0.92837927, -0.348092669, 0.77], // HIP 60718
  [0.924968349, 0.37731637, -0.045452295, 0.87], // HIP 21421
  [-0.657190946, -0.29658456, -0.692919663, 0.98], // HIP 65474
  [-0.846148605, -0.532306142, 0.026128711, 1.06], // HIP 80763
  [0.52987332, 0.491356311, -0.69123313, 1.16], // HIP 37826
  [0.155106754, -0.436653868, 0.886157601, 1.17], // HIP 113368
  [-0.197708982, -0.907665424, -0.37020891, 1.25], // HIP 62434
  [-0.38989138, 0.705728832, 0.591550106, 1.25], // HIP 102098
  [-0.342181404, -0.922554634, -0.1783391, 1.35], // HIP 71681
  [0.069371734, 0.165655981, -0.983740646, 1.36], // HIP 49669
  [0.741633827, -0.438244114, -0.50785959, 1.5], // HIP 33579
  [0.531169294, 0.552752239, -0.64212471, 1.58], // HIP 36850
  [-0.188740387, -0.885785129, -0.42398322, 1.59], // HIP 61084
  [-0.702122776, -0.665280938, 0.253820569, 1.62], // HIP 85927
  [0.948868319, 0.194716132, -0.248464367, 1.64], // HIP 25336
  [0.798764251, 0.55036814, -0.243044404, 1.65], // HIP 25428
  [0.207268268, -0.937272396, -0.280286142, 1.67], // HIP 45238
  [0.955160481, 0.060837132, -0.289771115, 1.69], // HIP 26311
  [0.010144428, -0.698113613, 0.71591513, 1.73], // HIP 109268
  [0.950287866, 0.046417297, -0.3078935, 1.74], // HIP 26727
  [0.46098448, -0.719791494, -0.519031323, 1.75], // HIP 39953
  [-0.411446184, 0.767270839, -0.491942575, 1.76], // HIP 62956
  [0.538596188, 0.830979709, 0.139236735, 1.79], // HIP 15863
  [-0.663884148, -0.613826055, 0.427171409, 1.79], // HIP 90185
  [-0.15837036, 0.844475563, -0.511644264, 1.81], // HIP 54061
  [0.730565299, -0.401516908, -0.552321027, 1.83], // HIP 34444
  [-0.569283772, 0.682165776, -0.458874538, 1.85], // HIP 67301
  [0.352573992, -0.851302338, -0.388556186, 1.86], // HIP 41037
  [-0.627587003, -0.73711389, 0.250594629, 1.86], // HIP 86228
  [0.579648706, 0.753923572, -0.309203211, 1.9], // HIP 28360
  [-0.260957208, -0.962141619, 0.078643756, 1.91], // HIP 82273
  [0.780888448, 0.336408807, -0.526348124, 1.93], // HIP 31681
  [0.336210778, -0.811707443, -0.477591186, 1.93], // HIP 42913
  [-0.196977168, -0.835319059, 0.513266076, 1.94], // HIP 100751
  [-0.089450694, 0.99500594, -0.044291683, 1.97], // HIP 11767
  [0.864648916, -0.245041532, -0.43856231, 1.98], // HIP 30324
  [0.278256878, -0.171421787, -0.94508607, 1.99], // HIP 46390
  [0.7018584, 0.497672733, 0.509624015, 2.01], // HIP 9884
  [0.005381215, 0.293511124, -0.955940512, 2.01], // HIP 50583
  [0.553141429, -0.213817545, 0.805181108, 2.04], // HIP 3419
  [-0.673344047, -0.485654466, 0.557447337, 2.05], // HIP 92855
  [-0.590613246, -0.678759741, -0.436418615, 2.06], // HIP 68933
  [0.314175213, 0.560103632, 0.766536273, 2.07], // HIP 677
  [0.461497346, 0.662854879, 0.589613101, 2.07], // HIP 5447
  [0.941280099, -0.090307432, -0.32532498, 2.07], // HIP 27366
  [-0.343480935, 0.925176785, -0.161458239, 2.07], // HIP 72607
  [0.112019282, -0.686773122, 0.718188248, 2.07], // HIP 112122
  [-0.95385861, 0.13592603, 0.267727225, 2.08], // HIP 86032
  [0.638466337, 0.735784314, 0.22579234, 2.09], // HIP 14576
  [0.524001771, 0.751171193, 0.401452342, 2.1], // HIP 9640
  [-0.352330866, 0.170735691, -0.920169704, 2.14], // HIP 57632
  [0.203540369, 0.915984522, 0.345750884, 2.15], // HIP 4427
  [-0.279611723, -0.81333401, -0.510201012, 2.2], // HIP 61932
  [0.518164071, -0.624233119, -0.58467, 2.21], // HIP 39429
  [0.24472691, -0.862855878, -0.442253856, 2.21], // HIP 45556
  [-0.90850591, 0.34875133, -0.230194531, 2.22], // HIP 76267
  [0.321155912, -0.6922646, -0.646241908, 2.23], // HIP 44816
  [-0.476363462, 0.752264028, -0.455166655, 2.23], // HIP 65378
  [-0.465735239, 0.634577568, 0.616767377, 2.23], // HIP 100453
  [0.212574258, 0.882448624, 0.419638668, 2.24], // HIP 3179
];

 // Two-body propagation from the catalog state. Mean motion, eccentricity and
 // inclination survive a camera cut. Relative time is in simulated seconds.
 const elements=satellites.map(({position:p,velocity:v})=>{
  const r=hypot(...p),a=1/(2/r-dot(v,v)/mu),n=orbitRate(a);
  const normal=unit(cross(p,v)),ecc=add(mul(cross(v,cross(p,v)),1/mu),p,-1/r);
  const e=hypot(...ecc),x=e<1e-9?unit(p):unit(ecc),y=cross(normal,x);
  const E=Math.atan2(dot(p,y)/sqrt(1-e*e),dot(p,x)+a*e);
  return {a,n,e,x,y,M:E-e*sin(E)};
 });
 function moonAt(i,seconds){
  const {a,n,e,x,y,M}=elements[i],m=M+n*seconds;
  let E=m;
  for(let k=0;k<4;k++)E-=(E-e*sin(E)-m)/(1-e*cos(E));
  return add(mul(x,a*(cos(E)-e)),y,a*sqrt(1-e*e)*sin(E));
 }
 // Shot boundaries double as time cuts. Orbital phases keep advancing.
 const chapters=[
  [0,1710,['arrival']],
  [1710,1910,['dive']],
  [1910,2010,['aurora']],
  [2010,2130,['squall']],
  [2130,2400,['pan','daphnis','prometheus','crossing','enceladus','mimas','titan','tethys','dione','rhea','eclipse','earth']],
  [2400,3600,['drift']]
 ];
 const moonNames=['titan','enceladus','mimas','tethys','dione','rhea','pan','daphnis','prometheus'];
 const manual=[null,['drift','skim'],['polar','vortex','aurora'],moonNames,['eclipse','earth','shade'],['dive'],['aurora'],['squall']];
 function shot(t,route,seed){
  const hour=Math.floor(t/3600),sec=t-hour*3600;
  const [start,end,names]=chapters.find(c=>sec<c[1]);
  const list=manual[route]||names,len=route?[0,600,48,48,48,200,100,120][route]:(end-start)/list.length;
  const index=Math.floor((route?t:sec-start)/len);
  const id=(route?0:hour*3600+start)+index*len;
  const variant=random(seed%99991+id+route*433);
  const kind=hour&&start===0&&!route?'return':list[(index+(route?0:hour))%list.length];
  return {kind,id,len,u:t-id,f:(t-id)/len,variant};
 }
 const glide=unit([.90,0,-.436]),beam=cross(glide,axis);
 const local=(x,y,z)=>add(add(mul(glide,x),axis,y),beam,z);
 // Predicted closest approach for the current relative velocity.
 function approach(rel,vel,radius){
  const v2=dot(vel,vel),range=hypot(...rel);
  const closest=clamp(-dot(rel,vel)/max(1e-8,v2),0,7);
  const separation=hypot(...add(rel,vel,closest));
  const clearance=separation-radius;
  const disc=dot(rel,vel)**2-v2*(range**2-radius**2);
  const contact=range<=radius?0:disc>=0&&closest>0?(-dot(rel,vel)-sqrt(disc))/v2:Infinity;
  const risk=closest>.08&&closest<6&&clearance<1.25?(contact<3.7?2:1):0;
  return {clearance,closest,contact,risk,closing:-dot(unit(rel),vel)};
 }
 // Plan around the same boulders the GPU draws. Knots delimit alternating
 // safe passages. Quintic Hermite interpolation gives continuous acceleration.
 // Scale the local survey drone in metres. The Cassini flybys retain
 // their independent camera framing and spacecraft model scale.
 const ringCraftScale=.53,gateClearance=2.4+2.2*ringCraftScale;
 const gateSpacing=36;
 const isArrival=kind=>kind==='arrival'||kind==='return';
 // Log-height waypoints, with harmonic slopes in log space. The last
 // tangent is horizontal so the local pilot can take over without a cut.
 const descent=[[0,116317240],[90,17400000],[210,518000],[330,11600],
   [420,391],[510,27],[546,7.5],[570,0]].map(([t,h])=>[t,Math.log1p(h)]);
 function altitudeAt(t){
  const i=descent.findIndex(([time])=>time>t);
  if(i<0)return 0;
  const [t0,y0]=descent[i-1],[t1,y1]=descent[i],dt=t1-t0,z=(t-t0)/dt;
  const slope=j=>(descent[j][1]-descent[j-1][1])/(descent[j][0]-descent[j-1][0]);
  const tangent=j=>!j||j===descent.length-1?0:2/(1/slope(j)+1/slope(j+1));
  return Math.expm1(mix(y0,y1,z*z*(3-2*z))+dt*z*(1-z)*((1-z)*tangent(i-1)-z*tangent(i)));
 }
 function gate(i,key){
  return [i*gateSpacing,1.1*sin(i*4.34+key),2.6*sin(i*1.78+key*.5)];
 }
 function basePath(x,key,cam){
  const i=Math.floor(x/gateSpacing),t=x/gateSpacing-i;
  function knot(j){
   const [,y,z]=gate(j,key);
   const side=cos(j*PI)>0?1:-1;
   return cam?[y-.23+1.67*sin(j*2.05+key),z+side*5.01+1.28]:
    [y+1.85*sin(j*2.4+key+.7),z+side*(key>=2*tau&&j%5===0?4.85:6.25)];
  }
  const [a,b]=knot(i),[c,d]=knot(i+1);
  const blend=t*t*t*(10+t*(-15+6*t));
  const arc=sin(PI*t)**4;
  return [mix(a,c,blend)+arc*(cam?-1.9:1.28)*cos(key+i),mix(b,d,blend)+arc*(cam?1.32:-.88)];
 }
 // Isolated encounters have an exact time of impact. The shared clock
 // is along-track distance, so even a seek or a dropped frame can replay
 // the same impulsive solution. The separating normal randomizes by pair.
 const encounters=new Map(),pairSpacing=108;
 const eventAt=x=>Math.round((x-18)/pairSpacing);
 const dodgeWeight=dx=>quint(1-abs(dx)/14.5);
 function pairAt(plan,x,i){
  const {at,direction,after,before,origin,radii}=plan;
  const dt=x-at+10,offset=i?0:-(radii[0]+radii[1]);
  return add(origin,direction,offset+dt*(dt<0?before[i]:after[i]));
 }
 function encounter(k,key){
  if(encounters.get(k)?.key===key)return encounters.get(k);
  const at=k*pairSpacing+18,seed=random(key+k*2.35);
  const radii=[.87+.13*seed,.78+.09*seed],mass=radii.map(r=>r**3);
  const direction=unit(local(0,.36*sin(k*3.71+key),seed<.5?-1:1));
  const before=[.269+.1*seed,-.024];
  const impulse=1.58*(before[0]-before[1])/(1/mass[0]+1/mass[1]);
  const after=[before[0]-impulse/mass[0],before[1]+impulse/mass[1]];
  const centre=local(at,...basePath(at,key,false));
  const origin=add(centre,direction,-10*after[1]);
  const plan={at,key,radii,before,after,origin,direction};
  // Score both sides of the obstruction using predicted separation
  // across the swept passage. The observing probe arrives later.
  function choose(camera){
   let best=-Infinity,shift=0;
   const samples=[];
   for(let dx=-8;dx<=8;dx+=.5){
    const x=at+dx,point=local(x,...basePath(x,key,camera));
    for(const delay of camera?[8,14,18,22,26]:[0]){
     for(let i=0;i<2;i++){
      const [a,b,c]=add(point,pairAt(plan,x+delay,i),-1);
      samples.push([a*a+c*c,b,dodgeWeight(dx),radii[i]]);
     }
    }
   }
   for(const lift of (camera?[0,1.4,2.7,3.8,-2.7,-3.8]:[0,2.9,-2.9,3.65,-3.65])){
    let gap=Infinity;
    for(const [xz,y,w,r] of samples)gap=min(gap,sqrt(xz+(y+w*lift)**2)-r);
    const score=min(gap,camera?1.1:2.16)-.13*abs(lift)+(camera?.06*lift:0);
    if(score>best){best=score;shift=lift;}
   }
   return shift;
  }
  plan.lift=choose(false);plan.eyeLift=choose(true);
  if(encounters.size>96)encounters.clear();
  encounters.set(k,plan);return plan;
 }
 function pathAt(x,key,cam){
  const path=basePath(x,key,cam),k=eventAt(x),dx=x-k*pairSpacing-18;
  if(abs(dx)<14.5){
   const plan=encounter(k,key);
   path[0]+=(cam?plan.eyeLift:plan.lift)*dodgeWeight(dx);
  }
  return path;
 }
 const lane=(x,key,camera=false)=>local(x,...pathAt(x,key,camera));
 function course(key,centre){
  const data=new Float32Array(1024*4);
  for(let i=0;i<1024;i++){
   const x=centre+i-512;
   data.set([...pathAt(x,key,false),...pathAt(x,key,true)],4*i);
  }
  return data;
 }
 const quint=t=>{t=clamp(t);return t*t*t*(10+t*(-15+6*t))};
 // Co-orbiting cruise speed. The app clock already contains tempo changes.
 // Use the shared 2.5 s energy envelope, never the instantaneous beat.
 function cruiseTarget(o,journey,energy=0){
  if(journey===3)return clamp((o.ringSpeed??9)*.27,1.25,4.2);
  if(journey===5)return clamp((o.ringSpeed??9)*.59,3.7,6.5);
  if(journey===4)return 1.12;
  const base=clamp(o.ringSpeed??9,1,26);
  if(o.ringDrive===0)return base;
  const drive=smooth(.055,.96,energy);
  return clamp(base*(journey===1?1.72+.82*drive:1+.82*drive),1,26);
 }
 const motionStep=(from,u,target)=>{
  // Closed-form integral of dv/dt = (target - v) / tau. Changing the
  // setting only affects future positions, even late in a long shot.
  const dt=u-from.u,tau=1.12,change=1-exp(-dt/tau);
  return {u,rate:mix(from.rate,target,change),
   distance:from.distance+dt*target+(from.rate-target)*tau*change};
 };
 function flightOrigin(first,rate){
  return {u:0,distance:first?0:-24,rate:first?1.46:rate};
 }
 const stuntSlot=x=>Math.floor((x-24)/180);
 function createDrive(){
  let state,shotId,priorTime;
  const history=[],rolls=new Map();
  // Save the actual motion, including acceleration, over the contact
  // interval. Both collision solvers can rewind it without advancing audio.
  function lookup(value,byDistance){
   const field=byDistance?'distance':'u';
   let lo=0,hi=history.length-1;
   while(hi-lo>1){
    const mid=(lo+hi)>>1;
    if(history[mid][field]>value)hi=mid;else lo=mid;
   }
   const a=history[lo],b=history[hi];
   if(value<=a[field]||a===b){
    const dt=byDistance?(value-a.distance)/a.rate:value-a.u;
    return {u:a.u+dt,distance:a.distance+dt*a.rate,rate:a.rate};
   }
   const factor=clamp((value-a[field])/(b[field]-a[field]));
   return {u:mix(a.u,b.u,factor),distance:mix(a.distance,b.distance,factor),rate:mix(a.rate,b.rate,factor)};
  }
  function sample(seconds=0){
   const p=seconds?lookup(state.u-seconds,false):state;
   return {...p,rolls,prior:x=>lookup(x,true)};
  }
  function update(sh,goal,reset=false){
   const first=isArrival(sh.kind);
   const u=sh.u-(first?sh.arrival??570:0);
   if(reset||shotId!==sh.id||priorTime>u){
    state=null;history.length=0;rolls.clear();
   }
   shotId=sh.id;priorTime=u;
   if((!first&&!['drift','race','skim'].includes(sh.kind))||u<0)return null;
   if(!state){
    state=flightOrigin(first,goal);history.push(state);
   }
   const active=stuntSlot(state.distance);
   if(rolls.get(active)&&state.distance<24+active*180+35)goal=max(7.2,goal);
   if(u>state.u){
    const dt=u-state.u;
    if(dt>1.25){
     // A direct seek needs only the end of the interval for contacts.
     history.length=0;
     history.push(motionStep(state,u-1.2,goal));
    }
    state=motionStep(state,u,goal);
    history.push(state);
    while(history.length>2&&(history[1].u<u-1.1||history.length>512))history.shift();
   }
   const slot=stuntSlot(state.distance);
   if(!rolls.has(slot)){
    rolls.set(slot,state.rate>=6.8);
    for(const k of rolls.keys())if(k<slot-1)rolls.delete(k);
   }
   return sample();
  }
  return {sample,update};
 }
 function pilot(x,key,v,rolls){
  const at=dx=>lane(x+dx,key),pos=at(0),before=at(-.5),after=at(.5);
  const velocity=mul(add(after,before,-1),v);
  const acceleration=mul(add(add(before,after),pos,-2),4*v*v);
  const j=Math.round(x/gateSpacing),next=Math.ceil(x/gateSpacing);
  const rock=local(...gate(next,key)),rel=add(rock,pos,-1);
  const forecast=approach(rel,mul(velocity,-1),gateClearance);
  const front=unit(add(at(2.7),at(-.75),-1)),wing=unit(cross(front,axis)),top=cross(wing,front);
  let roll=0,thrust=0;
  // Commit on entry. A change to the throttle cannot switch a roll
  // off halfway through, or make the ship roll while it is drifting.
  const slot=stuntSlot(x),phase=clamp((x-24-180*slot)/35);
  const quick=smooth(3.,14.,v),handed=cos(key+slot*2.1)>0?1:-1;
  if(phase>0&&phase<1){
   const committed=rolls?.get(slot)??(v>=6.8);
   if(committed&&(slot===0||random(slot+key)>.28)){
    roll=handed*tau*quint(phase);
    thrust=.85*abs(sin(tau*phase));
   }else{
    roll=handed*(.19+1.13*quick)*sin(PI*phase)**2;
    thrust=.42*quick*abs(sin(tau*phase));
   }
  }
  const pair=encounter(eventAt(x),key);
  const dodge=(pair.at-x)/14.5;
  const correction=clamp(1-abs(dodge))*Math.sign(pair.lift);
  thrust+=.5*abs(correction*sin(tau*dodge));
  const bank=roll+(.22+.23*quick)*correction-(.58+.45*quick)*Math.tanh(dot(acceleration,wing)*.115/(1+.0036*v*v))
    +.07*sin(x*.37+key);
  const lateral=add(mul(wing,cos(bank)),top,sin(bank));
  const rise=cross(lateral,front);
  return {...forecast,pos,rock,gate:j,velocity,acceleration,speed:hypot(...velocity),planned:Infinity,
   frame:[...lateral,...rise,...front],roll,burn:clamp(thrust+.39*Math.tanh(.042*hypot(...acceleration))+.30*clamp(v/22))};
 }
 // Two independent attitudes on the same cleared lane. Lead oscillates
 // in metres, so the pursuer closes in naturally at the bends.
 function leadDistance(x){return 15.6+2.9*sin(.045*x)+1.4*sin(.083*x+.47);}
 function quarry(x,key,speed){
  const s=x+leadDistance(x),pos=lane(s,key);
  const front=unit(add(lane(s+1.5,key),lane(s-1.5,key),-1));
  const wing=unit(cross(front,axis)),top=cross(wing,front);
  const bend=dot(add(add(lane(s+5,key),lane(s-5,key)),pos,-2),wing);
  const bank=-.98*Math.tanh(.92*bend)+.2*sin(.23*x)+.27*cos(.074*x+key);
  const side=add(mul(wing,cos(bank)),top,sin(bank));
  return {pos,frame:[...side,...cross(side,front),...front],speed};
 }
 // Reconstruct muzzle transforms at the instant each bolt was launched.
 // Shots travel in straight lines. The pilot aims ahead and deliberately
 // misses some passes. Ice on the line of fire cuts the tracer short.
 function salvo(info){
  const {distance:x,key,rate,motion}=info,shots=[];
  const slot=Math.floor((x+24)/63);
  const start=slot*63-24+9+5*random(slot+key);
  for(let i=0;i<4;i++){
   const fire=start+i*3.55,age=x-fire;
   if(age<0||age>16)continue;
   const src=pilot(fire,key,rate,motion?.rolls);
   const nose=src.frame.slice(6),wing=src.frame.slice(0,3);
   const origin=add(add(src.pos,wing,(i%2?1:-1)*.91),nose,.87);
   const flight=8.8+i*.24;
   const predicted=quarry(fire+flight,key,rate);
   const hit=i===3&&slot%3!==2;
   const spread=hit?.53:2.1+random(slot+i+key)*2.1;
   const side=(i%2?1:-1)*spread;
   const aim=add(add(predicted.pos,beam,side),axis,spread*sin(2.1*i+slot+key));
   let direction=add(aim,origin,-1),distance=hypot(...direction);
   const ray=unit(direction),range=distance;
   let contact=hit?1:0;
   for(let gateId=src.gate;gateId<=src.gate+2;gateId++){
    const delta=add(local(...gate(gateId,key)),origin,-1);
    const t=dot(delta,ray),h=1.82**2-dot(delta,delta)+t*t;
    if(h>0&&t>0&&t-sqrt(h)<distance){distance=t-sqrt(h);contact=2;}
   }
   const travel=age*range/flight,tip=min(travel,distance),tail=max(0,travel-4.4);
   const flash=contact?age-distance*flight/range:-1;
   if(tail>=tip&&(flash<0||flash>5))continue;
   let centre=add(origin,ray,distance);
   if(contact===1)centre=add(quarry(x,key,rate).pos,add(aim,predicted.pos,-1));
   shots.push({tail:add(origin,ray,min(tip,tail)),tip:add(origin,ray,tip),
    centre,flash:flash>=0&&flash<5?flash/5:-1,contact,live:tip-tail>.02});
  }
  return shots;
 }
 // Local camera and craft share a clock, not a transform. Distances are
 // measured relative to the co-orbiting patch, independently of orbital speed.
 function immersion(sh,side,seed,journey,camera,motion){
  const {kind,len,u,id}=sh,first=isArrival(kind),racing=journey===1;
  const drift=journey===3,rider=journey===4;
  const key=(id*.71+seed*.003)%tau+(racing?2*tau:0);
  const x=u,cruise=u-(first?sh.arrival??570:0);
  const target=cruiseTarget({},journey);
  const plan=motion||(cruise<0||rider?{distance:cruise*1.46,rate:1.46}:
    motionStep(flightOrigin(first,target),cruise,target));
  const {distance:dist,rate:speed}=plan;
  const fast=smooth(4,18,speed);
  const info=pilot(dist,key,speed,plan.rolls);
  info.clock=x;info.key=key;info.distance=dist;info.rate=speed;info.motion=plan;info.fast=fast;
  const shipM=info.pos;
  if(info.risk){
   for(let j=0;j<=32;j++)info.planned=min(info.planned,hypot(...add(lane(dist+j*.9,key),info.rock,-1))-gateClearance);
  }
  const pair=encounter(eventAt(dist),key),until=pair.at-dist;
  if(until>1.2&&until<15){
   const target=pairAt(pair,dist,1),delta=add(target,shipM,-1);
   const relative=add(mul(pair.direction,speed*(until>10?pair.before[1]:pair.after[1])),info.velocity,-1);
   const forecast=approach(delta,relative,pair.radii[1]+1.45);
   if(forecast.risk){
    Object.assign(info,forecast);info.obstacle=target;
    info.escape=Math.sign(pair.lift);
   }
  }
  const onboard=camera===4,free=camera===2;
  const close=max(quint((cos(cruise*.055+key)-.72)/.28),quint(1-abs(until-1)/27));
  const chase=22+1.75*sin(.052*u)-8.7*close;
  const back=camera===3?9.5:camera===1?26:racing?10.4+1.75*sin(x*.38):mix(chase,14.1+1.15*sin(u*.46)-1.95*close,fast);
  const eyeX=dist-back;
  let eyeM=lane(eyeX,key,true);
  let aim=unit(add(add(add(shipM,glide,1.38+fast*1.16),eyeM,-1),axis,.53));
  const glance=.5+.5*sin(.068*u+key);
  const separate=free?1:drift?.18+.45*glance:camera===0&&!racing?(.06+.18*glance)*(1.-.79*fast):0;
  const ahead=unit(add(lane(eyeX+12,key,true),eyeM,-1));
  const panorama=unit(add(ahead,beam,-.62+.23*sin(u*.28)));
  aim=unit(add(mul(aim,1-separate),panorama,separate));
  // A fast chase lets the ship move across the glass. Tracking every
  // lateral correction with the lens would whip the horizon back and forth.
  if(camera===0&&!drift)aim=unit(add(mul(aim,1-.285*fast),glide,.285*fast));
  if(racing){
   const other=quarry(dist,key,speed);
   info.other=other;
   if(!free){
    const track=unit(add(other.pos,eyeM,-1));
    aim=unit(add(mul(aim,.65),track,.35));
   }
  }
  if(onboard){
   eyeM=add(shipM,axis,.27*ringCraftScale);
   aim=unit(add(racing?info.other.pos:lane(dist+10,key),shipM,-1));
  }
  if(rider){
   const centre=local(...gate(0,key)),a=x*.101+key;
   eyeM=add(centre,local(6.8*cos(a),2.9*sin(a*1.64),6.8*sin(a)));
   aim=unit(add(centre,eyeM,-1));
  }
  const exit=first&&!sh.arrival?smooth(1530,len,u):0;
  // The discovery tour uses the original world-space descent on a
  // shorter visual clock. The last 15% eases into co-orbital flight.
  const fraction=clamp(u/(sh.arrival||570));
  const approachPhase=sh.arrival?570*(fraction+.21*fraction*(1-fraction)):
   first?min(570,u,570*(len-u)/180):570;
  const height=altitudeAt(max(0,approachPhase));
  // Distant and local rays intersect the same strip. The local camera
  // gradually acquires the velocity and vertical motion of the pilot.
  const lock=1-smooth(5,380,height);
  const bearing=1.06-.58*smooth(95,225,approachPhase)+.45*smooth(314,509,approachPhase)
    +.10*sin(approachPhase*.030+.4);
  const slope=2.95+.63*sin(approachPhase*.032)-.92*smooth(355,503,approachPhase);
  const dx=sin(bearing)*slope,dz=cos(bearing)*slope;
  eyeM=add(mul(eyeM,lock),[-dx*height,side*height,dz*height]);
  // Lift out over the actual exit point after a multi-km pass.
  if(exit>0)eyeM=add(eyeM,glide,dist*(1-lock));
  if(abs(eyeM[1])>70||rider)info.risk=0;
  return {info,eyeM,shipM,aim,height,approach:approachPhase,dx,dz,exit,x,rider};
 }
 // Variable lengths preserve room for the slowest manoeuvres. A numbered
 // entry uses an existing telephoto study. The rest use orbital geometry.
 const scenes=['','keeler','equinox','pandora','streamers','hyperion','plume','ice','janus','seismic','propeller','star','polar','earth','farewell','transit','corrugation','encke','spokes','transmission'];
 const reel=[
  ['grand',24],['edge',22],['titan',21],['survey',22],[1,31],['dive',44],
  ['enceladus',18],[6,23],['bands',21],[3,23],['crossing',19],[4,26],
  ['shade',18],['mimas',19],[5,24],['rhea',20],['aurora',24],[12,24],
  ['eclipse',17],[7,18],[15,21],['dione',20],[2,24],['edge',21],
  ['pan',18],[17,22],['grand',24],['tethys',20],[10,17],['finale',30],
  [8,17],[16,17],['survey',24],[9,18],[11,16],[18,17],['polar',26],
  [19,17],[13,32],['dive',38],[14,23]
 ];
 const wonders=[
  ['arrival',77,49],[1,30],['enceladus',16],[6,15],['bands',17],['skim',32],
  [4,19],['dive',31],['aurora',19],['squall',28],['grand',18],['titan',17],
  [3,19],['crossing',15],['drift',36],[10,15],['mimas',17],[5,19],
  ['edge',17],['vortex',17],['pan',15],['skim',34],[2,17],['eclipse',16],
  ['rhea',17],[15,18],['finale',22],['dione',15],[7,16],['tethys',16]
 ];
 function programme(items){
  let duration=0;
  const list=items.map(([item,len,arrival])=>{
   const start=duration;
   duration+=len;
   const study=typeof item==='number'?item:0;
   return {start,len,arrival,study,kind:study?scenes[item]:item};
  });
  return (time,seed)=>{
   const cycle=Math.floor(time/duration),within=time-cycle*duration;
   const item=list.find(x=>within<x.start+x.len)||list.at(-1);
   const id=duration*cycle+item.start,u=time-id;
   return {...item,id,u,f:u/item.len,take:cycle,variant:random(seed+id+866)};
  };
 }
 const orbitalTour=programme(reel),discoveryTour=programme(wonders);
 function mission(t,selected,seed){
  if(!scenes[selected])return orbitalTour(t,seed);
  const index=Math.floor(t/60),id=index*60,u=t-id;
  return {id,len:60,u,f:u/60,kind:scenes[selected],study:selected,variant:random(seed+id+866),take:index};
 }
 // Offsets and vertical fields in local kilometres for telephoto studies.
 function composition(cam){
  const {study:i,f,take,variant}=cam;
  const v=take%2?1:0,e=smooth(0,1,f),alt=v*(.38+.44*variant);
  let half=1,x=0,y=0,b=0,body=0;
  if(i===1||i===2){
   const eq=i===2;
   half=eq?56+32*e:mix(40,85,smooth(.44,1,f))*(1-.17*alt);
   x=eq?88-152*e:101-100*smooth(.04,.88,f)-12*e;
   y=eq?0:mix(6,-1,e);b=eq?.127-.068*e:-.026+.044*e;
   body=1;
  }else if(i===3||i===5){
   const hyp=i===5;
   half=(hyp?188:117)*(1-(hyp?.197:.42)*sin(f*PI)**2+.18*alt);
   x=half*(.79-1.58*e);y=half*(.1-.23*e);
   if(v){half*=.51;x-=half*.83;y+=half*.51;}
   body=hyp?4:2;
  }else if(i===4){
   half=935-412*sin(f*PI)**2;
   x=half*(.91-1.89*e);y=-345+96*sin(PI*f);b=-.132+.24*e;body=3;
  }
  return [x,y,half,b,body];
 }
 function starTau(r){
  return max(.01,.54+.17*sin(.53*r)+.14*cos(.032*r)+.16*sin(.094*r+.001*r*r)
    -.42*exp(-sqn((r-11)/1.7))-.48*exp(-sqn((r+29)/2.8)));
 }
 function sqn(v){return v*v}

 const itineraries=[null,['race'],null,['drift'],['rider']];
 function itinerary(t,journey,route,seed,scene){
  if(!journey)return shot(t,route,seed);
  if(journey===2)return mission(t,scene,seed);
  if(journey===5)return discoveryTour(t,seed);
  const list=itineraries[journey],len=journey===1?600:journey===3?480:48;
  const i=Math.floor(t/len),id=i*len;
  return {id,len,u:t-id,f:(t-id)/len,kind:list[i%list.length],variant:random(seed+id+journey*433)};
 }
 function pose(time,route,seed,camera=0,journey=0,scene=0,motion=null){
  const sh=itinerary(time,journey,route,seed,scene),{kind,id,len,u,f,variant:v}=sh;
  const a=2*v-1,k=moonNames.indexOf(kind),first=isArrival(kind);
  const phase=tau*v,side=kind==='skim'&&v<.48?-1:1;
  const ring=first||['drift','skim','arrival','race','rider'].includes(kind);
  const seconds=journey===2&&kind==='earth'?u:time, sun=unit(add(catalog[0].position,catalog[0].velocity,seconds));
  let angle=0,r=1,h=0,pan=0,tilt=0,bank=0,lens=.42,aim;
  let eyeM=[0,0,0],blend=0,info=null,region='SATURNO',shipM=null;
  if(ring){
   const base=first?(kind==='return'?128860:126740):kind==='skim'?124680+v*8150:96850+v*17400;
   region=base>122050?'ANEL A':'ANEL B';
   const path=immersion(sh,side,seed,journey,camera,motion);
   const {height,approach,dx,dz,exit,x,rider}=path;
   ({info,shipM,eyeM}=path);
   const high=height/(R*1000),wide=smooth(0,115,approach);
   r=base/R+high*mix((4.35-base/R)/1.93,dz,wide);
   angle=(first?.10:1.24+a*1.15)+.41*exit+orbitRate(base)*time;
   if(!journey&&!route&&kind==='drift'){
    // Start just inside the umbra. Solve for its trailing boundary in
    // the same oblate coordinates used by sunlight(), then let the patch
    // carry the observer out at the local angular rate.
    const sunPlanar=hypot(sun[0],sun[2])/hypot(sun[0],sun[1]*R/polar,sun[2]);
    const edge=Math.acos(clamp(sqrt(1-(R/base)**2)/sunPlanar));
    angle=Math.atan2(sun[0],sun[2])+PI+edge+orbitRate(base)*(u-67);
   }
   h=eyeM[1]/(R*1000);
   blend=1-smooth(18000,68000,abs(eyeM[1]));
   const follow=1-smooth(4,70,height);
   const survey=unit([dx*wide,-side*mix(high/r,1,wide),-mix(1,dz,wide)]);
   aim=unit(add(mul(survey,1-follow),path.aim,follow));
   bank=mix(-.26,.134*sin(.036*approach)+.12*sin(.018*approach),wide)+exit*.2;
   bank=mix(bank,.052*sin(.14*x),follow);
   if(!rider&&follow>0){
    const ahead=dot(lane(info.distance+7,info.key),beam);
    const behind=dot(lane(info.distance-7,info.key),beam);
    const bend=ahead+behind-2*dot(info.pos,beam);
    bank-=follow*(.056+.20*info.fast)*Math.tanh(.325*bend);
   }
   lens=journey===1?.58:rider?.48+.083*sin(.25*x):.403+.068*wide+follow*(.059+.024*sin(.104*u)+.065*info.fast);
  }else if(kind==='grand'){
   // A broad arc with a slow roll. The ring shadow remains legible
   // while the observer loses latitude and closes on the illuminated limb.
   r=5.35-1.65*f;h=2.25-1.65*f+.32*sin(f*PI);
   angle=.11+1.59*f+.14*(v-.5);
   aim=unit([.051*sin(tau*f),-h,-r]);
   bank=-.28+.46*f;lens=.322+.028*sin(f*PI);region='SATURNO';
  }else if(kind==='edge'){
   // Cross the equator well outside the F ring. The line changes
   // from the sunlit face to the underside without a camera cut.
   angle=.71+1.37*f;
   r=4.68-1.22*f;h=.41*cos(PI*f);
   aim=unit([.53*sin((f-.5)*2.26),-h-.014,-r]);
   bank=-.084+.15*f;lens=.274-.063*sin(PI*f);region='SATURNO';
  }else if(kind==='dive'){
   // High-inclination, north-to-equator photographic pass. Coordinates
   // follow the oblate cloud deck and clear the inner edge of the D ring.
   const f1=quint(f),lat=1.50-1.63*f1;
   const altitude=72400*exp(-2.39*smooth(0,.77,f))-3550*smooth(.76,.97,f);
   const radial=1/hypot(sin(lat)/polar,cos(lat)/R)+altitude;
   r=radial*cos(lat)/R;h=radial*sin(lat)/R;
   angle=.68+.79*f1;
   const ahead=lat+.084-.15*smooth(.065,.41,f);
   const clouds=unit([.039*cos(PI*f),polar/R*sin(ahead)-h,cos(ahead)-r]);
   // Aim near the tangent of the oblate limb, banking from the
   // meridian towards the thin line of ice above the equator.
   const fall=.47-.17*smooth(.55,.96,f);
   const horizon=unit([.49,-cos(lat)-fall*sin(lat),sin(lat)-fall*cos(lat)]);
   const inside=unit([.93,-h*1.07-.035,-.191]);
   const look=smooth(.36,.665,f);
   const pitch=quint((f-.725)/.252);
   aim=unit(add(mul(clouds,1-look),add(mul(horizon,1-pitch),inside,pitch),look));
   lens=.357+.202*smooth(.31,1,f);bank=.15-.43*f;region='GRAND FINALE';
  }else if(kind==='squall'){
   // A separate storm observation. Follow the head, then turn east
   // along the turbulent tail until it disappears into the terminator.
   const close=quint((f-.065)/.78),lat=.557;
   const lon=1.72-.000164*(time-id);
   const offset=.26+.075*close+.92*smooth(.40,.965,f);
   angle=lon+offset;
   r=mix(3.53,.925,close);
   h=mix(.145,.593,close);
   const ahead=mix(.258,.07,close)+.067*sin(f*tau);
   const target=turn([0,polar/R*sin(lat),cos(lat)],-ahead);
   aim=unit(add(target,[0,h,r],-1));
   // Start on the whole planet and hold the head slightly left of centre.
   const broad=unit([0,-.037,-1]),zoom=smooth(.05,.57,f);
   aim=unit(add(mul(broad,1-zoom),aim,zoom));
   bank=-.018+.085*sin(tau*f);lens=.372-.091*sin(f*PI);region='TEMPESTADE';
  }else if(sh.study&&sh.study!==12&&sh.study!==13){
   // These calibrated-scale illustrations have their own local coordinates.
   r=2.3;h=.41;aim=[0,0,-1];lens=.42;region='CASSINI';
  }else if(kind==='bands'){
   // Low oblique tracking shot along the density waves.
   const km=126740+3350*sin((f-.5)*2.3);
   angle=.62+.22*f;r=km/R;h=(115+2450*(.5+.5*cos(tau*f)))/R;
   aim=unit([.87,-.24-.24*sin(f*PI),-.49]);lens=.33+.115*cos(tau*f);
   bank=.19-.34*f;region='ANEL A';
  }else if(kind==='survey'||kind==='finale'){
   const inner=kind==='finale';
   r=inner?1.047+.074*(2*f-1)**2:2.39+.63*cos(PI*f*.5);
   h=(inner?.66:1.13)*cos(PI*f);
   angle=.23+1.62*f;
   aim=unit([.58,-h*.73,inner?.31-.85*f:-.98]);
   bank=.32*sin(tau*f)-.18;lens=.47+.062*sin(PI*f);
   region=inner?'GRAND FINALE':'CASSINI';
  }else if(kind==='crossing'){
   // Fly through the low optical depth corridor in the Cassini Division.
   const phaseAcross=f*2-1;
   angle=.48+v+.52*f;
   r=(119640-1280*phaseAcross)/R;
   h=-.064*phaseAcross*(.2+phaseAcross*phaseAcross);
   pan=1.16-.61*f+.22*sin(f*tau);tilt=.12*phaseAcross;
   bank=.21*sin(tau*f);lens=.49-.09*cos(f*tau);
   region='CASSINI';
  }else if(k>=0){
   const moon=moonAt(k,seconds),rad=satellites[k].radius;
   const normal=unit(moon),east=unit(cross(axis,normal));
   const q=(f-.5)*2,dist=rad*(k===7?17:k>=6?6.8:3.6);
   const offset=k===7?add(add(mul(normal,q*dist*.69),east,-dist),axis,dist*.46):
    add(add(mul(normal,dist),east,q*dist*1.77),axis,dist*(.21+a*.14+.14*sin(tau*f)));
   const eye=add(moon,offset);
   angle=Math.atan2(eye[0],eye[2]);r=hypot(eye[0],eye[2])/R;h=eye[1]/R;
   aim=unit(turn(add(moon,eye,-1),-angle));lens=(k>=6?.36:.49)*(.87+.26*cos(tau*f));
   bank=.088*sin(phase+tau*f);region=satellites[k].name.toUpperCase();
  }else if(kind==='aurora'){
   angle=3.26+1.98*f;
   r=.91-.21*sin(PI*f);h=1.025-.055*sin(PI*f);
   aim=unit([.12*cos(PI*f),.927-h,.16-r]);
   lens=.245-.108*sin(PI*f);bank=-.14+.28*f;region='POLO NORTE';
  }else if(sh.study===12){
   h=1.71;r=.37-.21*f;angle=1.04+.062*f;
   aim=unit([.012*cos(f*PI),.888-h,-r]);bank=-.14+.048*f;
   lens=.341-.099*sin(PI*f);region='POLO NORTE';
  }else if(kind==='polar'||kind==='vortex'){
   const z=kind==='polar'?smooth(0,.82,f):.91+.07*sin(tau*f);
   r=mix(1.36,.068,z);h=mix(1.2,kind==='vortex'?1.28:2.08,z);
   angle=phase+1.69*f;
   aim=unit([.027*sin(phase+tau*f),.88-h,-r]);
   lens=mix(.47,kind==='vortex'?.275+.104*cos(tau*f):.31+.33*smooth(.68,1,f),z);
   bank=-.2+.38*f;region='POLO NORTE';
  }else if(kind==='earth'){
   // Place the observer inside Saturn's umbra. Keep Earth beyond the limb.
   const earth=unit(add(catalog[3].position,catalog[3].velocity,seconds));
   const off=unit(add(earth,sun,-dot(earth,sun)));
   const aimPlanet=unit(add(sun,off,-.108));
   const world=mul(aimPlanet,-7.35);
   r=hypot(world[0],world[2]);h=world[1];angle=Math.atan2(world[0],world[2]);
   const focus=smooth(.08,.42,f)*(1-smooth(.72,.99,f));
   aim=unit(turn(add(mul(aimPlanet,1-focus),earth,focus),-angle));
   lens=.242*(1-focus)+.023*focus;bank=.15;region='UMBRA';
  }else{
   const shade=kind==='shade'||kind==='eclipse';
   angle=shade?4.21+(f-.5)*1.63:phase+f*1.8;
   r=shade?3.6+.94*cos(tau*f):3.74+1.28*sin(PI*f);
   h=shade?-.93+a*.33+.46*sin(tau*f):1.82*cos(PI*f)+a*.62;
   lens=.44+.07*sin(tau*f);pan=.145*sin(phase+tau*f);
   tilt=-.044*cos(phase+tau*f);bank=.27*sin(phase+f*3.2);
   region=shade?'ECLIPSE':'SATURNO';
  }
  const eye=[0,h,r],dir=aim||unit([sin(pan),Math.tan(tilt-Math.atan2(h,r)),-cos(pan)]);
  return {...sh,journey,camera,eye,dir,angle,lens,bank,sun:turn(sun,-angle),eyeM,shipM,info,blend,side,region,k,seconds,ring};
 }

 const canvas=document.createElement('canvas');
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:p.width*p.height<1900000,powerPreference:'high-performance'});
 if(!gl)throw Error('Saturno precisa de WebGL 2.');
 const program=gl.createProgram();
 s.linked={gl,program,parallel:gl.getExtension('KHR_parallel_shader_compile')};
 const common=`#version 300 es
 precision highp float;
 precision highp int;
 uniform vec3 eye,forward,right,up,sun,bands,eyeM,shipM;
 uniform vec2 resolution,rotation;
 uniform float profileScale,lens,time,shiftTime,localMix,warp,exposure,fade,craft,swarm;
 uniform int mode,level,grid,auroraMode,musicMode,nodes;
 uniform float key,activity,weather,storm,ride,spacecraft,vertexMix;
 uniform vec3 hits,response,polarBeat;
 uniform vec4 lightning;
 uniform float outbreak;
 uniform float cloudTime;
 uniform float interceptor,raceMode,impact,craftScale;
 uniform int shardPass;
 uniform float shieldRange,courseCentre,flightSpeed,rival;
 uniform vec4 boltA[4],boltB[4],flare[4];
 uniform vec4 sizeBands[16];
 uniform vec3 observer[6];
 uniform vec4 travellers[6];
 uniform vec2 tumble[6];
 uniform vec4 track[33];
 uniform mat3 basis[33];
 uniform int study,rawISS;
 uniform float progress,repeatView,headlight;
 uniform vec4 framing,disk;
 uniform vec2 dragOffset;
 uniform mat3 attitude;
 uniform vec3 keySun;
 uniform float magnification;
 vec2 roll2(vec2 p,float a){return mat2(cos(a),sin(a),-sin(a),cos(a))*p;}
 vec2 station(vec2 v){return roll2(v/magnification+dragOffset,-framing.w)*framing.z-framing.xy;}

 uniform mat3 frame;
 uniform highp sampler2D corridors;
 uniform float contrast,iceDust,iceFog,burn;
 uniform vec4 fronts[3];
 uniform vec4 pulses[3],moons[9];
 uniform highp sampler2D field,rings,visor,curtain;
 // The same ellipsoid drives swept contacts and the optical wave.
 vec3 modelSize(){return craftScale*vec3(1.,1.,1.+.23*interceptor*(1.-spacecraft));}
 const vec3 shieldCentre=vec3(0.,.045,-.16),shieldRadii=vec3(2.22,1.1,2.72);
 const vec3 shape=vec3(1.,1.108602,1.);
 const vec3 bow=vec3(.899937,0.,-.43597),wing=vec3(.43597,0.,.899937);
 float sat(float x){return clamp(x,0.,1.);}
 float sq(float x){return x*x;}
 float sunlight(vec3 p){
  vec3 q=p*shape,d=normalize(sun*shape);
  float t=max(0.,-dot(q,d)),edge=.00099*t+.00005;
  return smoothstep(1.-edge,1.+edge,dot(q+d*t,q+d*t));
 }
 vec4 profile(float r,float footprint){
  return textureLod(rings,vec2((r-1.)/1.5,.5),log2(max(1.,footprint*profileScale)));
 }
 float noise3(vec3 p){
  vec3 c=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  vec2 v=textureLod(field,(c.xy+c.z*vec2(37.,17.)+f.xy+.5)/256.,0.).rg;
  return mix(v.r,v.g,f.z);
 }
 // Co-orbiting texture belts. Every octave has a fixed wavelength, phase
 // and orientation, including the overlap of the particle and optical models.
 float sheetShear(){
  // Limit the displacement to a fraction of the outer guard band;
  // the far optical field uses the inverse of this same local map.
  return .04*tanh(1.5*sqrt(37931207.8/pow(60268.*eye.z,3.))*(time-shiftTime)/.04);
 }
 float beltDensity(vec2 p){
  float centre=p.y+.043*p.x+9.*sin(.008*p.x);
  float u=.0106*centre;
  float strand=noise3(vec3(.0018*p.x,.042*centre,3.));
  float clump=noise3(vec3(.018*p.x,.026*centre,11.));
  return sat(.52+.27*sin(u)+.17*sin(3.27*u+.24*clump)+.52*(strand-.5)+.45*(clump-.5));
 }
 // Shared density ridges, oblique clumps and paired moonlet clearings.
 float iceMap(vec2 p){
  float ridge=.5+.5*sin(.046*p.y+.0031*p.x+.46*sin(.008*p.x));
  vec2 c=mod(p+vec2(327.,116.),vec2(654.,232.))-vec2(327.,116.);
  float arm=exp(-sq((c.y-13.*sign(c.x))/8.)-sq((abs(c.x)-58.)/80.));
  float wake=noise3(vec3(dot(p,vec2(.036,.111)),p.x*.012,swarm));
  wake=.86*wake+.14*noise3(vec3(p*.036,swarm));
  return sat(.116+.75*wake+.29*(ridge-.5)-.55*arm+.49*(beltDensity(p)-.38));
 }
 vec3 spinY(vec3 p,float a){
  p.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz;return p;
 }
 vec3 fixedSky(vec3 d){
  d.xz=mat2(rotation.x,-rotation.y,rotation.y,rotation.x)*d.xz;
  return d;
 }
 `;
 function attach(type,source){
  const shader=gl.createShader(type);
  gl.shaderSource(shader,common+source);gl.compileShader(shader);
  gl.attachShader(program,shader);gl.deleteShader(shader);
 }
 attach(gl.VERTEX_SHADER,`
 layout(location=0) in vec3 point;
 layout(location=1) in vec3 normal;
 layout(location=2) in vec3 paint;
 out vec3 site,face,material;
 out vec4 detail;
 // Integer cells remain fixed when the observer crosses a grid boundary.
 vec4 hashCell(ivec2 cell,int level){
  uint k=uint(cell.x)*1597334677u ^ uint(cell.y)*3812015801u ^ uint(level)*2798796415u;
  uvec4 v=k+uvec4(17,1337,314159,75631);
  v=(v^(v>>16u))*2246822519u;
  v=(v^(v>>13u))*3266489917u;
  return vec4(v^(v>>16u))*(1./4294967296.);
 }
 // Work in object space at both ends of each swept segment. Endpoints
 // include the wing tip velocity from the bank and roll. The near end of
 // the first intersected ellipsoid owns the contact, including at 24 Hz.
 void volume(vec3 a,vec3 b,vec3 centre,vec3 radii,inout float first,inout vec3 norm){
  vec3 ro=(a-centre)/radii,rd=(b-a)/radii;
  float v=dot(rd,rd),q=dot(ro,rd),c=dot(ro,ro)-1.;
  float delta=q*q-v*c;
  if(delta<0.||v<.000001)return;
  float entry=c<0.?0.:(-q-sqrt(delta))/v;
  if(entry>=0.&&entry<first&&entry<=1.){
   norm=normalize((ro+rd*entry)/radii);
   first=entry;
  }
 }
 bool collide(vec3 p,float radius,out vec3 normalHit,out vec3 velocity,out float age,out float scrape,out vec3 contact){
  float behind=dot(shipM-p,bow);
  vec3 hull=modelSize();
  float bound=3.*hull.z+radius;
  if(behind< -bound||behind>19.8||abs(dot(p,wing))>13.6||abs(p.y)>6.4)return false;
  int lo=max(0,int(floor((behind-bound)*1.6)));
  int hi=min(32,int(ceil((behind+bound)*1.6))+1);
  // Test the unscaled model in its own coordinates. The stone retains
  // its world radius and the fragments leave in metres per second.
  vec3 padding=radius/hull;
  vec3 a=((p-track[hi].xyz)*basis[hi])/hull;
  for(int j=hi-1;j>=lo;j--){
   vec3 b=((p-track[j].xyz)*basis[j])/hull;
   if(min(abs(a.y),abs(b.y))<1.15+padding.y||a.y*b.y<0.){
    if(min(abs(a.x),abs(b.x))<2.23+padding.x||a.x*b.x<0.){
     float t=2.;vec3 n=vec3(0.);
     if(musicMode!=0){
      volume(a,b,shieldCentre,shieldRadii+padding,t,n);
     }else{
      volume(a,b,vec3(0.,-.02,.27),vec3(.91,.51,1.91)+padding,t,n);
      volume(a,b,vec3(0.,.471,.18),vec3(.411,.28,.91)+padding,t,n);
      float x=sign(b.x);
      volume(a,b,vec3(x*.88,0.,-.402),vec3(.464,.356,1.23)+padding,t,n);
      if(interceptor>.5){
       volume(a,b,vec3(x*1.356,-.046,-.62),vec3(.576,.165,.807)+padding,t,n);
       volume(a,b,vec3(x*1.89,.01,-1.04),vec3(.169,.127,.713)+padding,t,n);
       volume(a,b,vec3(x*1.196,.517,-1.17),vec3(.293,.294,.399)+padding,t,n);
      }
     }
     if(t<=1.){
      contact=mix(a,b,t);
      age=mix(track[j+1].w,track[j].w,t);
      n=normalize(n/hull);
      normalHit=normalize(mix(basis[j+1]*n,basis[j]*n,t));
      velocity=basis[j]*((a-b)*hull/max(.001,track[j+1].w-track[j].w));
      scrape=step(1.27,abs(mix(a.x,b.x,t)))*(1.-smoothstep(.19,.6,abs(dot(normalHit,normalize(velocity)))));
      return true;
     }
    }
   }
   a=b;
  }
  return false;
 }
 void project(vec3 p,float diameter){
  vec3 v=p-eyeM;
  float z=dot(v,forward);
  gl_Position=vec4(vec2(dot(v,right)*resolution.y/resolution.x,dot(v,up))/lens,
       1.00015*z-.083,z);
  gl_PointSize=clamp(.5*diameter*resolution.y/max(z*lens,.0001),1.,100.);
 }
 void main(){
  gl_Position=vec4(2.,2.,2.,1.);
  if(mode==0||mode==5||mode==7){
   gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,0.,1.);
   return;
  }
  if(mode==11){
   // Screen-facing ribbons with world-space depth at each end.
   int id=gl_VertexID/6,corner=gl_VertexID%6;
   if(boltA[id].w<=0.)return;
   vec3 a=boltA[id].xyz,b=boltB[id].xyz;
   vec3 va=a-eyeM,vb=b-eyeM;
   float za=dot(va,forward),zb=dot(vb,forward);
   if(min(za,zb)<.055)return;
   vec2 ad=vec2(dot(va,right),dot(va,up))/za;
   vec2 bd=vec2(dot(vb,right),dot(vb,up))/zb;
   vec2 delta=bd-ad;
   float r=length(delta);
   if(r<1.e-6)return;
   float along=corner==1||corner==2||corner==4?1.:0.;
   float edge=corner==0||corner==1||corner==3?-1.:1.;
   vec3 pos=mix(a,b,along);
   project(pos,0.);
   float w=max(4.5*gl_Position.w/resolution.y,.138/lens);
   gl_Position.xy+=vec2(-delta.y,delta.x)/r*edge*w*vec2(resolution.y/resolution.x,1.);
   detail=vec4(edge,along,0.,0.);face=up;site=pos;material=vec3(0.);return;
  }
  if(mode==12){
   int id=gl_VertexID;
   float t=flare[id].w;
   if(t<0.||t>=1.)return;
   site=flare[id].xyz;face=forward;material=vec3(0.);
   project(site,3.74+2.81*t);
   gl_PointSize=clamp(gl_PointSize,8.,320.);
   detail=vec4(t,boltB[id].w,float(id),0.);return;
  }
  if(mode==10){
   vec3 v=point*attitude;
   vec2 aim=(disk.xy+v.xy*disk.w)/disk.z;
   vec2 clip=(roll2(aim,framing.w)-dragOffset)*magnification;
   gl_Position=vec4(clip*vec2(resolution.y/resolution.x,1.),-.5*v.z,1.);
   site=point;face=normal;detail=vec4(0.);material=paint;return;
  }
  if(mode==4){
   site=shipM+frame*(point*modelSize());
   face=frame*normalize(normal/modelSize());material=paint;detail=vec4(0.);
   project(site,0.);return;
  }
  bool mesh=mode==1||mode==6;
  bool splat=mode==8;
  int id=mesh?gl_InstanceID:gl_VertexID;
  int width=mode==2?384:mode==3?320:grid;
  int strand=(mode==3||mode==2)?gl_InstanceID+shardPass:0;
  float stepM=splat?2.71*exp2(2.*float(level)):mesh?2.71:mode==2?1.06:mode==3?.257:.057;
  float span=mesh?127.:stepM*float(width)*.483;
  if(mode!=6&&abs(eyeM.y)>span*1.75)return;
  ivec2 cell=ivec2(floor(eyeM.xz/stepM))+ivec2(id%width,id/width)-width/2;
  if(strand>0){
   // Only re-evaluate the local collision window for debris and light.
   cell=ivec2(floor((strand==9?eyeM.xz:shipM.xz)/stepM))+ivec2(id%grid,id/grid)-grid/2;
  }
  int family=mode==6?6:splat?(level==0?1:10+level):mode;
  float gate=floor(dot(eyeM,bow)/36.+.5)+float(level==3?id-1:(id<5?id-6:id-3));
  bool moving=mode==6&&level==4;
  if(mode==6)cell=moving?ivec2(int(tumble[id].x),63):ivec2(int(gate)+177,53);
  ivec2 tile=cell+ivec2(int(shiftTime)*131,-int(shiftTime)*41);
  vec4 q=hashCell(tile,family),b=hashCell(tile,family+13);
  vec2 xz=(vec2(cell)+.1+.8*q.xy)*stepM;
  float dist=length(xz-eyeM.xz);
  // Bias the population toward grains, keeping a sparse tail of boulders.
  // Matching the mesh and the first splat level preserves their footprints.
  float u=q.w*q.w;
  float size=stepM*(.095+.366*u);
  if(mode==1||(splat&&level==0))size=stepM*(.083+.378*u*u);
  if(mode==2||mode==3)size=stepM*(.072+.389*u*q.w);
  bool chip=mode==3||mode==9||(mode==2&&size<.235);
  float collisionSize=size;
  if(mode==1||mode==2||(splat&&level==0)){
   float station=clamp(dot(xz,bow.xz)*.25-floor(dot(shipM,bow)*.25)+18.,0.,62.99);
   int a=int(station),b=a+1;
   float fast=mix(sizeBands[a/4][a%4],sizeBands[b/4][b%4],fract(station));
   // A steep middle cut leaves fine fragments, an occasional large
   // boulder, all navigation landmarks and the colliding pairs intact.
   float middle=smoothstep(.118,.31,size)*(1.-smoothstep(1.114,1.225,size));
   size=mix(size,min(size,.082+.083*q.x),fast*middle);
  }
  if(strand>0&&strand!=9&&(!chip||length(xz-shipM.xz)>14.))return;
  if(strand==8&&size<craftScale*(.061+raceMode*.027))return;
  float range=length(vec3(xz-eyeM.xz,eyeM.y));
  float angular=size*resolution.y/max(1.,range*lens);
  // Screen-space LOD inside nested cell windows. The same IDs and spin
  // persist when crossing a window or zooming the camera.
  if(mode==1){
   int lod=dist<11.&&angular>37.?2:dist<32.&&angular>12.?1:0;
   if(level!=lod||dist>span)return;
  }
  if(splat&&(range<stepM*10.||range>span*1.75))return;
  if(strand!=9&&(mode==3||mode==9||mode==2)){
   vec2 nearXZ=xz-eyeM.xz;
   float distanceHint=dot(nearXZ,forward.xz);
   // Conservative slab culling before the 3-D distribution and contact work.
   float extra=abs(eyeM.y)+8.;
   if(distanceHint+extra*abs(forward.y)<-3.)return;
   if(abs(dot(right.xz,nearXZ))>(distanceHint+extra*abs(forward.y))*lens*resolution.x/resolution.y+extra*abs(right.y)+4.)return;
  }
  // Fractional populations on the rim of underdense wakes.
  float wake=iceMap(xz);
  if(mode!=6&&q.z>swarm*(.12+1.46*wake))return;
  float speed=.014+.037*b.w;
  float height=(b.x+b.y-1.)*(4.1+2.63*wake)+.91*sin(.051*xz.x+.12*xz.y)+1.7*(wake-.5);
  float drift=sheetShear()*dot(xz,wing.xz);
  vec3 p=vec3(xz.x-drift*smoothstep(15.,42.,abs(dot(xz,wing.xz))),
              height+.12*sin(speed*time+b.x*25.),xz.y);
  if(moving){
   p=travellers[id].xyz;size=travellers[id].w;
   if(size<=0.)return;
  }else if(mode==6){
   p=bow*gate*36.+vec3(0.,1.1*sin(gate*4.34+key),0.)+wing*(2.6*sin(gate*1.78+key*.5));
   size=2.06;
  }else if(!chip&&(!splat||level==0)){
   // A stable swept corridor along both planned curves. Exclude only
   // intersecting cells, never push objects away from the live camera.
   float abscissa=dot(p,bow),sideM=dot(p,wing);
   if(abs(sideM)<16.&&abs(abscissa-courseCentre)<511.){
    vec4 paths=texelFetch(corridors,ivec2(int(floor(abscissa-courseCentre+512.5)),0),0);
    vec2 v=vec2(p.y,sideM);
    if(length(v-paths.xy)<2.7*craftScale+.38+collisionSize*1.62||length(v-paths.zw)<.75+collisionSize*1.65)return;
    if(abs(mod(abscissa-18.+54.,108.)-54.)<1.55+size&&mode==1){
     for(int j=0;j<6;j+=2){
      vec3 path=travellers[j+1].xyz-travellers[j].xyz;
      vec3 offset=p-travellers[j].xyz;
      if(travellers[j].w>0.&&length(cross(offset,normalize(path)))<1.12+size)return;
     }
    }
    if(ride>.5&&length(p-wing*(2.6*sin(key*.5)))<8.3+size)return;
   }
  }
  // The observer has a separate collision history. Intersect each
  // near grain with the exact swept spheres of the last 360 ms, using
  // the same cell centre in the world pass and in the visor pass.
  if(mode==3&&(strand==0||strand==9)&&dist<shieldRange){
   vec3 newer=eyeM;
   for(int j=0;j<6;j++){
    vec3 older=observer[j];
    vec3 rel=p-newer,v=newer-older;
    float vv=max(dot(v,v),1e-10);
    float mid=-dot(rel,v)/vv;
    vec3 nearest=rel+mid*v;
    float chord=sq(.59+size)-dot(nearest,nearest);
    float first=mid+sqrt(max(0.,chord)/vv);
    if(chord>0.&&first>=0.&&first<=1.){
     if(strand==0)return;
     float age=(float(j)+first)*.06;
     vec3 n=normalize(rel+first*v);
     float visibility=dot(n,forward);
     if(visibility<-.09||size<.052+raceMode*.029)return;
     vec2 side=normalize(vec2(dot(n,right),dot(n,up))+vec2(1e-6));
     vec2 rim=side/max(abs(side.x),abs(side.y));
     float energy=smoothstep(.051,.108,size)*(.46+.54*b.w);
     gl_Position=vec4(rim*vec2(.93,.87),0.,1.);
     gl_PointSize=min(415.,resolution.y*(.22+.129*energy));
     detail=vec4(age,energy,impact,gl_PointSize);
     material=vec3(side,3.);site=p;face=n;return;
    }
    newer=older;
   }
  }
  if(strand==9)return;
  if(chip&&craft>.035){
   vec3 normalHit,vel,contact;float age,scrape;
   if(collide(p,size,normalHit,vel,age,scrape,contact)){
    // Destruction, ballistic fragments and their afterglow all use the
    // original cell ID. Time is reconstructed from the path, not counters.
    if(age>.47)return;
    if(strand==8){
     // Store the contact in ship coordinates. The ripple follows the hull
     // through a roll while the broken pieces retain inertial velocities.
     if(age>.34)return;
     vec3 hit=shieldCentre+shieldRadii*normalize((contact-shieldCentre)/shieldRadii);
     float power=smoothstep(.061,.154,size/craftScale)*(.32+.68*b.z);
     power*=1.-.39*raceMode;
     float wave=.075+age*(2.65+min(.23,size/craftScale)*5.);
     site=shipM+frame*(hit*modelSize());
     face=hit;material=vec3(b.w,impact,2.);
     project(site,0.);
     gl_PointSize=clamp((wave+.43)*modelSize().z*resolution.y/max(.01,gl_Position.w*lens),2.,448.);
     detail=vec4(age,power*craft*(mode==3?sat(iceDust):1.),wave,gl_PointSize);return;
    }
    float shard=float(strand);
    vec3 tangent=normalize(cross(normalHit,vec3(.15+b.x,b.w-.51,b.z-.38)));
    float az=shard*2.39996+6.28*q.z;
    vec3 spray=cos(az)*tangent+sin(az)*cross(tangent,normalHit);
    float speed=length(vel);
    float normalSpeed=max(0.,dot(vel,normalHit));
    float split=fract(shard*.618+b.x);
    vec3 loc=p+age*(vel*.36+normalHit*(normalSpeed*.97+1.42+split)+spray*((1.56+.118*speed)*(.62+1.87*split)));
    float strength=mode==9?.21+.43*b.w:.66+.34*b.x;
    float pulse=(.28*step(1.,float(musicMode))+impact*1.68)*exp(-age*6.4)*smoothstep(.023,.107,size);
    float sparkle=step(.86,b.z)*scrape*raceMode;
    float w=(1.-smoothstep(.15,.47,age))*strength*craft*(mode==2?1.:sat(iceDust));
    float radius=mode==9?.008:size*(.18+.33*split);
    site=loc;face=normalHit;
    material=vec3(az+age*(7.+split*12.),sparkle,1.);
    project(loc,2.*radius);
    gl_PointSize=clamp(gl_PointSize+1.25+2.1*pulse+sparkle*3.,1.5,mode==2?38.:19.);
    detail=vec4(age,w,pulse,gl_PointSize);
    return;
   }
  }
  if(strand>0)return;
  vec3 v=p-eyeM;
  float z=dot(v,forward);
  if(z < -1.65*size||abs(dot(v,up))>lens*z+size*2.||
      abs(dot(v,right))>lens*z*resolution.x/resolution.y+size*2.8)return;
  float seed=b.z*73.;
  float alpha=(1.-smoothstep(span*.66,span,length(v.xz)))*(1.-smoothstep(span*.64,span*1.65,abs(eyeM.y)));
  if(mode==1)alpha*=1.-smoothstep(78.,121.,range);
  if(mode==6)alpha=moving?1.-smoothstep(63.,92.,length(v)):1.-smoothstep(118.,186.,length(v));
  if(mode==3||mode==9){alpha*=min(1.,iceDust)*smoothstep(.058,.27,z);size*=.72+.28*iceDust;}
  if(splat){
   float h=range/stepM;
   float coverage=level==0?1.:smoothstep(12.,39.,h);
   alpha*=coverage*(1.-smoothstep(92.,147.,h));
   if(z<=.05||alpha<=.001)return;
   // Oriented Gaussian footprints. Broaden subpixel lobes and preserve
   // integrated energy. The finest layer reuses the rock grid itself.
   float projected=(level==0?size*1.17:stepM*(.18+.31*q.w))*resolution.y/(lens*z);
   if(level==0){
    // Blend the same ice population by projected diameter and grid support.
    alpha*=smoothstep(78.,121.,range);
   }
   float taper=level==0?1.:smoothstep(1.7,12.,abs(eyeM.y)/stepM);
   alpha*=taper*(level==0?.84:.41)*(1.-smoothstep(11.,44.,projected));
   if(level==0)alpha*=1.-.34*smoothstep(245.,350.,range);
   float diameter=sqrt(projected*projected+2.25);
   alpha*=sq(projected/diameter);
   site=p;material=vec3(wake,q.w,level==0?1.:0.);
   face=vec3(0.,1.,0.);
   project(p,0.);
   gl_Position.z=gl_Position.w*.998;
   gl_PointSize=clamp(diameter,1.,level==0?26.:16.);
   detail=vec4(seed,alpha,size,gl_PointSize);return;
  }
  if(alpha<=0.)return;
  if(mode==1||mode==6){
   float spin=seed+time*speed+(moving?tumble[id].y:0.);
   vec3 n=spinY(point,spin);
   n.xy=mat2(cos(seed),sin(seed),-sin(seed),cos(seed))*n.xy;
   float lump=noise3(point*1.93+seed);
   float ridge=abs(noise3(point*4.7-seed)-.5);
   float relief=.695+.59*lump+.235*ridge;
   if(level>=1||mode==6)relief+=(mode==6?1.:1.-smoothstep(23.,32.,length(xz-eyeM.xz)))*.086*(noise3(point*9.1+seed)-.5);
   if(level>=2||mode==6)relief+=(mode==6?1.:1.-smoothstep(7.,11.,length(xz-eyeM.xz)))*.034*(noise3(point*19.-seed)-.5);
   vec3 ratio=vec3(.8+.31*b.y,.46+.49*b.x,.59+.49*b.z);
   site=p+size*n*ratio*relief;
   face=normalize(n/ratio);material=point;
   detail=vec4(seed,alpha,size,lump);
   project(site,0.);
   if(nodes==1){
    gl_PointSize=clamp(1.15+resolution.y*.0015+activity*1.7,1.,5.);
    gl_Position.z-=.00014;
   }
  }else{
   if(z<=.05||abs(eyeM.y)>span*1.8)return;
   site=p;face=vec3(0.,1.,0.);material=vec3(wake,q.w,0.);
   project(p,size*2.);
   if(mode==9)gl_PointSize=clamp(gl_PointSize*1.42,1.52,12.);
   detail=vec4(seed,alpha*sat(size*resolution.y/(z*lens)),size,gl_PointSize);
  }
 }
 `);
 attach(gl.FRAGMENT_SHADER,`
 in vec3 site,face,material;
 in vec4 detail;
 uniform float spectrum[12];
 uniform int focusMoon;
 uniform float epochAngle;
 uniform vec4 lights[10];
 out vec4 color;
 vec3 finish(vec3 c){
  c=max(c*exposure,vec3(0.));
  c*=mix(vec3(1.),.77+.34*smoothstep(vec3(.035),vec3(.61),c),contrast);
  return max(vec3(0.),min(c,vec3(.80))+.2*(1.-exp(-5.*max(c-.8,0.))));
 }
 // A moving front in metres. Its dim, broader echo trails behind the crest.
 vec3 scan(vec3 p,float edge){
  vec3 light=vec3(0.);
  for(int i=0;i<3;i++){
   vec4 wave=pulses[i],desc=fronts[i];
   if(wave.w<=0.)continue;
   float gap=(length(p-wave.xyz)-wave.w)/desc.z;
   float envelope=smoothstep(0.,2.,wave.w)*(1.-smoothstep(.54,1.,wave.w/desc.x));
   float echo=.27*exp(-.145*sq(gap+3.3));
   light+=vec3(.30,.76,.96)*desc.y*envelope*(.37+.77*edge)*(exp(-sq(gap))+echo);
  }
  return light;
 }
 // Analytic integrals of the dense ice layer and its diffuse surroundings.
 float layer(float y){return smoothstep(-5.5,5.5,y);}
 float column(vec3 x,vec3 y){
  float a=x.y,b=y.y,slope=b-a;
  float integral=abs(slope)<.015?max(0.,1.-sq(a/5.5)):
    abs(layer(b)-layer(a))*7.333/abs(slope);
  return length(x-y)*integral;
 }
 // A filtered radial wave train with clumpy troughs and distinct smooth
 // plateaux. Only wavelengths above the current footprint contribute.
 float rippleTrain(vec2 p,float wavelength,float footprint){
  vec2 q=p/wavelength;
  float fold=noise3(vec3(q*.38,42.));
  float shear=q.y+.045*q.x+.106*sin(q.x*.61)+.47*(fold-.5);
  float stripe=sin(shear*5.91+.93*sin(1.63*shear));
  float cell=noise3(vec3(q.x*.61,shear*4.8,7.));
  float ribs=noise3(vec3(q.x*1.87,shear*14.+cell,5.));
  float island=smoothstep(.28,.72,noise3(vec3(.16*q,15.)));
  float grain=mix(.14,.81,island)*(cell-.5)+.63*(ribs-.5);
  return ((.13+.21*island)*stripe+.135*sin(shear*13.1)+grain+.32*(fold-.5))*(1.-smoothstep(.046,.44,footprint/wavelength));
 }
 float bellLayer(vec2 p,float range){
  vec2 q=p*vec2(.004,.015);
  float a=noise3(vec3(q,16.)),b=noise3(vec3(3.1*q+1.3*a,5.));
  return (.27+.85*a+.72*b*b)*(.22+.78*(1.-smoothstep(700.,6200.,range)));
 }
 vec2 opticalPatch(vec2 p,float pitch){
  // Continuous blend between two overlapping hierarchies in log space.
  float index=clamp(log2(max(.45,pitch)*.25)/3.,-1.,6.);
  float w=16.*exp2(3.*floor(index)),a=smoothstep(0.,1.,fract(index));
  float nearWave=rippleTrain(p,w,pitch);
  float midWave=rippleTrain(p,w*8.,pitch);
  float farWave=rippleTrain(p,w*64.,pitch);
  float ridges=mix(nearWave*.42+midWave*.58,midWave*.42+farWave*.58,a);
  float fine=mix(noise3(vec3(p/(w*.061),23.)),noise3(vec3(p/(w*.488),23.)),a);
  float local=1.-smoothstep(1.,18.,pitch);
  // The two lobes of one propeller give the eye a fixed scale
  // reference as the field of view narrows from km down to metres.
  vec2 gap=p-vec2(1490.,-463.);
  if(abs(gap.x)<7000.&&abs(gap.y)<1400.&&pitch<440.){
   float side=tanh(gap.x*.008);
   float y=gap.y-189.*side+23.*sin(.0026*gap.x)+ridges*31.;
   float arm=exp(-sq((abs(gap.x)-1540.)/2220.))*abs(side);
   float width=sqrt(sq(112.)+sq(pitch));
   float dark=exp(-sq(y/width));
   float lip=exp(-sq((abs(y)-201.)/(width*.62)));
   ridges+=arm*(.29*lip-.89*dark)*(112./width)*(1.-smoothstep(103.,440.,pitch));
  }
  float mass=mix(.52+.5*ridges,iceMap(p),local*.85);
  return vec2(max(.025,mass),max(.01,.5+ridges*.51+.55*(fine-.5)));
 }
 float haze(vec3 x,vec3 y){
  float a=x.y,b=y.y,slope=b-a;
  float mist=abs(slope)<.02?max(0.,1.-sq(a/15.)):
    abs(smoothstep(-15.,15.,b)-smoothstep(-15.,15.,a))*20./abs(slope);
  float range=length(y-x);
  float veil=.0065+.0105*smoothstep(8.,59.,range);
  return .029*swarm*column(x,y)+iceFog*veil*range*mist;
 }
 vec3 dustLight(vec3 d){
  float phase=sat(dot(d,sun));
  float direct=sunlight(eye);
  vec3 pearl=mix(vec3(.208,.228,.266),vec3(.355,.329,.292),direct);
  return pearl*(.19+.81*direct)+vec3(.91,.714,.452)*(.21*phase+pow(phase,9.))*direct;
 }
 // The nearest landmark can block the searchlight. Empty space has no
 // emissive component. The emitter sits on the nose of the interceptor.
 float beamLight(vec3 p){
  if(headlight<=.0)return 0.;
  vec3 origin=shipM+frame*(vec3(0.,-.068,2.206)*modelSize());
  vec3 L=p-origin;
  float t=dot(L,frame[2]);
  if(t<=0.||t>31.)return 0.;
  float cone=1.-smoothstep(.071,.283,length(L-frame[2]*t)/(.7*craftScale+t));
  if(cone<=0.)return 0.;
  float j=floor(dot(p,bow)/36.+.5);
  vec3 g=bow*(j*36.)+vec3(0.,1.1*sin(j*4.34+key),0.)+wing*(2.6*sin(j*1.78+key*.5));
  vec3 r=g-origin;
  float u=dot(r,L)/dot(L,L);
  if(u>0.&&u<1.&&distance(p,g)>2.6)cone*=smoothstep(1.31,1.97,length(r-u*L));
  return headlight*cone*(1.-smoothstep(17.,31.,t))*2.84/(1.+.034*dot(L,L));
 }
 vec4 solid(){
  vec3 p=site,n=normalize(face);
  float seed=detail.x,alpha=detail.y,grit=.52,occlusion=1.,crack=0.;
  vec3 view=normalize(eyeM-site);
  if((mode==2||mode==3||mode==9)&&material.z>.5){
   if(material.z>2.5){
    vec2 uv=vec2(2.,-2.)*(gl_PointCoord-.5),side=material.xy;
    float t=detail.x,energy=detail.y;
    float x=dot(uv,vec2(-side.y,side.x)),y=dot(uv,side);
    float phase=y+.67*x*x-.31+2.22*t;
    float streak=exp(-sq(phase/.047))+.27*exp(-sq((phase-.17)/.065));
    float veil=exp(-sq(phase/.294));
    float arc=1.-smoothstep(.15,.87,abs(x)/(.59+2.25*t));
    float fadeEdge=1.-smoothstep(.73,.98,length(uv));
    float glow=(.86*streak+.33*veil)*arc*fadeEdge*(1.-smoothstep(.014,.35,t));
    if(glow*energy<.008)discard;
    vec3 c=mix(vec3(.18,.71,1.),vec3(1.,.97,.80),.64*streak);
    return vec4(c,glow*energy*(.49+.56*detail.z)*fade);
   }
   if(material.z>1.5){
    // Reconstruct the curved surface on both sides of the hull. Restrict
    // this intersection to a point sprite around each fresh collision.
    vec2 xy=(gl_FragCoord.xy*2.-resolution)*lens/resolution.y;
    vec3 origin=(((eyeM-shipM)*frame)/modelSize()-shieldCentre)/shieldRadii;
    vec3 dir=normalize(((forward+right*xy.x+up*xy.y)*frame)/(modelSize()*shieldRadii));
    float mid=-dot(origin,dir);
    vec3 nearest=origin+dir*mid;
    float halfWidth=1.-dot(nearest,nearest);
    if(halfWidth<=0.||mid<=0.)discard;
    vec3 v=(nearest*shieldRadii+shieldCentre)-face;
    vec3 span=dir*sqrt(halfWidth)*shieldRadii;
    float r=min(length(v-span),length(v+span));
    float age=detail.x,wave=detail.z;
    float ridge=exp(-sq((r-wave)/.052))+.34*exp(-sq((r-.66*wave)/.101));
    float glow=exp(-sq(r/(.18+.46*wave)))*exp(-age*8.);
    float fringe=exp(-sq((r-wave)/.22));
    float fresnel=.57+.89*exp(-halfWidth*7.);
    float falloff=1.-smoothstep(.02,.34,age);
    float power=alpha*falloff*(.88+1.44*material.y)*fresnel;
    vec3 iridescence=mix(vec3(.11,.64,1.),vec3(.54,.34,1.),material.x*.73);
    vec3 light=iridescence*(.82*ridge+.24*fringe)+vec3(.63,.89,1.)*glow*1.7;
    return vec4(light*fade*power,1.);
   }
   vec2 q=gl_PointCoord*2.-1.;
   float r=dot(q,q);
   if(r>1.)discard;
   vec2 v=roll2(q,material.x);
   float shard=max(abs(v.x)*1.69+.56*v.y,abs(v.y)+.32*v.x);
   float glint=1.-smoothstep(.49,.72,shard);
   float light=.13+.96*sunlight(eye)+beamLight(p);
   float w=.65*glint+.51*exp(-r*3.2);
   vec3 shine=mix(vec3(.66,.866,1.),vec3(1.44,.55,.148),material.y);
   return vec4(finish(shine*(light+material.y+1.64*detail.z)*(.73+.5*glint))*fade,w*alpha);
  }
  if(mode==8||mode==9){
   vec2 uv=gl_PointCoord*2.-1.;
   float a=seed*2.4;
   vec2 e=vec2(cos(a),sin(a));
   float r2=dot(uv,uv)+sq(dot(uv,e))*(.28+material.y*.92);
   if(r2>1.)discard;
   float kernel=exp(-3.5*r2)-.03;
   // Resolve the subpixel lobe into a shaded rounded silhouette before
   // the corresponding mesh enters. Both levels share position and seed.
   float resolved=mode==8?material.z*smoothstep(2.2,8.7,detail.w):0.;
   kernel=mix(kernel,1.-smoothstep(.45,.93,r2),resolved);
   float levelShade=.31+.52*material.y+.17*material.x;
   vec3 ice=mix(vec3(.51,.55,.63),vec3(.92,.839,.72),smoothstep(2.,680.,abs(eyeM.y)));
   ice*=levelShade*(.23+.77*sunlight(eye));
   if(resolved>0.){
    vec3 n=normalize(right*uv.x-up*uv.y+view*sqrt(max(0.,1.-r2)));
    float illumination=.15+.93*sunlight(eye)*sqrt(sat(dot(n,sun)));
    ice=mix(ice,vec3(.87,.84,.81)*illumination,resolved);
   }
   if(mode==9){
    float forwardScatter=pow(sat(dot(-view,sun)),17.);
    ice=mix(vec3(.64,.72,.83),vec3(1.24,1.12,.97),forwardScatter);
    ice*=.34+.74*sunlight(eye)*smoothstep(-4.,4.,p.y);
    ice+=vec3(.74,.88,1.)*beamLight(p);alpha*=.64;
   }
   float fog=1.-exp(-.55*haze(eyeM,p));
   if(mode==8){
    float relief=.33*smoothstep(64.,320.,abs(eyeM.y))*(1.-smoothstep(1100.,4900.,abs(eyeM.y)));
    fog*=1.-relief;
   }
   return vec4(finish(mix(ice,dustLight(-view),fog))*fade,kernel*alpha*localMix);
  }
  float group=fract(seed*1.391);
  float beat=group<.33?hits.x:group<.67?hits.y:hits.z;
  float energy=.55*beat+.45*activity;
  vec3 tint=mix(vec3(.19,.74,1.),vec3(1.,.53,.18),smoothstep(.65,.96,group));
  if(nodes==1){
   float r2=dot(gl_PointCoord-.5,gl_PointCoord-.5);
   if(r2>.25)discard;
   float crest=.5+.5*sin(seed+time*2.4+material.y*7.);
   return vec4(finish(tint*(.44+crest*.69+1.72*energy))*fade,
    vertexMix*alpha*localMix*(1.-smoothstep(.04,.25,r2)));
  }
  if(mode==2||mode==3){
   vec2 uv=(gl_PointCoord-.5)*vec2(2.,-2.);
   float ang=seed+time*.047;
   mat2 rot=mat2(cos(ang),sin(ang),-sin(ang),cos(ang));
   uv=rot*uv;
   uv.y*=1.22+.29*sin(seed);
   float h=.77+.53*(noise3(vec3(uv*2.3,seed))-.5)-dot(uv,uv);
   if(h<=0.)discard;
   uv=uv*rot;
   n=normalize(right*uv.x+up*uv.y+view*sqrt(h));
   alpha*=sat(h*detail.w*1.8);
   p+=n*detail.z;
   grit=noise3(n*9.+seed);
   if(detail.w>9.){
    vec3 q=spinY(n,ang);
    float fissure=abs(noise3(q*4.7+seed+.24*grit)-.5);
    float grain=noise3(q*38.-seed);
    float weight=smoothstep(9.,43.,detail.w);
    grit=mix(grit,.4*grit+.28*noise3(q*17.-seed)+.32*grain,weight);
    occlusion=1.-weight*(.46*exp(-fissure*37.)+.22*(1.-grain));
   }
   n=normalize(n+.54*(vec3(grit,noise3(n*7.-seed),noise3(n*15.))-.5));
  }else if(mode!=4){
   // Body-space fracture network and porous frost. Filter the finer layers
   // before they become smaller than the current pixel.
   vec3 uv=material;
   float px=max(length(dFdx(uv)),length(dFdy(uv)));
   vec3 flatN=normalize(cross(dFdx(p),dFdy(p)));
   flatN*=sign(dot(flatN,n));
   float pit=noise3(uv*6.7+seed),grain=noise3(uv*24.-seed);
   float ridge=noise3(uv*4.5-seed+.38*grain+.09*noise3(uv*47.));
   crack=(1.-smoothstep(.006,.034+px,abs(ridge-.53)))*(1.-smoothstep(.008,.05,px));
   float micro=mix(noise3(uv*116.+seed),.5,smoothstep(.003,.016,px));
   float frost=noise3(uv*43.+seed);
   float bed=.49*pit+.19*grain+.17*frost+.15*micro;
   grit=clamp(.53+1.62*(bed-.5)-.36*crack,.05,1.);
   occlusion=(.68+.32*smoothstep(.16,.65,detail.w))*(1.-.49*crack);
   vec3 fine=vec3(noise3(uv*12.+seed),noise3(uv*18.-seed),grain);
   vec3 bump=(fine-.5)*.67+vec3(frost-.5,grain-.5,micro-.5)*.25;
   n=normalize(mix(n,flatN,.29)+bump);
  }
  float lit=sunlight(eye)*exp(-.104*swarm*column(p,p+sun*37.));
  if(mode==4&&spacecraft>.5)lit=sunlight(eye);
  float ndl=dot(n,sun),facing=sat(dot(view,n));
  vec3 halfDir=normalize(sun+view);
  float rim=pow(1.-facing,3.);
  float shine=pow(sat(dot(n,halfDir)),52.);
  vec3 col;
  if(mode==4){
   vec3 base=abs(material);
   vec3 b=site-shipM;
   vec3 local=(transpose(frame)*b)/modelSize();
   vec3 bounce=vec3(.355,.416,.529)*(.67-.32*n.y)+vec3(.245,.167,.09)*sat(-n.z);
   float foil=step(.79,base.r)*(1.-step(.35,base.b));
   float wrinkle=noise3(local*44.);
   float occl=.62+.38*smoothstep(.3,.85,length(local.xy));
   float spec=pow(sat(dot(n,halfDir)),17.+36.*base.b);
   bounce*=.62+.16*sunlight(eye);
   col=base*(bounce*occl+vec3(1.27,1.16,1.)*lit*sat(ndl))+
       vec3(.70,.83,.98)*(spec*lit*.7+.16*rim);
   col*=1.+foil*(wrinkle-.5)*.85;
   if(interceptor>.5&&spacecraft<.5){
    float wing=smoothstep(.52,1.46,abs(local.x));
    float light=exp(-sq((local.z+1.25)/.68));
    float chine=smoothstep(.44,.84,abs(local.x))*(1.-smoothstep(.89,1.7,abs(local.x)));
    col+=base*(vec3(.23,.25,.30)*(.55+.45*wing)+vec3(.31,.16,.073)*light);
    col+=vec3(.077,.248,.395)*light*chine*(.25+burn)*(.25+rim);
    col+=vec3(.18,.21,.255)*rim*(.58+.42*wing);
   }
   // Cool edge light from the ice, warm reflections from the engines.
   float thrust=smoothstep(3.,24.,flightSpeed);
   float nozzle=length(vec2(abs(local.x)-.88,local.y));
   if(local.z< -1.1&&nozzle<.308)col+=vec3(.29,.52,.74)*burn*(1.-smoothstep(.19,.308,nozzle));
   if(material.x<0.)col=material.x< -2.?vec3(.48,.77,1.)*(.12+burn*1.46):base;
   if(material.x< -3.5)col=vec3(.26,.65,1.)*(.1+burn*(.8+.65*material.y*clamp(frame[0].y*3.,-1.,1.)));
   // Keep the two recessed drives readable against a dense ice field.
   if(interceptor>.5&&local.z< -1.4){
    float core=1.-smoothstep(.12,.27,nozzle);
    col+=vec3(.27,.65,1.)*((.66+.48*thrust)*core+(.18+.12*thrust)*exp(-sq(nozzle/.37)));
   }
   if(interceptor>.5&&local.z>2.175&&length(local.xy-vec2(0.,-.068))<.085)
    col+=vec3(.64,.81,.96)*headlight*1.84;
   if(rival>.5){
    // Amber exhaust, red dorsal armour and dark-tipped wings let the
    // smaller lead fighter stay legible even where the two silhouettes meet.
    col=mix(col,col.bgr,.61);
    col*=vec3(1.22,.59,.44);
    col+=vec3(.46,.068,.019)*(.36+.64*sat(n.y));
    if(local.z< -1.32)col+=vec3(2.1,1.18,.23)*exp(-sq(nozzle/.35));
   }
   alpha=craft;
  }else{
   vec3 b=shipM-p;
   float occ=length(b-sun*max(0.,dot(b,sun)));
   lit*=1.-craft*(1.-smoothstep(.84,1.45,occ/craftScale))*step(0.,dot(b,sun));
   float ao=.68+.32*smoothstep(-3.,4.,p.y);
   vec3 hue=mix(vec3(.62,.54,.43),vec3(.91,.964,1.04),.69+.31*sin(seed*13.));
   vec3 bounce=vec3(.081,.115,.159)*(.86+.81*sat(n.y))+vec3(.159,.113,.076)*sat(-n.z);
   float frost=pow(sat(dot(-view,sun)),6.);
   float direct=sunlight(eye);
   bounce*=.49+.34*direct;
   bounce+=vec3(.025,.039,.065)*(1.-direct)*rim;
   col=hue*(bounce*ao*occlusion*(.64+.72*grit)+lit*vec3(1.31,1.20,1.03)*sqrt(sat(ndl))*(.32+.78*grit));
   col+=lit*(shine*(.16+.51*grit)+rim*(.13+.68*frost))*vec3(.74,.91,1.);
   // Short-range ambient visibility in the wake, rock cavities and
   // underneath the hull. Additional occlusion on the unlit side.
   float shelter=iceMap(p.xz+1.5*n.xz);
   float ceiling=1.-smoothstep(-4.,4.,p.y+2.1*n.y);
   float factor=1.-.32*shelter*ceiling-.22*(1.-smoothstep(.82,3.6,length(b)/craftScale))*craft;
   // Solid angle of the closest large obstacle. Limit self-occlusion on
   // the gate itself and damp the light on surfaces facing its shadow.
   if(mode!=6&&abs(dot(p,wing))<14.){
    float j=floor(dot(p,bow)/36.+.5);
    vec3 nearIce=bow*(j*36.)+vec3(0.,1.1*sin(j*4.34+key),0.)+wing*(2.6*sin(j*1.78+key*.5))-p;
    float opening=sat(dot(n,normalize(nearIce))*.7+.3);
    factor*=1.-.73*opening*min(1.,4.24/max(.01,dot(nearIce,nearIce)));
    factor*=1.-.68*step(.0,dot(nearIce,sun))*(1.-smoothstep(1.32,2.23,length(cross(nearIce,sun))));
   }
   col*=factor;
   if(headlight>.001){
    float front=sat(dot(n,normalize(shipM-p)));
    col+=hue*vec3(.76,.877,1.)*beamLight(p)*(.17+.89*front);
   }
   if((mode==1||mode==6)&&musicMode!=0){
    float pickup=mode==6?1.:smoothstep(.48,.96,fract(seed*2.47));
    float flash=pickup*(.82*response.x+.45*beat+.18*response.z);
    float frostLine=smoothstep(.52,.81,grit)*(.13+.37*rim);
    col+=mix(vec3(.37,.76,1.),vec3(1.,.71,.36),group)*flash*
         (.085+.58*rim+frostLine+.19*shine)*occlusion;
   }
   if(musicMode==1)col+=scan(p,.1+rim+.36*abs(grit-.45));
   if(musicMode==2&&fract(seed*9.16)<.115)col+=tint*(.13+.96*rim+.47*grit)*energy;
   if(musicMode==3&&(mode==1||mode==6)&&fract(seed*7.81)<.36){
    // A light fixed in object space disappears behind the spinning rock.
    vec3 anchor=normalize(vec3(cos(seed),sin(seed*13.),sin(seed)));
    float dLamp=length(normalize(material)-anchor);
    float w=clamp(fwidth(dLamp),.004,.105);
    float lamp=1.-smoothstep(.021,.035+w,dLamp);
    col*=1.-.78*(1.-smoothstep(.061,.083+w,dLamp));
    col+=tint*(.22+2.7*energy)*(lamp+exp(-dLamp*12.)*.68);
   }
   if(musicMode==5)col+=vec3(.72,.95,1.)*(rim*.66+shine*.55+grit*.094)*energy*lit;
   if(vertexMix>.001){
    float star=mode==2||mode==3?.65:0.;
    col=mix(col,star*tint*(.42+energy),vertexMix);
    alpha*=1.-vertexMix*(1.-star);
   }

  }
  float fog=mode==4&&spacecraft>.5?0.:1.-exp(-haze(eyeM,p)*(mode==4?.32:.94));
  return vec4(finish(mix(col,dustLight(-view),fog))*fade,alpha*(mode==4?1.:localMix));
 }
 float clouds(vec3 p){
  return .50*noise3(p)+.27*noise3(p*2.13)+.14*noise3(p*4.31)+.09*noise3(p*8.93);
 }
 // Isotropic cells keep stars fixed on the sky even when the camera banks.
 vec3 stars(vec3 p,float px){
  vec3 c=floor(p);
  vec4 seed=textureLod(field,(c.xy+c.z*vec2(71.,31.)+.5)/256.,0.);
  vec3 v=fract(p)-.15-.70*seed.rgb;
  float d=dot(v,v),w=max(.016,px*.60);
  float hot=smoothstep(.93,1.,seed.a);
  float power=(.13+hot*1.9)*min(1.,.082/w);
  return mix(vec3(.55,.76,1.),vec3(1.,.77,.54),seed.g)*power*
   (exp(-d/(w*w))+.085*hot*exp(-d/(w*w*11.)));
 }
 vec3 sky(vec3 d,float px){
  vec3 fixedDir=fixedSky(d);
  float lane=dot(fixedDir,vec3(.36,.83,-.425));
  float fog=clouds(fixedDir*5.+2.);
  float haze=exp(-5.*abs(lane+.32*(fog-.5)));
  float dust=clouds(fixedDir*24.+fog*3.);
  vec3 col=vec3(.003,.006,.016)+vec3(.018,.035,.069)*fog*fog;
  col+=haze*mix(vec3(.028,.096,.207),vec3(.25,.125,.13),fog)*
       smoothstep(.2,.88,dust+fog*.21);
  col+=stars(fixedDir*52.,px*52.)+(.35+haze)*stars(fixedDir*129.,px*129.);
  float visible=sunlight(eye);
  col*=mix(1.34,.50,visible);
  for(int i=1;i<9;i++){
   vec3 delta=d-lights[i].xyz;
   float x=dot(delta,delta)/(px*px);
   if(x<42.)col+=lights[i].w*(exp(-x*.98)+.073*exp(-x*.14))*
       (i==3?vec3(.63,.84,1.):vec3(1.,.91,.75));
  }
  float dist=length(d-sun);
  col+=vec3(1.,.76,.47)*visible*(.00022/(.000018+dist*dist)+.39*exp(-dist*12.)+1.-smoothstep(.00049,.00049+px,dist));
  return col;
 }
 // A convective head and sheared trailing cells in Saturn-fixed
 // longitude. The shape is an interpretation of the 2011 white storm.
 vec3 stormCloud(vec2 q,float veil,float fine,float px){
  float t=time-shiftTime;
  float u=q.x,v=q.y;
  float span=smoothstep(-.082,.012,u)*(1.-smoothstep(1.5,2.92,u));
  float edge=.009*sin(16.*u-.093*t)+.007*sin(32.*u+.063*t);
  vec2 p=vec2(u-.0014*t,v-edge);
  float seed=floor(p.x/.098);
  vec2 sheet=p;
  for(int j=-1;j<=1;j++){
   float id=seed+float(j);
   vec2 centre=vec2((id+.5)*.098,.011*sin(id*38.));
   vec2 a=p-centre;
   float strength=exp(-sq(a.x/.050)-sq(a.y/.034));
   sheet+=roll2(a,(1.92+.76*sin(id*9.+t*.195))*strength)-a;
  }
  float folds=clouds(vec3(sheet*vec2(54.,93.),.047*t));
  float fibre=clouds(vec3(sheet*vec2(139.,245.)+folds*1.8,7.+.067*t));
  float head=exp(-sq((u+.008)/.075)-sq((v+.004)/.039));
  float wake=span*exp(-sq((sheet.y+.023*(folds-.5))/.032));
  float mass=head*1.26+wake*(.83+.18*sin(31.*u));
  float top=smoothstep(.26,.94,mass+.46*(folds-.5)+.36*(fibre-.5)+.2*(fine-.5));
  float fringe=exp(-sq((sheet.y+.035-.015*(fibre-.5))/.011))*span;
  float ridge=smoothstep(.49,.74,.57*fibre+.43*folds+.14*veil);
  float amount=sat((top+.32*fringe)*(.64+.36*ridge));
  float relief=.24+.48*folds+.45*fibre+.24*ridge+.21*head;
  // Scattered intracloud light, with the branching channel only visible
  // under the thin outer cover during an exceptional, close discharge.
  float light=0.;
  if(lightning.z>0.){
   vec2 s=q-lightning.xy;
   float r=length(s);
   float width=.0021+px*1.25+.0037*lightning.w;
   light=lightning.z*(exp(-sq(r/width))+.48*exp(-sq(r/(4.*width))))*(.66+.74*veil);
   if(lightning.w>0.&&px<.001&&r<.042){
    float twig=s.x+.33*s.y+.0017*sin(622.*s.y)+.0005*sin(3310.*s.y);
    float vein=min(abs(twig),abs(twig-.63*(s.y-.005)));
    light+=lightning.z*exp(-vein/max(px,.00031)-sq(r/.017))*(.37+.83*fibre);
   }
  }
  return vec3(amount,relief,light);
 }
 vec3 saturn(vec3 p,vec3 d,float px){
  vec3 normal=normalize(p*shape*shape);
  float light=dot(normal,sun);
  float limb=1.-sat(-dot(normal,d));
  float lat=p.y*shape.y;
  // Shear the cloud tops by latitude without a longitude seam at the poles.
  // Sample lower and upper decks at their own oblate intersections. The
  // upper strands skim past the cloud tops as the view becomes tangential.
  float spin=epochAngle+.000164*time;
  vec3 ray=d*shape;
  float along=dot(p*shape,ray);
  float dt=(sqrt(max(.0,along*along+.0061*dot(ray,ray)))+along)/dot(ray,ray);
  vec3 upper=normalize((p-d*dt)*shape);
  vec2 wind=spinY(p,spin+.0031*cloudTime*sin(24.*lat+.6*sin(19.*lat))).xz;
  vec2 veil=spinY(upper,spin-.0021*cloudTime*cos(17.*upper.y)).xz;
  float shear=noise3(vec3(wind*13.,lat*41.+.044*cloudTime));
  float plume=clouds(vec3(wind*9.,lat*35.+.54*shear));
  float streamer=clouds(vec3(veil*18.+.73*plume,upper.y*73.+1.34*shear));
  float fine=clouds(vec3(veil*47.+plume*2.,upper.y*179.+streamer*1.8));
  float y=lat+.014*(plume-.5)+.006*(fine-.5)+.007*(streamer-.5);
  float belt=noise3(vec3(y*17.,7.,1.))*.53+noise3(vec3(y*48.,2.,1.))*.29
            +noise3(vec3(y*135.,5.,2.))*.18;
  float zone=smoothstep(.26,.79,belt+.12*(fine-.5)+.06*cos(48.*y));
  vec3 albedo=mix(vec3(.755,.56,.377),vec3(1.066,.939,.753),zone);
  albedo=mix(albedo,vec3(1.09,.92,.68),.68*exp(-sq(y*5.3)));
  albedo=mix(albedo,vec3(.36,.50,.58),smoothstep(.58,1.025,abs(y))*.8);
  albedo*=.879+.088*fine+.118*streamer+.043*noise3(vec3(y*345.,1.,1.));
  if(lat>.79){
   vec2 flow=spinY(p,spin).xz;
   float rho=length(flow),az=atan(flow.y,flow.x);
   // Stable six-lobed jet. Air parcels advect relative to the wave.
   float clock=study==12?progress*60.:cloudTime;
   float az6=az*6.+.0034*clock+.055*sin(3.*az+clock*.032);
   float edge=.221+smoothstep(.035,.187,rho)*(-.0112*cos(az6)+.00169*cos(2.*az6));
   float eddy=noise3(vec3(flow*23.,clock*.017));
   float jet=rho-edge+.0049*(eddy-.5)*smoothstep(.013,.09,rho);
   float jetSpeed=exp(-sq(jet*51.));
   float w=az+.0071*clock+smoothstep(.04,.19,rho)*(.084*sin(az*6.)-.009*sin(3.*az));
   vec2 streamline=vec2(cos(w),sin(w))*(.22+jet);
   float vortex=exp(-rho*18.);
   vec2 q=roll2(streamline,-.17*jetSpeed-.73*vortex-.09*(eddy-.5));
   // Advect distinct cells in the frame of a mildly meandering current.
   float knots=0.;
   for(int j=0;j<7;j++){
    float k=float(j),a=.71+k*2.397+(.0021+.00086*k)*clock;
    vec2 centre=vec2(cos(a),sin(a))*(.078+.017*k+.018*cos(k*8.31));
    vec2 offset=q-centre;
    float v=exp(-sq(length(offset)/(.014+.008*cos(k*3.1))));
    q+=roll2(offset,(1.67+.11*sin(clock*.21))*v*cos(3.14*k))-offset;
    knots+=v;
   }
   vec2 v=roll2(veil,.007*clock+.086*jetSpeed);
   float curls=clouds(vec3(28.*q+1.17*eddy,jet*69.+plume));
   float high=clouds(vec3(86.*v+2.18*curls,jet*183.+1.97*eddy));
   float deck=clouds(vec3(q*150.+2.*high+.77*curls,jet*132.));
   float cap=1.-smoothstep(-.019,.009,jet+.006*(curls-.5));
   vec3 pole=mix(vec3(.762,.715,.608),vec3(.535,.604,.609),cap);
   pole*=.73+.23*curls+.182*high+.114*deck;
   pole+=vec3(.071,.058,.032)*jetSpeed*(.44+.88*high);
   float white=smoothstep(.606,.778,deck*.69+high*.41);
   pole+=vec3(.185,.176,.141)*(white+.29*knots);
   vec2 tracer=roll2(flow,.0102*clock);
   float a=atan(tracer.y,tracer.x)-1.26;
   pole+=vec3(.22,.207,.167)*exp(-sq(jet/.0043)-sq(a/.054))*(.51+high);
   float eyeR=rho+.0014*(eddy-.5)+.00031*sin(5.*az+.16*clock);
   pole=mix(vec3(.127,.176,.182)*(.87+.23*deck),pole,smoothstep(.008,.019,eyeR));
   pole+=vec3(.128,.114,.084)*exp(-sq((eyeR-.017)*343.))*(.66+.68*high);
   albedo=mix(albedo,pole,1.-smoothstep(.008,.102,jet));
  }
  vec3 thunder=vec3(0.);
  albedo*=1.-.24*outbreak;
  if(outbreak>.001&&abs(lat-.529)<.171){
   vec2 fixedCloud=spinY(p,spin-1.72-.000164*shiftTime).xz;
   float longitude=atan(fixedCloud.x,fixedCloud.y);
   vec3 cell=stormCloud(vec2(longitude,lat-.529),streamer,fine,px);
   vec3 cap=mix(vec3(1.52,1.41,1.09),vec3(.71,.82,.88),smoothstep(.0,.85,longitude)*.74);
   albedo=mix(albedo,cap*cell.y,outbreak*cell.x);
   thunder=vec3(.68,.77,1.07)*cell.z*outbreak;
  }
  float shadow=1.;
  if(p.y<0.){
   float r=length(p.xz-sun.xz*p.y/sun.y);
   shadow=.095+.905*exp(-2.*profile(r,max(.00055,px*1.6)).r/sun.y);
  }
  for(int i=0;i<9;i++){
   vec3 diff=moons[i].xyz-p;
   float z=dot(diff,sun);
   float radius=moons[i].w;
   if(z>0.){
    float edge=.0005*z+px;
    shadow*=.13+.87*smoothstep(radius-edge,radius+edge,length(diff-z*sun));
   }
  }
  float day=smoothstep(-.14,.24,light);
  vec3 diffuse=albedo*sqrt(max(0.,light*.89+.11))*day*shadow;
  vec3 night=vec3(.019,.032,.054)*(.56+.46*zone);
  vec3 col=diffuse+night+vec3(.054,.043,.029)*exp(-abs(lat)*5.)*(1.-day);
  if(musicMode!=0&&outbreak<.01){
   // Light rides the cloud decks. The two wind fields keep their shear.
   float crest=smoothstep(.34,.81,.54*streamer+.28*fine+.32*zone);
   float cell=exp(-sq((abs(y)-.39-.16*(plume-.5))*6.5));
   // Roll the sunlit highlights off before the display transform.
   float shoulder=1.-.73*smoothstep(.42,.94,diffuse.g);
   vec3 headroom=diffuse*vec3(.81,.71,.56)*shoulder;
   col+=headroom*(response.x*(.21+.86*crest)+response.y*(.13+.32*cell));
   col+=vec3(.34,.61,1.)*response.x*cell*(.09+.74*crest)*(.97-.7*day)*shadow;
  }
  col+=thunder*(1.48-.52*day);
  if(storm>.002&&outbreak<.01){
   vec3 stationary=fixedSky(p);
   float front=noise3(stationary*vec3(17.,43.,17.)+time*.22);
   float sparks=smoothstep(.675,.93,front+.22*(fine-.5));
   float bank=exp(-sq((abs(lat)-.483)*10.));
   col+=vec3(.44,.641,1.19)*storm*bank*(.41+1.84*(1.-day))*(sparks+.08*streamer);
  }
  col+=mix(vec3(.10,.25,.52),vec3(1.,.67,.32),day)*pow(limb,3.)*
       (.46+.24*response.x+.16*response.z)*shadow;
  return col;
 }
 // Integrate emission through the oblate atmospheric shell. The oval is
 // defined in magnetic longitude, independent of camera and screen pixels.
 vec3 auroralLight(vec3 origin,vec3 ray,float along,float h,float depth,float px){
  float outer=sqrt(max(0.,h+.111));
  float start=max(0.,along-outer),end=min(depth,along+outer);
  if(end<=start||max(abs(origin.y+ray.y*start),abs(origin.y+ray.y*end))<.918)return vec3(0.);
  vec3 centre=origin+ray*start;
  float len=end-start;
  float aa=clamp(start*px*245.,.0,1.);
  // Limit integration to the two arcs of the oval that the ray crosses.
  // This also resolves the thin curtains above the far limb.
  float slope=max(1.e-6,dot(ray.xz,ray.xz));
  float mid=-dot(centre.xz,ray.xz)/slope;
  vec2 tangent=centre.xz+ray.xz*mid;
  float miss=dot(tangent,tangent);
  if(miss>.154)return vec3(0.);
  float outerArc=sqrt((.154-miss)/slope);
  float innerArc=sqrt(max(0.,.046-miss)/slope);
  float lo=clamp(mid-outerArc,0.,len),hi=clamp(mid+outerArc,0.,len);
  float first=clamp(mid-innerArc,lo,hi)-lo;
  float skip=clamp(mid+innerArc,lo,hi)-lo-first;
  float arc=hi-lo-skip;
  if(arc<=0.)return vec3(0.);
  // Retain the long-path sample count along the grazing limb. A ray
  // crossing the radial thickness at near-normal incidence needs less.
  int samples=int(clamp(ceil(arc*237.),14.,length(origin)<1.56?34.:26.));
  float stepSize=arc/float(samples);
  vec3 sum=vec3(0.);
  float phase=epochAngle+.004*time;
  for(int i=0;i<34;i++){
   if(i>=samples)break;
   float tRay=(float(i)+.5)*stepSize;
   vec3 q=centre+ray*(lo+tRay+step(first,tRay)*skip);
   float r=length(q),alt=(r-1.)*19.4;
   if(alt<=.0||alt>=1.)continue;
   vec2 xy=spinY(q/r,phase).xz;
   float rho=length(xy);
   if(rho<.19||rho>.39)continue;
   float arcU=xy.x/(abs(xy.x)+abs(xy.y));
   float longitude=.5+.25*(xy.y<0.?arcU-1.:1.-arcU);
   longitude+=.0045*alt*sin(41.*longitude+time*.88)+.0017*cos(128.*longitude+time*.61);
   vec4 curtains=textureLod(curtain,vec2(longitude,.5),0.);
   float folds=curtains.x,curl=curtains.y,filament=curtains.z;
   float lift=.005*polarBeat.x*sin(67.*longitude+3.*alt+.8*time);
   float band=rho-.294+lift+.006*sin(30.*longitude+time*.62+alt*3.)-.042*(folds-.5)-.014*(curl-.5)+.013*alt-.005*(filament-.5);
   float fine=mix(curtains.w,.5,aa);
   float sheet=exp(-sq(band/(.0043+.003*aa)))+.56*exp(-sq((band+.012+.005*curl)/.0036))+
        .33*exp(-sq((band-.015-.009*filament)/.0056))+.115*exp(-sq(band/.031));
   float envelope=smoothstep(.035,.19,alt)*(1.-smoothstep(.26,.49+.55*filament+.19*polarBeat.y,alt));
   float sector=smoothstep(.13,.57,folds+.30*sin(17.*longitude+time*.38));
   float rayLight=(.102+1.62*filament*filament)*sector*(.13+1.78*fine)*(.34+1.21*curl);
   vec3 hue=mix(vec3(.12,1.,.76),vec3(.22,.46,1.),smoothstep(.14,.56,alt));
   hue=mix(hue,vec3(.68,.18,.87),smoothstep(.42,.88,alt));
   float night=1.-.76*smoothstep(-.08,.38,dot(q,sun));
   float wave=.55+.45*sin(31.*longitude+2.2*time+4.*curl);
   hue=mix(hue,vec3(.92,.34,.86),polarBeat.z*wave*smoothstep(.16,.89,alt));
   sum+=hue*(sheet*envelope*rayLight*night)*
        (1.+polarBeat.x*(.74+2.4*wave)+polarBeat.z*1.43*filament);
  }
  return 1.-exp(-sum*weather*stepSize*(auroraMode==1?15.:53.));
 }
 vec4 ringLight(vec3 p,float footprint,vec3 d){
  float r=length(p.xz);
  vec2 radial=p.xz/r;
  float bend=0.,wall=0.;
  vec2 lunar=(p.xz-moons[7].xz)*60268.;
  if(dot(lunar,lunar)<60000.){
   float s=dot(lunar,radial),t=dot(lunar,vec2(radial.y,-radial.x));
   bend=3.6*sin(t*.22)*exp(-abs(t)*.006);
   wall=(1.-smoothstep(15.,20.,abs(s-bend)));
  }
  vec4 row=profile(r-bend/60268.,footprint);
  if(row.r<.0002)return vec4(0.);
  float top=smoothstep(-.001,.001,eye.y);
  float back=pow(sat(dot(d,sun)),14.);
  float light=sunlight(p);
  float index=clamp((r-1.22)*10.,0.,10.999);
  int bin=int(index);
  float note=mix(spectrum[bin],spectrum[bin+1],fract(index));
  float grit=noise3(vec3(fixedSky(p).xz*1086.,1.));
  float grain=(grit-.5)*(1.-smoothstep(.0004,.002,footprint));
  // Chirped wavetrains and paired propeller gaps, in kilometres.
  float km=r*60268.,pixel=footprint*60268.;
  float az=atan(p.x,p.z);
  float radialKm=km+1.7*sin(az*19.)+.62*sin(az*117.);
  if(pixel<172.){
   float along=az*km;
   vec2 cell=floor(vec2(along/776.,radialKm/337.));
   vec2 uv=fract(vec2(along/776.,radialKm/337.))-.5;
   float seed=noise3(vec3(cell,4.));
   float shadow=exp(-sq((abs(uv.x)-.122)/.142)-sq((uv.y-.036*sign(uv.x)-.42*(seed-.5))/.016));
   float d=mod(radialKm,337.);
   float wave=sin(.141*d+.00169*d*d+az*23.);
   float amp=smoothstep(0.,27.,d)*(1.-smoothstep(124.,304.,d));
   float ridge=(.18*wave+.064*cos(d*2.91+wave))*amp*(1.-smoothstep(1.,15.,pixel));
   float thread=.071*cos(.437*radialKm)+.063*cos(radialKm*.79+2.9*grit);
   grain+=.27*sin(.063*radialKm+1.54*sin(radialKm*.014))*(1.-smoothstep(11.,94.,pixel));
   row.g*=max(.2,1.+ridge+(thread-.69*shadow)*(1.-smoothstep(2.,13.,pixel)));
   row.r*=max(.12,1.+ridge-.8*shadow*(1.-smoothstep(1.,9.,pixel)));
  }
  vec3 tint=mix(vec3(.55,.64,.78),vec3(1.,.82,.58),row.b);
  tint=mix(tint,vec3(1.,.966,.89),row.g*.57);
  vec3 direct=tint*(.16+.88*row.g+grain*.29)*(.48+.56*top+1.14*back);
  vec3 col=direct*(.115+.885*light)+vec3(.018,.033,.059)*(1.-light);
  if(focusMoon==7){
   float phaseJet=dot(lunar,vec2(radial.y,-radial.x));
   float slope=cos(.22*phaseJet)*exp(-.009*length(lunar)-.048*abs(abs(dot(lunar,radial))-18.));
   col*=1.+.43*slope;
   col*=.81+.36*noise3(vec3(lunar*1.29,7.));
   vec3 b=moons[7].xyz-p;
   if(dot(b,sun)>0.)col*=.22+.78*smoothstep(.93,1.02,length(cross(b,sun))/moons[7].w);
  }
  col+=vec3(.31,.64,1.)*note*row.g*(.022+.028*light);
  float crest=exp(-sq((r-(1.2+mod(time*.081,1.32)))*12.));
  float region=.32+.68*sq(sin(az*4.+r*7.+time*.19));
  col+=vec3(.85,.69,.42)*row.g*region*(.16*bands.x+(.54*crest+.15)*response.x);
  col+=vec3(.21,.47,.65)*row.g*storm*region*(.25+.75*crest);
  float tau=2.*row.r;
  float trans=exp(-tau/max(.0001,abs(d.y)));
  if(eye.y<0.)col*=.11+.89*exp(-tau/max(.03,abs(sun.y)));
  float alpha=1.-trans;
  // Integrate unresolved seams across the pixel, including an edge-on view.
  alpha*=1.-smoothstep(.105,.43,footprint);
  return vec4(col,alpha*(1.-wall));
 }
 vec3 lunarSurface(int id,vec3 n,vec3 d){
  float rim=pow(sat(1.+dot(n,d)),3.);
  float light=sqrt(sat(.014+dot(n,sun)))*sunlight(moons[id].xyz);
  vec3 fixedN=fixedSky(n);
  float fine=clouds(fixedN*18.+float(id)*6.);
  vec3 col;
  if(id==0){
   float stripe=clouds(vec3(fixedN.xz*2.,fixedN.y*12.));
   col=vec3(1.,.656,.264)*(.05+.92*light)*(.8+.21*stripe)
       +vec3(.24,.57,.8)*rim*(.13+.54*light);
  }else{
   float craters=noise3(fixedN*8.+fine*.65);
   vec3 base=mix(vec3(.42,.403,.376),vec3(.91,.964,1.),fine);
   base*=.74+.37*craters+.17*exp(-abs(craters-.31)*43.);
   if(id==1){
    float fissure=abs(sin(n.x*28.+fine*4.+n.z*13.));
    base=vec3(.78,.855,.94)+.26*fine-.29*exp(-fissure*17.);
   }
   if(id==2)base*=1.-.44*exp(-sq((length(n-vec3(.294,.05,.954))-.37)*23.));
   if(id==6)base+=.32*exp(-abs(n.y)*22.);
   col=base*(vec3(.057,.081,.12)+light*vec3(1.,.932,.826))+.046*rim;
  }
  return col;
 }
 // Imaging Science Subsystem studies. Compute the field in a local tangent
 // plane to avoid cancellation at the scale of the Keeler and Encke gaps.
 float hash21(vec2 p){
  vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
  p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);
 }
 float tex(vec2 p){return textureLod(field,p/256.,0.).r;}
 float cloth(vec2 p){
  return .54*tex(p)+.28*tex(p*2.28+31.)+.13*tex(p*5.73)+.05*tex(p*11.87);
 }
 float streak(float d,float w){return exp(-sq(d/max(.0001,w)));}
 vec3 photograph(vec3 c){
  vec2 p=gl_FragCoord.xy;
  float frameID=floor(time*12.);
  float signal=dot(c,vec3(.299,.587,.114));
  float grain=hash21(p)-.5;
  c+=grain*(.008+.045*sqrt(sat(signal)));
  if(rawISS==1){
   vec2 cell=floor(p);
   float v=hash21(cell+frameID*77.)-.5;
   c=vec3(signal+.021+v*(.073+.081*sqrt(sat(signal)))+.008*(hash21(cell)-.5));
   if(hash21(cell+321.)>.999977)c+=.39;
   vec2 tile=floor(p/98.);
   float ray=hash21(tile+frameID);
   if(ray>.991){
    vec2 q=roll2(mod(p,98.)-49.,ray*977.);
    c+=vec3(.48*streak(q.y,.65)*streak(q.x,1.7+hash21(tile)*5.));
   }
  }
  return clamp(c,0.,1.);
 }
 // Cellular impacts at three scales on the measured shape, in body coordinates.
 // A crater crosses triangle boundaries without sliding during the flyby.
 vec3 craters(vec3 p){
  vec3 a=floor(p),d=fract(p);
  float best=2.,tone=0.;
  for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
   vec3 b=vec3(x,y,z);
   vec2 key=(a+b).xy+vec2(37.,61.)*(a.z+b.z);
   vec4 rnd=textureLod(field,(key+.5)/256.,0.);
   vec3 r=b+.12+.76*rnd.xyz-d;
   float l=dot(r,r)/sq(.26+.32*rnd.w);
   if(l<best){best=l;tone=rnd.y;}
  }
  float rim=streak(best-1.,.24);
  float pit=1.-smoothstep(.02,1.,best);
  return vec3(rim*.107-pit*.36,pit,rim)*(.72+.28*tone);
 }
 vec3 moonRock(){
  vec3 v=normalize(site),n=normalize(face),view=attitude[2];
  float frost=noise3(site*18.),grain=noise3(site*81.),sand=noise3(site*272.);
  float wide=clouds(site*5.2);
  bool hyp=study==5;
  vec3 a=craters(site*(hyp?7.4:11.)+.067*grain);
  vec3 b=craters(site*(hyp?20.:37.)+.09*frost);
  vec3 c=craters(site*(hyp?47.:102.));
  float relief=(a.x+.37*b.x+.12*c.x)*(hyp?.089:.0038)+(hyp?1.:.37)*(.0011*grain+.00035*sand+.0024*frost);
  vec3 surface=site+relief*n;
  vec3 dx=dFdx(surface),dy=dFdy(surface);
  vec3 bump=normalize(cross(dx,dy));if(dot(bump,n)<0.)bump=-bump;
  vec3 ng=normalize(mix(n,bump,hyp?.72:.295));
  float incidence=dot(ng,keySun);
  float macroLight=smoothstep(-.155,.21,dot(n,keySun))*(.14+.86*material.x);
  float indirect=.033+.066*sat(dot(ng,vec3(.55,-.19,.81)));
  float ao=1.-(hyp?.69:.072)*max(max(a.y,b.y*.73),.58*c.y);
  float sheen=pow(sat(dot(ng,normalize(keySun+view))),12.);
  float scatter=sqrt(sat(incidence))*.85+.19*sheen;
  float albedo=.55+.26*wide+.19*frost+(hyp?.124:.052)*(grain+sand-1.)+(hyp?.105:.031)*a.z;
  vec3 pigment=mix(vec3(.78,.725,.64),vec3(1.06,1.055,1.04),.21+wide*.81);
  if(study==1||study==2||study==3)pigment=vec3(1.);
  return pigment*albedo*ao*(indirect+scatter*macroLight*1.14);
 }
 float ringThreads(vec2 p,float pixel){
  float r=p.y+.034*sin(p.x*.023);
  float a=tex(vec2(.12*r,22.4)),b=tex(vec2(.71*r,53.8));
  float z=tex(vec2(r*2.61,4.9)),w=tex(vec2(r*8.5,28.));
  float fil=(z-.5)*.18*(1.-smoothstep(.14,.63,pixel))+
            (w-.5)*.16*(1.-smoothstep(.034,.21,pixel));
  float band=.092*sin(.354*r+.21*sin(.71*r))+.088*sin(.142*r);
  float frost=tex(p*vec2(.63,3.6))-.5;
  return .89+band+.46*(a-.5)+.32*(b-.5)+fil+frost*.12;
 }
 float wavePeak(float r){
  // Smooth leading face and a short steeper back. Outward dispersion
  // and loss of coherence with distance from the encounter.
  float turn=r*.123+.000097*r*r;
  float a=sin(turn-.67*cos(turn));
  return (.43+.57*a)*exp(-.0102*r)*smoothstep(0.,10.,r);
 }
 vec3 keeler(vec2 uv){
  vec2 p=station(uv);
  bool eq=study==2;
  float pix=2.*framing.z/(resolution.y*magnification);
  float elevation=eq?.74:.51;
  float side=sign(p.y);
  float along=max(0.,side*p.x);
  float crest=wavePeak(along);
  float age=smoothstep(16.,178.,along);
  float ripple=.29*(tex(p*vec2(.51,1.38))-.5)+.72*(tex(p*vec2(.21,1.9))-.5);
  float height=1.39*crest;
  float radius=abs(p.y)/elevation;
  float boundary=21.-(5.87*crest+height/elevation)+ripple*age*crest*2.1;
  float rim=radius-boundary;
  float cover=smoothstep(-pix*1.51,pix*1.51,rim);
  float sheet=ringThreads(vec2(p.x,radius*side),pix);
  float wake=exp(-.18*abs(rim))*crest;
  float grain=tex(p*2.1)+.51*tex(p*6.2);
  float col=(eq?.42:.291)*sheet*(.91+.075*grain);
  col+=wake*(.53+.15*grain)+.026*streak(rim,1.3);
  if(eq){
   float off=1.37*max(0.,rim);
   float ridge=wavePeak(max(0.,side*(p.x+off)));
   float occlusion=smoothstep(.0,.16,ridge-.011*max(0.,rim));
   col*=1.-.86*occlusion*smoothstep(.1,1.4,rim)*step(0.,side);
   vec2 sh=vec2(p.x+1.19*p.y,p.y);
   col*=1.-.87*streak(sh.x,5.4)*smoothstep(1.,6.,sh.y)*(1.-smoothstep(61.,69.,sh.y));
   col+=.41*streak(rim,.38)*crest;
  }
  float line=streak(p.y+3.1+.024*sq(p.x+6.),.085+pix*.33);
  float tail=line*smoothstep(-20.,-10.,p.x)*(1.-smoothstep(-6.,-1.,p.x));
  col=mix(.003+.165*tail,col,cover);
  return vec3(1.,.991,.983)*col;
 }
 vec3 streamers(vec2 uv){
  vec2 p=station(uv);p.y+=framing.y;
  float day=progress*2.5;
  float x=p.x+660.*day;
  float row=mod(x+510.,1020.)-510.;
  float y=p.y-165.+.000013*p.x*p.x;
  float channel=row+.96*y+49.*sin(y*.008+day);
  float drag=streak(row+85.,149.)*smoothstep(0.,.74,day+.21);
  float crest=y+69.*drag+6.*sin(x*.009);
  float split=26.+23.*sin(x*.0041+day);
  float ridge=streak(crest,6.3)+.42*streak(crest-split,3.7)+.29*streak(crest+36.+split,4.);
  float fan=.42*streak(channel-107.,28.)*streak(y+48.,122.);
  float dust=cloth(vec2(x*.027,crest*.12));
  float fil=(.16*streak(crest,42.)+.088*streak(crest,98.)+ridge)*(.34+.94*dust);
  float haze=.027*streak(y,215.);
  float jet=.39*streak(y-.77*(x-718.),3.)*streak(x-780.,78.);
  float level=fil*(1.-.91*streak(channel,88.))+haze+fan*dust+jet;
  float aRing=.27*ringThreads(vec2(x,y),1.)*smoothstep(754.,764.,-y);
  return vec3(.004,.006,.009)+vec3(1.,.97,.89)*(level+aRing);
 }
 // Photometry of the Janus resonance, C-ring modes, a propeller, a stellar
 // occultation and the equinox corrugation. Distances below are kilometres.
 float occultTau(float r){
  return max(.01,.54+.17*sin(.53*r)+.14*cos(.032*r)+.16*sin(.094*r+.001*r*r)
    -.42*streak(r-11.,1.7)-.48*streak(r+29.,2.8));
 }
 vec3 strips(vec2 uv){
  vec2 p=roll2(uv/magnification+dragOffset,.26-.59*progress+.23*repeatView);
  float f=progress;
  float span=study==8?197.:study==9?7.4:study==10?11.:study==11?52.:study==17?238.:610.;
  float px=span*2./(resolution.y*magnification);
  p*=span;
  float rad=p.y+.5*sq(p.x)/96233.+(f-.5)*span*.43;
  float x=p.x+span*f*.82;
  float r=rad;
  float t=ringThreads(vec2(x,r),px);
  float phase=0.,depth=.42,edge=1.;
  vec3 tint=vec3(.994,.971,.911);
  if(study==8||study==9){
   bool seismic=study==9;
   // W84.64, Hedman & Nicholson 2013, table 3. The radial wavenumber
   // increases inward. Pattern speed is independent of orbital velocity.
   float dist=seismic?8.-r:209.+r;
   float omega=radians(1860.8)/86400.;
   float phi=seismic?2.*(x/84644.-omega*f*5400.):2.*x/96233.;
   float q=max(0.,dist);
   float strain=seismic?.94:.00197;
   float a=phi+q*q*strain+.046*sin(q*.72);
   float aa=1.-smoothstep(1.3,3.13,px*2.*q*strain);
   float amp=aa*smoothstep(0.,seismic?1.2:65.,q);
   phase=(cos(a+.36*sin(a))+.21*cos(2.*a))*amp;
   depth=seismic?.18:.58;
   t=(.88+.12*t)*(.82+.29*phase)+.08*(tex(vec2(r*11.,8.))-.5)*aa;
   tint=seismic?vec3(.80,.91,1.):vec3(1.,.915,.775);
  }else if(study==10){
   vec2 q=vec2(p.x+9.*(f-.5),r);
   float u=abs(q.x);
   float g=q.y-(.98+.031*u)*sign(q.x);
   float gaps=streak(u-5.,5.4)*smoothstep(.0,1.,u);
   float shape=gaps*(.67*streak(g,.46)-.51*streak(g-.74*sign(q.x),.35));
   t=.86+.19*(t-1.)+.09*tex(p*vec2(.48,19.))-.88*shape;
  }else if(study==11){
   float dist=r+(f-.5)*92.;
   float tau=occultTau(dist);
   float trans=exp(-tau/.326);
   float d=length(p);
   float star=trans*(7.*streak(d,max(px*1.5,.29))+.92*streak(d,.95)+.15*streak(d,2.5));
   return vec3(.95,.91,.82)*(.35*(1.-trans)*t)+star*vec3(1.,.77,.59);
  }else if(study==16){
   float a=.167*r+.000004*r*r+.001*p.x;
   t=.72+.39*sin(a)+.21*(t-1.)+.07*tex(vec2(r*.54,22.));
   depth=.32;
  }else if(study==17){
   float band=0.;
   for(int j=-1;j<=1;j++){
    float g=r-76.*float(j)-6.*sin(x*.004+float(j));
    band+=streak(g,1.72+px)*(.19+.77*tex(vec2(x*.016,float(j))))+.092*streak(g,6.);
   }
   edge=smoothstep(160.,164.,abs(r));
   t=mix(band,t,edge);
  }else if(study==18){
   float stripes=cloth(vec2((x+.36*r)*.005,r*.00055));
   t*=1.+(repeatView>.5?.7:-.72)*smoothstep(.51,.72,stripes)*streak(r,406.);
  }else{
   float optical=.11+1.74*smoothstep(-140.,155.,r+31.*sin(r*.013));
   float transmission=exp(-optical/.42);
   float direct=(1.-transmission)*.67;
   float reflected=(1.-transmission)*(.08+.84*transmission);
   depth=mix(direct,reflected,smoothstep(.27,.74,f));
  }
  float grain=tex(p*vec2(1.2,11.)/max(1.,px*9.))-.5;
  return tint*(depth*(t+.086*grain)+.008);
 }
 // Dust is tied to a moving camera and a population of discrete depth
 // layers. The streak length is the image velocity times the exposure.
 float sleet(vec2 uv,float strength){
  float sum=0.;
  for(int i=0;i<4;i++){
   float k=float(i),depth=exp2(k);
   vec2 drift=vec2(.089+.17/depth,-.029-.12/depth);
   vec2 cell=(uv+vec2(.24*repeatView,2.))/magnification*vec2(4.6,4.6)*depth
            -drift*(progress*60.)+dragOffset*depth;
   vec2 tile=floor(cell);
   float r=hash21(tile+k*33.7);
   if(r<.87-.029*k)continue;
   vec2 local=fract(cell)-.21-.58*vec2(hash21(tile+3.4),hash21(tile-19.));
   vec2 axis=normalize(drift+vec2(.0,.023*(r-.5)));
   float l=dot(axis,local);
   float px=9.2*depth/(magnification*resolution.y);
   float radius=max(.005,.62*px);
   float d=length(local-axis*clamp(l,-.031,.031));
   sum+=streak(d,radius)*min(.91,.018/radius)*(.36+hash21(tile+4.1))*(1.-k*.19);
  }
  return sum*strength;
 }
 vec3 iceMoon(vec2 uv){
  float f=progress,e=smoothstep(.0,1.,f);
  vec2 view=uv/magnification+dragOffset;
  bool glow=study==7,hide=study==14;
  float radius=hide?.105:glow?.142+.042*sin(f*3.14):mix(.35,.68,smoothstep(.0,.69,f));
  vec2 center=hide?vec2(.21-.4*f,.023):glow?vec2(.39-.77*e,.48+.082*sin(5.*f)):vec2(.53-1.01*e,.27-.09*e);
  vec2 p=(view-center)/radius;
  float theta=glow?-.12+.22*f:hide?.79:.28-.42*f;
  p=roll2(p,theta);
  float r=length(p),px=2./(resolution.y*magnification*radius);
  float phase=radians(mix(149.,155.,f));
  float icePhase=pow(.174/(1.+cos(phase)+.03),2.);
  float g=streak(view.y+.36,.47);
  float dust=.009+.011*tex(view*vec2(.56,11.))+.024*g;
  vec3 col=vec3(.78,.871,1.)*dust*(glow?2.2:hide?.9:.45);
  if(glow){
   // F ring and two fainter strands in forward-scattered light, PIA08337.
   float y=view.y-.026*view.x+.29;
   float l=y/(.42+.017*sin(f*3.));
   float q=sqrt(max(0.,sq(l)+.188*(1.19-view.x)));
   float fog=streak(q-1.,.185);
   float a=.91*streak(q-1.,.029)+.43*streak(q-1.,.085)+.3*fog;
   float inside=1.-smoothstep(.94,1.,q);
   float cassini=streak(q-.71,.018)+.56*streak(q-.66,.008);
   float bands=.48+.04*tex(vec2(q*81.,16.))-.23*cassini+.16*streak(q-.742,.009);
   float threads=.079*streak(q-1.25,.014)+.046*streak(q-1.51,.032);
   col+=vec3(.997,.986,.945)*(a+bands*inside+threads+.16*streak(q-1.,.48));
  }
  float jet=0.;
  if(p.y<-.74&&r<3.8){
   // Eight sources on four narrow fracture zones on the south polar cap.
   for(int i=0;i<8;i++){
    float k=float(i),x=(floor(k*.5)-1.5)*.114+.037*sin(k*4.67);
    float z=.018+.182*cos(k*15.7+.13);
    vec3 source=vec3(x,-sqrt(1.-x*x-z*z),z);
    vec2 rel=p-source.xy;
    float h=max(.0,-rel.y);
    float w=.015+.011*sin(8.3*k)+h*(.136+.046*cos(k));
    float off=rel.x-h*(x+.092*cos(7.*k));
    float emission=.5+.37*sin(21.*k+.33*f);
    jet+=emission*streak(off,w+px)*(.026/(.046+h))*
       exp(-h*(1.4+.39*sin(k*1.7)))*smoothstep(.0,.009,h);
   }
   float h=max(0.,-p.y-1.);
   jet+=.133*streak(p.x,.21+.34*h)*exp(-3.6*h);
  }
  col+=vec3(.81,.906,1.)*jet*(glow?.55:.82)*icePhase*.77;
  float land=0.;
  if(r<1.08){
   float z=sqrt(max(0.,1.-dot(p,p)));
   vec3 n=vec3(p,z);
   vec3 lightDir=normalize(vec3(glow?-.47:.32,glow?-.88:.947,-(glow?3.9:3.1+1.44*f)));
   vec3 coord=spinY(n,.34*f);
   float m=clouds(coord*9.);
   float relief=noise3(coord*52.)-.5;
   float edge=r-1.+.0022*relief+.00091*sin(p.x*311.);
   float mu=dot(n,lightDir)+.016*relief;
   float limb=1.-smoothstep(-px,px,edge);
   float disk=glow?.66:hide?.32:.002+.072*(1.-e);
   float night=disk*(.48+.54*sat(dot(n,normalize(vec3(.45,-.16,1.)))));
   float direct=3.71*sqrt(max(0.,mu))*smoothstep(-.01,.02,mu);
   float boundary=streak(edge,.003+px)*.75*sat(3.*mu);
   float cracks=abs(fract(3.73*coord.x+coord.z*2.2+.25*m)-.5);
   float frost=.88+.19*m+.056*relief-.17*streak(cracks,.031)*smoothstep(.83,.99,-p.y);
   land=(night+direct+boundary)*frost;
   col=mix(col,vec3(.958,.973,.988)*land,limb);
   col+=vec3(.79,.88,1.)*(.16*streak(edge,.014)+.033*streak(edge,.043))*sat(mu*4.);
  }
  if(hide){
   float distance=view.y+.15*view.x+.025*sq(view.x)-mix(.611,-.34,smoothstep(.035,.896,f));
   float haze=smoothstep(-.021,.014,distance);
   vec3 saturnLight=mix(vec3(.93,.81,.58),vec3(.485,.582,.64),sat(distance*.86));
   col=mix(col,saturnLight,haze);
   col+=vec3(1.,.896,.663)*(.61*streak(distance,.014)+.19*streak(distance,.046));
  }else{
   float dustPatch=streak(f-.37,.18)+.68*streak(f-.786,.064);
   col+=vec3(.84,.90,1.)*sleet(uv,(glow?1.42:.92)*dustPatch*iceDust);
  }
  return col;
 }
 vec3 transit(vec2 uv){
  vec2 v=uv/magnification+dragOffset;
  float f=progress,y=v.y-.023*v.x+.013*sq(v.x);
  float region=y+.055+.07*f;
  float shadow=1.-smoothstep(.32,.36,y);
  vec3 sky=mix(vec3(.25,.358,.49),vec3(1.,.829,.51),shadow);
  sky*=.97+.042*clouds(vec3(v.x*.3,y*9.,0.))-.15*sq(y);
  float occ=streak(y-.541,.16)+.46*streak(y-.814,.061);
  occ*=.89+.16*tex(vec2(7.,y*87.));
  occ-=.51*streak(y-.666,.023);
  sky*=1.-.89*sat(occ);
  sky+=vec3(.11,.13,.135)*streak(y-.682,.011);
  vec2 q=(v-vec2(.72-1.52*f,.136-.31*f))/.052;
  if(repeatView>.5){
   float r=y+.15+.061*v.x;
   float shade=smoothstep(.22,.248,abs(r-.01));
   float band=smoothstep(.005,.016,abs(r+.144));
   float level=(.79+.088*v.x-.038*y)*mix(.035+.074*tex(vec2(2.,r*122.)),1.,max(shade,1.-band));
   float line=streak(v.y-.435+.008*f,.033);
   q=(v-vec2(.78-1.5*f,.584+.071*f))/.121;
   if(dot(q,q)<1.){
    vec3 n=vec3(q,sqrt(1.-dot(q,q)));
    level=.012+.62*sqrt(sat(dot(n,normalize(vec3(-.97,.23,-.32)))))*(.82+.24*noise3(n*16.));
   }
   return vec3(level*(1.-.94*line));
  }
  if(dot(q,q)<1.){
   vec3 n=vec3(q,sqrt(1.-dot(q,q)));
   sky=vec3(.91,.938,.996)*(.055+.91*sqrt(sat(dot(n,normalize(vec3(.83,.25,.32))))));
  }
  float line=streak(region,.0058);
  return mix(sky,vec3(.42,.347,.28),line)+.19*streak(region-.004,.0013);
 }
 vec3 observe(vec2 uv){
  if(study<=2)return keeler(uv);
  if(study==3||study==5){
   vec3 space=vec3(.002,.003,.005);
   if(repeatView>.5||rawISS==1){
    vec2 q=roll2(uv/magnification+dragOffset,-.16)+vec2(progress*2.6,0.);
    vec2 cell=floor(q*vec2(2.7,36.));
    float mag=hash21(cell);
    vec2 v=fract(q*vec2(2.7,36.))-.5;
    if(mag>.82)space+=vec3(.71,.81,.91)*pow(mag,14.)*streak(v.y,.066)*streak(v.x,.24);
   }
   return space;
  }
  if(study==4)return streamers(uv);
  if(study==6||study==7||study==14)return iceMoon(uv);
  if(study==15)return transit(uv);
  return strips(uv);
 }
 void main(){
  if(mode==7){
   // Precompute the folds once per magnetic longitude, not on every ray step.
   float a=gl_FragCoord.x/4096.*4.-2.;
   vec2 az=normalize(vec2(1.-abs(a),sign(a)*(1.-abs(abs(a)-1.))));
   float t=time*.19;
   float folds=noise3(vec3(az*4.6,t));
   float curl=noise3(vec3(az*17.+folds*1.9+.16*sin(time*.46),t*.92));
   float filament=noise3(vec3(az*67.+curl*2.5,t*1.52));
   color=vec4(folds,curl,filament,noise3(vec3(az*227.+filament*2.,t)));return;
  }
  if(mode==5){
   vec2 st=gl_FragCoord.xy/resolution;
   vec4 panel=texture(visor,vec2(st.x,1.-st.y));
   color=vec4(panel.rgb,panel.a*fade);return;
  }
  if(mode==10){color=vec4(photograph(moonRock())*fade,1.);return;}
  if(mode==11){
   float r=abs(detail.x);
   float hot=exp(-sq(r/.207)),halo=exp(-sq(r/.58));
   float body=smoothstep(0.,.27,detail.y)*(1.-smoothstep(.88,1.,detail.y));
   vec3 light=vec3(1.,.113,.021)*halo+vec3(1.,.91,.53)*hot;
   color=vec4(light,body*fade*(.92+.08*impact));return;
  }
  if(mode==12){
   vec2 q=gl_PointCoord*2.-1.;
   float r=length(q),t=detail.x;
   if(r>=1.)discard;
   float angle=atan(q.y,q.x);
   float spur=pow(.5+.5*sin(13.*angle+1.8*sin(5.*angle)+detail.z),17.);
   float arc=exp(-sq((r-.14-.64*t)/.052));
   float core=exp(-sq(r/.36)-t*3.);
   vec3 c=detail.y<1.5?vec3(.18,.88,1.):vec3(1.,.46,.124);
   float radiance=core+.74*arc+spur*smoothstep(.09,.37,r)*(1.-r);
   color=vec4(c+core,fade*radiance*(1.-t));return;
  }
  if(mode!=0){color=solid();return;}
  vec2 uv=(2.*gl_FragCoord.xy-resolution)/resolution.y;
  if(study>0&&study!=12&&study!=13){
   color=vec4(photograph(observe(uv))*fade,1.);return;
  }
  float zoom=lens*(1.+warp*.37*dot(uv,uv));
  vec3 d=normalize(forward+zoom*(right*uv.x+up*uv.y));
  float px=2.*zoom/resolution.y;
  vec3 ray=normalize(d*shape),origin=eye*shape;
  float along=-dot(origin,ray);
  float h=1.-dot(origin,origin)+along*along;
  float depth=1e4;
  vec3 col;
  if(h>0.&&along>0.){
   depth=(along-sqrt(h))/length(d*shape);
   col=saturn(eye+d*depth,d,px*depth);
   float edge=2.*px*along;
   if(h<edge)col=mix(sky(d,px),col,smoothstep(0.,edge,h));
   col+=vec3(.89,.50,.235)*exp(-h*9.-length(d-sun)*21.);
  }else{
   col=sky(d,px);
   if(along>0.){
    float rim=dot(normalize(origin-ray*along),sun);
    col+=mix(vec3(.07,.18,.4),vec3(1.,.64,.28),smoothstep(-.15,.25,rim))*
        (.14*exp(h*22.)+.35*exp(h*170.))*(.72+.08*bands.x);
   }
  }
  for(int i=0;i<9;i++){
   vec3 m=moons[i].xyz-eye;
   float dist=dot(m,d),radius=moons[i].w;
   if(dist<=0.||dist-radius>=depth)continue;
   // Closest point formulation is also stable for subpixel moons.
   vec3 offset=d*dist-m;
   float delta=length(offset)/radius;
   if(i==1&&delta>1.&&delta<1.94&&offset.y<0.){
    float plume=exp(-7.*(delta-1.)-9.*abs(offset.x/radius));
    col+=vec3(.33,.52,.72)*plume*(.4+noise3(offset*4800.));
   }
   if(i==0&&delta>1.)col+=vec3(.12,.28,.49)*exp(-55.*(delta-1.));
   if(delta>1.3)continue;
   float relief=1.;
   if(i>=6){
    vec3 l=offset/radius;
    relief=.958+.09*noise3(l*3.4+float(i));
    if(i==6)relief+=.17*exp(-abs(l.y)*13.);
    if(i==7)relief-=.21*abs(l.y);
    if(i==8)relief-=.28*abs(l.y);
   }
   if(delta<relief){
    float near=radius*sqrt(max(0.,sq(relief)-sq(delta)));
    depth=dist-near;
    vec3 n=normalize(offset-d*near);
    col=mix(col,lunarSurface(i,n,d),sat((relief-delta)*radius/(px*dist)+.42));
   }
  }
  if(auroraMode>0&&weather>.001&&h>-.113&&along>0.)col+=auroralLight(origin,ray,along,h,depth*length(d*shape),px);
  if(d.y*eye.y<0.){
   float dist=-eye.y/d.y;
   vec3 p=eye+d*dist;
   // Vertical excursions only in the wake near the Keeler gap.
   if(focusMoon==7&&dist<.01){
    vec2 q=(p.xz-moons[7].xz)*60268.;
    float phase=dot(q,normalize(vec2(p.z,-p.x)));
    float height=.52*sin(.22*phase)*exp(-.007*abs(phase));
    dist+=(height/60268.)/d.y;
    p=eye+d*dist;
   }
   float r=length(p.xz);
   // Forward scattering from the tenuous G and E rings becomes visible
   // in eclipse. The Janus/Epimetheus ring lies inside the G ring.
   // Radial limits from pds-rings.seti.org/saturn/saturn_rings_table.html.
   if(dist>0.&&dist<depth&&r>2.46&&r<8.&&dot(d,sun)>.68){
    float km=r*60268.;
    float phase=pow(sat(dot(d,sun)),24.);
    float E=smoothstep(180000.,228000.,km)*exp(-max(0.,km-238000.)/61700.)*(1.-smoothstep(435000.,480000.,km));
    float G=smoothstep(166000.,166950.,km)*(1.-smoothstep(167600.,173200.,km));
    float faint=streak(km-151500.,1420.);
    col+=vec3(.61,.789,.986)*phase*sunlight(p)*(.067*E+.057*G+.014*faint);
   }
   if(dist>0.&&dist<depth&&r<2.5&&r>1.&&
      !(localMix>.999&&dist*60268000.<84.)){
    float footprint=px*dist*max(1.,abs(dot(p.xz,d.xz)/(r*d.y)));
    float meters=dist*60268000.;
    vec4 ring=meters<=80000.&&focusMoon<0?vec4(0.):ringLight(p,footprint,d);
    // Filter physical scales independently. Fade the analytic sheet as
    // particles fill the pixel, including rays almost parallel to the plane.
    float resolved=(1.-smoothstep(84.,425.,meters))*(1.-smoothstep(120.,360.,abs(eyeM.y)));
    float localColumn=focusMoon>=0?0.:1.-smoothstep(80000.,1780000.,meters);
    if(localColumn>0.){
     // Work in local metres before adding a planetary radius. Preserve
     // the same curved radial band while the eye crosses six decades.
     vec2 place=eyeM.xz+d.xz*meters;
     place.y+=sq(place.x)/max(1.,2.*eye.z*60268000.);
     float shear=sheetShear();
     place.x+=shear*dot(place,wing.xz)*smoothstep(15.,42.,abs(dot(place,wing.xz)));
     float pitch=max(.24,meters*px/sqrt(max(.025,abs(d.y))));
     vec2 sampleIce=opticalPatch(place,pitch);
     float mass=sampleIce.x,textureIce=sampleIce.y;
     float grain=.13*noise3(vec3(place*vec2(.000007,.00036),15.))-.065;
     float brightness=.41+.52*mass+.55*textureIce+grain;
     vec3 dust=mix(vec3(.43,.436,.46),vec3(.665,.639,.576),smoothstep(3.6,12.3,log2(1.+abs(eyeM.y))));
     vec3 layer=dust*max(.15,brightness)*mix(.48,1.,smoothstep(-10.,10.,eyeM.y))*(.18+.82*sunlight(eye));
     float depthIce=max(.025,1.21*mass+.24*textureIce);
     float tau=mix(-log(max(.0001,1.-ring.a)),depthIce/max(.06,abs(d.y)),localColumn);
     ring.rgb=mix(ring.rgb,layer,localColumn);
     // Transfer coverage to the explicit ice population in optical depth.
     ring.a=1.-exp(-tau*(1.-resolved));
    }
    float grazing=1.-smoothstep(0.,.048,abs(d.y));
    float aerial=1.-smoothstep(4.6,10.6,log2(1.+abs(eyeM.y)));
    ring.rgb=mix(ring.rgb,dustLight(d),localMix*grazing*aerial);
    ring.a*=1.-localMix*grazing*aerial;
    ring.a*=mix(1.,smoothstep(0.,max(.0032,1.53*px),abs(d.y)),localMix);
    col=mix(col,ring.rgb,ring.a);
   }
  }
  if(localMix>0.){
   // Grazing sightlines traverse many wakes. Sample them in the same local
   // frame as the boulders so that mist stays in place during a pan.
   float farEnd=(abs(eyeM.y)+32.)/max(.0001,abs(d.y));
   float longPath=haze(eyeM,eyeM+d*farEnd);
   float closeAir=1.-smoothstep(4.2,11.6,log2(1.+abs(eyeM.y)));
   longPath*=.055+.945*closeAir;
   float amount=1.-exp(-longPath);
   vec3 scattered=dustLight(d);
   if(iceFog>0.&&abs(eyeM.y)<2600.&&eyeM.y*d.y<0.){
    float columnDistance=abs(eyeM.y)/max(.016,abs(d.y));
    vec2 footprint=eyeM.xz+d.xz*columnDistance;
    float cloud=bellLayer(footprint,columnDistance);
    float veil=iceFog*smoothstep(6.,81.,abs(eyeM.y))*(1.-smoothstep(340.,2600.,abs(eyeM.y)));
    float extinction=veil*cloud*(.38+.58*exp(-abs(d.y)*4.5));
    amount+=(1.-amount)*(1.-exp(-extinction));
    scattered*=.86+.26*cloud;
   }
   if(iceFog>0.&&abs(d.y)<.42&&abs(eyeM.y)<420.){
    float dist=clamp(abs(eyeM.y)/max(.03,abs(d.y)),115.,580.);
    vec3 anchor=eyeM+d*dist;
    float bank=noise3(anchor*vec3(.019,.14,.034)+6.);
    float filament=noise3((eyeM+d*dist*2.47)*vec3(.021,.26,.045));
    float billow=noise3((eyeM+d*dist*4.6)*vec3(.004,.064,.013));
    float path=exp(-abs(anchor.y)*.048)+.64*exp(-abs(d.y)*27.);
    // Parallax between the distant curtain and the nearer drifting ice.
    vec3 nearDust=eyeM+d*39.-bow*(.32*time);
    float streamer=noise3(nearDust*vec3(.053,.28,.082)+.71*billow);
    float smog=(path*(.27+.74*bank+.54*filament)+.53*streamer*exp(-abs(nearDust.y)*.12))*iceFog;
    smog*=1.-smoothstep(.048,.36,abs(d.y));
    smog*=1.-smoothstep(75.,320.,abs(eyeM.y));
    amount+=(1.-amount)*(1.-exp(-smog));
    scattered*=1.+min(1.,smog)*(.43*(bank-.5)+.36*(filament-.5)+.57*(billow-.5)+.52*(streamer-.5));
    scattered+=vec3(.35,.274,.173)*smog*.14*(.31+.69*sunlight(eye));
   }
   float height=abs(eyeM.y);
   if(height>12.&&abs(d.y)<.05){
    float layer=smoothstep(12.,49.,height);
    float width=max(1.71*px,.0067);
    float slope=-sign(eyeM.y)*d.y;
    float edge=smoothstep(-width,width,slope);
    float penumbra=1.-smoothstep(.0,2.86*width,abs(slope));
    float veil=.34*sat(iceFog)*exp(-sq((slope+.31*width)/width));
    amount=mix(amount,edge+(1.-edge)*veil,layer*penumbra);
   }
   col=mix(col,scattered,amount*localMix);
   if(craft>0.&&burn>.005&&dot(d,frame[2])>0.){
    for(int i=-1;i<=1;i+=2){
     vec3 offset=shipM-eyeM+frame*(vec3(float(i)*.88,0.,-1.53)*modelSize());
     float dist=length(cross(d,offset));
     col+=vec3(.21,.46,.79)*craft*(burn+.16*interceptor)*exp(-dist*4.1/craftScale)*step(0.,dot(d,offset));
    }
   }
  }
  col*=1.-.19*dot(uv,uv)/(1.+dot(uv,uv));
  color=vec4((rawISS>0?photograph(finish(col)):finish(col))*fade,1.);
 }`);
 gl.linkProgram(program);

 // Indexed rock LOD and a four-metre reference hull in model units. +Z is its nose.
 const buffers=[],arrays=[],textures=[],loc={};
 function geometry(vertices,indices){
  const vao=gl.createVertexArray();arrays.push(vao);gl.bindVertexArray(vao);
  function upload(target,data){
   const b=gl.createBuffer();buffers.push(b);gl.bindBuffer(target,b);
   gl.bufferData(target,data,gl.STATIC_DRAW);
  }
  upload(gl.ARRAY_BUFFER,new Float32Array(vertices));
  for(let i=0;i<3;i++){
   gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,36,12*i);
  }
  upload(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices));gl.bindVertexArray(null);
  return {vao,count:indices.length,points:vertices.length/9};
 }
 function boulder(steps){
  const t=(1+sqrt(5))/2;
  const pts=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],
   [0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(unit);
  const indices=[],edges=new Map();
  function midpoint(a,b){
   const key=min(a,b)*65536+max(a,b);
   if(!edges.has(key))edges.set(key,pts.push(unit(add(pts[a],pts[b])))-1);
   return edges.get(key);
  }
  function split(a,b,c,remaining){
   if(!remaining){indices.push(a,b,c);return;}
   const x=midpoint(a,b),y=midpoint(b,c),z=midpoint(c,a);
   split(a,x,z,remaining-1);split(b,y,x,remaining-1);
   split(c,z,y,remaining-1);split(x,y,z,remaining-1);
  }
  for(const [a,b,c] of [[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],
    [5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],
    [3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]]){
   split(a,b,c,steps);
  }
  return geometry(pts.flatMap(p=>[...p,...p,0,0,0]),indices);
 }
 function explorer(model){
  const vertices=[],indices=[];
  const hull=[.87,.865,.776],metal=[.275,.31,.38],black=[.055,.08,.12],gold=[.96,.48,.088];
  const teal=[-.42,1.18,1.55],red=[-1.4,.17,.039];
  function quad(a,b,c,d,col){
   const N=unit(cross(add(b,a,-1),add(c,a,-1))),i=vertices.length/9;
   for(const v of [a,b,c,d])vertices.push(...v,...N,...col);
   indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  const carbon=[.119,.147,.186],silver=[.59,.63,.66],liner=[.026,.035,.047];
  const engine=[-3,0,0],ceramic=[.78,.77,.715],copper=[.83,.397,.116];
  // Successive rings can turn back into the bore of a nozzle or dish.
  function lathe(center,dir,profile,steps=20){
   const u=unit(cross(abs(dir[1])>.93?glide:axis,dir)),v=cross(dir,u);
   const ring=(a,[z,r])=>add(add(add(center,dir,z),u,r*cos(a)),v,r*sin(a));
   for(let i=1;i<profile.length;i++)for(let j=0;j<steps;j++){
    const a=tau*j/steps,b=tau*(j+1)/steps,A=profile[i-1],B=profile[i];
    if(A[1]===0)quad(ring(b,B),ring(a,B),ring(a,A),ring(a,A),B[2]);
    else quad(ring(a,A),ring(b,A),ring(b,B),ring(a,B),B[2]);
   }
  }
  function strut(a,b,r,c){
   const v=add(b,a,-1);
   lathe(a,unit(v),[[0,r],[hypot(...v),r,c]],6);
  }
  function box(x,y,z,w,h,l,col,roll=0){
   const pts=Array.from({length:8},(_,i)=>{
    const a=i&1?w:-w,b=i&2?h:-h;
    return [x+a*cos(roll)-b*sin(roll),y+a*sin(roll)+b*cos(roll),z+(i&4?l:-l)];
   });
   for(const f of [[0,2,3,1],[4,5,7,6],[1,3,7,5],[0,4,6,2],[2,6,7,3],[0,1,5,4]])
    quad(...f.map(i=>pts[i]),col);
  }
  const aft=[0,0,-1];
  if(model===2){
   // A closed, swept interceptor. Raised cockpit, independent wing
   // spars and recessed attitude nozzles on the outboard armour.
   const glass=[.055,.245,.32],orange=[1.,.319,.052],saffron=[1.,.675,.165];
   const graphite=[.194,.235,.278],oxide=[.71,.105,.052];
   function shell(rows,x,y,coat){
    const rim=([z,w,h,l])=>[[-.71,1],[.71,1],[1,.34],[1,-.63],[.78,-1],[-.78,-1],[-1,-.63],[-1,.34]]
     .map(([a,b])=>[x+w*a,y+h*b+l,z]);
    let a=rim(rows[0]);
    for(let j=1;j<7;j++)quad(a[0],a[j],a[j+1],a[j+1],metal);
    for(let i=1;i<rows.length;i++){
     const b=rim(rows[i]);
     for(let j=0;j<8;j++)quad(a[j],b[j],b[(j+1)%8],a[(j+1)%8],coat[i-1]||metal);
     a=b;
    }
    for(let j=1;j<7;j++)quad(a[0],a[j+1],a[j],a[j],carbon);
   }
   shell([[-1.41,.82,.37,0],[-1.17,1.06,.50,0],[-.9,1.12,.51,0],[.21,.94,.45,0],
    [1.19,.57,.29,-.03],[1.9,.31,.23,-.08],[2.19,.16,.108,-.09]],0,0,[metal,orange,carbon,ceramic,hull,metal]);
   shell([[-.64,.42,.04,.43],[-.37,.415,.24,.51],[.17,.37,.26,.51],[1.13,.22,.066,.33]],0,0,[ceramic,glass,glass]);
   shell([[-1.5,.16,.052,.41],[-1.22,.33,.124,.49],[-.53,.28,.14,.518],[-.31,.17,.126,.539]],0,0,[graphite,hull,orange]);
   for(const sign of [-1,1]){
    const x=sign*.88;
    shell([[-1.24,.41,.27,0],[-.94,.461,.35,0],[-.84,.452,.35,0],[.48,.33,.235,0],[.79,.25,.19,0]],x,0,[metal,orange,hull,carbon]);
    // Loft the dihedral wing between closed, bevelled cross-sections.
    // All panel seams share endpoints, including the tips seen in a roll.
    const spars=[[.81,.012,.81,-1.01,.189],[1.10,.015,.45,-1.11,.131],
     [1.43,-.115,.082,-1.37,.086],[1.695,-.16,-.27,-1.47,.069],
     [1.81,-.121,-.43,-1.495,.06],[2.04,.082,-.83,-1.55,.035]];
    function rib([u,y,nose,tail,h]){
     return [[nose,0],[nose-.19,h],[tail+.17,h],[tail,0],[tail+.17,-h],[nose-.19,-h]]
      .map(([z,dy])=>[u*sign,y+dy,z]);
    }
    const slices=spars.map(rib);
    for(let j=1;j<slices.length;j++){
     const a=slices[j-1],b=slices[j];
     const top=[null,metal,hull,ceramic,orange,graphite][j];
     for(let k=0;k<6;k++){
      const v=(k+1)%6;
      const points=[a[k],b[k],b[v],a[v]];
      const coat=k===1?top:k===0?silver:k===2?(j===4?saffron:metal):k===4?graphite:carbon;
      quad(...(sign<0?points.reverse():points),coat);
     }
    }
    const end=slices.at(-1);
    for(let j=1;j<5;j++)quad(end[0],end[j],end[j+1],end[j+1],metal);
    const tip=sign*1.923;
    shell([[-1.63,.045,.054,0],[-1.45,.097,.096,0],[-1.26,.096,.103,0],
      [-.48,.067,.065,0],[-.32,.035,.032,0]],tip,.005,[carbon,orange,ceramic,graphite]);
    lathe([tip,.005,-1.55],aft,[[0,.064],[.11,.057,silver],[.118,.042,black],[.124,0,teal]],12);
    box(tip,.097,-1.33,.036,.015,.064,sign>0?teal:red);
    const fin=[[x,.24,-.19],[x,.24,-1.19],[sign*1.34,.87,-1.62],[sign*1.31,.87,-1.24]];
    const outer=fin.map(p=>add(p,[sign*.086,0,0]));
    quad(...fin,ceramic);quad(...outer.slice().reverse(),oxide);
    for(let j=0;j<4;j++)quad(fin[j],outer[j],outer[(j+1)%4],fin[(j+1)%4],j===2?saffron:metal);
    strut(fin[0],fin[3],.037,orange);
    strut(fin[1],fin[2],.032,saffron);
    box(sign*1.374,.87,-1.53,.047,.022,.077,red);
    strut([sign*.64,.392,-1.08],[sign*.50,.38,.43],.047,orange);
    for(let j=0;j<3;j++)box(sign*1.29,.019,-.78+j*.138,.077,.021,.036,graphite,-sign*.35);
    lathe([x,0,0],aft,[[1.18,.31],[1.38,.333,metal],[1.47,.271,black],[1.62,.315,silver],[1.63,.265,carbon],
     [1.57,.235,copper],[1.45,.22,liner],[1.44,.19,metal],[1.46,0,engine]],24);
    for(let j=0;j<6;j++){
     box(sign*.445,.455-j*.008,-.99+.159*j,.089,.025,.047,metal);
     box(sign*.38,-.16+j*.062,-1.433,.17,.017,.04,j===3?orange:metal);
    }
    for(const z of [-.96,.32]){
     box(sign*1.165,.236,z,.088,.052,.088,carbon);
     box(sign*1.165,.294,z,.047,.008,.056,[-4,sign,z]);
    }
    box(sign*.209,.182,-1.43,.164,.027,.018,red);
    box(sign*.488,.20,-1.43,.062,.042,.028,saffron);
    box(sign*.88,-.28,-1.065,.13,.055,.22,oxide);
    strut([sign*.31,.568,.13],[sign*.207,.401,1.13],.014,metal);
   }
   lathe([0,-.068,2.17],[0,0,1],[[0,.092],[.046,.091,silver],[.048,.067,carbon],[.049,0,glass]],16);
   box(0,.06,-1.437,.148,.215,.04,black);
   for(let i=-2;i<=2;i++)box(0,.06+i*.065,-1.486,.13,.012,.011,silver);
   return geometry(vertices,indices);
  }
  if(model===3){
   // Cassini-inspired orbiter, including the offset optical bench and three RTGs.
   const y=[0,1,0];
   lathe(zero,y,[[-2.91,0],[-2.91,.47,liner],[-2.29,.29,metal],[-2.18,.88,gold],[-1.7,1.,carbon],
    [-1.52,1.12,silver],[.04,1.12,gold],[.09,1.15,black],[.94,1.06,copper],[1.15,.74,metal],[1.56,.38,gold]],12);
   lathe(zero,y,[[1.45,0],[1.47,.59,metal],[1.64,1.32,ceramic],[1.997,2.,hull],[2.065,2.,silver],
    [2.085,1.96,black],[1.84,1.58,hull],[1.695,1.12,hull],[1.59,.68,hull],[1.57,0,hull]],56);
   for(let j=0;j<12;j++){
    const a=j*tau/12;
    strut([.31*cos(a),1.34,.31*sin(a)],[1.965*cos(a),1.99,1.965*sin(a)],.016,metal);
    if(j%3===0)strut([1.72*cos(a),2.,1.72*sin(a)],[0,2.96,0],.018,carbon);
    if(j%4===0){
     const dir=[cos(a),0,sin(a)];
     lathe([0,-1.69,0],dir,[[.71,.157],[1.31,.161,copper],[1.39,.28,black],[2.16,.28,carbon],[2.18,0,metal]],12);
     for(let k=0;k<8;k++)lathe([0,-1.69,0],dir,[[1.39+k*.092,.327],[1.419+k*.092,.327,metal]],12);
     strut([dir[0],-.9,dir[2]],mul(dir,6.2).map((v,i)=>i===1?-4.1:v),.014,silver);
    }
   }
   lathe(zero,y,[[2.8,.109],[3.06,.148,black],[3.08,0,silver]]);
   box(-1.19,.11,-.21,.46,.55,.53,gold);
   for(let i=0;i<3;i++)lathe([-1.28,.39-i*.29,-.57],aft,[[0,.112],[.61,.123,metal],[.64,0,liner]]);
   strut([.7,.49,0],[6.92,.85,0],.031,silver);
   for(let j=1;j<7;j++)box(j,.45+j*.055,0,.048,.057,.058,gold);
   box(6.94,.85,0,.137,.092,.095,metal);
   return geometry(vertices,indices);
  }
  // Chamfered service module, insulated equipment bays and shuttered optics.
  lathe(zero,aft,[[-1.98,0],[-1.98,.18,liner],[-1.94,.24,silver],[-1.49,.28,metal],
   [-1.22,.51,hull],[-1.08,.56,carbon],[-.72,.56,gold],[-.68,.63,silver],
   [.94,.63,metal],[1.04,.54,ceramic],[1.04,0,carbon]],8);
  for(let i=0;i<8;i++){
   const a=tau*(i+.5)/8;
   for(let j=0;j<3;j++){
    box(.596*cos(a),.596*sin(a),-.726+.539*j,.027,.216,.251,(i+j)%5===0?gold:j===1?ceramic:hull,a);
    box(.626*cos(a),.626*sin(a),-.845+.539*j,.009,.1,.028,carbon,a);
   }
  }
  lathe([0,0,-1.041],aft,[[0,.42],[.08,.42,silver],[.08,.336,black],[.12,.316,copper],
   [.121,.27,metal],[.087,.266,liner],[.088,0,black]],24);
  for(let j=-3;j<=3;j++)box(0,j*.059,-1.152,.248-.01*j*j,.012,.026,metal);
  for(const sign of [-1,1]){
   const x=.88*sign;
   for(const y of [-.27,.27])for(const z of [-.91,.52]){
    strut([sign*.33,y,z],[x,0,z+.16],.055,silver);
   }
   lathe([x,0,0],aft,[[-.96,0],[-.96,.107,carbon],[-.62,.256,ceramic],
    [-.46,.26,gold],[.09,.26,hull],[.12,.27,metal],[.6,.27,ceramic],
    [.66,.269,copper],[.81,.216,black],[.88,.19,silver],[1.03,.15,metal],
    [1.23,.257,carbon],[1.48,.302,metal],[1.515,.304,silver],
    [1.515,.268,carbon],[1.44,.257,liner],[1.21,.157,black],[1.18,.121,metal],
    [1.18,0,engine]],28);
   for(let j=0;j<5;j++){
    const z=1.2+j*.052,r=.26+j*.009;
    lathe([x,0,0],aft,[[z,r],[z+.019,r,silver]],24);
   }
   // Canted split radiator blades, thermal straps and titanium spars.
   const a=.37*sign;
   for(const z of [-.69,.49]){
    strut([x,.07,z],[2.19*sign,.60,z],.044,metal);
    strut([x,-.14,z],[1.63*sign,.36,z],.027,silver);
   }
   for(let j=0;j<2;j++){
    const X=(1.43+.516*j)*sign,Y=.32+j*.2;
    box(X,Y,.08,.257,.042,.83,silver,a);
    box(X,Y,.08,.238,.045,.8,black,a);
    for(let k=0;k<9;k++)box(X,Y,.08+.171*(k-4),.228,.049,.074,carbon,a);
    box(X,Y,-.754,.25,.046,.024,j===0?gold:ceramic,a);
   }
   box(sign*2.222,.624,-.688,.032,.054,.124,metal,a);
   box(sign*2.222,.624,-.818,.027,.039,.018,sign<0?red:teal,a);
   strut([sign*.37,-.32,.18],[sign*.63,-.87,.24],.026,metal);
   box(sign*.624,-.87,.24,.139,.091,.238,gold);
   box(sign*.624,-.87,-.011,.114,.074,.016,black);
  }
  // Off-axis high gain antenna with a tripod-mounted feed.
  const hub=[-.24,.86,.42],dish=unit([-.5,.75,-.52]);
  strut([0,.46,.38],hub,.08,carbon);
  lathe(hub,dish,[[-.1,0],[-.072,.155,gold],[.038,.41,metal],[.124,.535,silver],
    [.139,.536,hull],[.137,.512,black],[.063,.383,ceramic],[.006,.192,hull],[0,0,hull]],36);
  const u=unit(cross(axis,dish)),v=cross(dish,u),feed=add(hub,dish,.418);
  for(let j=0;j<3;j++)strut(add(add(add(hub,dish,.122),u,.49*cos(tau*j/3)),v,.49*sin(tau*j/3)),feed,.011,carbon);
  lathe(feed,dish,[[-.046,0],[-.046,.048,black],[.036,.037,copper],[.039,0,metal]],10);
  strut([.32,.39,-.62],[.52,1.27,-.62],.019,silver);
  box(.52,1.27,-.62,.022,.027,.024,red);
  return geometry(vertices,indices);
 }
 // Thomas, Joseph & Ansty, NASA PDS saturn_satellite_shape_models v1.0.
 // https://3d-asteroids.space/moons/S17-Pandora and assets/saturn/README.md.
 // Reconstruct area-weighted normals in object space once, on first use.
 let modelFile=null,requested=false,disposed=false;
 const measured=[],nominal=[0,3.8,41,43,139];
 function shapeData(){
  if(requested)return;
  requested=true;
  fetch('/assets/saturn/iss-shapes.bin').then(r=>{
   if(!r.ok)throw Error('ISS '+r.status);
   return r.arrayBuffer()
  }).then(buf=>{
   if(disposed)return;
   const header=new DataView(buf);
   if(header.getUint32(0)!==0x49535331)throw Error('ISS1');
   let ptr=4;
   const parts=[null];
   for(let body=1;body<=4;body++){
    const n=header.getUint32(ptr,true),count=header.getUint32(ptr+4,true);
    const scale=header.getFloat32(ptr+8,true);
    ptr+=12;
    const vertices=new Int16Array(buf,ptr,3*n);ptr+=6*n;
    const faces=new Uint16Array(buf,ptr,count);ptr=(ptr+2*count+3)&~3;
    parts.push({vertices,faces,n,scale});
   }
   modelFile=parts;
  }).catch(()=>{if(!disposed)s.saturnShapeFallback=true});
 }
 // Each encounter has a stationary Sun in moon-fixed coordinates. Rasterize
 // depth once on the measured triangular surface in the solar frame. Store the
 // fraction visible to the Sun at each vertex, independently of the camera.
 function shadowMap(data,faces,light){
  const side=512,buf=new Float32Array(side*side).fill(-8);
  const east=unit(cross(axis,light)),north=cross(light,east);
  function project(i,v){
   return data[i]*v[0]+data[i+1]*v[1]+data[i+2]*v[2];
  }
  for(let i=0;i<data.length;i+=9){
   data[i+6]=256+145*project(i,east);
   data[i+7]=256+145*project(i,north);
   data[i+8]=project(i,light);
  }
  for(let k=0;k<faces.length;k+=3){
   const a=9*faces[k]+6,b=9*faces[k+1]+6,c=9*faces[k+2]+6;
   const u=data[a],v=data[a+1],w=data[a+2];
   const x=data[b]-u,y=data[b+1]-v,dx=data[c]-u,dy=data[c+1]-v,det=x*dy-y*dx;
   if(abs(det)<.00001)continue;
   const i0=Math.ceil(u+min(0,x,dx)),i1=Math.floor(u+max(0,x,dx));
   const j0=Math.ceil(v+min(0,y,dy)),j1=Math.floor(v+max(0,y,dy));
   for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
    const s=((i-u)*dy-(j-v)*dx)/det,t=((j-v)*x-(i-u)*y)/det;
    if(s<0||t<0||s+t>1)continue;
    const index=i+j*side;
    buf[index]=max(buf[index],w+s*(data[b+2]-w)+t*(data[c+2]-w));
   }
  }
  for(let k=0;k<data.length;k+=9){
   const ix=Math.round(data[k+6]),iy=Math.round(data[k+7]);
   let lit=0;
   for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)
    lit+=smooth(.012,.041,buf[(iy+j)*side+ix+i]-data[k+8]);
   data[k+6]=1-lit/9;data[k+7]=data[k+8]=0;
  }
 }
 const keyLights=[null,[.73,.58,.64],[-.82,-.29,.56],[.73,.58,.64],[.47,-.86,.52]].map(v=>v&&unit(v));
 function bodyMesh(id){
  if(!modelFile)return rock[4];
  if(measured[id])return measured[id];
  const {n,vertices:q,faces,scale}=modelFile[id];
  const data=new Float32Array(n*9);
  for(let i=0;i<n;i++)for(let j=0;j<3;j++)data[i*9+j]=q[3*i+j]*scale/nominal[id];
  for(let i=0;i<faces.length;i+=3){
   const a=9*faces[i],b=9*faces[i+1],c=9*faces[i+2];
   const x=data[b]-data[a],y=data[b+1]-data[a+1],z=data[b+2]-data[a+2];
   const u=data[c]-data[a],v=data[c+1]-data[a+1],w=data[c+2]-data[a+2];
   const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u;
   const sign=nx*data[a]+ny*data[a+1]+nz*data[a+2]<0?-1:1;
   for(let k=i;k<i+3;k++){
    const j=9*faces[k];data[j+3]+=nx*sign;data[j+4]+=ny*sign;data[j+5]+=nz*sign;
   }
  }
  for(let j=0;j<data.length;j+=9){
   const f=1/(hypot(data[j+3],data[j+4],data[j+5])||1);
   for(let k=j+3;k<=j+5;k++)data[k]*=f;
  }
  shadowMap(data,faces,keyLights[id]);
  return measured[id]=geometry(data,faces);
 }
 function drawBody(cam,framing){
  const [x,y,half,b,id]=framing;
  if(!id)return;
  // View evolves over a flyby. The keyed light is fixed in the body frame.
  const hyp=id===4,close=id===2||hyp,sign=cam.take%2?-1:1;
  const az=(hyp?-.36:id===2?-1.33:1.53)+sign*(cam.f-.5)*(close?1.12:.26);
  const el=(hyp?.18:id===2?.32:.48)+.092*sin(cam.f*PI);
  const roll=(hyp?-.88:id===2?.31:-.12)+.12*cam.f+.34*(cam.take%2);
  const front=[cos(az)*cos(el),sin(az)*cos(el),sin(el)];
  const east=unit(cross([0,0,1],front)),north=cross(front,east);
  const X=add(mul(east,cos(roll)),north,sin(roll)),Y=cross(front,X);
  gl.uniformMatrix3fv(loc.attitude,false,[...X,...Y,...front]);
  gl.uniform4f(loc.disk,x,y,half,nominal[id]);
  gl.uniform3fv(loc.keySun,keyLights[id]);
  const body=bodyMesh(id);
  s.saturnShapeReady=!!modelFile;
  gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.uniform1i(loc.mode,10);gl.bindVertexArray(body.vao);
  gl.drawElements(gl.TRIANGLES,body.count,gl.UNSIGNED_SHORT,0);
  gl.bindVertexArray(null);gl.disable(gl.DEPTH_TEST);
 }
 // Cache the local terrain profile every 4 metres. An acceleration
 // thins upcoming belts. Passing stones retain their size and identity.
 const bandsAlongPath=new Float32Array(64);
 let priorCentre,bandHead,bandKey,bandTime;
 function distribution(info){
  const first=Math.floor(info.distance/4)-18;
  const target=smooth(4.5,17.5,info.rate);
  if(bandKey!==info.key||first<bandHead||first>=bandHead+64){
   bandsAlongPath.fill(target);bandKey=info.key;bandTime=info.clock;
  }else if(first>bandHead){
   const step=first-bandHead;
   bandsAlongPath.copyWithin(0,step);
   bandsAlongPath.fill(target,64-step);
  }
  // Beyond 12 m ahead, permit the next spatial band to adapt smoothly.
  for(let j=22;j<64;j++){
   const a=j>=39?1:1-exp(-smooth(21,39,j)*max(0,info.clock-bandTime)*8.);
   bandsAlongPath[j]=mix(bandsAlongPath[j],target,a);
  }
  bandHead=first;bandTime=info.clock;
  return bandsAlongPath;
 }
 let rock,probeMesh,polarBuffer,priorKey,stormLevel=0,emission=0,waitStorm=0,vertexFade=0;
 const panel=document.createElement('canvas'),ctx=panel.getContext('2d');
 function texture(unit,w,h,data){
  const T=gl.TEXTURE_2D,tex=gl.createTexture();
  textures.push(tex);gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(T,tex);
  gl.texParameteri(T,gl.TEXTURE_MIN_FILTER,unit===1?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
  gl.texParameteri(T,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  if(unit>0){
   gl.texParameteri(T,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
   gl.texParameteri(T,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  }
  gl.texImage2D(T,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,data);
  if(unit===1)gl.generateMipmap(T);
 }
 s.dispose=()=>{
  disposed=true;
  if(polarBuffer)gl.deleteFramebuffer(polarBuffer);
  arrays.forEach(v=>gl.deleteVertexArray(v));buffers.forEach(b=>gl.deleteBuffer(b));
  textures.forEach(t=>gl.deleteTexture(t));gl.deleteProgram(program);
  gl.getExtension('WEBGL_lose_context')?.loseContext();
 };
 function init(seed){
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))
   throw Error(gl.getAttachedShaders(program).map(sh=>gl.getShaderInfoLog(sh)).join('\n')||gl.getProgramInfoLog(program));
  gl.useProgram(program);
  for(let i=0;i<gl.getProgramParameter(program,gl.ACTIVE_UNIFORMS);i++){
   const name=gl.getActiveUniform(program,i).name.replace(/\[0\]$/,'');
   loc[name]=gl.getUniformLocation(program,name);
  }
  let state=seed||1337;
  const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  const field=new Uint8Array(256*256*4);
  for(let i=0;i<field.length;i++)field[i]=rand()*256;
  for(let i=0;i<65536;i++)field[i*4+1]=field[4*(((i+37)&255)+(((i>>8)+17)&255)*256)];
  texture(0,256,256,field);
  // Radial optical depth/2, brightness and tint. PDS Saturn ring tables.
  const n=min(16384,gl.getParameter(gl.MAX_TEXTURE_SIZE)),data=new Uint8ClampedArray(n*4);
  for(let i=0;i<n;i++){
   const r=1+1.5*(i+.5)/n,km=r*R;
   const stripe=(center,width)=>exp(-(((r-center)/width)**2));
   const fine=.09*sin(521*r)+.089*sin(1021*r)+.21*(rand()-.5);
   const broad=.08*sin(79*r)+.06*cos(188*r)+.062*sin(305*r);
   let density=0,ice=0,warm=0;
   if(km>66900&&km<74491){
    density=.0023;ice=.17;
   }else if(km>=74491&&km<91975){
    density=.087+.038*sin(92*r)+fine*.24;
    ice=.38+broad+fine;warm=.22;
   }else if(km>=91975&&km<117570){
    density=.82+broad+fine;
    ice=.71+broad+fine+.13*sin(r*16.)-.24*stripe(1.62,.023);
    warm=.77+.17*sin(29*r);
   }else if(km>=117570&&km<122050){
    density=.014+.055*stripe(2.006,.006);
    ice=.21+fine;warm=.46;
   }else if(km>=122050&&km<136770){
    density=.375+broad*.61+fine*.62;
    ice=.56+broad*.66+fine+.19*stripe(2.035,.013);
    warm=.47+.23*sin(r*24.);
    if(abs(km-133584)<162){
     density=0;
     for(const dr of [-77,0,76])density+=.056*exp(-sqn((km-133584-dr)/5.5));
    }
    if(abs(km-136504)<21)density=0;
   }else if(abs(km-140224)<310){
    density=.018+.139*exp(-(((km-140224)/58)**2));
    ice=.91+fine;warm=.28;
   }
   data.set([density*255,ice*255,warm*255,255],4*i);
  }
  texture(1,n,1,new Uint8Array(data.buffer));texture(2,1,1,null);
  gl.uniform1i(loc.rings,1);gl.uniform1i(loc.visor,2);gl.uniform1i(loc.field,0);
  gl.uniform1f(loc.profileScale,n/1.5);
  texture(3,4096,1,null);
  gl.uniform1i(loc.curtain,3);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
  polarBuffer=gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER,polarBuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,textures[3],0);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  const lanes=gl.createTexture();textures.push(lanes);
  gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,lanes);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,1024,1,0,gl.RGBA,gl.FLOAT,null);
  gl.uniform1i(loc.corridors,4);
  rock=[1,2,3,4,5].map(boulder);probeMesh=[1,2,3].map(explorer);
 }

 let tracked=-1,acquired=0,lastView=-1,captionLift=0;
 const announced=new Set();
 const titles=['SOL','MERCÚRIO','VÊNUS','TERRA','LUA','MARTE','JÚPITER','URANO','NETUNO'];
 const moonTitles=['TITÃ','ENCÉLADO','MIMAS','TÉTIS','DIONE','REIA','PÃ','DÁFNIS','PROMETEU'];
 function screen(cam,d,w,h){
  const z=dot(d,cam.forward);
  if(z<=0)return null;
  const scale=h/(2*z*cam.lens);
  return [w/2+dot(d,cam.right)*scale,h/2-dot(d,cam.up)*scale];
 }
 function hidden(c,d){
  const {eye}=c;
  const p=[eye[0],eye[1]*R/polar,eye[2]],n=unit([d[0],d[1]*R/polar,d[2]]);
  if(dot(p,n)<0&&hypot(...cross(p,n))<1)return true;
  if(eye[1]*d[1]<0){
   const q=add(eye,d,-eye[1]/d[1]),r=hypot(...q)*R;
   if(r>74491&&r<136770&&!(r>117570&&r<122050))return true;
  }
  return c.moonVectors.some((m,i)=>dot(m,d)>0&&hypot(...cross(m,d))<satellites[i].radius/R);
 }
 function instrument(cam,o,w,h,visible,warp){
  const scale=min(1,1440/w,900/h),pw=Math.round(w*scale),ph=Math.round(h*scale);
  if(panel.width!==pw||panel.height!==ph){panel.width=pw;panel.height=ph;}
  const unitPx=pw<ph?min(pw/538,ph/788):min(pw/980,ph/640),W=pw/unitPx,H=ph/unitPx;
  ctx.setTransform(unitPx,0,0,unitPx,0,0);ctx.clearRect(0,0,W,H);
  const white='#fff1d9',ice='#8ee9ff',amber='#ffbb59',red='#ff5841',green='#77ffbf';
  const pt=!document.documentElement.lang||document.documentElement.lang.startsWith('pt');
  const {info,eye,region,u,f}=cam;
  const label=(str,x,y,size,col,align='center')=>{
   ctx.fillStyle=col;ctx.textAlign=align;ctx.font='600 '+size+'px Space, monospace';
   ctx.shadowColor='#020811';ctx.shadowBlur=3;
   ctx.fillText(str,x,y);ctx.shadowBlur=0;
  };
  function line(points,color,width=1.05){
   ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=width;
   for(let i=0;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);
   ctx.stroke();
  }
  function halo(x,y,w,h){
   ctx.save();ctx.translate(x,y);ctx.scale(w,h);
   const g=ctx.createRadialGradient(0,0,0,0,0,1);
   g.addColorStop(0,'rgba(0,5,13,.87)');g.addColorStop(.59,'rgba(1,8,17,.68)');g.addColorStop(1,'rgba(0,4,10,0)');
   ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }
  if(cam.study){
   // No overlay in observational mode. Optional notes appear after the reveal.
   const mode=o.saturnNotes??1,id=cam.study;
   const first=min(cam.len*.37,id===1?24:id===13?21:id===14?9:6);
   const opacity=mode===2?1:smooth(first,first+1.6,u)*(1-smooth(first+8,first+10,u));
   if(!mode||opacity<=0||o.model===1)return;
   const facts=[
    null,
    ['DÁFNIS','DAPHNIS','O gelo da borda interna ultrapassa Dáfnis.','Ice on the inner edge overtakes Daphnis.','PIA17212  /  KEELER   42 km'],
    ['EQUINÓCIO','EQUINOX','A sombra revela ondas de até 1,5 km de altura.','The shadows reveal waves up to 1.5 km tall.','KEELER  /  2009'],
    ['PANDORA','PANDORA','Pandora orbita logo além do anel F.','Pandora orbits just outside the F ring.','PIA21055  /  ISS NAC   240 m/px'],
    ['PROMETEU','PROMETHEUS','A gravidade de Prometeu abre canais no anel F.','Prometheus carves channels in the F ring.','F RING PATTERNS  /  2009'],
    ['HIPÉRION','HYPERION','Muitas crateras de Hipérion têm o fundo escuro.','Many of Hyperion’s craters have dark floors.','PIA07740  /  2005'],
    ['ENCÉLADO','ENCELADUS','O gelo escapa por fraturas no polo sul.','Ice escapes from fractures near the south pole.','ISS  /  149° – 155°'],
    ['ANEL E','E RING','A luz refletida por Saturno revela a face escura.','Reflected light from Saturn reveals the night side.','PIA08337  /  ISS'],
    ['JANO','JANUS','Estas faixas guardam décadas de órbitas.','The wave records decades of orbital history.','PIA21627  /  2:1   96 233 km'],
    ['ANEL C','C RING','O interior de Saturno faz o anel ondular.','Oscillations inside Saturn send waves into its rings.','W84.64  /  84 644 km   ·   90×'],
    ['BLÉRIOT','BLÉRIOT','A hélice revela uma lua escondida no anel.','The moonlet leaves a trace larger than itself.','A  /  BLÉRIOT'],
    ['ALDEBARÃ','ALDEBARAN','A luz da estrela revela a concentração de gelo.','Starlight reveals concentrations of ice.','ISS  /  2006'],
    ['POLO NORTE','NORTH POLE','O jato mantém seis lados enquanto as nuvens circulam.','Clouds stream around the six sides of the polar jet.','ISS  /  2013  ·  '+(pt?'LAPSO DE TEMPO':'TIME LAPSE')],
    ['TERRA','EARTH','A Terra é um ponto de luz além dos anéis.','Earth is a point of light beyond the rings.','HORIZONS  /  2013-07-19'],
    ['DESPEDIDA','FAREWELL','Saturno vai ocultar Encélado.','Enceladus is about to pass behind Saturn.','ISS NAC  /  2017'],
    ['TRÂNSITO','TRANSIT','Anéis estreitos projetam sombras largas.','Thin rings cast wide shadows.','ISS  /  SATURN'],
    ['EQUINÓCIO','EQUINOX','Uma perturbação em 1983 pode ter deixado estas ondas.','A disturbance in 1983 may have left these ripples.','PIA11664  /  2009'],
    ['ENCKE','ENCKE','Três anéis finos ocupam esta divisão.','Three ringlets thread the Encke gap.','ISS  /  2013'],
    ['ANEL B','B RING','O contraste das marcas radiais depende da luz.','The contrast of spokes depends on the viewing angle.','ISS  /  SPOKES'],
    ['TRANSMISSÃO','TRANSMISSION','Por baixo, as faixas mais opacas ficam escuras.','From the unlit side, dense bands look dark.','ISS  /  2005']
   ];
   // Keep the lower third clear of the player while its controls are up.
   const ui=document.body?.classList.contains('chrome-idle')||!document.getElementById('visual-screen')?0:1;
   captionLift+=(ui-captionLift)*.136;
   const entry=facts[id],x=W*.052,y=H*.899-captionLift*min(146,H*.23);
   ctx.save();ctx.globalAlpha=opacity;
   const grad=ctx.createLinearGradient(0,y-69,0,H);
   grad.addColorStop(0,'rgba(0,0,0,0)');grad.addColorStop(1,'rgba(0,2,7,.60)');
   ctx.fillStyle=grad;ctx.fillRect(0,y-69,W,H-y+69);
   const title=entry[pt?0:1];
   label(title,x,y-21,10.8,'#e5c49a','left');
   ctx.fillStyle='#fffaf4';ctx.textAlign='left';ctx.shadowColor='#030609';ctx.shadowBlur=4;
   ctx.font='400 16px -apple-system, BlinkMacSystemFont, sans-serif';
   ctx.fillText(entry[pt?2:3],x,y+2,W*.77);
   if(mode===2){
    const miles=o.units===2||(!o.units&&/^en-US/i.test(document.documentElement.lang||navigator.language));
    const data=(miles?entry[4].replace('42 km','26 mi').replace('96 233 km','59 796 mi').replace('84 644 km','52 595 mi').replace('240 m/px','787 ft/px'):entry[4])+(o.saturnRaw===1?'  ·  RAW':'');
    label(data+'  /  '+(pt?'INTERPRETAÇÃO':'INTERPRETATION'),x,y+25,10.7,'#ccced1','left');
    if(id===11){
     const curve=[];
     for(let k=0;k<=160;k++)curve.push(W*.76+k,y-37*exp(-starTau((k/160-.5)*114.36)/.326));
     line(curve,'#9bbac8',1.4);
     const offset=W*.76+160*f;
     line([offset,y+2,offset,y-42],'#ffdfae');
    }
   }
   ctx.restore();
   if(id===13&&u>21&&u<32){
    const d=screen(cam,cam.planets[3].d,W,H);
    if(d){line([d[0]+5,d[1]-5,d[0]+18,d[1]-18,d[0]+32,d[1]-18],white);label(title,d[0]+39,d[1]-15,11,white,'left');}
   }
   return;
  }
  if(cam.journey===2&&cam.camera===0&&o.visor!==2)return;
  // Bright stars use catalog coordinates. The much fainter Milky Way is procedural.
  for(const star of brightStars){
   const d=turn(star, -cam.angle),p=screen(cam,d,W,H);
   if(!p||p[0]<0||p[0]>W||p[1]<0||p[1]>H||hidden(cam,d))continue;
   ctx.beginPath();ctx.arc(...p,max(.65,1.29-.26*star[3]),0,tau);
   ctx.fillStyle='rgba(205,227,255,.78)';ctx.fill();
  }
  if(!visible)return;
  const local=cam.blend>.82&&abs(cam.eyeM[1])<60;
  const craftVisible=o.ship!==0&&cam.camera!==4;
  const risk=local&&craftVisible&&cam.journey!==3&&cam.journey!==4&&info.closest>.14&&info.closest<3.2?info.risk:0;
  const evasive=risk&&!!(info.escape||Number.isFinite(info.planned)&&info.planned>.29);
  const accent=risk===2&&!evasive?red:risk?amber:ice;
  const full=o.visor===2,small=o.visor===3;
  const language=document.documentElement.lang||navigator.language||'pt-BR';
  const locale=language.includes('-')?language:
   navigator.language?.split('-')[0]===language?navigator.language:language==='en'?'en-US':language;
  const miles=o.units===2||(!o.units&&/^en-US\b/i.test(locale));
  const fmt=(v,places=0)=>v.toLocaleString(locale,{minimumFractionDigits:places,maximumFractionDigits:places});
  const units=(value,near=false,perSecond=false,places=perSecond?2:0)=>{
   const scale=miles?(near?3.280839895:.621371192):1;
   const name=miles?(near?'ft':'mi'):(near?'m':'km');
   return fmt(value*scale,places)+' '+name+(perSecond?'/s':'');
  };
  const distance=hypot(...eye),speed=sqrt(mu/(distance*R));
  const alt=distance*(R-1/hypot(eye[2]/R,eye[1]/polar));
  const place=cam.kind==='squall'?(pt?'GRANDE TEMPESTADE':'GREAT STORM'):cam.kind==='aurora'?(pt?'AURORA BOREAL':'NORTHERN AURORA'):cam.k>=0?(pt?moonTitles[cam.k]:region):
    pt?region:region.replace('ANEL','RING').replace('POLO NORTE','NORTH POLE').replace('SATURNO','SATURN');
  // Arc lengths, tick marks and the two engraved readouts share one
  // visor radius. World-locked brackets below use the true camera projection.
  const reveal=isArrival(cam.kind)?max(
   smooth(7,11,u)*(1-smooth(17,23,u)),
   smooth(173,179,u)*(1-smooth(185,191,u)),
   smooth(378,382,u)*(1-smooth(392,398,u)),
   smooth(470,509,u)*(1-smooth(1545,1575,u))):1-smooth(6,13,u);
  const glance=clamp(abs(yaw)*2+abs(pitch)*2+abs(cam.zoom-1));
  const opacity=full?.91:risk?.92:local?small?.48:.76:max(reveal,glance)*(small?.55:.79);
  const family=cam.journey===1?'RING CHASE':cam.journey===3?'RING CALM':cam.journey===4?'ICE RIDER':'SATURN  /  VI';
  const arcH=min(H*.255,193),radius=arcH*4.5,mid=H*.478;
  const ink='#01111e',narrow=W<730;
  function trace(points,col,alpha,width=1){
   ctx.save();ctx.globalAlpha*=alpha;
   line(points,ink,width+1.35);line(points,col,width);
   ctx.restore();
  }
  function rail(side,key,value,extra,gauge){
   const s=side?-1:1,align=side?'right':'left';
   const point=(t,pad=0)=>{
    const a=t*arcH/radius;
    return [(side?W:0)+s*(23+radius-(radius-pad)*cos(a)),mid+(radius-pad)*sin(a)];
   };
   const handle=clamp(gauge,-1,1);
   for(let i=-16;i<16;i++){
    const t=i/16;
    const a=(1-.76*abs(t)**3);
    trace([...point(t),...point(t+1/16)],ice,.48*a,1.05);
    if(i%2===0||full)trace([...point(t,2),...point(t,i%4?5:10)],ice,(i%4?.45:.82)*a);
   }
   const colour=risk&&side?accent:ice;
   trace([...point(handle-.038,-7),...point(handle,0),...point(handle+.038,-7)],colour,1,1.7);
   trace([...point(handle-.043),...point(handle+.043)],colour,.96,2.1);
   function readout(t,title,text){
    const [x,y]=point(t,14);
    ctx.save();ctx.translate(x,y);ctx.rotate(-s*t*arcH/radius*.74);
    ctx.save();ctx.globalAlpha*=.43;halo(43*s,2,107,38);ctx.restore();
    label(title,0,-5,10.6,colour,align);label(text,0,13,narrow?12.5:14.5,white,align);
    ctx.restore();
   }
   readout(-.823,key,value);
   if(!small)readout(.822,...extra);
  }
  if(opacity>.001){
   ctx.save();ctx.globalAlpha=opacity;
   ctx.translate(7*sin(yaw)+3*sin(cam.bank),-6*sin(pitch));
   const high=local?cam.eyeM[1]/6:Math.log10(max(1,alt))/3-1;
   rail(false,family,warp>.01?(pt?'TRANSFERÊNCIA':'TRANSFER'):place,
    local?[pt?'PLANO DO ANEL':'RING PLANE',units(cam.eyeM[1],true,false,1)]:
     [pt?'ALTITUDE  ·  SATURNO':'ALTITUDE  ·  SATURN',units(alt)],-high);
   rail(true,local?(pt?'VEL. RELATIVA':'REL. VELOCITY'):(pt?'VEL. CIRCULAR':'CIRCULAR SPEED'),
    local?units(info.speed,true,true):units(speed,false,true),
    local?[pt?'ALTITUDE  ·  SATURNO':'ALTITUDE  ·  SATURN',units(alt)]:
     [pt?'RAIO ORBITAL':'ORBITAL RADIUS',units(distance*R)],
    1-2*clamp(local?info.speed/30:speed/31));
   if(full||local&&!small){
    const span=narrow?78:122;
    ctx.translate(W*.5,H*.884);ctx.rotate(-cam.bank*.27);
    for(let i=-10;i<=10;i++){
     const t=i/10;
     const x=span*t,y=-14*t*t;
     if(i)trace([x,y,x+t*1.2,y+(i%5?3.2:8)],ice,.62-.24*abs(t));
    }
    trace([-6,-4,0,1,6,-4],amber,.92,1.55);
    if(full){
     const motion=local?(pt?'ÓRBITA   ':'ORBIT   ')+units(speed,false,true):
       (pt?'TEMPO VISUAL   ':'VISUAL TIME   ')+new Date(1000*cam.seconds).toISOString().slice(11,19);
     label('FOV  '+fmt(2*Math.atan(cam.lens*w/h)*180/PI)+'°    '+fmt(cam.zoom,1)+'×    /    '+motion,0,21,11,ice);
    }
   }
   ctx.restore();
  }
  function mark(p,text,sub,col,rad=12){
   const x=clamp(p[0],44,W-44),y=clamp(p[1],65,H-110);
   const dir=x>W*.5?-1:1;
   const lx=x+(rad+28)*dir,ly=y-28;
   ctx.save();ctx.globalAlpha*=.74;halo(lx+dir*55,ly,137,41);ctx.restore();
   for(const angle of [0,PI]){
    const points=[];
    for(let i=-4;i<=4;i++){
     const a=angle+i*.15;
     points.push(x+cos(a)*rad,y+sin(a)*rad);
    }
    trace(points,col,.96,1.55);
   }
   trace([x+dir*(rad+2),y-10,lx-dir*6,ly,lx+dir*65,ly],col,.77,.85);
   label(text,lx,ly-6,12,col,dir>0?'left':'right');
   if(sub)label(sub,lx,ly+16,11,white,dir>0?'left':'right');
   if(info?.escape){
    const dy=-info.escape;
    trace([x-7,y+dy*(rad+6),x,y+dy*(rad+12),x+7,y+dy*(rad+6)],amber,.92,1.65);
   }
  }
  if(risk&&(!small||risk===2)){
   const p=screen(cam,add(info.obstacle||info.rock,cam.eyeM,-1),W,H);
   if(!p||p[0]<0||p[0]>W||p[1]<0||p[1]>H)return;
   const title=evasive?(pt?'DESVIO':'EVASION'):risk===2?(pt?'RISCO DE IMPACTO':'IMPACT RISK'):(pt?'ATENÇÃO':'CAUTION');
   const delta=risk===2?max(0,info.contact):info.closest;
   ctx.save();ctx.globalAlpha=smooth(.14,.49,info.closest)*(1-smooth(2.68,3.2,info.closest));
   mark(p,title,fmt(delta,1)+' s  ·  '+units(info.closing,true,true),accent,29);
   ctx.restore();
   return;
  }
  if(o.targets===0||cam.blend>.01||warp>.01||o.visor===3)return;
  const earth=cam.kind==='earth';
  if(lastView!==cam.id){
   lastView=cam.id;tracked=-1;announced.clear();
  }
  const targets=earth?[3]:[6,3,2,1,5,7,8];
  let found=-1;
  for(const i of targets){
   if(!earth&&announced.has(i)&&tracked!==i)continue;
   const {d,km}=cam.planets[i],p=screen(cam,d,W,H);
   if(!p||p[0]<91||p[0]>W-91||p[1]<79||p[1]>H-150||hidden(cam,d))continue;
   if(dot(cam.sun,d)>.99&&!hidden(cam,cam.sun))continue;
   if(cam.lights[i*4+3]<.12)continue;
   found=i;
   if(tracked!==i){acquired=u;tracked=i;}
   const age=u-acquired;
   if(!earth&&age>6.5){
    announced.add(i);tracked=-1;break;
   }
   const alpha=earth?smooth(.36,.405,f)*(1-smooth(.62,.67,f)):
    smooth(.65,1.35,age)*(1-smooth(5.5,6.5,age));
   if(alpha>0){
    ctx.save();ctx.globalAlpha=alpha;
    const name=pt?titles[i]:catalog[i].name.toUpperCase();
    mark(p,name,units(km,false,false,0),ice);
    ctx.restore();
   }
   break;
  }
  if(found<0)tracked=-1;
 }

 const drive=createDrive();
 let yaw=0,pitch=0,lastShot,hold=0,priorRoute=-1,clock=0,previousTime=0;
 const bodies=new Float32Array(36),lights=new Float32Array(36);
 // Musical time is independent of the flight speed. Sample the distribution
 // of distinct attacks, rather than treating sustained bass as repeated hits.
 function scanner(){
  const waves=new Float32Array(12),fronts=new Float32Array(12),history=[];
  let elapsed=0,last=-99,medium=-99,deep=-99,attack=-99,cursor=0;
  let low=0,peak=0,beat=0,average=0;
  function tick(dt,rhythm,audio,origin,style=1,frequency=0){
   elapsed+=dt;
   for(let i=0;i<12;i+=4){
    if(!origin)waves[i+3]=0;
    if(!waves[i+3])continue;
    waves[i+3]+=dt*fronts[i+3];
    if(waves[i+3]>fronts[i])waves[i+3]=0;
   }
   const [bass,mid,high]=audio.previous;
   const hit=rhythm?.beatPulse||0,onset=rhythm?.onset||0;
   const rise=max(0,bass-low),edge=max(0,audio.attack[0]-peak);
   const fresh=hit>.55&&beat<=.55;
   low=bass;peak=audio.attack[0];beat=hit;
   const quiet=average<.13;
   average+=(bass-average)*(1-exp(-dt/.88));
   if(bass<.082||elapsed-attack<.235||!(rise>.055||edge>.072||fresh&&rise>.012||onset>.39&&rise>.022))return;
   attack=elapsed;
   const score=.51*bass+.27*min(1,3*rise)+.12*max(peak,hit)+.1*max(mid,high);
   const ordered=history.slice().sort((x,y)=>x-y);
   const quantile=q=>ordered[Math.floor(q*ordered.length)]||.34;
   history.push(score);if(history.length>48)history.shift();
   if(!origin||score<max(.18,.79*quantile(.38)))return;
   const rare=ordered.length>=5&&bass>.68&&rise>.16&&score>max(.76,quantile(.93)+(quiet?-.025:.034))
        &&elapsed-deep>[19,13,8][frequency];
   // An exceptional transient can overtake a short front, but the long
   // scan still has its own refractory period.
   if(elapsed-last<(rare?.48:[1.85,1.32,1.03][style]))return;
   const strong=score>max(.47,quantile(.71)+.012)&&elapsed-medium>5.8;
   const tier=rare?2:strong?1:0;
   if(rare)deep=elapsed;
   if(tier)medium=elapsed;
   last=elapsed;
   const i=cursor*4;
   cursor=(cursor+1)%3;
   waves.set([...origin,.001],i);
   fronts.set([[10+8*score,46+20*score,165+102*score][tier],
      [.21,.39,.68][tier]*[.61,1,1.24][style],[1.06,1.68,3.75][tier],[10,22,49][tier]],i);
   return tier;
  }
  return {waves,fronts,tick};
 }
 const radar=scanner();
 const cameraPath=new Float32Array(18);
 const movingIce=new Float32Array(6*4),tumble=new Float32Array(6*2);
 function uploadPairs(info){
  const index=eventAt(info.distance);
  for(let j=0;j<3;j++){
   const k=index+j-1,plan=encounter(k,info.key);
   for(let i=0;i<2;i++){
    const slot=j*2+i,delta=info.distance-plan.at+10;
    movingIce.set([...pairAt(plan,info.distance,i),plan.radii[i]],4*slot);
    tumble[2*slot]=k*2+i;
    tumble[2*slot+1]=max(0,delta)*(i?.183:-.134);
   }
  }
  gl.uniform4fv(loc.travellers,movingIce);
  gl.uniform2fv(loc.tumble,tumble);
 }
 const sweptPositions=new Float32Array(33*4),sweptBasis=new Float32Array(33*9);
 let recentBeat=0,cloudLead=0,highLight=0,accent=0;
 let lastMajor=-Infinity;
 // Absolute-time cell schedule. A brief double flash illuminates a single
 // cloud complex. A large discharge also requires an exceptional attack.
 function atmosphere(cam,music,strength,quiet){
  const active=cam.kind==='squall',t=cam.u;
  gl.uniform1f(loc.outbreak,active?1:0);
  if(!active||quiet){gl.uniform4f(loc.lightning,0,0,0,0);return;}
  const interval=3.78,index=Math.floor(t/interval);
  const onset=interval*index+.37+random(index+cam.id+31)*1.87;
  const age=t-onset,at=onset/cam.len;
  const major=cam.seconds-lastMajor;
  if(music&&cam.f>.64&&strength>.78&&major>1800&&random(index+cam.id)>.77)lastMajor=cam.seconds;
  const big=cam.seconds>=lastMajor&&cam.seconds-lastMajor<.64;
  const dt=big?cam.seconds-lastMajor:age;
  const close=quint((at-.065)/.78);
  const lon=.26+.075*close+.92*smooth(.40,.965,at)-mix(.258,.07,close)-.067*sin(at*tau);
  const x=lon+(random(index+19)-.5)*mix(.31,.058,close);
  const y=.012*sin(16*x-onset*.093)+.009*(random(index+45)-.5);
  const flash=dt<0||dt>.64||(!big&&random(index+cam.id+812)<.28)?0:exp(-dt*10)+.61*exp(-sqn((dt-.157)/.044));
  gl.uniform4f(loc.lightning,x,y,flash*(big?2.65:.86+.47*random(index+61))*(1+.45*strength),big?1:0);
 }
 let lowLevel=0,lowAttack=0,lastPulse=0,accentWait=0;
 // Use edges in the shared analysis. Sustained bass maintains the wind,
 // but does not hold the flashes at full brightness on compressed tracks.
 function musicAccent(audio,rhythm,music,dt){
  const bass=audio.previous[0],attack=audio.attack[0];
  const beat=rhythm?.beatPulse||0,onset=rhythm?.onset||0;
  const edge=max(bass-lowLevel,attack-lowAttack);
  const downbeat=beat>.38&&lastPulse<=.38;
  lowLevel=bass;lowAttack=attack;lastPulse=beat;
  accentWait=music?max(0,accentWait-dt):0;
  if(!music||max(...audio.previous)<.012||accentWait>0)return 0;
  if(!downbeat&&edge<.078&&onset<.28)return 0;
  const impulse=max(beat,smooth(.06,.34,edge),smooth(.18,.74,onset));
  const strength=clamp(impulse*(.41+.71*max(bass,attack,.6*audio.attack[1])));
  if(strength>.12)accentWait=.205;
  return strength;
 }
 function uploadTrack(info){
  const {distance,key,rate,motion}=info;
  for(let i=0;i<=32;i++){
   const x=distance-.625*i;
   const past=i&&motion.prior?motion.prior(x):null;
   const state=i?pilot(x,key,past?.rate??rate,motion.rolls):info;
   sweptPositions.set(state.pos,4*i);
   sweptPositions[4*i+3]=past?max(0,motion.u-past.u):.625*i/rate;
   sweptBasis.set(state.frame,9*i);
  }
  gl.uniform4fv(loc.track,sweptPositions);
  gl.uniformMatrix3fv(loc.basis,false,sweptBasis);
 }

 function pulse(cam,a,audio,enabled){
  if(lastShot!==cam.id)radar.waves.fill(0);
  lastShot=cam.id;
  const o=a.presetParams||{};
  const origin=enabled&&cam.blend>.7&&abs(cam.eyeM[1])<37?
   (cam.journey===4||o.ship===0?cam.eyeM:cam.shipM):null;
  radar.tick(clamp(a.analysisDt??a.dt??.016,0,.12),a.rhythm,audio,origin,o.scanStyle,o.deepRate);
  gl.uniform4fv(loc.pulses,radar.waves);gl.uniform4fv(loc.fronts,radar.fronts);
 }
 const trailsA=new Float32Array(16),trailsB=new Float32Array(16),flares=new Float32Array(16);
 function drawPursuit(info){
  const bolts=salvo(info);
  if(!bolts.length)return;
  trailsA.fill(0);flares.fill(-1);
  for(let i=0;i<bolts.length;i++){
   const b=bolts[i];
   trailsA.set([...b.tail,Number(b.live)],i*4);
   trailsB.set([...b.tip,b.contact],i*4);
   flares.set([...b.centre,b.flash],i*4);
  }
  gl.uniform4fv(loc.boltA,trailsA);gl.uniform4fv(loc.boltB,trailsB);gl.uniform4fv(loc.flare,flares);
  gl.depthMask(false);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);
  gl.uniform1i(loc.mode,11);gl.drawArrays(gl.TRIANGLES,0,bolts.length*6);
  gl.uniform1i(loc.mode,12);gl.drawArrays(gl.POINTS,0,bolts.length);
  gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(true);
 }
 function drawMesh(mesh,kind,count){
  gl.uniform1i(loc.mode,kind);gl.bindVertexArray(mesh.vao);
  if(kind===4||vertexFade<.995)gl.drawElementsInstanced(gl.TRIANGLES,mesh.count,gl.UNSIGNED_SHORT,0,count);
  if(kind!==4&&vertexFade>.005){
   gl.uniform1i(loc.nodes,1);
   gl.drawArraysInstanced(gl.POINTS,0,mesh.points,count);
   gl.uniform1i(loc.nodes,0);
  }
  gl.bindVertexArray(null);
 }
 s.draw=(p,a)=>{
  if(!textures.length)init(a.seed);
  const scale=a.shaderScale??1,w=max(1,Math.round(p.width*scale)),h=max(1,Math.round(p.height*scale));
  if(canvas.width!==w)canvas.width=w;
  if(canvas.height!==h)canvas.height=h;
  gl.viewport(0,0,w,h);
  const now=a.time??0;
  const o=a.presetParams||{},clean=o.model===1;
  const journey=o.saturnTrip||0,camera=o.craftCamera||0;
  const music=clean||a.reducedMotion||journey===3?0:o.musicMode??1;
  const vehicle=o.vehicle|| (journey===2?3:journey===3?1:2);
  const scene=journey===2?o.cassiniScene||0:0;
  const routeKey=journey*100+(journey?scene:o.route||0);
  if(priorRoute!==routeKey){
   priorRoute=routeKey;lastShot=null;hold=yaw=pitch=0;
  }
  if(lastShot==null)clock=0;
  else if(now<previousTime)clock=max(0,now);
  else clock+=(now-previousTime)*([.58,.82,1][o.flightStyle??2]||1);
  previousTime=now;
  const t=a.reducedMotion?0:clock;
  const shotNow=itinerary(t,journey,o.route||0,a.seed||1337,scene);
  const target=cruiseTarget(o,journey,!clean&&!a.reducedMotion?a.rhythm?.energy||0:0);
  const motion=drive.update(shotNow,target,lastShot==null||a.reducedMotion);
  const cam=pose(t,o.route||0,a.seed||1337,camera,journey,scene,motion);
  const audio=window.avsShaderAudio(a,s),drag=a.orbitDrag;
  const solo=cam.kind==='aurora',score=solo?0:music;
  const dt=min(.1,a.analysisDt??a.dt??.016);
  if(drag?.x||drag?.y){
   hold=1.4;yaw-=drag.x*1.65;pitch=clamp(pitch+drag.y*1.65,-1.12,1.12);
  }else if(hold>0)hold-=dt;
  else if(!a.mouse?.pressed){
   yaw*=exp(-dt*1.35);pitch*=exp(-dt*1.35);
  }
  const {eye,dir,angle,bank,info,u,len}=cam;
  const lateral=unit(cross(dir,axis)),vertical=cross(lateral,dir);
  const pan=add(mul(dir,cos(yaw)),lateral,sin(yaw));
  const fwd=add(mul(pan,cos(pitch)),vertical,sin(pitch));
  const right=unit(cross(fwd,vertical)),up=cross(right,fwd);
  cam.right=add(mul(right,cos(bank)),up,sin(bank));
  cam.up=add(mul(up,cos(bank)),right,-sin(bank));
  cam.forward=fwd;
  cam.zoom=sqrt(drag?.zoom||1)*max(.001,Math.abs(o.lensZoom??1));
  cam.lens*=max(1,1.27*h/w)/cam.zoom;
  cam.moonVectors=satellites.map((m,i)=>{
   const absolute=mul(turn(moonAt(i,cam.seconds),-angle),1/R);
   bodies.set([...absolute,m.radius/R],4*i);
   return add(absolute,eye,-1);
  });
  cam.planets=catalog.map((m,i)=>{
   const v=add(turn(add(m.position,m.velocity,cam.seconds),-angle),eye,-R);
   const d=unit(v),km=hypot(...v);
   const gain=cam.kind==='earth'?1.85:1;
   lights.set([...d,min(1.6,2.55*gain*10**(-m.mag*.24))],4*i);
   return {d,km};
  });
  cam.lights=lights;
  const warp=!clean&&o.warp!==0&&isArrival(cam.kind)&&!journey&&!a.reducedMotion?smooth(len-3.8,len-.6,u):0;
  const cut=journey===5?.45:journey===2?.72:1.05;
  const fade=(cam.id===0?1:smooth(0,cut,u))*(1-smooth(len-cut,len,u));
  const remote=journey===2||!!cam.study;
  if(remote||journey===5)shapeData();
  const framing=composition(cam);
  gl.uniform1i(loc.study,cam.study||0);
  gl.uniform1i(loc.rawISS,remote&&o.saturnRaw===1?1:0);
  gl.uniform1f(loc.progress,cam.f);
  gl.uniform1f(loc.repeatView,cam.take%2||0);
  gl.uniform4fv(loc.framing,framing.slice(0,4));
  gl.uniform1f(loc.magnification,cam.zoom/min(1.85,max(1,1.27*h/w)));
  gl.uniform2f(loc.dragOffset,yaw,pitch);
  const ship=!clean&&o.ship!==0&&camera!==4&&journey!==4?
   (remote?(camera===1||camera===3?.98:0):info?1-smooth(56,164,abs(cam.eyeM[1])):0):0;
  let frame=info?.frame||[...beam,...axis,...glide];
  if(remote){
   const angle=.42+.91*sin(.176*u),lift=.26+.38*sin(.28*u);
   const z=unit(add(add(mul(dir,cos(angle)),lateral,sin(angle)),vertical,lift));
   const x=unit(cross(z,axis)),y=cross(x,z);
   frame=[...x,...y,...z];
   const d=(camera===3?10.5:15)+3.3*sin(.15*u);
   const depth=d*.56/max(.09,cam.lens);
   const offset=.74+.33*sin(.13*u);
   cam.shipM=add(add(mul(dir,depth),lateral,-depth*cam.lens*offset),vertical,-depth*cam.lens*.23);
  }
  const shade=smooth(.96,1.1,hypot(...cross(cam.sun,eye)));
  const shadow=dot(cam.sun,eye)<0?1-shade:0;
  gl.uniform1f(loc.exposure,1+(o.shadowLift??1)*(info?.65:.25)*shadow);
  gl.uniform1f(loc.warp,warp);gl.uniform1f(loc.fade,fade);
  gl.uniform1f(loc.craft,ship);gl.uniform1f(loc.swarm,(cam.region==='ANEL B'?1.25:.94)*[.72,1,1.39][o.density??1]);
  gl.uniform1i(loc.auroraMode,o.aurora??2);
  gl.uniform1f(loc.iceDust,o.iceDust??1);gl.uniform1f(loc.iceFog,o.iceFog??1);
  gl.uniform1f(loc.contrast,[.22,.86,1.48][o.lighting??1]);
  const centre=info?Math.round(info.distance/384)*384:0;
  if(info&&(priorKey!==info.key||centre!==priorCentre)){
   priorKey=info.key;priorCentre=centre;
   gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,textures[4]);
   gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,1024,1,gl.RGBA,gl.FLOAT,course(info.key,centre));
  }
  gl.uniform1f(loc.courseCentre,centre);
  gl.uniform1f(loc.flightSpeed,info?.rate||0);
  if(info&&cam.blend>0){
   gl.uniform4fv(loc.sizeBands,distribution(info));
  }
  const burn=info?.burn||0;
  const strength=musicAccent(audio,a.rhythm,music,dt);
  if(info&&cam.blend>0)uploadPairs(info);
  if(info&&ship>.035)uploadTrack(info);
  const shield=info&&!clean&&!a.reducedMotion&&journey!==3&&journey!==4&&o.cameraShield!==0&&
   o.iceDust!==0&&abs(cam.eyeM[1])<6.5&&cam.u>.36;
  let reach=0;
  if(shield){
   for(let i=0;i<6;i++){
    const prior=pose(t-.06*(i+1),o.route||0,a.seed||1337,camera,journey,scene,motion?drive.sample(.06*(i+1)):null).eyeM;
    cameraPath.set(prior,i*3);
    reach=max(reach,hypot(...add(cam.eyeM,prior,-1))+.8);
   }
   gl.uniform3fv(loc.observer,cameraPath);
  }
  gl.uniform1f(loc.shieldRange,reach);
  // Envelopes use analysis time. Wind accumulates phase independently of
  // the orbit so that changes in volume never jump the clouds backwards.
  recentBeat=music?max(strength,recentBeat*exp(-dt/.17)):0;
  highLight=music?max(audio.attack[2]**3,highLight*exp(-dt/.088)):0;
  const peak=clamp(recentBeat*(music===6?1.22:1));
  accent=music?mix(accent,peak,1-exp(-dt/.038)):0;
  const flow=music?clamp(.56*audio.body[1]+.38*audio.body[0]):0;
  const shimmer=music?clamp(.8*highLight+.3*audio.body[2]):0;
  if(!score||!t)cloudLead=0;
  else cloudLead+=dt*(3.6*flow+2.8*accent);
  gl.uniform3f(loc.polarBeat,accent,flow,shimmer);
  gl.uniform3f(loc.response,solo?0:accent,solo?0:flow,solo?0:shimmer);
  atmosphere(cam,music,strength,a.reducedMotion);
  gl.uniform1f(loc.cloudTime,t+cloudLead);
  gl.uniform1f(loc.impact,solo?0:recentBeat);
  gl.uniform1f(loc.craftScale,info?ringCraftScale:1);
  gl.uniform1f(loc.interceptor,vehicle===2?1:0);
  gl.uniform1f(loc.raceMode,info&&music?smooth(7,19,info.rate):0);
  const lamp=ship&&info&&vehicle===2&&o.headlight!==2?
   (o.headlight===1?1:.18+.82*max(shadow,1-smooth(-3.,2.5,cam.shipM[1]))):0;
  gl.uniform1f(loc.headlight,lamp);
  emission=music?mix(emission,recentBeat,1-exp(-dt/(recentBeat>emission?.075:.46))):0;
  vertexFade+=(Number(music===4)-vertexFade)*(1-exp(-dt*3.6));
  if(!music)vertexFade=0;
  waitStorm-=dt;
  stormLevel=music?stormLevel*exp(-dt/.54):0;
  if(music&&strength>.49&&audio.previous[0]>.095&&waitStorm<=0){
   stormLevel=strength;waitStorm=music===6?1.85:4.2;
  }
  const weatherTime=t+19;
  const event=(1+sin(weatherTime*.109+sin(t*.043)*.55))*.5;
  const natural=smooth(.27,.86,event);
  const weather=(cam.study||cam.kind==='earth'||cam.kind==='squall')?0:solo?
   (.32+.68*smooth(0,7,u))*(1-smooth(.84,.997,cam.f))*(.76+.24*sin(u*.38)):
    natural+(.56*flow+.32*accent)*(1-natural);
  gl.uniform1f(loc.key,info?.key||0);
  gl.uniform1f(loc.ride,journey===4?1:0);
  gl.uniform1f(loc.spacecraft,remote?1:0);
  gl.uniform1f(loc.weather,weather);gl.uniform1i(loc.musicMode,music);
  gl.uniform1f(loc.activity,score?emission:0);gl.uniform1f(loc.vertexMix,solo?0:vertexFade);
  gl.uniform1f(loc.storm,score?stormLevel*(music===6?1:.29):0);
  gl.uniform3fv(loc.hits,score?audio.attack:zero);
  gl.uniformMatrix3fv(loc.frame,false,frame);

  gl.uniform1f(loc.burn,info?clamp(.065+burn+.13*accent):0);
  gl.uniform1f(loc.localMix,cam.blend);
  gl.uniform1f(loc.epochAngle,angle);gl.uniform1f(loc.shiftTime,cam.id);
  gl.uniform2f(loc.rotation,cos(angle),sin(angle));
  gl.uniform3fv(loc.eyeM,cam.eyeM);gl.uniform3fv(loc.shipM,cam.shipM||zero);
  gl.uniform3fv(loc.eye,eye);gl.uniform3fv(loc.sun,cam.sun);gl.uniform3fv(loc.forward,fwd);
  gl.uniform3fv(loc.right,cam.right);gl.uniform3fv(loc.up,cam.up);
  gl.uniform4fv(loc.moons,bodies);gl.uniform4fv(loc.lights,lights);
  gl.uniform1i(loc.focusMoon,cam.k);
  gl.uniform2f(loc.resolution,w,h);
  gl.uniform1f(loc.time,t);gl.uniform1f(loc.lens,cam.lens);
  gl.uniform3fv(loc.bands,score?audio.body:zero);
  gl.uniform1fv(loc.spectrum,score?audio.spectrum:quiet);
  pulse(cam,a,audio,music===1&&o.scans!==0);
  if(o.aurora!==0&&weather>.001){
   gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,null);
   gl.bindFramebuffer(gl.FRAMEBUFFER,polarBuffer);gl.viewport(0,0,4096,1);
   gl.uniform1i(loc.mode,7);gl.drawArrays(gl.TRIANGLES,0,3);
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);
   gl.bindTexture(gl.TEXTURE_2D,textures[3]);
  }
  gl.uniform1i(loc.mode,0);gl.drawArrays(gl.TRIANGLES,0,3);
  if(remote&&framing[4])drawBody(cam,framing);
  gl.enable(gl.BLEND);
  if(cam.blend>0||ship>0){
   if(cam.blend>0){
    gl.uniform1i(loc.mode,8);gl.uniform1i(loc.grid,256);
    for(let j=3;j>=0;j--){
     if(abs(cam.eyeM[1])>554*4**j||j>0&&abs(cam.eyeM[1])<4.6*4**j)continue;
     gl.uniform1i(loc.level,j);gl.drawArrays(gl.POINTS,0,256*256);
    }
   }
   gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);
   const pursuit=journey===1&&!clean&&o.ship!==0&&info?.other;
   if(pursuit){
    gl.uniform1f(loc.rival,1);gl.uniform1f(loc.craft,1);
    gl.uniform1f(loc.craftScale,.49);gl.uniform1f(loc.interceptor,1);
    gl.uniform3fv(loc.shipM,pursuit.pos);gl.uniformMatrix3fv(loc.frame,false,pursuit.frame);
    drawMesh(probeMesh[1],4,1);
    gl.uniform1f(loc.rival,0);gl.uniform1f(loc.craft,ship);
    gl.uniform1f(loc.craftScale,ringCraftScale);gl.uniform1f(loc.interceptor,vehicle===2?1:0);
    gl.uniform3fv(loc.shipM,cam.shipM);gl.uniformMatrix3fv(loc.frame,false,frame);
   }
   if(ship>0)drawMesh(probeMesh[vehicle-1],4,1);
   if(cam.blend>0){
   const quality=o.rockDetail??0;
   if(abs(cam.eyeM[1])<93){
    gl.uniform1i(loc.level,4);drawMesh(rock[3],6,6);
   }
   gl.uniform1i(loc.level,3);drawMesh(rock[quality===2?4:3],6,3);
   gl.uniform1i(loc.level,1);drawMesh(rock[1],6,10);
   for(let j=2;j>=0;j--){
    const grid=[96,28,12][j];
    gl.uniform1i(loc.level,j);gl.uniform1i(loc.grid,grid);
    const lod=j===2?(quality===2?4:3):j===1?2:quality===0?0:1;
    drawMesh(rock[lod],1,grid*grid);
   }
   gl.uniform1i(loc.mode,2);gl.drawArrays(gl.POINTS,0,384*384);
   const dust=o.iceDust??1;
   if(dust>0){
    gl.uniform1i(loc.mode,3);
    gl.drawArrays(gl.POINTS,0,320*320);
   }
   if(ship>.035){
    gl.depthMask(false);
    for(let mode=2;mode<=(dust>0?3:2);mode++){
     const grid=mode===2?28:96;
     gl.uniform1i(loc.mode,mode);gl.uniform1i(loc.grid,grid);
     gl.uniform1i(loc.shardPass,1);
     gl.drawArraysInstanced(gl.POINTS,0,grid*grid,mode===2?7:4);
     if(music){
      gl.blendFunc(gl.SRC_ALPHA,gl.ONE);
      gl.uniform1i(loc.shardPass,8);
      gl.drawArrays(gl.POINTS,0,grid*grid);
      gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
     }
    }
    gl.uniform1i(loc.shardPass,0);gl.depthMask(true);
   }
   if(abs(cam.eyeM[1])<33&&dust>0){
    const fine=[352,512,704][o.fragments??0];
    gl.uniform1i(loc.mode,9);gl.uniform1i(loc.grid,fine);gl.depthMask(false);
    gl.drawArrays(gl.POINTS,0,fine*fine);gl.depthMask(true);
   }
   }
   if(pursuit&&!a.reducedMotion)drawPursuit(info);
   gl.disable(gl.DEPTH_TEST);
   if(shield){
    const grid=min(136,2*Math.ceil(reach/.257+1));
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE);
    gl.uniform1i(loc.mode,3);gl.uniform1i(loc.grid,grid);
    gl.uniform1i(loc.shardPass,9);
    gl.drawArrays(gl.POINTS,0,grid*grid);
    gl.uniform1i(loc.shardPass,0);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
   }
  }
  instrument(cam,o,w,h,!clean&&(![3,5].includes(journey)||o.visor===2)&&o.visor!==0&&(a.showHUD!==false||a.presetParams!=null),warp);
  gl.activeTexture(gl.TEXTURE2);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,panel);
  gl.uniform1i(loc.mode,5);gl.drawArrays(gl.TRIANGLES,0,3);
  gl.disable(gl.BLEND);
  if(a.directWebGL&&a.presentWebGL)a.presentWebGL(canvas);
  else p.drawingContext.drawImage(canvas,0,0,p.width,p.height);
 };
 const quiet=new Float32Array(12);
}
if(!s.preparing)s.draw(p,a);
