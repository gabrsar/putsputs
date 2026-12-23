// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
// @putsputs-prepare-program
// Procedural MoGraph — editable parent frames, one per geometry.
// n = density steps, m = symmetry, k = complexity, t = visual clock.
// b / h / f = inertial band responses, e = phrase, pulse(distance) = travelling load.
// Each frame hands its local basis R, position and half-extents to the child joints.
s.scenes??=[
 // mograph-recursive-array
 { steps:30, symmetry:5, count:(n,m)=>n*m,
 ink:[.18,.32,.36], accent:[.99,.68,.35],
 formula:`
 // Spiral fans. Each blade owns a radial interval and pivots around its spoke.
 float u=(floor(i/m)+.5)/n,arm=tau*mod(i,m)/m;
 float r=.23+1.26*u,w=pulse(.68*u);
 listen(.68*u+.32*mod(i,m)/(m-1.),u);
 float angle=arm+alt*(.17*t+turn+(.74+.56*k+.51*morph)*u+.17*sin(5.*u-.84*t));
 float ripple=sin(5.8*u-t+arm*2.);
 float pitch=.14+.44*ripple+.43*morph+.56*voice+.25*accentHit;
 pos=Z(angle)*vec3(r,0.,.27*ripple+.36*voice+.33*w+.12*cos(arm*2.+t*.35));
 R=Z(angle)*X(pitch);
 float blade=min(.245,r*sin(3.14159/m)*.78)*(.78+.22*sin(3.14159*u));
 size=vec3(.49/n,blade,.044+.019*b);
 clearance=min(.52/n,blade*.32);
 pigment=.27+.44*u+.19*ripple;occlusion=.68+.31*u;
 zoom=2.31;view=X(.39+.26*orbit*sin(.26*t))*Y(.24*orbit*cos(.18*t));` },
 // mograph-cubic-ocean
 { steps:40, symmetry:4, count:(n,m)=>n*n,
 ink:[.09,.34,.43], accent:[.91,.95,.84],
 formula:`
 // Independent pistons on a fixed grid. Only height carries the wave.
 vec2 grid=(vec2(mod(i,n),floor(i/n))+.5)/n-.5;
 float r=length(grid),w=pulse(r*.84);
 listen(grid.x+.5,.5-grid.y);
 float wave=.57*sin(23.*r*k-1.69*t)+.43*cos(grid.x*m*3.+t)*sin(grid.y*12.-t);
 float y=(.14+.12*b)*wave+.34*w+.58*voice+.19*accentHit;
 y+=.21*morph*cos(8.*grid.x+alt*grid.y*9.-t);
 pos=vec3(grid.x*4.9,y-.12,grid.y*4.9);
 R=Y(.12*wave+.08*voice)*X(-1.57079633);
 size=vec3(1.89/n,1.89/n,1.74/n);
 clearance=1.86/n;
 pigment=.35+.31*wave+.31*w;occlusion=.81+.18*wave;
 zoom=2.26;view=X(.55+.11*orbit*sin(.22*t))*Y(.5+.24*orbit*sin(t*.16));` },
 // mograph-helical-machine
 { steps:58, symmetry:4, count:(n,m)=>n*m,
 ink:[.59,.21,.12], accent:[.99,.82,.59],
 formula:`
 // Rotors share an axle. Every station has a fixed longitudinal pitch.
 float u=(floor(i/m)+.5)/n,arm=mod(i,m),w=pulse(u*.7);
 listen(.58*u+.42*arm/(m-1.),u);
 float angle=tau*arm/m+alt*(u*(6.+5.*k+2.*morph)-.79*t-turn+.39*sin(6.*u-t));
 float r=.55+.09*cos(9.*u+t)+.18*w+.17*voice;
 pos=X(angle)*vec3((u-.5)*3.76,r,0.);
 pos.y+=.22*morph*sin(5.*u+.51*t);
 pos.z+=.16*cos(5.*u+.51*t);
 R=X(angle)*X(.37*sin(7.*u+.67*t)+.42*voice);
 size=vec3(1.47/n,min(.136,.7/m)+.028*b,min(.06,.34/m));
 clearance=1.5/n;
 pigment=.47+.34*cos(arm*tau/m+u*4.+phase);
 zoom=2.12;view=Z(.29)*Y(.29+.33*orbit*sin(t*.25));` },
 // mograph-radial-bloom
 { steps:27, symmetry:12, count:(n,m)=>n*m,
 ink:[.42,.13,.21], accent:[1.,.79,.63],
 formula:`
 // Petals open in depth without folding through the stem.
 float u=(floor(i/m)+.5)/n,arm=tau*mod(i,m)/m,r=.17+1.27*u;
 float w=pulse(.81*u);
 listen(.72*mod(i,m)/(m-1.)+.28*u,u);
 float angle=arm+.12*t+alt*(.35*k*u+.35*morph*sin(3.*u-.52*t)+turn);
 float lift=.42*sin(3.7*u-.71*t+arm*2.)+.34*morph*cos(arm*3.+t*.39);
 pos=Z(angle)*vec3(r,0.,u*(lift+.48*voice)+.32*w);
 R=Z(angle)*X(.55*sin(4.*u+t+arm)+.83*voice+.18*h);
 float width=r*sin(3.14159/m)*(.23+.59*sin(3.14159*u));
 size=vec3(.51/n,width,min(.053,.45*width));
 clearance=min(.54/n,.35*width);
 pigment=.48-.43*cos(4.*u+.5*sin(t));occlusion=.58+.42*u;
 view=X(.29+.26*orbit*sin(.21*t))*Z(.12*sin(.17*t));` },
 // mograph-kinetic-lattice
 { steps:12, symmetry:4, count:(n,m)=>n*n*n,
 ink:[.32,.56,.73], accent:[.84,.75,.48],
 formula:`
 // Rigid floors rotate as units. Relative displacement remains inside a cell.
 vec3 grid=(vec3(mod(i,n),mod(floor(i/n),n),floor(i/(n*n)))+.5)/n-.5;
 float r=length(grid),w=pulse(.78*r);
 listen(.5+.68*grid.x+.32*grid.z,grid.y+.5);
 float twist=alt*(.44*k+.28*morph)*sin(grid.y*m+t*.75)+.37*turn;
 float stepSize=2.15/n;
 pos=Y(twist)*(grid*2.15+vec3(0.,.23*voice,.15*w)*stepSize);
 R=Y(twist)*Z(.34*voice+.16*sin(7.*r-t));
 size=vec3(.37+.14*voice+.08*w)/n;
 clearance=.49/n;
 pigment=.37+.34*sin(8.*r-t*1.2);occlusion=.61+.48*r;
 zoom=2.28;view=X(.37)*Y(.62+.21*t*orbit);` },
 // mograph-infinite-corridor
 { steps:56, symmetry:8, count:(n,m)=>n*m, tunnel:true,
 ink:[.22,.36,.4], accent:[.99,.71,.43],
 formula:`
 // Fixed portals. A travelling compression wave creates the forward motion.
 float u=(floor(i/m)+.5)/n,w=pulse(.93*u);
 listen(mod(i,m)/(m-1.),u);
 float z=1.15+13.8*u+.34*sin(14.*u-1.7*t);
 float angle=tau*mod(i,m)/m+alt*(.19*k*z+.31*sin(.74*z-t)+turn);
 R=Z(angle);
 float r=1.32+.13*morph*cos(3.*angle+.71*z)+.09*cos(z-t)-.18*w-.14*voice;
 pos=R*vec3(r,0.,-z);
 pos.xy+=.16*orbit*vec2(sin(t*.57+z*.32),cos(.36*t+.29*z));
 size=vec3(.076+.047*b,.83*tan(3.14159/m),2.13/n);
 clearance=1.63/n;
 pigment=.44+.39*cos(2.*z-t+e);occlusion=.83+.14*sin(3.*z);
 view=Z(.12*orbit*sin(.31*t));dist=0.;zoom=1.61;` },
 // mograph-morphing-swarm
 { steps:54, symmetry:5, count:(n,m)=>n*n,
 ink:[.12,.43,.45], accent:[.98,.85,.65],
 formula:`
 // Deform a toroidal surface in its own coordinates. No pole or seam collapse.
 float u=(floor(i/n)+.5)/n,v=mod(i,n)/n,w=pulse(.35-.35*cos(tau*u));
 listen(.5-.5*cos(tau*v),.5-.5*cos(tau*u));
 float angle=tau*v+alt*(.27*t+turn);
 float flower=cos(m*tau*v-.63*t);
 float phi=tau*u+.44*sin(tau*v*2.+.5*t)*k;
 float tube=.34+.065*flower*morph+.115*voice+.12*w;
 float spine=.91+.11*morph*flower+.064*sin(.6*t);
 pos=Y(angle)*vec3(spine+tube*cos(phi),tube*sin(phi)+.29*morph*sin(3.*tau*v+t*.5),0.);
 R=Y(angle)*Z(phi)*Y(1.57079633);
 size=vec3(.96,.52,.76)/n;
 clearance=.69/n;
 pigment=.44+.34*cos(phi+tau*v*2.);view=X(.64+.36*orbit*sin(t*.29))*Y(.13*t);` },
 // mograph-mechanical-mandala
 { steps:11, symmetry:9, count:(n,m)=>n*m*6,
 ink:[.26,.25,.28], accent:[.97,.72,.38],
 formula:`
 // Each rotating band has a separate annular track.
 float j=floor(i/(m*6.)),u=(j+.5)/n,r=.16+1.28*u;
 float signum=mod(j,2.)*2.-1.,w=pulse(.71*u);
 float v=mod(i,m*6.)/(m*6.);
 listen(.8*u+.2*(.5-.5*cos(tau*v)),u);
 float angle=tau*v+signum*alt*(.15*t+turn*(.48+.52*u)+.14*sin(t+u*6.));
 float tooth=step(4.,mod(i,6.));
 R=Z(angle);
 float relief=.21*morph*sin(u*8.+t*.37)+.12*sin(3.*angle+t*.44)*k;
 pos=R*vec3(r,0.,relief+.31*w+.36*voice);
 size=vec3((.37+.12*tooth)/n,r*.39/m,.062+.053*b+.048*tooth);
 clearance=min(.46/n,r*.39/m);
 // A glint travels along the teeth, in opposite directions on adjacent tracks.
 float glint=.5+.5*cos(3.*tau*v-signum*.53*t+u*4.);
 pigment=.21+.38*tooth+.18*signum+.12*tooth*glint;occlusion=.81+.17*tooth;
 zoom=2.38;view=X(.35+.34*orbit*sin(.26*t))*Y(.21*orbit*cos(.32*t));` },
 // Pendulum Choir. Each strand swings in its own YZ plane.
 { steps:48, symmetry:9, count:(n,m)=>n*m,
 ink:[.16,.36,.4], accent:[1.,.71,.42],
 formula:`
 float lane=floor(i/m)/(n-1.),u=(mod(i,m)+.5)/m;
 float w=pulse(.19*lane);
 listen(lane,0.);
 float x=(lane-.5)*4.16;
 float phaseLine=tau*lane;
 float lengthArm=1.44+.21*cos(phaseLine*2.+.46*t)+.23*morph;
 float top=.9+.25*cos(phaseLine+alt*.48*t);
 float swing=alt*(.28*sin(k*phaseLine*1.5+.85*t)+.21*cos(phaseLine-turn)+.71*sway);
 float curve=.42*sin(phaseLine*2.-.78*t)+.64*voice+.62*w;
 float tilt=swing+curve*u;
 listen(lane,.52*u);
 // The midpoint sinc form stays continuous as the arc straightens.
 float halfArc=.5*curve*u;
 float d=u*lengthArm*(1.-halfArc*halfArc/6.);
 pos=vec3(x,top-d*cos(swing+halfArc),d*sin(swing+halfArc));
 R=X(-tilt);
 float tip=smoothstep(.77,1.,u);
 size=vec3((1.16+.54*tip)/n,.355*lengthArm/m,.046+.043*tip+.021*voice);
 clearance=1.22/n;
 pigment=.21+.49*u+.16*sin(phaseLine*2.+t);occlusion=.79+.21*u;
 zoom=2.03;view=Z(.075)*X(.31+.12*orbit*sin(.37*t))*Y(.45+.29*orbit*sin(.22*t));` },
];
window.drawMoGraph(p,a,s,s.scenes,a.shaderScale??1);
