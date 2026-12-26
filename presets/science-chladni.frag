#version 300 es
// @geometry chladni
precision highp float;
uniform float sandKeyStrip; // @slider -4.5 7.5 0.01 1.45
uniform float sandFillStrip; // @slider -3 5 0.01 0.82
uniform float sandRimStrip; // @slider -2.25 3.75 0.01 0.53
uniform float sandWarmStrip; // @slider -4.5 7.5 0.01 1.32
uniform float sandTableShadow; // @slider -1.5 2.5 0.01 0.69
uniform float sandTableGrain; // @slider -0.105 0.175 0.001 0.016
uniform float sandLensVignette; // @slider -2.25 3.75 0.01 0.75
uniform float sandConeWeave; // @slider -875 1565 0.1 320
uniform float sandConeGrooves; // @slider -6500 11900 0.1 2580
uniform float sandCopperWinding; // @slider -8050 14750 0.1 3100
uniform float sandBenchLightR; // @slider -1.5 2.5 0.01 0.055
uniform float sandBenchLightG; // @slider -1.5 2.5 0.01 0.104
uniform float sandBenchLightB; // @slider -1.5 2.5 0.01 0.139
uniform float sandBenchBaseR; // @slider -1.5 2.5 0.01 0.016
uniform float sandBenchBaseG; // @slider -1.5 2.5 0.01 0.02
uniform float sandBenchBaseB; // @slider -1.5 2.5 0.01 0.029
uniform float sandLiquidInkR; // @slider -1.5 2.5 0.01 0.008
uniform float sandLiquidInkG; // @slider -1.5 2.5 0.01 0.117
uniform float sandLiquidInkB; // @slider -1.5 2.5 0.01 0.166
uniform float sandFerroInkR; // @slider -1.5 2.5 0.01 0.011
uniform float sandFerroInkG; // @slider -1.5 2.5 0.01 0.017
uniform float sandFerroInkB; // @slider -1.5 2.5 0.01 0.028
uniform float sandCopperInkR; // @slider -1.5 2.5 0.01 0.48
uniform float sandCopperInkG; // @slider -1.5 2.5 0.01 0.18
uniform float sandCopperInkB; // @slider -1.5 2.5 0.01 0.052
uniform vec3 iResolution;
uniform vec4 iLook;
uniform highp sampler2D iSandBed;
// Per plate: excitation, transient, integrated motion, tracked pitch in Hz.
uniform vec4 iPlates[3];
// Target, magnification, azimuth. Lens holds tilt, travel and azimuth basis.
uniform vec4 iSandCamera, iSandLens;
// Focal length, bank, focus offset and target height.
uniform vec4 iSandOptics;
uniform vec3 iVibration, iCone;
uniform float escala; // @slider 0.6 1.6 0.01 1
// @choices Placa Ouro | Porcelana | Obsidiana
uniform float Placa; // @slider 0 2 1 0
uniform float tensao; // @slider 0 1 0.01 0.24
uniform float harmonia; // @slider 0 1 0.01 0.32
// @choices Escuta Automático | Seguir linha | Fixar frequência
uniform float Escuta; // @slider 0 2 1 0
uniform float Sintonia; // @slider 0 4000 1 0
// @choices Palco Solo | Conjunto | Laboratório
uniform float Palco; // @slider 0 2 1 0
// @choices Camera Câmera fixa | Cinemática | Macro
uniform float Camera; // @slider 0 2 1 1
uniform float Duracao; // @slider 4 22 1 11
uniform float Ampliacao; // @slider 0.7 2 0.05 1
uniform float plateShine; // @slider 0 3 0.05 1


