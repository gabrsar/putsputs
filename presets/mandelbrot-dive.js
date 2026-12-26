// @putsputs-direct-webgl
// @putsputs-blendable
// @putsputs-native-host-v1
const maze=Boolean((a.presetParams?.model??0)&1);
const colossal=a.presetParams?.model===2;
if (!s.surface) {
  const canvas=document.createElement('canvas');
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:true});
  if (!gl) throw Error('Mandelbrot requires WebGL 2');
  function compile(body,vertex){
    const program=gl.createProgram();
    for(const [type,src] of [
      [gl.VERTEX_SHADER,vertex||'void main(){gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,0.,1.);}'],
      [gl.FRAGMENT_SHADER,'precision highp float; out vec4 color;\n'+body]
    ]){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,'#version 300 es\n'+src);
      gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    return program;
  }

  // Cache the escape contours, edge light and coverage in one mipmapped texture.
  const size=p.width<500?512:2048;
  const texture=gl.createTexture(), target=gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texStorage2D(gl.TEXTURE_2D,1+Math.log2(size),gl.RGBA8,size,size);
  for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])
    gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER,target);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);
  const mandelbrot=`
    vec4 contours(vec2 uv){
      vec2 c=(uv-.5)*3.4-vec2(.65,0.);
      float q=dot(c-vec2(.25,0.),c-vec2(.25,0.));
      if(q*(q+c.x-.25)<.25*c.y*c.y || length(c+vec2(1.,0.))<.25) return vec4(0.);
      vec2 z=vec2(0.);
      for(int i=0;i<96;i++){
        z=vec2(z.x*z.x-z.y*z.y,2.*z.x*z.y)+c;
        float r=dot(z,z);
        if(r>256.){
          float t=float(i)+1.-log2(.5*log(r));
          float edge=smoothstep(3.,27.,t);
          float line=pow(.5+.5*cos(5.*t),6.);
          return vec4(.16+.34*cos(t*1.6)*.35+.49*line,edge,
                     .5+.5*sin(t*.72),1.);
        }
      }
      return vec4(0.);
    }`;
  const bake=compile(mandelbrot+`
    uniform float size;
    void main(){color=contours(gl_FragCoord.xy/size);}`);
  gl.uniform1f(gl.getUniformLocation(bake,'size'),size);
  gl.viewport(0,0,size,size);
  gl.drawArrays(gl.TRIANGLES,0,3);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  gl.deleteFramebuffer(target);
  gl.deleteProgram(bake);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);

  const program=compile(mandelbrot+`
    uniform float detail;
    uniform vec2 densityControl;
    uniform sampler2D field;
    uniform vec2 resolution;
    uniform vec4 motion;
    uniform float rush;
    uniform vec3 vault;
    uniform vec3 passage;
    uniform vec3 shadow, rim;
    uniform vec2 eye;
    uniform vec4 spin; // roll, yaw and lens displacement
    uniform vec4 layers[97]; // complex scale and center, relative to current slab
    uniform vec2 shape[97];  // thickness and palette
    mat2 turn(float t){
      float c=cos(t),s=sin(t);
      return mat2(c,s,-s,c);
    }
    // Concentric cylindrical shells with interrupted decks. Each ray crosses
    // a shell once, so distant architecture costs at most one lookup per shell.
    float hashTile(vec2 p){
      vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
      q+=dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    vec3 megastructure(vec3 ray,out float depth){
      float t=motion.x*.48;
      float radial=max(.00001,length(ray.xy));
      vec2 heading=ray.xy/radial;
      float along=dot(eye,heading);
      float off=dot(eye,eye)-along*along;
      vec3 ice=mix(vec3(.055,.62,1.),vec3(.24,1.,.76),.5+.5*sin(vault.y));
      vec3 amber=vec3(1.,.38,.095);
      vec3 fog=vec3(.058,.143,.26)+ice*.12;
      vec3 light=vec3(0.);
      depth=120.;
      for(int j=0;j<40;j++){
        float i=float(j), family=floor(i/5.), band=mod(i,5.);
        float radius=1.42+family*.86+band*.075;
        float d=(sqrt(max(.0,radius*radius-off))-along)/radial;
        if(d>115.)break;
        vec2 p=eye+ray.xy*d;
        float az=atan(p.y,p.x)/6.2831853+.5;
        float z=t+d*ray.z;
        float sector=az*12.+family*.137;
        float ring=z/3.6+family*.317;
        float bay=abs(fract(sector)-.5);
        float level=abs(fract(ring)-.5);
        float arch=level+.31*pow(2.*bay,4.);
        float rib=bay-.453+.008*band;
        float deck=arch-.447+.023*band;
        bool tower=abs(fract(sector*3.)-.5)>.478 && band>1.;
        bool bridge=abs(fract(ring*6.)-.5)>.465 && band>2.;
        if(max(deck,rib)<0. && !tower && !bridge)continue;
        float lod=clamp(log2(1.+d*280./resolution.y),0.,5.);
        vec2 panel=vec2(sector*2.,ring*4.);
        vec2 tile=floor(panel);
        float seed=hashTile(tile);
        vec2 cell=fract(panel)-.5;
        vec4 fractal=textureLod(field,vec2(.57,.5)+cell*.65,lod);
        if(fractal.a<.5 && deck<.09 && rib<.02 && !tower && !bridge)continue;
        float seam=min(.5-abs(cell.x),.5-abs(cell.y));
        float glow=exp(-90.*abs(deck))+.43*exp(-180.*abs(rib));
        float sun=.5+.5*cos(az*6.2831853+1.2);
        float metal=(.035+.19*sun)*(.52+seed*.64)*(.55+.45*smoothstep(.0,.016,seam));
        metal*=.55+.45*cos(band*.9);
        vec3 body=vec3(.38,.58,.75)*metal;
        body+=ice*(.035+.18*fractal.g)*fractal.r;
        body+=ice*glow*(.38+.42*vault.z);
        vec2 grid=vec2(sector*32.,ring*120.);
        vec2 windows=abs(fract(grid)-.5);
        float beacon=hashTile(floor(grid));
        float ports=(1.-smoothstep(.13,.28,windows.x))*(1.-smoothstep(.06,.19,windows.y));
        float wave=pow(.5+.5*cos(z*1.75-vault.y*5.+family),9.);
        // Merge subpixel windows into a luminous band in the distance.
        float resolved=1.-smoothstep(.22,1.,34.*d/(resolution.y*max(.18,radial)));
        vec3 lamps=mix(amber,ice,step(.89,beacon))*ports*step(.72,beacon);
        body+=mix(.029*mix(amber,ice,.4),lamps,resolved)
              *(1.45+wave*3.+motion.y)*exp(-.034*d);
        body+=amber*exp(-220.*abs(level-.444))*(.6+wave);
        float mist=1.-exp(-.074*d);
        light=mix(body,fog,mist);
        depth=d;
        break;
      }
      if(depth>115.)light=fog;
      light+=ice*(.16+.28*vault.z)*exp(-12.*radial);
      light+=vec3(1.,.79,.49)*exp(-85.*radial)*1.8;
      return light;
    }
    void main(){
      float travel=motion.x, hit=motion.y;
      vec2 screen=(gl_FragCoord.xy-.5*resolution)/resolution.y;
      float focal=.82-.145*rush;
      vec2 frame=gl_FragCoord.xy/resolution-.5;
      float edge=rush*smoothstep(.22,.69,length(frame));
      float focus=1.-smoothstep(.18,.56,length(frame));
      vec3 ray=normalize(vec3(screen+spin.zw,focal));
      ray.xy=turn(spin.x)*ray.xy;
      ray.yz=turn(motion.w)*ray.yz;
      ray.xy=turn(spin.y)*ray.xy;
      if(vault.x>.5){
        float dist;
        vec3 col=megastructure(ray,dist);
        gl_FragDepth=min(1.,dist/80.);
        color=vec4((1.-exp(-col*2.15))*(1.-.43*smoothstep(.23,.7,length(frame))),1.);
        return;
      }
      float dir=ray.z<0.?-1.:1.;
      float dz=max(abs(ray.z),.0001);
      // Derivatives must be taken before rays diverge in the slab loop.
      vec3 rx=dFdx(ray), ry=dFdy(ray);
      vec2 dx=rx.xy-ray.xy*(rx.z*dir/dz);
      vec2 dy=ry.xy-ray.xy*(ry.z*dir/dz);
      float lateral=length(ray.xy);
      const float gap=.145;
      float spread=mix(1.52,.53,passage.x)+1.65*pow(abs(sin(motion.w)),2.);
      spread=mix(spread,1.12-.29*passage.x,passage.z);
      // Only trace half and quarter floors. Fine seams are filtered in the
      // wall material instead of intersecting another set of thin slabs.
      // Blend the filtered camera angle with the actual viewing ray at the edges.
      float budget=densityControl.y;
      float flank=mix(densityControl.x,lateral,.24);
      vec3 angleWeight=smoothstep(vec3(.05,.20,.37)+.15*(1.-budget),
                                  vec3(.48,.72,.89)+.08*(1.-budget),vec3(flank));
      float reach=mix(7.,15.,budget);
      vec2 endDepth=reach*vec2(1.8,1.);
      vec2 startDepth=reach*vec2(.85,.38);
      float phase=fract(travel+.5)-.5;
      int stepId=ray.z<0.?-1:1;
      vec3 rgb=vec3(0.);
      float trans=1., distanceToWall=0.;
      int first=angleWeight.x>0.?min(0,int(ceil(dir*phase*4.-.5))):0;
      // In Labirinto each floor starts at the previous floor's end, even
      // while intermediate floors grow or shrink during a camera turn.
      bool fused=passage.z>.5;
      if(fused) first=-4;
      float previousEnd=-2.;
      for(int i=first;i<=192;){
        float depth=float(i)*.25-dir*phase;
        float interval=floor(float(i)*.25)+.5-dir*phase;
        float lodDepth=fused?interval:depth;
        vec2 levels=angleWeight.xy*(1.-smoothstep(startDepth,endDepth,vec2(lodDepth)));
        // Cull subdivisions that project to less than a pixel.
        float pixels=resolution.y*focal*lateral*dz/max(.01,lodDepth);
        levels*=smoothstep(vec2(.45,.9),vec2(2.,4.),vec2(pixels));
        float density=dot(levels,vec2(.58,.42));
        int base=int(floor(float(i)*.25));
        int k=48+base*stepId;
        float f=float(i-base*4)*.25;
        float visibility=f==0.?1.:(f==.5?levels.x:levels.y);
        int stride=levels.y>.001?1:(levels.x>.001?2:4);
        i=(i&(-stride))+stride;
        if(visibility<=.001) continue;
        float halfWidth;
        if(fused){
          float end=interval+(f<.5?-.25:.25)*levels.x
                            +((f==0.||f==.5)?-.125:.125)*levels.y;
          halfWidth=.5*(end-previousEnd);
          depth=previousEnd+halfWidth;
          previousEnd=end;
          if(end<=0.||halfWidth<.00001) continue;
          visibility=1.;
        }
        int next=k+stepId;
        vec2 material=shape[k];
        vec4 layer=layers[k];
        if(f>0.){
          layer=mix(layer,layers[next],f);
          material=mix(material,shape[next],f);
          // Stagger the ledges so their cross sections catch the light.
          float u=stepId>0?f:1.-f;
          float ridge=sin(3.141593*u);
          layer.xy*=1.+.058*sin(18.84956*u)+.035*sin(6.28319*u)
                    +ridge*(.07*sin(material.y*3.7)-.085);
          layer.zw+=.009*ridge*vec2(sin(material.y*2.),cos(material.y*3.));
          material.y+=.9*sin(12.56637*u)+.52*sin(18.84956*u);
        }
        if(!fused) halfWidth=material.x*(f>0. ? .135 : mix(.5,.18,density));
        float nearZ=max(0.,depth-halfWidth)*gap/dz;
        float farZ=(depth+halfWidth)*gap/dz;
        if(farZ*lateral<.012) continue;
        if(nearZ*lateral>1.55*spread+4.*passage.z) break;
        mat2 rot=mat2(layer.xy,-layer.y,layer.x)/spread;
        vec2 uv=rot*(eye+ray.xy*nearZ)+layer.zw;
        // Both endpoints inside the central disk: the entire ray segment is empty.
        vec2 c=(uv-.5)*3.4-vec2(.65,0.);
        if(dot(c,c)<.0529){
          vec2 endC=c+rot*ray.xy*((farZ-nearZ)*3.4);
          if(dot(endC,endC)<.0529) continue;
        }
        float footprint=nearZ*length(layer.xy)*float(textureSize(field,0).x)/(spread*resolution.y*focal);
        float lod=max(0.,log2(footprint/max(.42,dz)));
        // Blur distant contours in world units, preserving nearby filaments.
        float fogBlur=smoothstep(3.5,11.,nearZ);
        lod=max(lod,log2(1.+float(textureSize(field,0).x)*.004*fogBlur));
        lod+=edge*2.6;
        vec4 face=textureLod(field,uv,lod);
        // Resolve sub-texel filaments even where the cached alpha missed them.
        float refine=detail*(1.-smoothstep(.32,.88+.32*focus,footprint))*(1.-fogBlur)*(1.-edge)
                    *(1.-angleWeight.z*smoothstep(2.,8.,depth));
        // Use a wider coverage mask for empty texels; skip fully hollow layers.
        if(refine>.001 && (face.a>0. || textureLod(field,uv,2.).a>0.)){
          vec4 exact=contours(uv);
          float boundary=max(max(face.g,exact.g),abs(face.a-exact.a));
          float aaWeight=smoothstep(.43,.72,boundary)*smoothstep(.05,.55,focus)
                        *(1.-smoothstep(.32,.68,footprint/max(.45,dz)));
          if(aaWeight>.01 && detail>.5 && nearZ>.001){
            vec2 u=rot*(dx*.375+dy*.125)*nearZ;
            vec2 v=rot*(dy*.375-dx*.125)*nearZ;
            vec4 aa=.25*(contours(uv+u)+contours(uv-u)+contours(uv+v)+contours(uv-v));
            exact=mix(exact,aa,aaWeight);
          }
          face=mix(face,exact,refine);
        }
        float side=0., relief=0., wallZ=nearZ;
        vec3 wallLight=vec3(0.);
        if(face.a<.999){
          vec2 span=rot*ray.xy*min(farZ-nearZ,1.5*spread);
          float sideLod=max(lod,log2(1.+length(span)*40.));
          vec4 back=textureLod(field,uv+span,sideLod);
          vec4 middle=textureLod(field,uv+.5*span,sideLod);
          float wallDetail=(1.-passage.z)*refine*focus*(1.-smoothstep(.35,1.2,sideLod))
                          *smoothstep(0.,.12,max(back.a,middle.a));
          if(wallDetail>.001 && max(back.a,middle.a)>.001){
            back=mix(back,contours(uv+span),wallDetail);
            middle=mix(middle,contours(uv+.5*span),wallDetail);
          }
          side=max(back.a,middle.a);
          relief=.46*middle.r+.32*back.r+.41*middle.g+.18*back.g;
          if(passage.z>.5 && side>.005){
            // Find the first solid boundary along the ray through this slab.
            float lo=middle.a>.35 ? 0. : .5, hi=lo+.5;
            float wallLod=min(lod+.35,3.);
            for(int b=0;b<6;b++){
              float m=.5*(lo+hi);
              if(textureLod(field,uv+m*span,wallLod).a>.45) hi=m;
              else lo=m;
            }
            wallZ+=hi*min(farZ-nearZ,1.5*spread);
            float h=clamp(.5+.5*(wallZ*dz/gap-depth)/halfWidth,0.,1.);
            vec2 at=uv+hi*span;
            float e=exp2(wallLod+1.)/float(textureSize(field,0).x);
            vec2 ex=vec2(e,0.),ey=ex.yx;
            vec2 normal=vec2(textureLod(field,at-ex,wallLod).a-textureLod(field,at+ex,wallLod).a,
                             textureLod(field,at-ey,wallLod).a-textureLod(field,at+ey,wallLod).a);
            float diffuse=clamp(dot(normal,vec2(-.62,.78)),0.,1.);
            float bevel=1.-smoothstep(.0,.095,min(h,1.-h));
            float shade=(.13+.42*diffuse)*(.47+.53*h);
            wallLight=mix(shadow,rim,.28+.38*h)*shade+rim*(.06+.44*bevel);
            // Shallow highlights preserve relief without a dark separation.
            float resolved=angleWeight.z*smoothstep(5.,24.,pixels);
            wallLight+=rim*(.07+.12*material.x)*resolved*(1.-smoothstep(.0,.08,abs(h-.57)));
          }
        }
        float fade=(1.-smoothstep(35.,48.,depth))*(1.-smoothstep(1.18,1.55,nearZ*lateral/(spread+2.6*passage.z)));
        fade*=visibility;
        float hue=.5+.5*cos(material.y+face.b*1.6);
        vec3 tint=mix(shadow,rim,hue);
        vec3 light=tint*(face.r+.64*face.g)+vec3(1.,.51,.19)*face.g*face.g;
        light+=vec3(.06,.024,.14)*face.a;
        if(passage.z>.5){
          light+=side*(1.-face.a)*wallLight;
          nearZ=mix(nearZ,wallZ,1.-face.a);
        }else{
          light+=side*(1.-face.a)*((.11+relief)*tint+vec3(.045,.009,.09));
          light+=density*(.12+.33*face.g)*rim*abs(face.a-side)*(1.-face.a);
        }
        light*=mix(1.,f==0. ? 1.22 : .67+.19*cos(f*12.56637),density);
        // Additional contour lines follow the fractal, fading below pixel size.
        float bands=angleWeight.z*smoothstep(4.,20.,pixels)*face.a;
        float ridge=.5+.5*cos(38.*face.b+material.y);
        light+=bands*(.18*rim*pow(ridge,5.)-.20*(1.-ridge)*light);
        rgb+=trans*fade*light*(1.36+.55*motion.z+.38*hit)/(1.+.31*nearZ);
        float opacity=fade*max(face.a,side);
        distanceToWall+=trans*opacity*nearZ;
        trans*=1.-opacity;
        if(trans<.005) break;
      }
      // Geometrically spaced ranges keep the vanishing point small.
      if(trans>.005 && lateral<.36){
        for(int j=0;j<76;j++){
          float stride=j<24?4.:(j<50?16.:64.);
          float start=j<24?36.:(j<50?96.:352.);
          float offset=start+stride*float(j<24?j:(j<50?j-24:j-50));
          float id=stride*floor((travel+dir*offset)/stride+.5);
          float depth=abs(id-travel);
          float dist=depth*gap/dz;
          float fade=smoothstep(start,start+stride*2.,depth)
                    *(1.-smoothstep(j<24?116.:(j<50?416.:1472.),j<24?128.:(j<50?480.:1920.),depth));
          vec2 point=turn(.028*id+.4*sin(.09*id))*(eye+ray.xy*dist);
          vec2 uv=vec2(.62,.5)+point/(3.4*spread);
          vec4 endLayer=layers[stepId>0?96:0];
          mat2 endRot=mat2(endLayer.xy,-endLayer.y,endLayer.x);
          uv=mix(uv,endLayer.zw+endRot*(eye+ray.xy*dist)/spread,passage.y);
          vec4 ring=textureLod(field,uv,clamp(log2(dist*420./resolution.y),.5,4.));
          float weight=trans*fade;
          vec3 tint=mix(shadow,rim,.5+.5*sin(.19*id));
          rgb+=weight*tint*(ring.r+.65*ring.g+.09*ring.a)/(1.+.12*dist);
          distanceToWall+=weight*ring.a*dist;
          trans*=1.-fade*ring.a;
          if(trans<.005) break;
        }
      }
      // Concentric perforated shells extend the view between slabs.
      float remaining=trans;
      if(trans>.005 && lateral>.5){
        for(int j=0;j<5;j++){
          float dist=(5.+1.65*float(j))/lateral;
          vec2 wall=eye+ray.xy*dist;
          vec2 tile=vec2(atan(wall.y,wall.x)*1.59154943,(travel*gap+ray.z*dist)*.48);
          vec2 uv=.5+.52*(fract(tile+float(j)*vec2(.37,.23))-.5);
          vec4 vein=textureLod(field,uv,1.+.48*float(j));
          float weight=remaining*smoothstep(.5,.93,lateral);
          rgb+=weight*vec3(.32,.56,.87)*(.25*vein.a+vein.r+vein.g);
          distanceToWall+=weight*vein.a*dist;
          remaining-=weight*vein.a;
          if(remaining<.005) break;
        }
      }
      rgb+=trans*(vec3(.035,.012,.086)+vec3(.12,.32,.64)*exp(-24.*lateral));
      distanceToWall+=remaining*mix(70.,14.,lateral);
      gl_FragDepth=min(1.,distanceToWall/80.);
      float haze=1.-exp(-(.109+.067*lateral)*max(0.,distanceToWall-.32));
      vec3 sky=.29*shadow+.23*rim+vec3(.025,.045,.11);
      sky+=.14*rim*exp(-abs(lateral-.13)*12.);
      sky=mix(sky,vec3(.012,.021,.056),exp(-18.*lateral));
      rgb=mix(rgb,sky*(.84+.12*hit),haze);
      float vignette=.74*smoothstep(.10,.92,rush)*smoothstep(.19,.62,length(frame));
      color=vec4((1.-exp(-rgb*1.6))*(1.-vignette),1.);
    }`);
  // Project wind streaks in the same world as the slabs, including the reverse view.
  const dust=compile(`
    in vec2 local;
    in vec3 glow;
    void main(){
      float r=dot(local,local);
      color=vec4(glow*(.28*exp(-4.*r)+.72*exp(-19.*r)),1.);
    }`,`
    uniform vec4 camera;
    uniform vec2 slope;
    uniform vec2 eye;
    uniform vec4 spin;
    uniform vec2 viewport;
    out vec2 local;
    out vec3 glow;
    float hash(float n){
      vec3 p=fract(vec3(n)*vec3(.1031,.1030,.0973));
      p+=dot(p,p.yzx+33.33);
      return fract((p.x+p.y)*p.z);
    }
    mat2 turn(float t){return mat2(cos(t),sin(t),-sin(t),cos(t));}
    vec3 view(vec3 v){
      v.xy=turn(-spin.y)*v.xy;
      v.yz=turn(-camera.z)*v.yz;
      v.xy=turn(-spin.x)*v.xy;
      return v;
    }
    void main(){
      float n=float(gl_InstanceID)+1., t=camera.x, airflow=camera.y;
      float speed=hash(n+79.);
      float angle=6.283*hash(n)+.15*sin(t*.36+n);
      vec2 xy=vec2(cos(angle),sin(angle))*(.035+.52*pow(hash(n+163.),1.65));
      float range=n>1950.?3.5:1.;
      xy=xy*range-eye;
      float velocity=(.64+.83*speed)/range;
      float z=mod(hash(n+391.)*12.*range-t*velocity,12.*range)-6.*range;
      vec3 v=view(vec3(xy+slope*z,z));
      float d=max(.04,v.z);
      vec2 center=v.xy/d;
      vec3 wind=view(normalize(vec3(-slope,-1.)));
      vec2 flow=wind.xy-center*wind.z;
      float size=clamp(.00165/d,1.45/viewport.y,.009);
      float tail=min(.39,length(flow)*velocity*(.012+.098*airflow)/d);
      local=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
      vec2 axis=flow/max(.00001,length(flow));
      vec2 offset=mat2(axis,-axis.y,axis.x)*(local*vec2(size+tail,size));
      vec2 pos=((.82-.145*camera.w)*center+offset-spin.zw)*2.*viewport.y/viewport;
      gl_Position=vec4(pos,length(v)*.025-1.,1.);
      glow=.68*mix(vec3(.44,.8,1.),vec3(1.,.86,.71),hash(n+17.))
          *smoothstep(.04,.19,v.z)*(1.-smoothstep(1.,5.,d/range))*(.66+.29*airflow+.55*exp(-2.*d))/sqrt(range);
    }`);
  s.wind={dust,camera:gl.getUniformLocation(dust,'camera'),viewport:gl.getUniformLocation(dust,'viewport')};
  s.wind.spin=gl.getUniformLocation(dust,'spin');
  s.wind.slope=gl.getUniformLocation(dust,'slope');
  s.wind.eye=gl.getUniformLocation(dust,'eye');
  s.surface={canvas,gl,program,res:gl.getUniformLocation(program,'resolution'),
             detail:gl.getUniformLocation(program,'detail'),
             densityControl:gl.getUniformLocation(program,'densityControl'),
             spin:gl.getUniformLocation(program,'spin'),
             eye:gl.getUniformLocation(program,'eye'),
             motion:gl.getUniformLocation(program,'motion'),
             rush:gl.getUniformLocation(program,'rush'),
             vault:gl.getUniformLocation(program,'vault'),
             passage:gl.getUniformLocation(program,'passage'),
             shadow:gl.getUniformLocation(program,'shadow'),rim:gl.getUniformLocation(program,'rim'),
             layers:gl.getUniformLocation(program,'layers[0]'), shape:gl.getUniformLocation(program,'shape[0]')};
  s.dispose=()=>{
    gl.deleteTexture(texture);
    gl.deleteProgram(dust);
    gl.deleteProgram(program);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
  s.layers=new Float32Array(97*4);
  s.shape=new Float32Array(97*2);
  s.travel=1.3; s.gust=s.low=s.hit=s.energy=s.mid=s.cycle=s.morph=0;
}
const {canvas,gl,program,res,motion}=s.surface;
// The stage stretches this surface to the viewport. Keep both variants
// within a Full HD pixel budget, including on portrait and ultrawide screens.
const budgetScale=Math.sqrt((1920*1080)/Math.max(1,p.width*p.height));
const scale=Math.min(a.shaderScale??1,budgetScale);
const w=Math.max(1,Math.round(p.width*scale)), h=Math.max(1,Math.round(p.height*scale));
if(canvas.width!==w) canvas.width=w;
if(canvas.height!==h) canvas.height=h;
const dt=Math.min(.1,a.analysisDt??a.dt??1/60);
const bass=a.bass||0;
s.low+=(bass-s.low)*(1-Math.exp(-dt/.31));
const attack=Math.min(1,Math.max(0,bass-s.low)*3.4+.16*bass);
s.hit+=(attack-s.hit)*(1-Math.exp(-dt/(attack>s.hit ? .035 : .19)));
s.energy+=((a.rhythm?.energy??s.low)-s.energy)*(1-Math.exp(-dt/.35));
// a.dt already carries the shared tempo adjustment.
const step=Math.min(.1,a.dt??1/60);
s.mid+=((a.mid||0)-s.mid)*(1-Math.exp(-dt/1.45));
// Exact critically damped response. The walls retain momentum between beats.
s.inertia??={};
function glide(key,target,tau){
  const state=s.inertia[key]??={value:target,velocity:0};
  const delta=state.value-target, decay=Math.exp(-step/tau);
  const slope=state.velocity+delta/tau;
  state.value=target+(delta+slope*step)*decay;
  state.velocity=(state.velocity-slope*step/tau)*decay;
  return state.value;
}
const weight=glide('bass',s.hit,.39);
// Vary the length and intensity of each descent independently of frame rate.
s.section??=0;
s.elapsed??=0;
const pick=offset=>{
  const v=Math.sin((s.section+offset)*137.41)*43758.5453;
  return v-Math.floor(v);
};
const hold=7+7*pick(1), rush=3+4*pick(2), turnTime=10+7*pick(3);
const ramp=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
s.elapsed+=step*(.92+.26*s.energy);
const t=s.elapsed-hold;
const pulse=Math.sin(Math.PI*ramp((t-3)/rush));
const squeeze=glide('squeeze',ramp(t/3)*(1-ramp((t-3-rush)/3))*(.86+.14*pick(4))
  *(1-(pick(6)>.52 ? .37 : .06)*pulse*pulse),.68);
