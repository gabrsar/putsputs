const Wireframe = (() => {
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

  function build(shape, detailed, kind = 'solid') {
    const pointsOnly = kind === 'points', linesOnly = kind === 'lines';
    const mesh = {vertices: [], edges: pointsOnly ? null : [], tiles: kind === 'solid' ? [] : null};
    if (shape === 'sphere' || shape === 'rounded-cube') {
      const band = (_,v) => v*(hues.length-1)/hues.length;
      const columns = pointsOnly ? (detailed ? 192 : 112)
        : linesOnly ? (detailed ? 112 : 64) : (detailed ? 60 : 40);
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
      const columns = pointsOnly ? (detailed ? 216 : 120)
        : linesOnly ? (detailed ? 120 : 72) : (detailed ? 72 : 48);
      const rows = pointsOnly ? (detailed ? 72 : 40)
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
      const steps = pointsOnly ? Math.floor(Math.sqrt((detailed ? 20500 : 6200)/sides))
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
    if (!pointsOnly) return mesh;
    const unique = new Map();
    for (const vertex of mesh.vertices) {
      const key = vertex.point.map(value => Math.round(value*1e5)).join(',');
      if (unique.has(key)) continue;
      const [x,y,z] = vertex.point;
      vertex.ridge = 22*x+13*y-17*z;
      vertex.texture = 41*x-29*y+23*z;
      unique.set(key,vertex);
    }
    return Array.from(unique.values());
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
        const volume = a.visualLevel ? a.visualLevel(db) : (db + 80) / 55;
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
      s.optics = {frame:document.createElement('canvas')};
      s.optics.frame.width = width;
      s.optics.frame.height = height;
    }
    const optics = s.optics;
    const {frame} = optics;
    function buffer(name) {
      if (!optics[name]) {
        const canvas = document.createElement('canvas');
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
    const detailed = (a.renderScale ?? 1) >= .85 && Math.min(p.width,p.height) >= 600;
    const detailedSolid = detailed && !pointsOnly;
    if (!s.mesh || s.shape !== shape || s.detailedSolid !== detailedSolid) {
      s.mesh = build(shape, detailedSolid);
      s.detailedSolid = detailedSolid;
      if (s.shape !== shape) {
        s.points = null;
        s.lineMesh = null;
      }
      s.shape = shape;
    }
    if (showPoints && (!s.points || s.detailedPoints !== detailed)) {
      s.points = build(shape,detailed,'points');
      s.detailedPoints = detailed;
    }
    if (showLines && (!s.lineMesh || s.detailedLines !== detailed)) {
      s.lineMesh = build(shape,detailed,'lines');
      s.detailedLines = detailed;
    }
    const {vertices, edges, tiles} = s.mesh;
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
    const automaticYaw = .57 + t * (shape === 'cube' ? .40 : .23);
    const automaticPitch = (shape === 'torus' || shape === 'mobius' ? .66 : .27) + .13 * Math.sin(t * .37);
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

    function project([x,y,z]) {
      const away = z*cy - x*sy;
      const depth = away*cp - y*sp;
      const scale = size*(pointsOnly ? .35 : .34)*4/(4-depth);
      const px = (x*cy+z*sy)*scale, py = -(y*cp+away*sp)*scale;
      const lens = shape === 'sphere' ? 1+.24*(px*px+py*py)/Math.max(1,size*size) : 1;
      return [px*lens*zoom,py*lens*zoom,depth];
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

    const wire = showLines ? s.lineMesh.vertices.map(({point,normal,band,weight}) => {
      const motion = weight*direction(band)*relief(band,power(band));
      return project(add(point,mul(normal,motion)));
    }) : [];
    const solid = coreHidden ? [] : vertices.map(({point,normal,band,weight,center}) => {
      const motion = weight*direction(band)*relief(band,power(band));
      const moved = add(point,mul(normal,motion));
      // Keep the gap small, including around the hole in the torus.
      const inset = center ? add(center,mul(sub(moved,center),.89)) : mul(moved,.955);
      return project(inset);
    });

    ctx.save();
    drawBackground(ctx,w,h,t,levels,s,!legacyShape);
    ctx.translate(w/2,h/2);

    const layers = Array.from({length:80}, () => ({tiles:[], dots:new Map(), lines:new Map()}));
    const bucket = depth => layers[Math.max(0,Math.min(layers.length-1,Math.floor((depth+1.6)*25)))];
    for (const [a,b,c,d,band] of coreHidden || coreWire ? [] : tiles) {
      const points = [solid[a],solid[b],solid[c],solid[d]];
      const normal = cross(sub(points[2],points[0]),sub(points[3],points[1]));
      const length = Math.hypot(...normal);
      if (!length) continue;
      const light = Math.min(1,Math.abs(normal[2])/length*.65+.35);
      bucket(points.reduce((sum,point) => sum+point[2],0)/4).tiles.push({points,band,light});
    }
    if (showPoints) {
      const paletteSteps = 24;
      const crest = t*4;
      for (const {point,normal,band,weight,ridge,texture} of s.points) {
        const strength = power(band);
        const detailBand = band + .078 + .07*Math.sin(texture*.11-crest*.18);
        const fine = sampleSpectrum(spectrum,detailBand)*Math.sqrt(strength);
        const wave = .5+.5*Math.sin(ridge-crest+1.8*Math.sin(texture*.3+crest*.35));
        const motion = weight*direction(band)*(relief(band,strength)+(.18*strength+.76*fine)*wave**2);
        const [x,y,depth] = project(add(point,mul(normal,motion)));
        const frequency = Math.round((band+.04*wave)*paletteSteps)%paletteSteps;
        const shine = Math.min(4,Math.floor((strength*.32+fine*.43+wave*strength*.52)*5));
        const marks = bucket(depth).dots;
        const key = frequency*5+shine;
        if (!marks.has(key)) marks.set(key,[]);
        marks.get(key).push(x,y);
      }
    }
    if (showLines || coreWire) {
      function collectLines(points, segments, inner) {
        for (const [from,to,band,direction] of segments) {
          if (!inner && meshMode && meshMode !== fullMesh && direction && !(meshMode & direction)) continue;
          const fromPoint = points[from], toPoint = points[to];
          const paths = bucket((fromPoint[2]+toPoint[2])/2).lines;
          const key = Math.round(band*24)%24+(inner ? 24 : 0);
          if (!paths.has(key)) paths.set(key,[]);
          paths.get(key).push([fromPoint,toPoint]);
        }
      }
      if (coreWire) collectLines(solid,edges,true);
      if (showLines) collectLines(wire,s.lineMesh.edges,false);
    }

    const lineWidth = Math.max(.38,size/(detailed ? 1570 : 1200));
    const pointSize = Math.max(.58,size/(detailed ? 850 : 590));
    layers.forEach(({tiles,dots,lines},depth) => {
      for (const {points,band,light} of tiles) {
        const shine = power(band);
        ctx.fillStyle = ctx.strokeStyle = `hsl(${hue(band)}, ${42+24*shine}%, ${pointsOnly ? 3+light*(4+2*shine) : 6+light*(11+9*shine)}%)`;
        ctx.beginPath();
        ctx.moveTo(points[0][0],points[0][1]);
        for (const [x,y] of points.slice(1)) ctx.lineTo(x,y);
        ctx.closePath();
        ctx.fill();
        ctx.lineWidth = .6;
        ctx.stroke();
      }
      const front = depth/(layers.length-1);
      // Approximate defocus with concentric passes on each batched path.
      // Preserve painter order and avoid a canvas filter per frequency.
      const rear = Math.min(1,Math.max(0,(39.5-depth)/25));
      const blur = rear*rear*(3-2*rear);
      for (const [key,segments] of lines) {
        const inner = key >= 24;
        const band = (key%24)/24, shine = power(band);
        const accent = !inner && linesAccent;
        const opacity = inner ? .14+.38*front : .20+front*.65+shine*.14;
        ctx.beginPath();
        for (const [[x,y],[u,v]] of segments) {
          ctx.moveTo(x,y);
          ctx.lineTo(u,v);
        }
        ctx.strokeStyle = `hsla(${hue(band)}, 90%, ${44+front*23+shine*18+(accent ? 13 : 0)}%, ${Math.min(1,opacity*(accent ? 1.35 : 1))})`;
        ctx.lineWidth = lineWidth*(.78+front*.46+shine*.44)*(accent ? 1.65 : inner ? .66 : 1);
        if (blur) {
          const width = ctx.lineWidth;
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
        const color = hue(band), radius = pointSize*(.65+.45*front+.25*brightness)*(pointsAccent ? 1.35 : 1);
        const glow = brightness >= (pointsAccent ? 1 : 2);
        const light = 49+brightness*10+front*5;
        const alpha = .32+.34*front+.08*brightness;
        // Spread the highlight and fade its sharp center as it recedes.
        function discs(scale,lightness,opacity) {
          const r = radius*scale;
          ctx.fillStyle = `hsla(${color},100%,${lightness}%,${opacity})`;
          ctx.beginPath();
          for (let i = 0; i < positions.length; i += 2) {
            const x = positions[i], y = positions[i+1];
            ctx.moveTo(x+r,y);
            ctx.arc(x,y,r,0,tau);
          }
          ctx.fill();
        }
        if (glow) discs(2.4+blur,58,(.075+brightness*.025)*(1-.81*blur));
        if (blur) discs(1+1.35*blur,light,.15*alpha*blur);
        discs(1+.48*blur,light,alpha*(1-.91*blur)**2);
      }
    });
    ctx.restore();
    applyOptics(ctx,w,h,a,s,effects,effects & ~opticsMask);
  }

  return {draw, readLevels};
})();
