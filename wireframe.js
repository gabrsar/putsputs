const Wireframe = (() => {
  const makeCanvas=()=>typeof document==='undefined'?new OffscreenCanvas(1,1):document.createElement('canvas');
  const tau = 2 * Math.PI;
  const frequencies = [32, 75, 180, 460, 1200, 3600, 15000];
  const hues = [16, 43, 145, 184, 226, 291];

  // The option order matches the shape row in preset-settings.js.
  const shapes = ['sphere', 'octahedron', 'rounded-cube', 'torus', 'cube',
    'tetrahedron', 'icosahedron', 'dodecahedron', 'mobius'];
  const shapeMask = (1 << (shapes.length - 1)) - 1;
  const pulseTogether = shapeMask + 1;
  const concentricMesh = pulseTogether << 1;
  const radialMesh = pulseTogether << 2;
  const fullMesh = pulseTogether << 3;
  const hideCore = fullMesh << 1;
  const wireCore = fullMesh << 2;
  const accentPoints = fullMesh << 3;
  const accentLines = fullMesh << 4;
  const persistence = fullMesh << 5;
  const astigmatism = fullMesh << 6;
  const chromaticAberration = fullMesh << 7;
  const bloom = fullMesh << 8;
  const hideMesh = fullMesh << 9;
  const expandOnly = fullMesh << 10;
  const contractOnly = fullMesh << 11;
  const opticsMask = persistence | astigmatism | chromaticAberration | bloom;
  const spectrumBands = 96;
  const spectrumPeriod = 12;
  const add = (a, b) => a.map((value, i) => value + b[i]);
  const sub = (a, b) => a.map((value, i) => value - b[i]);
  const mul = (a, scale) => a.map(value => value * scale);
  const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
  const cross = ([x,y,z], [u,v,w]) => [y*w-z*v,z*u-x*w,x*v-y*u];
  const unit = a => mul(a, 1 / Math.hypot(...a));

  function patch(mesh, columns, rows, sample, band, seam = null, face = false) {
    const first = mesh.vertices.length;
    const count = seam ? columns : columns + 1;
    const id = (i, j) => seam && i === columns
      ? first + seam(j, rows) * count : first + j * count + i;
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i < count; i++) {
        mesh.vertices.push(sample(i / columns, j / rows));
      }
    }
    if (!mesh.edges) return;
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i <= columns; i++) {
        const start = id(i,j);
        if (i < columns) {
          const rim = face && j === rows;
          mesh.edges.push([start,id(i+1,j),band((i+.5)/columns,j/rows),rim ? 0 : concentricMesh]);
        }
        if (j < rows && i < count) {
          mesh.edges.push([start,id(i,j+1),band(i/columns,(j+.5)/rows),radialMesh]);
        }
        if (mesh.tiles && i < columns && j < rows) {
          mesh.tiles.push([start,id(i+1,j),id(i+1,j+1),id(i,j+1),band((i+.5)/columns,(j+.5)/rows)]);
        }
      }
    }
  }

  function polyhedron(shape) {
    const signs = [-1, 1];
    const phi = (1 + Math.sqrt(5)) / 2;
    const vertices = [];
    for (const x of signs) for (const y of signs) for (const z of signs) {
      if (shape === 'cube' || shape === 'dodecahedron' || (shape === 'tetrahedron' && x*y*z > 0)) {
        vertices.push([x,y,z]);
      }
    }
    for (let axis = 0; axis < 3; axis++) {
      for (const x of signs) {
        if (shape === 'octahedron') vertices.push([0,1,2].map(i => i === axis ? x : 0));
        for (const y of signs) {
          if (shape === 'icosahedron') vertices.push([0,x,y*phi].map((_,i,values) => values[(i+axis)%3]));
          if (shape === 'dodecahedron') vertices.push([0,x/phi,y*phi].map((_,i,values) => values[(i+axis)%3]));
        }
      }
    }
    const points = vertices.map(point => mul(unit(point), 1.12));
    const faces = new Map();
    for (let i = 0; i < points.length; i++) for (let j = i+1; j < points.length; j++) {
      for (let k = j+1; k < points.length; k++) {
        const n = cross(sub(points[j],points[i]),sub(points[k],points[i]));
        if (Math.hypot(...n) < 1e-6) continue;
        const normal = mul(unit(n), Math.sign(dot(n,points[i])));
        const offset = dot(normal,points[i]);
        const distances = points.map(point => dot(normal,point)-offset);
        if (offset < 1e-6 || distances.some(distance => distance > 1e-6)) continue;
        const indices = distances.flatMap((distance,index) => Math.abs(distance) < 1e-6 ? [index] : []);
        const key = indices.join(',');
        if (faces.has(key)) continue;
        const center = mul(normal,offset);
        const x = unit(sub(points[i],center)), y = cross(normal,x);
        const angle = index => Math.atan2(dot(points[index],y),dot(points[index],x));
        indices.sort((a,b) => angle(a)-angle(b));
        faces.set(key,{normal,center,points:indices.map(index => points[index])});
      }
    }
    const ordered = Array.from(faces.values());
    if (shape !== 'cube') return ordered;
    // Follow shared edges as the spectrum travels across all six faces.
    const normals = [[1,0,0],[0,1,0],[-1,0,0],[0,0,1],[0,-1,0],[0,0,-1]];
    return normals.map(normal => ordered.find(face => dot(face.normal,normal) > .99));
  }

  // A ring, column or face shares one set of motion values per band.
  function bindMotion(mesh) {
    const bands = new Map();
    for (const vertex of mesh.vertices) {
      const {band} = vertex;
      let motion = bands.get(band);
      if (!motion) {
        motion = {band, strength:0, rootStrength:0, direction:0, relief:0};
        bands.set(band,motion);
      }
      vertex.motion = motion;
    }
    mesh.motionBands = Array.from(bands.values());
    return mesh;
  }

  function build(shape, detailed, kind = 'solid', sparse = false) {
    const pointsOnly = kind === 'points', linesOnly = kind === 'lines';
    const mesh = {vertices: [], edges: pointsOnly ? null : [], tiles: kind === 'solid' ? [] : null};
    if (shape === 'sphere' || shape === 'rounded-cube') {
      const band = (_,v) => v*(hues.length-1)/hues.length;
      const columns = pointsOnly ? (sparse ? 64 : detailed ? 192 : 112)
        : linesOnly ? (sparse ? 40 : detailed ? 112 : 64) : (sparse ? 24 : detailed ? 60 : 40);
      patch(mesh, columns, columns/2, (u,v) => {
        const latitude = Math.PI*v;
        const direction = [Math.sin(latitude)*Math.cos(tau*u),Math.cos(latitude),Math.sin(latitude)*Math.sin(tau*u)];
        const rounded = shape === 'rounded-cube';
        const radius = rounded ? .73 / Math.hypot(...direction.map(x => x**4))**.25 : 1;
        const normal = rounded ? unit(direction.map(x => x**7)) : direction;
        return {point:mul(direction,radius),normal,band:band(u,v),weight:.16};
      }, band, j => j);
    } else if (shape === 'torus' || shape === 'mobius') {
      const mobius = shape === 'mobius';
      const band = u => u;
      const columns = pointsOnly ? (sparse ? 72 : detailed ? 216 : 120)
        : linesOnly ? (sparse ? 48 : detailed ? 120 : 72) : (sparse ? 30 : detailed ? 72 : 48);
      const rows = pointsOnly ? (sparse ? 24 : detailed ? 72 : 40)
        : linesOnly ? (mobius ? (detailed ? 24 : 14) : (detailed ? 42 : 26))
        : (mobius ? 8 : 20);
      patch(mesh, columns, rows, (u,v) => {
        const angle = tau*u, c = Math.cos(angle), s = Math.sin(angle);
        const section = mobius ? angle/2 : tau*v;
        const width = mobius ? .31*(2*v-1) : .29;
        const radius = .83 + width*Math.cos(section);
        const point = [radius*c,width*Math.sin(section),radius*s];
        if (!mobius) {
          return {point,normal:[c*Math.cos(section),Math.sin(section),s*Math.cos(section)],
            band:band(u),weight:.15,center:[.83*c,0,.83*s]};
        }
        const tangent = [-radius*s-width*.5*Math.sin(section)*c,
          width*.5*Math.cos(section),radius*c-width*.5*Math.sin(section)*s];
        const across = [c*Math.cos(section),Math.sin(section),s*Math.cos(section)];
        return {point,normal:unit(cross(tangent,across)),band:band(u),
          weight:.15*Math.cos(section),center:[.83*c,0,.83*s]};
      }, band, (j,rows) => mobius ? rows-j : j);
    } else {
      const faces = polyhedron(shape);
      const sides = faces.reduce((total,face) => total+face.points.length,0);
      const steps = pointsOnly ? Math.floor(Math.sqrt((sparse ? 2400 : detailed ? 20500 : 6200)/sides))
        : linesOnly ? (detailed ? 9 : 6) : (detailed ? 5 : 3);
      faces.forEach((face,index) => {
        const band = (index % hues.length)/hues.length;
        const {normal, center, points} = face;
        points.forEach((start,i) => {
          const end = points[(i+1)%points.length];
          patch(mesh, steps, steps, (u,v) => {
            const edge = add(mul(start,1-u),mul(end,u));
            return {point:add(mul(center,1-v),mul(edge,v)),normal,band,weight:.28*(1-v*v)};
          }, () => band, null, true);
        });
      });
    }
    if (!pointsOnly) return bindMotion(mesh);
    const unique = new Map();
    for (const vertex of mesh.vertices) {
      const key = vertex.point.map(value => Math.round(value*1e5)).join(',');
      if (unique.has(key)) continue;
      const [x,y,z] = vertex.point;
      vertex.ridge = 22*x+13*y-17*z;
      vertex.texture = 41*x-29*y+23*z;
      unique.set(key,vertex);
    }
    mesh.vertices = Array.from(unique.values());
    return bindMotion(mesh);
  }

  function readLevels(a, s) {
    const levels = s.levels ??= new Float32Array(hues.length);
    const groups = Object.values(a.groups ?? {});
    const dt = Math.max(0, Math.min(.1, a.analysisDt ?? a.dt ?? 1 / 60));
    for (let i = 0; i < levels.length; i++) {
      const low = frequencies[i], high = frequencies[i + 1];
      let total = 0, weight = 0;
      for (const group of groups) {
        const overlap = Math.max(0, Math.log(Math.min(high, group.high) / Math.max(low, group.low)));
        if (!overlap) continue;
        const db = group.db ?? -120;
        const volume = group.recordedLevel ?? (a.visualLevel ? a.visualLevel(db) : (db + 80) / 55);
        total += (group.enabled ? Math.max(0, Math.min(1, volume)) : 0) * overlap;
        weight += overlap;
      }
      const target = weight ? total / weight : 0;
      levels[i] += (target - levels[i]) * -Math.expm1(-dt / (target > levels[i] ? .045 : .22));
    }
    return levels;
  }

  function readSpectrum(a, s) {
    const values = s.spectrum ??= new Float32Array(spectrumBands);
    const magnitudes = a.detailMagnitude, hz = a.detailBinHz;
    if (!magnitudes?.length || !(hz > 0)) {
      values.fill(0);
      return values;
    }
    const smoothing = -Math.expm1(-Math.min(.1,a.analysisDt ?? a.dt ?? 1/60)/.08);
    for (let group = 0; group < hues.length; group++) {
      const count = spectrumBands/hues.length;
      const low = frequencies[group], high = frequencies[group+1];
      for (let i = 0; i < count; i++) {
        const first = Math.min(magnitudes.length-1,Math.round(low*(high/low)**(i/count)/hz));
        const last = Math.min(magnitudes.length-1,Math.round(low*(high/low)**((i+1)/count)/hz));
        let peak = 0;
        for (let bin = first; bin <= last; bin++) peak = Math.max(peak,magnitudes[bin] || 0);
        const volume = Math.min(1,Math.log1p(peak*240)/Math.log(10));
        const index = group*count+i;
        values[index] += (volume-values[index])*smoothing;
      }
    }
    return values;
  }

  function drawBackground(ctx,w,h,t,levels,s,orbital) {
    const size = Math.min(w,h);
    const base = ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,size*.82);
    base.addColorStop(0,'#0f192c');
    base.addColorStop(1,'#030509');
    ctx.fillStyle = base;
    ctx.fillRect(0,0,w,h);
    if (!orbital) return;

    const bass = (levels[0]+levels[1])*.5;
    const mids = (levels[2]+levels[3])*.5;
    const highs = (levels[4]+levels[5])*.5;
    const drift = t*.13;

    // Broad pools of light move slowly behind the geometry.
    function glow(x,y,width,height,angle,hue,strength) {
      ctx.save();
      ctx.translate(x*w,y*h);
      ctx.rotate(angle);
      ctx.scale(width*w,height*h);
      const light = ctx.createRadialGradient(0,0,0,0,0,1);
      light.addColorStop(0,`hsla(${hue},78%,47%,${strength})`);
      light.addColorStop(.38,`hsla(${hue+18},80%,37%,${strength*.53})`);
      light.addColorStop(1,`hsla(${hue+33},70%,25%,0)`);
      ctx.fillStyle = light;
      ctx.fillRect(-1,-1,2,2);
      ctx.restore();
    }
    glow(.18+.08*Math.sin(drift),.71,.57,.27,-.39,193+19*Math.sin(drift),.22+bass*.22);
    glow(.82,.29+.09*Math.cos(drift*.83),.49,.26,-.45,264+25*Math.cos(drift*.73),.20+mids*.24);
    glow(.83-.09*Math.cos(drift*.71),.84,.37,.21,.36,316+19*Math.sin(drift*.82),.09+highs*.18);

    if (!s.stars) {
      let seed = 15485863;
      const random = () => {
        seed = (Math.imul(1664525,seed)+1013904223)>>>0;
        return seed/4294967296;
      };
      s.stars = Array.from({length:205}, () => ({
        x:random(),y:random(),depth:random(),phase:random()*tau,temperature:random()
      }));
    }
    const wrap = value => value-Math.floor(value);
    // Nearby dust drifts faster. High frequencies pick out individual glints.
    for (const {x,y,depth,phase,temperature} of s.stars) {
      const travel = t*(.0011+depth*.004);
      const px = wrap(x+travel)*w;
      const py = wrap(y+travel*.48+.015*Math.sin(drift+phase)*depth)*h;
      const twinkle = .5+.5*Math.sin(t*(.9+1.9*depth)+phase);
      const alpha = (.12+.53*depth)*(.50+.38*twinkle+.31*highs*twinkle);
      const radius = Math.max(.55,size/960)*(.45+.85*depth);
      const hue = temperature < .65 ? 193+temperature*55 : 280+temperature*44;
      ctx.fillStyle = `hsla(${hue},75%,${61+23*twinkle}%,${alpha})`;
      if (depth > .91) {
        ctx.fillRect(px-radius*(2+highs*4),py,radius*(3+highs*4),.55);
      }
      ctx.fillRect(px,py,radius,radius);
    }
  }

  function applyOptics(ctx,w,h,a,s,model,look) {
    if (!(model & opticsMask)) {
      s.optics = null;
      return;
    }
    const scale = Math.min(.5,720/Math.max(w,h));
    const width = Math.max(1,Math.round(w*scale)), height = Math.max(1,Math.round(h*scale));
    if (!s.optics || s.optics.frame.width !== width || s.optics.frame.height !== height) {
      s.optics = {frame:makeCanvas()};
      s.optics.frame.width = width;
      s.optics.frame.height = height;
    }
    const optics = s.optics;
    const {frame} = optics;
    function buffer(name) {
      if (!optics[name]) {
        const canvas = makeCanvas();
        canvas.width = width;
        canvas.height = height;
        optics[name] = canvas.getContext('2d');
      }
      return optics[name];
    }
    const sample = frame.getContext('2d');
    sample.drawImage(ctx.canvas,0,0,width,height);

    const spread = Math.max(1.5,Math.min(w,h)*.005);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    if (model & persistence) {
      const history = buffer('history');
      if (optics.look !== look) history.clearRect(0,0,width,height);
      ctx.globalAlpha = .52;
      ctx.drawImage(history.canvas,0,0,w,h);
      const dt = Math.max(0,Math.min(.1,a.analysisDt ?? a.dt ?? 1/60));
      history.globalAlpha = optics.look === look ? -Math.expm1(-dt/.18) : 1;
      history.drawImage(frame,0,0);
      optics.look = look;
    } else {
      optics.history = null;
      optics.look = null;
    }
    if (model & astigmatism) {
      // Spread the highlights along one optical axis.
      for (const step of [-2,-1,1,2]) {
        ctx.globalAlpha = Math.abs(step) === 1 ? .25 : .12;
        ctx.drawImage(frame,step*spread*.72,step*spread*.26,w,h);
      }
    }
    if (model & chromaticAberration) {
      const channel = buffer('channel');
      ctx.globalAlpha = .60;
      for (const [color,direction] of [['#ff1838',1],['#09cfff',-1]]) {
        channel.globalCompositeOperation = 'source-over';
        channel.drawImage(frame,0,0);
        channel.globalCompositeOperation = 'multiply';
        channel.fillStyle = color;
        channel.fillRect(0,0,width,height);
        const shift = direction*spread;
        ctx.drawImage(channel.canvas,-shift,-shift*.6,w+shift*2,h+shift*1.2);
      }
    } else {
      optics.channel = null;
    }
    if (model & bloom) {
      ctx.globalAlpha = .38;
      ctx.filter = `blur(${spread*1.3}px) contrast(1.4)`;
      ctx.drawImage(frame,0,0,w,h);
    }
    ctx.restore();
  }

  // One premultiplied layer, in the same depth and frequency order as Canvas.
  // The two vec4s describe a quad, a segment (radius > 0), or a disc (< 0).
  function orbitalLayer(){
    const canvas=makeCanvas();
    const gl=canvas.getContext('webgl2',{alpha:true,depth:false,stencil:false,antialias:true,premultipliedAlpha:true});
    if(!gl)return null;
    const program=gl.createProgram(),buffer=gl.createBuffer();
    function dispose(){
      gl.deleteProgram(program);gl.deleteBuffer(buffer);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
    function attach(type,source){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,source);gl.compileShader(shader);
      gl.attachShader(program,shader);gl.deleteShader(shader);
    }
    attach(gl.VERTEX_SHADER,`#version 300 es
      layout(location=0) in vec4 ab;
      layout(location=1) in vec4 cd;
      layout(location=2) in vec4 tint;
      layout(location=3) in float radius;
      uniform vec2 extent;
      uniform float pixel;
      flat out vec4 ink;
      flat out float r;
      out vec2 local;
      void main(){
        int i=gl_VertexID;
        vec2 q=vec2((i&1)*2-1,i-1-(i&1)),p;
        ink=tint;r=radius;local=vec2(0.);
        if(radius<0.){
          local=q*(pixel-radius);
          p=ab.xy+local;
        }else if(radius>0.){
          vec2 delta=ab.zw-ab.xy;
          vec2 dir=delta/max(length(delta),.00001);
          local.y=q.y*(radius+pixel);
          p=(q.x<0.?ab.xy:ab.zw)+vec2(-dir.y,dir.x)*local.y;
        }else{
          p=i==0?ab.xy:i==1?ab.zw:i==2?cd.zw:cd.xy;
          // Overlap adjacent faces by the half-width of the original stroke.
          vec2 outwards=p-.25*(ab.xy+ab.zw+cd.xy+cd.zw);
          p+=.36*outwards/max(length(outwards),.00001);
        }
        gl_Position=vec4(p*extent,0.,1.);
      }`);
    attach(gl.FRAGMENT_SHADER,`#version 300 es
      precision highp float;
      flat in vec4 ink;
      flat in float r;
      in vec2 local;
      uniform float pixel;
      out vec4 color;
      void main(){
        float d=r<0.?length(local):abs(local.y);
        float a=ink.a;
        if(r>0.)a*=clamp(.5+(r-d)/pixel,0.,min(1.,2.*r/pixel));
        if(r<0.)a*=clamp(.5+(-r-d)/pixel,0.,1.)*min(1.,-2.*r/pixel);
        color=vec4(ink.rgb*a,a);
      }`);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
      const message=gl.getProgramInfoLog(program);dispose();throw Error(message);
    }
    gl.useProgram(program);
    const extent=gl.getUniformLocation(program,'extent'),pixel=gl.getUniformLocation(program,'pixel');
    const stride=10;
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    for(let i=0;i<4;i++){
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,i===3?1:4,i===2?gl.UNSIGNED_BYTE:gl.FLOAT,i===2,stride*4,i===3?36:i*16);
      gl.vertexAttribDivisor(i,1);
    }
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    let data=new Float32Array(8192*stride),used=0,capacity=0;
    let color,colors=new Uint32Array(data.buffer);
    function tint(h,s,l,a){
      h=((h%360)+360)%360/30;l=Math.max(0,Math.min(1,l*.01));
      const c=s*.01*Math.min(l,1-l);
      function channel(k){return l-c*Math.max(-1,Math.min(1,k-3,9-k));}
      color=Math.round(255*channel(h))|(Math.round(255*channel((h+8)%12))<<8)
        |(Math.round(255*channel((h+4)%12))<<16)|(Math.round(255*Math.min(1,a))<<24);
    }
    function append(x,y,u,v,r,points){
      if(used===data.length){
        const next=new Float32Array(used*2);next.set(data);data=next;colors=new Uint32Array(data.buffer);
      }
      data[used]=x;data[used+1]=y;data[used+2]=u;data[used+3]=v;
      if(points){
        data[used+4]=points[2][0];data[used+5]=points[2][1];
        data[used+6]=points[3][0];data[used+7]=points[3][1];
      }
      colors[used+8]=color;data[used+9]=r;used+=stride;
    }
    return {dispose,
      tile(points,h,s,l){
        tint(h,s,l,1);append(points[0][0],points[0][1],points[1][0],points[1][1],0,points);
      },
      lines(values,h,l,a,width){
        tint(h,90,l,a);
        for(let i=0;i<values.length;i+=4)append(values[i],values[i+1],values[i+2],values[i+3],width*.5);
      },
      discs(values,h,l,a,r){
        tint(h,100,l,a);
        for(let i=0;i<values.length;i+=2)append(values[i],values[i+1],0,0,-r);
      },
      present(ctx,w,h,stats){
        const allocate=canvas.width!==ctx.canvas.width||canvas.height!==ctx.canvas.height||capacity<data.byteLength;
        if(canvas.width!==ctx.canvas.width)canvas.width=ctx.canvas.width;
        if(canvas.height!==ctx.canvas.height)canvas.height=ctx.canvas.height;
        gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform2f(extent,2/w,-2/h);gl.uniform1f(pixel,w/canvas.width);
        if(capacity<data.byteLength){
          gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
          capacity=data.byteLength;
        }
        stats.uploadBytes=used*4;
        if(used){
          gl.bufferSubData(gl.ARRAY_BUFFER,0,data,0,used);
          gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,used/stride);
        }
        used=0;
        if(gl.isContextLost()||(allocate&&gl.getError()!==gl.NO_ERROR))return false;
        ctx.drawImage(canvas,-w/2,-h/2,w,h);
        return true;
      }
    };
  }

  function draw(p, a, s, legacyShape) {
    const model = a.presetParams?.model ?? 0;
    const effects = legacyShape ? 0 : model;
    const coreHidden = Boolean(effects & hideCore);
    const coreWire = !coreHidden && Boolean(effects & wireCore);
    const pointsAccent = Boolean(effects & accentPoints);
    const linesAccent = Boolean(effects & accentLines);
    const index = 32 - Math.clz32(model & shapeMask);
    const shape = legacyShape === 'sphere' ? shapes[model] ?? 'sphere'
      : legacyShape ?? shapes[index];
    const together = !legacyShape && Boolean(model & pulseTogether);
    const meshMode = legacyShape ? fullMesh : model & (concentricMesh | radialMesh | fullMesh);
    const pointsOnly = meshMode === 0;
    const meshVisible = !(effects & hideMesh);
    const showPoints = meshVisible && (pointsOnly || pointsAccent);
    const showLines = meshVisible && (!pointsOnly || linesAccent);
    const tier = a.shaderTier ?? 3;
    const sparse = tier === 0;
    const detailed = tier >= 2 && (a.renderScale ?? 1) >= .85 && Math.min(p.width,p.height) >= 600;
    const detailedSolid = detailed && !pointsOnly;
    if (!s.mesh || s.shape !== shape || s.detailedSolid !== detailedSolid || s.sparse !== sparse) {
      s.mesh = build(shape, detailedSolid, 'solid', sparse);
      s.detailedSolid = detailedSolid;
      if (s.shape !== shape || s.sparse !== sparse) {
        s.sparse = sparse;
        s.points = null;
        s.lineMesh = null;
      }
      s.shape = shape;
    }
    if (showPoints && (!s.points || s.detailedPoints !== detailed)) {
      s.points = build(shape,detailed,'points',sparse);
      s.detailedPoints = detailed;
    }
    if (showLines && (!s.lineMesh || s.detailedLines !== detailed)) {
      s.lineMesh = build(shape,detailed,'lines',sparse);
      s.detailedLines = detailed;
    }
    const {edges, tiles} = s.mesh;
    const levels = readLevels(a, s);
    const energy = Math.max(...levels);
    const t = a.time ?? 0;
    const drift = ((t / spectrumPeriod) % 1 + 1) % 1;

    // Shift the spectrum in surface coordinates so the response moves even
    // against a fixed camera. Wrap it smoothly at the mesh seam.
    function sampleSpectrum(values, band, isHue = false) {
      const index = (band - drift + 1)*values.length;
      const lower = Math.floor(index), fraction = index-lower;
      const blend = Math.max(0,Math.min(1,(fraction-.25)/.5));
      const from = values[lower%values.length], to = values[(lower+1)%values.length];
      const delta = isHue ? (to-from+540)%360-180 : to-from;
      return from+delta*blend**2*(3-2*blend);
    }

    const power = together ? () => energy : band => sampleSpectrum(levels,band);
    const hue = band => sampleSpectrum(hues,band,true);
    const spectrum = showPoints ? readSpectrum(a,s) : null;
    const ctx = p.drawingContext, w = p.width, h = p.height, size = Math.min(w, h);
    const projectionScale = size*(a.presetParams?.orbitalScale??1)*(pointsOnly ? .35 : .34)*4;
    const reliefStrength = a.presetParams?.reliefStrength??1;
    const automaticYaw = .57 + t * (shape === 'cube' ? .40 : .23) * (a.presetParams?.orbitYawSpeed??1);
    const automaticPitch = (shape === 'torus' || shape === 'mobius' ? .66 : .27) + (a.presetParams?.orbitPitchDepth??.13) * Math.sin(t * (a.presetParams?.orbitPitchRate??.37));
    const drag = !legacyShape && a.orbitDrag;
    if ((drag?.x || drag?.y) && s.orbitDrag !== drag) {
      s.orbitDrag = drag;
      const view = s.orbitView ??= {yaw:automaticYaw,pitch:automaticPitch};
      view.yaw += drag.x * 5;
      view.pitch = Math.max(-1.5,Math.min(1.5,view.pitch + drag.y * 4));
    }
    const zoom = drag?.zoom ?? 1;
    const yaw = s.orbitView?.yaw ?? automaticYaw;
    const pitch = s.orbitView?.pitch ?? automaticPitch;
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);

    // Avoid building intermediate displacement and inset vectors for
    // every vertex. Project into stable storage for the lifetime of a mesh.
    function project(vertex, motion, inset, out) {
      const {point,normal,center}=vertex;
      let x=point[0]+normal[0]*motion;
      let y=point[1]+normal[1]*motion;
      let z=point[2]+normal[2]*motion;
      if(inset){
        if(center){
          x=center[0]+(x-center[0])*.89;
          y=center[1]+(y-center[1])*.89;
          z=center[2]+(z-center[2])*.89;
        }else{x*=.955;y*=.955;z*=.955;}
      }
      const away = z*cy - x*sy;
      const depth = away*cp - y*sp;
      const scale = projectionScale/(4-depth);
      const px = (x*cy+z*sy)*scale, py = -(y*cp+away*sp)*scale;
      const lens = shape === 'sphere' ? 1+.24*(px*px+py*py)/Math.max(1,size*size) : 1;
      out[0]=px*lens*zoom;out[1]=py*lens*zoom;out[2]=depth;return out;
    }
    function direction(band) {
      if (legacyShape || effects & expandOnly) return 1;
      if (effects & contractOnly) return -.72;
      const wave = Math.cos(t*2.2-(together ? 0 : band*tau));
      return wave < 0 ? wave*.72 : wave;
    }
    function relief(band, strength) {
      return strength*(.78+.22*Math.cos(t*4+band*tau));
    }

    function updateMotion(mesh) {
      for (const motion of mesh.motionBands) {
        const {band} = motion;
        const strength = power(band);
        motion.strength = strength;
        motion.rootStrength = Math.sqrt(strength);
        motion.direction = direction(band);
        motion.relief = relief(band,strength);
      }
    }

    function projectMesh(mesh, inset){
      updateMotion(mesh);
      const points=mesh.projected??=mesh.vertices.map(()=>[0,0,0]);
      for(let i=0;i<points.length;i++){
        const vertex=mesh.vertices[i], motion=vertex.motion;
        project(vertex,vertex.weight*motion.direction*motion.relief*reliefStrength,inset,points[i]);
      }
      return points;
    }
    const wire=showLines?projectMesh(s.lineMesh,false):null;
    const solid=coreHidden?null:projectMesh(s.mesh,true);

    ctx.save();
    drawBackground(ctx,w,h,t,levels,s,!legacyShape);
    ctx.translate(w/2,h/2);

    // Low tiers group more depths into one path, retaining painter order
    // between the front, back and solid core.
    const layerCount = sparse ? 24 : tier === 1 ? 48 : 80;
    // Keep bucket storage, but rebuild map insertion order each frame so
    // overlapping paths retain their original painter order.
    if(s.layers?.length!==layerCount)
      s.layers=Array.from({length:layerCount},()=>({tiles:[],dots:new Map(),lines:new Map()}));
    const layers=s.layers,paths=s.paths??=[],faces=s.faces??=[];
    let pathCount=0,faceCount=0;
    for(const layer of layers){
      layer.tiles.length=0;layer.dots.clear();layer.lines.clear();
    }
    function batch(map,key){
      let path=map.get(key);
      if(!path){
        path=paths[pathCount++]??=[];
        path.length=0;map.set(key,path);
      }
      return path;
    }
    const bucket = depth => layers[Math.max(0,Math.min(layers.length-1,Math.floor((depth+1.6)*(layerCount/3.2))))];
    for (const [a,b,c,d,band] of coreHidden || coreWire ? [] : tiles) {
      const A=solid[a],B=solid[b],C=solid[c],D=solid[d];
      const x=C[0]-A[0],y=C[1]-A[1],z=C[2]-A[2];
      const u=D[0]-B[0],v=D[1]-B[1],w=D[2]-B[2],nz=x*v-y*u;
      const length=Math.hypot(y*w-z*v,z*u-x*w,nz);
      if(!length)continue;
      const face=faces[faceCount++]??={points:[]};
      face.points[0]=A;face.points[1]=B;face.points[2]=C;face.points[3]=D;
      face.band=band;face.light=Math.min(1,Math.abs(nz)/length*.65+.35);
      bucket((A[2]+B[2]+C[2]+D[2])/4).tiles.push(face);
    }
    if (showPoints) {
      const paletteSteps = 24;
      const crest = t*4;
      const scratch=[0,0,0];
      updateMotion(s.points);
      for (const vertex of s.points.vertices) {
        const {band,weight,ridge,texture}=vertex;
        const {strength, rootStrength, direction, relief} = vertex.motion;
        const detailBand = band + .078 + .07*Math.sin(texture*.11-crest*.18);
        const fine = sampleSpectrum(spectrum,detailBand)*rootStrength;
        const wave = .5+.5*Math.sin(ridge-crest+1.8*Math.sin(texture*.3+crest*.35));
        const motion = weight*direction*(relief+(.18*strength+.76*fine)*wave**2)*reliefStrength;
        const [x,y,depth] = project(vertex,motion,false,scratch);
        const frequency = Math.round((band+.04*wave)*paletteSteps)%paletteSteps;
        const shine = Math.min(4,Math.floor((strength*.32+fine*.43+wave*strength*.52)*5));
        const marks = bucket(depth).dots;
        const key = frequency*5+shine;
        batch(marks,key).push(x,y);
      }
    }
    if (showLines || coreWire) {
      function collectLines(points, segments, inner) {
        for (const [from,to,band,direction] of segments) {
          if (!inner && meshMode && meshMode !== fullMesh && direction && !(meshMode & direction)) continue;
          const fromPoint = points[from], toPoint = points[to];
          const lines=bucket((fromPoint[2]+toPoint[2])/2).lines;
          const key=Math.round(band*24)%24+(inner?24:0);
          batch(lines,key).push(fromPoint[0],fromPoint[1],toPoint[0],toPoint[1]);
        }
      }
      if (coreWire) collectLines(solid,edges,true);
      if (showLines) collectLines(wire,s.lineMesh.edges,false);
    }

    const lineWidth = (a.presetParams?.orbitalLineWidth??1)*Math.max(.38,size/(detailed ? 1570 : 1200));
    const pointSize = Math.max(.58,size/(detailed ? 850 : 590));
    // Keep previews, editable local sketches and the fallback on Canvas 2D.
    // Very thin hairlines lose too much contrast with analytic coverage.
    const useLayer=s.orbitalGPU && (!(showLines||coreWire)||lineWidth*ctx.canvas.width/w>=.65);
    if(useLayer && s.layer===undefined){
      try{s.layer=orbitalLayer();}catch(error){console.warn('Wireframe using Canvas',error);s.layer=null;}
      if(s.layer)s.dispose=()=>s.layer?.dispose();
    }
    const stats=s.renderStats??={};
    stats.uploadBytes=0;
    function paint(layer){
      layers.forEach(({tiles,dots,lines},depth) => {
        for (const {points,band,light} of tiles) {
          const shine = power(band);
          const tone=pointsOnly ? 3+light*(4+2*shine) : 6+light*(11+9*shine);
          if(layer){layer.tile(points,hue(band),42+24*shine,tone);continue;}
          ctx.fillStyle = ctx.strokeStyle = `hsl(${hue(band)}, ${42+24*shine}%, ${tone}%)`;
          ctx.beginPath();
          ctx.moveTo(points[0][0],points[0][1]);
          for (let i=1;i<points.length;i++) ctx.lineTo(points[i][0],points[i][1]);
          ctx.closePath();
          ctx.fill();
          ctx.lineWidth = .6;
          ctx.stroke();
        }
        const front = depth/(layers.length-1);
        // Approximate defocus with concentric passes on each batched path.
        // Preserve painter order and avoid a canvas filter per frequency.
        const rear = Math.min(1,Math.max(0,(39.5-front*79)/25));
        const blur = rear*rear*(3-2*rear);
        for (const [key,segments] of lines) {
          const inner = key >= 24;
          const band = (key%24)/24, shine = power(band);
          const accent = !inner && linesAccent;
          const opacity = inner ? .14+.38*front : .20+front*.65+shine*.14;
          const color=hue(band),light=44+front*23+shine*18+(accent ? 13 : 0);
          const alpha=Math.min(1,opacity*(accent ? 1.35 : 1));
          const width=lineWidth*(.78+front*.46+shine*.44)*(accent ? 1.65 : inner ? .66 : 1);
          if(layer){
            if(blur)layer.lines(segments,color,light,alpha*.14*blur,width+pointSize*3.6*blur);
            layer.lines(segments,color,light,alpha*(1-.8*blur)/(1+blur),width+pointSize*1.5*blur);
            continue;
          }
          ctx.beginPath();
          for(let i=0;i<segments.length;i+=4){
            ctx.moveTo(segments[i],segments[i+1]);
            ctx.lineTo(segments[i+2],segments[i+3]);
          }
          ctx.strokeStyle = `hsla(${color}, 90%, ${light}%, ${alpha})`;
          ctx.lineWidth = width;
          if (blur) {
            ctx.lineWidth = width+pointSize*3.6*blur;
            ctx.globalAlpha = .14*blur;
            ctx.stroke();
            ctx.lineWidth = width+pointSize*1.5*blur;
            ctx.globalAlpha = (1-.8*blur)/(1+blur);
          }
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        for (const [key,positions] of dots) {
          const band = Math.floor(key/5)/24, brightness = key%5;
          const color = hue(band), radius = (sparse?1.25:1)*pointSize*(.65+.45*front+.25*brightness)*(pointsAccent ? 1.35 : 1);
          const glow = brightness >= (pointsAccent ? 1 : 2);
          const light = 49+brightness*10+front*5;
          const alpha = .32+.34*front+.08*brightness;
          // Spread the highlight and fade its sharp center as it recedes.
          function discs(scale,lightness,opacity) {
            const r = radius*scale;
            if(layer)return layer.discs(positions,color,lightness,opacity,r);
            ctx.fillStyle = `hsla(${color},100%,${lightness}%,${opacity})`;
            ctx.beginPath();
            for (let i = 0; i < positions.length; i += 2) {
              const x = positions[i], y = positions[i+1];
              ctx.moveTo(x+r,y);
              ctx.arc(x,y,r,0,tau);
            }
            ctx.fill();
          }
          if (glow && (a.shaderTier ?? 3)>0) discs(2.4+blur,58,(.075+brightness*.025)*(1-.81*blur));
          if (blur) discs(1+1.35*blur,light,.15*alpha*blur);
          discs(1+.48*blur,light,alpha*(1-.91*blur)**2);
        }
      });
    }
    paint(useLayer?s.layer:null);
    if(useLayer&&s.layer&&!s.layer.present(ctx,w,h,stats)){
      s.layer.dispose();s.layer=null;stats.uploadBytes=0;paint(null);
    }
    ctx.restore();
    applyOptics(ctx,w,h,a,s,effects,effects & ~opticsMask);
  }

  // Shared between the editable Peaks preset and the worker input sampler.
  const boundaries=Float64Array.from({length:97},(_,i)=>35*430**(i/96));
  function peakBands(a,out){
    const spectrum=a.detailMagnitude,bin=a.detailBinHz||a.binHz||12;
    if(!spectrum?.length)return null;
    for(let i=0;i<96;i++){
      const end=Math.min(spectrum.length,Math.ceil(boundaries[i+1]/bin));
      let peak=0;
      for(let k=Math.floor(boundaries[i]/bin);k<end;k++)peak=Math.max(peak,spectrum[k]||0);
      const db=20*Math.log10(peak+1e-7);
      out[i]=a.visualLevel?a.visualLevel(db):Math.min(1,Math.max(0,(db+80)/60));
    }
    return out;
  }
  function hasLines(model){
    return Boolean((model & wireCore) && !(model & hideCore) ||
      (model & (concentricMesh|radialMesh|fullMesh|accentLines)) && !(model & hideMesh));
  }
  return {draw,readLevels,peakBands,hasLines};
})();