// One program for the real geometry, depth target and photographic finish.
precision highp int;
uniform highp int iPart,iInstrument,iGrid;
uniform highp sampler2D iImage,iSandPowder;
const vec2 texel=1./vec2(1024.,832.);
float sq(float x){return x*x;}
float dust(vec2 p){
    vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
}
float span(){return min(iResolution.x,iResolution.y);}
float plateSize(){
    return Palco<.5?1.:min(.86,max(iResolution.x,iResolution.y)/span()*.433);
}
vec2 centre(int id){
    float x=(id==0?0.:id==1?-.779:.779)*plateSize();
    return iResolution.x<iResolution.y?vec2(0,x):vec2(x,0);
}
vec2 coords(vec2 p,int id){
    return (id==0?vec2(256.)+p*512.:vec2(id==1?160.:480.,672.)+p*320.)*texel;
}
float fine(vec2 p,int id){
    vec2 o=id==0?vec2(704.,576.):vec2(id==1?680.:761.,681.);
    return textureLod(iSandBed,(o+.5+p*(id==0?128.:80.))*texel,0.).r;
}
// Deposition history and signed wave occupy adjacent cells of the R8 atlas.
float layer(vec2 p,int id,float wave){
    vec2 o=id==0?vec2(512,256):vec2(id==1?512:674,400);
    float n=id==0?128.:80.;
    return textureLod(iSandBed,(o+.5+(clamp(p,-.5,.5)+.5)*n+vec2(wave*(n+1.),0.))*texel,0.).r;
}
float modeShape(vec2 p){
    return clamp((layer(p,iInstrument,1.)-.502)*4.18,-1.,1.);
}
// Columns of the rig's orientation in world space.
mat3 basis(){
    vec2 a=iSandLens.zw;
    float tilt=Camera==0.?0.:iSandLens.x;
    vec3 right=vec3(a,0.),towards=vec3(a.y,-a.x,0.)*sin(tilt)+vec3(0.,0.,cos(tilt));
    vec3 up=cross(towards,right);
    float c=cos(iSandOptics.y),s=sin(iSandOptics.y);
    return mat3(right*c+up*s,up*c-right*s,towards);
}
float focal(){return iSandOptics.x;}
float distanceToSubject(){return focal()/iSandCamera.z;}
vec3 eye(){
    return vec3(iSandCamera.xy,iSandOptics.w)+basis()[2]*distanceToSubject();
}