const turnPhase=(t-6-rush)/turnTime;
const aligned=glide('alignment',maze ? 0 : 1-ramp(t/3)+ramp((turnPhase-.76)/.24),.92);
const descent=(maze ? 1.72+2.6*s.energy : .36+1.58*s.energy+.43*weight)*(1-.58*aligned)
  +squeeze*squeeze*(2.6+2.4*pick(5)+3*s.energy);
const fallSpeed=glide('speed',descent*(a.presetParams?.descentPace??1),.77);
const advance=step*fallSpeed;
// Airflow follows the actual descent. The lens also responds to acceleration.
s.gust+=step*.48+advance*.91;
const boost=Math.min(1,Math.max(0,fallSpeed/8+.092*s.inertia.speed.velocity));
const rushLens=glide('lens',boost,.14)*(a.reducedMotion ? .2 : 1);
const drive=Math.max(0,Math.min(1,(s.energy-.14)/.38));
const twist=glide('twist',(maze ? .095 : .8)*(.16+.84*drive*drive*(3-2*drive))*(1-.98*aligned),1.12);
// Accumulate only the new turn. Scaling absolute travel would spin the
// entire tunnel on energy changes after a long descent.
s.heading??=.21*s.travel;
s.heading+=.21*advance*twist;
s.travel+=advance;
// Smooth seeded changes of direction, shared by the camera and wind.
s.flight??=0;
s.flight+=step*(.16+.07*s.energy);
const noise=(t)=>{
  const n=Math.floor(t), f=t-n;
  const sample=i=>{const v=Math.sin(i*127.1+31.7)*43758.5453;return 2*(v-Math.floor(v))-1;};
  return sample(n)+(sample(n+1)-sample(n))*f*f*(3-2*f);
};
// Continuous turbulence in screen space, shared by the walls and wind.
const turbulence=a.reducedMotion ? 0 : ramp((fallSpeed-1.65)/5.1);
s.shakeTime=(s.shakeTime??0)+step*(8+7*turbulence);
const amplitude=.006*turbulence*(a.presetParams?.turbulenceShake??1);
const shakeX=amplitude*(.72*noise(s.shakeTime)+.28*noise(1.61*s.shakeTime+91));
const shakeY=amplitude*(.76*noise(1.13*s.shakeTime+33)+.24*noise(1.77*s.shakeTime+61));
s.cycle=2*Math.PI*Math.max(0,Math.min(1,turnPhase));
s.roll??=0;
s.roll+=step*glide('rollRate',(.09+.16*s.energy)*(.35+1.55*noise(s.flight+5))*(1-.86*aligned),.94);
let roll=s.roll+.025*weight, yaw=.42*noise(s.flight*.63+31);
// One lateral camera offset for both passes keeps nearby objects moving together.
const sway=(1-.78*aligned)*(1-.76*squeeze);
const eyeX=colossal ? .78*Math.sin(.54*s.flight+.8) : sway*(.083*Math.sin(s.flight*1.93)+.018*Math.sin(s.flight*4.1));
const eyeY=colossal ? .55*Math.cos(.77*s.flight) : sway*(.065*Math.cos(s.flight*1.51)+.012*Math.sin(s.flight*3.3));
s.morph+=step*(.036+.17*s.mid);
// Hold briefly at either end of the turn, while the fall continues.
const swing=Math.max(0,Math.min(1,.46-.69*Math.cos(s.cycle)));
let pitch=glide('pitch',3.08*swing*swing*(3-2*swing)+.08*Math.sin(s.cycle*2),.46)+.025*weight;
// A winding shaft in world space. Look ahead to the next bend and cancel
// the axial rotation so taking a turn doesn't spin the horizon.
const pathX=z=>1.31*Math.sin(.129*z)+.56*Math.sin(.257*z+.84)+.67*noise(z*.067+12);
const pathY=z=>1.22*Math.sin(.167*z+1.73)+.49*Math.cos(.289*z)+.74*noise(z*.083+41);
const originX=maze ? pathX(s.travel) : 0, originY=maze ? pathY(s.travel) : 0;
if(maze){
  const ahead=2.8;
  const dx=pathX(s.travel+ahead)-originX, dy=pathY(s.travel+ahead)-originY;
  yaw=Math.atan2(dx,-dy);
  pitch=Math.atan2(Math.hypot(dx,dy),ahead*.145);
  roll=-yaw+.045*noise(s.flight)+.012*weight;
}
// One bank into a full roll, a small overshoot, then level out. Resetting
// the section subtracts exactly one revolution, even if frame times vary.
if(colossal){
  pitch=.16+.95*Math.pow(.5-.5*Math.cos(s.flight*.92+.33*noise(s.flight*.43)),2);
  yaw=.36*Math.sin(.46*s.flight);
  roll=.07*s.flight+.14*Math.sin(.77*s.flight);
}else if(!a.reducedMotion){
  const spinTime=t-3.2-rush*.32;
  const duration=2.15+1.35*pick(8);
  const u=spinTime/duration;
  const sign=pick(9)<.5 ? -1 : 1;
  roll+=sign*(2*Math.PI*ramp(u)-.18*Math.sin(Math.PI*ramp((u+.35)/.35))
    +.24*Math.sin(Math.PI*ramp((u-.81)/.62)));
}
// Move the passage within the main cardioid c = u/2 - u²/4.
// Layer identities stay fixed in world space as the visible window advances.
for(let k=0;!colossal && k<97;k++){
  const id=Math.floor(s.travel+.5)+k-48;
  const sampleId=id+(s.travel-id)*aligned*.97;
  const phase=sampleId*.091+s.morph;
  const radius=(.44+.14*Math.sin(.047*sampleId+s.morph*.61)+.065*s.mid)*(1-.42*squeeze);
  const x=radius*Math.cos(phase),y=radius*Math.sin(phase);
  const angle=s.heading+twist*(.21*(id-s.travel)+1.47*Math.sin(id*.107)
    +.53*Math.sin(phase)+.19*s.mid*Math.sin(.64*id));
  const scale=(.94+.22*Math.sin(sampleId*.152+s.morph)+.09*weight*Math.cos(sampleId*.45))/3.4;
  s.layers[4*k]=scale*Math.cos(angle);
  s.layers[4*k+1]=scale*Math.sin(angle);
  s.layers[4*k+2]=.5+(.65+.5*x-.25*(x*x-y*y))/3.4;
  s.layers[4*k+3]=.5+(.5*y-.5*x*y)/3.4;
  if(maze){
    const dx=pathX(id)-originX, dy=pathY(id)-originY;
    const width=1.12-.29*squeeze;
    s.layers[4*k+2]-=(s.layers[4*k]*dx-s.layers[4*k+1]*dy)/width;
    s.layers[4*k+3]-=(s.layers[4*k+1]*dx+s.layers[4*k]*dy)/width;
  }
  s.shape[2*k]=.19+.24*weight+.11*s.hit+.065*Math.sin(id*1.7);
  s.shape[2*k+1]=id*.36+.83*Math.sin(phase)+1.4*noise(id*.085+11);
}
if(turnPhase>=1){s.section++;s.elapsed=0;}
gl.viewport(0,0,w,h);
gl.useProgram(program);
gl.uniform2f(res,w,h);
s.detail??=1;
s.detail+=(Math.min(1,(a.shaderTier??3)/2)-s.detail)*(1-Math.exp(-dt/.3));
gl.uniform1f(s.surface.detail,s.detail);
// The shared quality controller already tracks frame time. Ease tier changes
// separately from camera turns, including when the visual clock is paused.
const sideView=Math.abs(Math.sin(pitch));
const budget=(a.shaderTier??3)/3;
s.sideView??=sideView;
s.layerBudget??=budget;
s.sideView+=(sideView-s.sideView)*(1-Math.exp(-dt/.24));
s.layerBudget+=(budget-s.layerBudget)*(1-Math.exp(-dt/.85));
gl.uniform2f(s.surface.densityControl,s.sideView,s.layerBudget);
gl.uniform4f(motion,s.travel,s.hit,a.treble||0,pitch);
gl.uniform1f(s.surface.rush,rushLens);
gl.uniform3f(s.surface.vault,colossal?1:0,s.flight,weight);
gl.uniform3f(s.surface.passage,squeeze,aligned,maze?1:0);
// Separate hue drift and contrast so successive passages have different palettes.
s.colorTime??=0;
s.colorTime+=step*(.067+.047*s.mid+.035*s.energy);
s.hue??=4.55;
s.hue+=step*glide('hueRate',(.13+.09*s.mid+.06*s.energy)
  *(.46+1.48*noise(s.colorTime*.83+43)),1.18);