#ifdef CHLADNI_VERTEX
layout(location=0) in vec4 point;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 velocity;
out vec3 localPos,worldPos,worldN;
flat out float matID;
flat out vec3 crystal;
out float focusDepth;
out float motion;
flat out float coverage;
float sandHeight(vec2 p){
    float a=fine(p,iInstrument);
    float mask=(1.-smoothstep(.478,.487,max(abs(p.x),abs(p.y))));
    return mask*(.00016+.0035*a*a+.0012*textureLod(iSandBed,coords(p,iInstrument),0.).r);
}
float liquidHeight(vec2 p){
    vec4 s=iPlates[iInstrument];
    float r=length(p),phase=s.z,level=clamp(s.x+.45*s.y,0.,1.);
    float k=clamp(log2(max(s.w,35.)/55.),-1.,6.);
    float fade=1.-smoothstep(.365,.466,r);
    if(iInstrument==1){
        float wave=sin((49.+5.*k)*r-10.*phase)+.63*cos(p.x*32.+phase)*cos(p.y*36.-phase);
        return -.007+fade*level*.018*wave;
    }
    // Sixfold standing pattern with tall menisci in the magnetic field.
    vec2 q=p*(5.2+.21*k);
    q.y*=1.1547;
    q.x-=q.y*.5;
    vec2 u=q*6.283185;
    float hex=(cos(u.x)+cos(u.y)+cos(u.x+u.y))/3.;
    float cusp=pow(.34+.66*hex,3.8);
    float field=exp(-8.*r*r);
    return -.011+level*fade*(field*(.033+.242*cusp)+.009*sin(57.*r-8.*phase));
}
void main(){
    worldN=vec3(0,0,1);worldPos=localPos=vec3(0);matID=0.;focusDepth=0.;
    gl_PointSize=1.;crystal=vec3(0.);motion=0.;coverage=1.;
    if(iPart==0||iPart>=5){
        vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
        gl_Position=vec4(2.*p-1.,.99999,1.);
        return;
    }
    float radius=point.w;
    bool side=iInstrument!=0;
    float size=plateSize()*(side?.476:1.);
    if(iPart==1){
        localPos=point.xyz;worldN=normal;matID=point.w;
        if(side){
            // Extend only the stand, keeping the cone and basket in proportion.
            float foot=Palco>1.5?-.29:-.451;
            localPos.z+=min(0.,localPos.z-foot)*(.52/.476-.52)/(.52+foot);
        }
        if(matID>=6.){
            float r=length(localPos.xy);
            float stroke=iCone[iInstrument];
            float weight=1.-smoothstep(.238,.282,r);
            // The bottom edge of the winding stays inside the magnet.
            if(matID>8.5&&point.z<-.39)weight=0.;
            localPos.z+=stroke*weight;
            vec2 axis=localPos.xy/max(.00001,r);
            // Smooth normals from the revolved profiles. Include the slope
            // of the displacement where the surround bends at its outer lip.
            worldN.xy=axis*dot(axis,normal.xy);
            if(matID==7.){
                float u=clamp((r-.238)/.044,0.,1.);
                worldN=vec3(axis*((r-.26)/sq(.022)),(point.z+.303)/sq(.021));
                worldN.xy+=axis*worldN.z*stroke*6.*u*(1.-u)/.044;
            }else if(matID==8.){
                worldN=vec3(localPos.xy/sq(.082),(point.z+.367)/sq(.064));
            }
        }else if(point.z<-.0215&&(point.z>-.336||point.z<-.436)){
            // Continuous reflections along the turned rim and motor housing.
            // The flat sides of the basket ribs keep their face normals.
            vec2 axis=localPos.xy/max(.00001,length(localPos.xy));
            worldN.xy=axis*dot(axis,normal.xy);
        }
    }else if(iPart==4){
        vec2 p=point.xy;
        vec2 seed=vec2(gl_VertexID%211,gl_VertexID/211)+float(gl_InstanceID)*vec2(73.,347.);
        float rand=dust(seed),lift=point.z;
        // Only physical grains can leave the plate.
        float edge=max(abs(p.x),abs(p.y));
        if(gl_InstanceID!=0){
            if(edge>.473){
                gl_Position=vec4(2,2,2,1);return;
            }
            // Scatter a little during flight. Small grains leave the surface
            // at different thresholds and settle before their larger neighbour.
            vec2 offset=vec2(dust(seed+3.1),dust(seed+19.7))-.5;
            p+=offset*(.008+min(.005,lift)) - velocity*(.018*rand/(1.+3.*length(velocity)));
            radius=.000245+.000352*dust(seed+9.6);
            float bounce=dust(seed+27.);
            lift=max(0.,lift-.0014*(1.-bounce))*(.22+.91*bounce);
        }
        // Reject distant blocks before reading relief or computing facets.
        vec3 approx=(vec3(centre(iInstrument)+p*size,lift*size)-eye())*basis();
        if(any(greaterThan(abs(approx.xy)*2.*focal()*span(),(-approx.z+.018*size)*iResolution.xy))){
            gl_Position=vec4(2,2,2,1);return;
        }
        float bed=edge<.487?sandHeight(p):0.;
        localPos=vec3(p,bed+lift+radius*(.74+1.15*rand));
        matID=rand;
    }else{
        vec2 p=vec2(gl_VertexID%(iGrid+1),gl_VertexID/(iGrid+1))/float(iGrid)-.5;
        if(iPart==2){
            p*=.976;
            localPos=vec3(p,sandHeight(p));
        }else{
            // A square grid warped to a circular disc, with a geometric normal.
            p=.93*p*sqrt(1.-2.*p.yx*p.yx);
            float e=.002;
            vec2 u=vec2(e,0.);
            float z=liquidHeight(p);
            worldN=normalize(vec3(liquidHeight(p-u.xy)-liquidHeight(p+u.xy),
                                  liquidHeight(p-u.yx)-liquidHeight(p+u.yx),2.*e));
            localPos=vec3(p,z);
        }
    }
    // Resolve the envelope of the flexural motion. The exposure integrates
    // many audio cycles, so its width survives a zero crossing of the wave.
    bool metal=iPart==1&&localPos.z>-.025&&(!side||Palco<1.5);
    if(metal||iPart==2||iPart==4){
        float drive=iVibration[iInstrument];
        float shape=modeShape(localPos.xy);
        float contact=iPart==4?1.-smoothstep(.001,.004,abs(point.z)):1.;
        localPos.z+=.00023*shape*drive*contact*sin(iPlates[iInstrument].z*27.);
        if(iPart!=4)motion=drive*abs(shape)*size;
    }
    worldPos=vec3(centre(iInstrument),0.)+localPos*size;
    vec3 v=(worldPos-eye())*basis();
    float depth=-v.z;
    // Finite near plane and infinite far plane.
    gl_Position=vec4(v.xy*2.*focal()*span()/iResolution.xy,depth-.012,depth);
    focusDepth=(depth-distanceToSubject())*iSandCamera.z-iSandOptics.z;
    motion*=focal()/max(.006,depth)*sin(iSandLens.x)*.42;
    if(iPart==4){
        float diameter=2.*radius*focal()*span()*size/max(.006,depth);
        gl_PointSize=clamp(diameter,1.,64.);
        coverage=min(1.,diameter*diameter);
        // A stable mineral axis turns with the plate. Keep subpixel grains round.
        float detail=smoothstep(3.,11.,gl_PointSize)*(1.-smoothstep(.17,.43,abs(focusDepth)));
        if(detail>0.){
            float a=matID*126.8;
            vec3 axis=vec3(cos(a),sin(a),.21*(matID-.5))*basis();
            crystal=vec3(axis.xy*inversesqrt(.0001+dot(axis.xy,axis.xy)),detail);
        }
    }
}
#else
in vec3 localPos,worldPos,worldN;
flat in float matID;
flat in vec3 crystal;
in float focusDepth;
in float motion;
flat in float coverage;
out vec4 color;
const vec3 key=normalize(vec3(-.63,.704,.467));
const vec3 cold=vec3(.61,.82,1.);
const vec3 warm=vec3(1.,.71,.39);
float band(float v,float width){return exp(-sq(v/width));}
vec3 studio(vec3 r,float rough){
    // Long strip lights, a large softbox and the warm bounce off the table.
    float a=band(r.x*.86+r.y*.51+.24,.056+rough)*smoothstep(-.3,.74,r.z);
    float b=band(r.y-.62,.12+rough)*smoothstep(-.82,-.3,r.x);
    float c=band(r.z-.12,.034+rough)*smoothstep(-.25,.65,-r.x);
    float d=band(r.x-.77,.063+rough)*smoothstep(-.42,.35,r.y);
    return vec3(.025,.036,.053)+cold*(.2*max(0.,r.z)+a*sandKeyStrip+b*sandFillStrip+c*sandRimStrip)+warm*(d*sandWarmStrip+.18*max(0.,-r.z));
}
float box(vec2 p,vec2 b){
    vec2 d=abs(p)-b;
    return length(max(d,0.))+min(max(d.x,d.y),0.);
}
vec3 bench(vec2 p){
    float k=dust(floor(p*1300.));
    float m=dust(floor(p*vec2(15.,870.)));
    float light=.13+.56*exp(-sq((p.y-.4)*1.35)-sq(p.x+.54))+.2*exp(-sq(p.x*1.8-p.y*2.));
    vec3 c=vec3(sandBenchLightR,sandBenchLightG,sandBenchLightB)*light+vec3(sandBenchBaseR,sandBenchBaseG,sandBenchBaseB)+sandTableGrain*(k+m);
    c+=vec3(.08,.092,.10)*exp(-sq((p.x+p.y*.47+.62)*4.5)-sq(p.y-.58));
    c+=vec3(.075,.044,.016)*exp(-sq((p.x-.79)*4.)-sq(p.y+.28));
    for(int i=0;i<3;i++){
        if(i>0&&Palco<.5)break;
        vec2 q=(p-centre(i))/(plateSize()*(i==0?1.:.476));
        float dist=i>0&&Palco>1.5?length(q)-.46:box(q,vec2(.38));
        float castShadow=box(q+key.xy*.31,vec2(.49));
        c*=1.-sandTableShadow*(1.-smoothstep(-.09,.20,dist));
        c*=.52+.48*smoothstep(-.04,.11,castShadow);
        c*=.31+.69*smoothstep(.154,.28,length(q));
        float scatter=exp(-8.*abs(dist-.14));
        if(k>.978)c+=warm*pow(k,72.)*scatter*.48;
    }
    return c;
}
vec3 grains(vec3 n,vec3 view,float id){
    vec3 gold=Placa<.5?mix(vec3(.67,.33,.052),vec3(1.,.84,.46),id):
       Placa<1.5?mix(vec3(.022,.055,.137),vec3(.17,.32,.53),id):
                 mix(vec3(.29,.18,.51),vec3(.51,.77,1.),id);
    float shine=pow(max(dot(n,normalize(view+key)),0.),28.);
    float rim=pow(max(0.,dot(n,normalize(view+vec3(.84,.4,.14)))),12.);
    return gold*(.35+.64*max(0.,dot(n,key))+.11*id+.11*max(0.,n.z))
        +vec3(1.,.91,.74)*shine*.39+cold*rim*.21;
}
// One irregular mineral per cell. Check neighbouring cells across tile edges
// so grains may straddle the boundary without a seam or an obvious grid.
vec4 bakePowder(vec2 p){
    float nearest=9.,rank=0.;
    vec2 slope=vec2(0.);
    for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
        vec2 off=vec2(x,y),cell=mod(floor(p)+off,128.);
        vec2 position=.08+.84*vec2(dust(cell),dust(cell+73.6));
        vec2 d=fract(p)-off-position;
        float seed=dust(cell+17.5);
        d.x+=d.y*(seed-.5)*.65;
        d/=.21+.24*dust(cell+37.1);
        float r=dot(d,d);
        if(r<nearest){nearest=r;slope=d;rank=seed;}
    }
    float coverage=1.-smoothstep(.56,1.25,nearest);
    return vec4(.5+.5*slope*coverage,rank,coverage);
}
// When the grains become subpixel, use their expected fractional coverage.
// Thresholding a filtered noise value directly would flash during a zoom.
float population(vec4 tile,float density,float footprint){
    float keep=1.-smoothstep(density-.055,density+.055,tile.b);
    return tile.a*mix(keep,density,smoothstep(.17,.8,footprint));
}
vec3 top(vec3 view){
    vec2 p=localPos.xy;
    vec2 uv=coords(p,iInstrument);
    float body=texture(iSandBed,uv).r,f=fine(p,iInstrument);
    // Two independent scales anchored to the plate. Only the settled mass
    // controls their visibility, never the next mode or the visual clock.
    vec2 q=p+float(iInstrument)*vec2(.351,.716);
    vec4 grit=texture(iSandPowder,q*10.,-.55);
    vec4 flour=texture(iSandPowder,mat2(.8,.6,-.6,.8)*q*32.+.37,-.32);
    float scatterNoise=texture(iSandPowder,q*1.32+.46).b;
    float footprint=sqrt(length(dFdx(p))*length(dFdy(p)))*128.;
    vec2 r=vec2(.011,0.);
    float spill=.25*(fine(p+r.xy,iInstrument)+fine(p-r.xy,iInstrument)
                    +fine(p+r.yx,iInstrument)+fine(p-r.yx,iInstrument));
    float pile=clamp(f*1.52+spill*(.28+1.25*scatterNoise)+body*.52,0.,1.);
    float residue=layer(p,iInstrument,0.)*smoothstep(.18,.84,scatterNoise);
    float a=population(grit,min(1.,.037+.96*sqrt(pile)+1.4*residue),footprint*10.);
    float b=population(flour,min(1.,.02+.98*pile+residue),footprint*32.);
    float powder=a+(1.-a)*b*.8;
    vec3 n=normalize(cross(dFdx(worldPos),dFdy(worldPos)));
    if(n.z<0.)n=-n;
    vec3 base=Placa<.5?vec3(.014,.070,.087):Placa<1.5?vec3(.81,.79,.7):vec3(.037,.023,.062);
    float falloff=exp(-1.38*dot(p,p));
    float streak=band(p.x+.43*p.y+.23,.235);
    base=base*(falloff*.78+.18+streak*.58)+.013*(grit.b+flour.b);
    base+=plateShine*studio(reflect(-view,n),.16)*(.032+.13*pow(1.-view.z,3.));
    // Contact occlusion comes only from the deposited sand.
    float cavity=clamp((spill-f)*1.6+.23*body,0.,1.);
    float ao=1.-.43*cavity;
    vec2 castUV=(iInstrument==0?vec2(512,0):vec2(768,iInstrument==1?0:160))
        +(p+.5)*(iInstrument==0?256.:160.);
    float shadow=texture(iSandBed,castUV*texel).r;
    if(iSandCamera.z*plateSize()>2.&&abs(focusDepth)<.28){
        float soft=textureLod(iSandBed,(castUV+vec2(.8,-.8))*texel,0.).r
                  +textureLod(iSandBed,(castUV-vec2(.8,-.8))*texel,0.).r;
        shadow+=.19*(soft-2.*shadow)*(1.-smoothstep(.1,.28,abs(focusDepth)));
    }
    float nearShade=texture(iSandBed,uv+vec2(-1.,1.)*texel).r;
    base*=ao*(1.-.42*nearShade)*(1.-.56*shadow);
    vec2 slope=(grit.rg-.5)*a+(flour.rg-.5)*b*(1.-a);
    vec3 fleck=grains(normalize(n+vec3(slope*2.6,0.)),view,.27+.58*grit.b);
    fleck*=(.65+.35*ao)*(1.-.27*shadow);
    vec3 c=mix(base,fleck,clamp(.28*body+.19*f+powder,0.,1.));
    if((int(iLook.x)&4)!=0)c+=vec3(.07,.34,.41)*band(fract(f*3.+.5)-.5,.09)*smoothstep(.03,.1,f);
    return c;
}
vec3 finish(vec2 p){
    vec4 pixel=texture(iImage,p);
    // Alpha below the midpoint stores a directional shutter kernel. Above
    // it, use the ordinary lens blur. The stationary bench never vibrates.
    vec3 c=pixel.rgb;
    if(pixel.a<.496){
        vec2 axis=vec2(sin(iSandOptics.y),cos(iSandOptics.y));
        vec2 offset=axis*(.5-pixel.a)*3.1*span()/1080./iResolution.xy;
        c=.36*c+.32*(texture(iImage,p-offset).rgb+texture(iImage,p+offset).rgb);
        return c*(1.-sandLensVignette*dot(p-.5,p-.5));
    }
    float radius=(pixel.a*2.-1.)*min(7.,span()*.006);
    if(radius>.45){
        vec2 d=radius/iResolution.xy;
        vec3 sum=vec3(0.);
        for(int i=0;i<8;i++){
            float a=2.4*float(i);
            sum+=texture(iImage,p+vec2(cos(a),sin(a))*d*sqrt((float(i)+.5)/8.)).rgb;
        }
        c=mix(c,sum*.125,smoothstep(.45,1.6,radius)*.91);
    }
    return c*(1.-sandLensVignette*dot(p-.5,p-.5));
}
void main(){
    if(iPart==6){color=bakePowder(gl_FragCoord.xy/8.);return;}
    vec2 uv=gl_FragCoord.xy/iResolution.xy;
    if(iPart==5){color=vec4(finish(uv),1.);return;}
    if(iPart==0){
        vec3 ray=basis()*vec3((gl_FragCoord.xy-.5*iResolution.xy)/span(),-focal());
        vec3 origin=eye();
        float t=(-.52*plateSize()-origin.z)/min(-.0001,ray.z);
        vec2 p=origin.xy+ray.xy*t;
        vec3 c=bench(p);
        c=mix(c,vec3(.015,.026,.042),smoothstep(1.9,5.,length(p)));
        color=vec4(c,.715);return;
    }
    vec3 n=normalize(worldN),view=normalize(eye()-worldPos),c;
    if(iPart==1){
        vec3 r=reflect(-view,n);
        float brushed=dust(floor(localPos.xy*800.+localPos.z*1895.));
        float radial=length(localPos.xy);
        float z=localPos.z;
        if(matID>=6.){
            // Directional carbon weave on the diaphragm, satin rubber on
            // the suspension, and a copper voice coil under the dome.
            float a=atan(localPos.y,localPos.x);
            float grain=dust(floor(vec2(a*154.,radial*3800.)));
            float fresnel=pow(1.-clamp(dot(n,view),0.,1.),3.);
            if(matID<6.5){
                float thread=a*sandConeWeave+radial*1750.;
                float weave=sin(thread)*sin(thread-3500.*radial);
                weave*=1.-smoothstep(.65,2.8,fwidth(thread));
                float flutes=cos(radial*sandConeGrooves)*(1.-smoothstep(.35,2.,fwidth(radial)*2580.));
                float rings=band(radial-.213,.0015)+band(radial-.206,.0015)+band(radial-.199,.0015);
                c=vec3(.10,.124,.146)*(.71+.55*grain+.21*weave+.11*flutes);
                c+=studio(r,.245)*.17+cold*.1*fresnel;
                c*=1.-.37*rings;
                c*=.62+.38*smoothstep(.083,.13,radial);
            }else if(matID<7.5){
                c=vec3(.031,.038,.047)*(.8+.34*grain)+studio(r,.14)*.21+cold*.085*fresnel;
            }else if(matID<8.5){
                c=vec3(.055,.063,.08)*(.78+.38*grain)+studio(r,.18)*.32+cold*.12*fresnel;
            }else if(matID<9.5){
                float winding=cos((z-iCone[iInstrument])*sandCopperWinding);
                c=vec3(sandCopperInkR,sandCopperInkG,sandCopperInkB)*(.7+.28*winding)+studio(r,.093)*vec3(.87,.51,.23);
            }else{
                c=vec3(.045,.06,.074)+studio(r,.09)*.38;
                c+=vec3(.54,.26,.084)*band(z-iCone[iInstrument]+.206,.002);
            }
        }else{
            vec3 light=studio(r,.065)+.20*max(0.,dot(n,key));
            c=matID<1.5?vec3(.057,.073,.086)+light*.27:
              matID<2.5?vec3(.15,.17,.19)+light*.74:
              matID<3.5?vec3(.36,.135,.029)+warm*light*.74:
              matID<4.5?vec3(.018,.023,.028)+light*.045:vec3(.018,.024,.029)+light*.12;
            c*=.92+.095*brushed;
            if(z<-.0215)c*=.58+.34*smoothstep(.04,.31,radial);
            if(abs(z+.021)<.0001&&radial<.48)c*=.47;
        }
    }else if(iPart==2)c=top(view);
    else if(iPart==3){
        bool ferro=iInstrument==2;
        vec3 r=reflect(-view,n);
        float fresnel=pow(1.-clamp(dot(view,n),0.,1.),4.);
        float ao=1.-.73*smoothstep(.36,.463,length(localPos.xy));
        vec3 base=ferro?vec3(sandFerroInkR,sandFerroInkG,sandFerroInkB):vec3(sandLiquidInkR,sandLiquidInkG,sandLiquidInkB);
        c=base+studio(r,ferro?.005:.015)*((ferro?.76:.34)+.38*fresnel);
        if(!ferro)c+=cold*.12*max(0.,dot(n,key));
        c*=ao;
    }else{
        // Stable stochastic coverage avoids inflating the whole bed to 1 px.
        if(coverage<1.&&fract(matID*133.71)>coverage)discard;
        vec2 p=gl_PointCoord*2.-1.;p.y=-p.y;
        float detail=crystal.z;
        if(detail>0.){
            vec2 axis=crystal.xy,across=vec2(-axis.y,axis.x);
            p+=across*dot(p,across)*detail*(.12+.26*fract(13.*matID));
            // Uneven planes chip two corners off the projected silhouette.
            vec2 q=vec2(dot(p,axis),dot(p,across));
            if(max(q.x+.74*q.y,-q.y+.61*q.x)>1.26-detail*(.22+.19*matID))discard;
        }
        float rr=dot(p,p);
        if(rr>1.)discard;
        vec3 n=basis()*vec3(p,sqrt(max(0.,1.-rr)));
        if(detail>0.){
            vec3 facets=floor(n*2.45+matID*7.)+.5-matID*7.;
            n=normalize(mix(n,facets/2.45,.87*detail));
        }
        c=grains(n,view,matID);
        float baseAO=1.-smoothstep(.0004,.0038,localPos.z);
        c*=1.-detail*(.035+.42*smoothstep(.15,.88,-n.z))-.17*baseAO;
        c+=warm*.14*smoothstep(.002,.025,-localPos.z);
        c/=1.+detail*.48*max(vec3(0),c-.67);
    }
    float blur=smoothstep(.048,.44,abs(focusDepth))*(.12+.84*smoothstep(1.,3.4,iSandCamera.z));
    float lens=clamp(blur+.18*iSandLens.y,0.,1.);
    float shutter=clamp(motion,0.,1.);
    color=vec4(c,shutter>.04&&shutter>lens*4.?.5-.5*shutter:.5+.5*lens);
}
#endif