const hue=s.hue;
const contrast=1.83+1.12*noise(.69*s.colorTime+71)+.33*weight;
function pigment(location,angle,gain){
  const channel=offset=>.028+gain*Math.pow(.5+.5*Math.cos(angle+offset),(a.presetParams?.divePaletteFocus??2.2));
  gl.uniform3f(location,channel(0),channel(-2.0944),channel(2.0944));
}
pigment(s.surface.shadow,hue,.78);
pigment(s.surface.rim,hue-contrast,1.06);
gl.uniform4f(s.surface.spin,roll,yaw,shakeX,shakeY);
gl.uniform2f(s.surface.eye,eyeX,eyeY);
gl.uniform4fv(s.surface.layers,s.layers);
gl.uniform2fv(s.surface.shape,s.shape);
gl.enable(gl.DEPTH_TEST);
gl.depthFunc(gl.ALWAYS);
gl.drawArrays(gl.TRIANGLES,0,3);
const wind=s.wind;
gl.useProgram(wind.dust);
gl.uniform4f(wind.camera,s.gust,Math.min(1,fallSpeed/8),pitch,rushLens);
gl.uniform2f(wind.eye,eyeX,eyeY);
gl.uniform4f(wind.spin,roll,yaw,shakeX,shakeY);
const slope=maze ? Math.tan(pitch) : 0;
gl.uniform2f(wind.slope,slope*Math.sin(yaw),-slope*Math.cos(yaw));
gl.uniform2f(wind.viewport,w,h);
gl.depthFunc(gl.LESS);
gl.depthMask(false);
gl.enable(gl.BLEND);
gl.blendFunc(gl.ONE,gl.ONE);
gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,colossal ? 1250 : 3450);
gl.disable(gl.BLEND);
gl.depthMask(true);
gl.disable(gl.DEPTH_TEST);
if(a.directWebGL&&a.presentWebGL) a.presentWebGL(canvas);
else p.drawingContext.drawImage(canvas,0,0,p.width,p.height);
