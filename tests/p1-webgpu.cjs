// Opt in with P1_WEBGPU=1 node tests/p1-webgpu.cjs
// Numerical experiments only. Timings include separate queue fences, and
// neither the JS oracle nor a single WGSL kernel represents a rendered frame.
const assert = require('node:assert/strict');
if (process.env.P1_WEBGPU !== '1') {
  console.log('WebGPU experiment disabled. Set P1_WEBGPU=1 to run.');
  process.exit(0);
}
const {chromium} = require('../lab-src/node_modules/playwright');
const rows = Number(process.env.ROWS || 289);
assert.ok(Number.isInteger(rows) && rows >= 2 && rows <= 8192, 'ROWS must be 2..8192');

(async () => {
  const browser = await chromium.launch({channel:'chrome', args:['--enable-gpu']});
  try {
    const page = await browser.newPage();
    const response = await page.request.get('http://localhost:7777/');
    assert.ok(response.ok(), 'The local app must be running on port 7777');
    // Keep the benchmark at the app origin without running its animation loop.
    const url = 'http://localhost:7777/?p1-webgpu';
    await page.route(url, route => route.fulfill({
      contentType:'text/html', body:'<!doctype html><title>Terrain compute benchmark</title>'
    }));
    await page.goto(url);
    const result = await page.evaluate(async rows => {
      if (!navigator.gpu) throw Error('WebGPU unavailable in Chrome');
      const adapter = await navigator.gpu.requestAdapter();
      if (!adapter) throw Error('No WebGPU adapter available');
      const device = await adapter.requestDevice();
      try {
        const cols = 77, stride = 50;
        const width = Math.max(1500, 2*(1180-400)*Math.tan(Math.PI*.20)*(1920/1080)*1.18);
        const input = new Float32Array(rows*stride);
        let seed = 1337;
        function random() {
          seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
          return seed/4294967296;
        }
        // Each row has 49 signal samples followed by its recorded lift.
        for (let r=0; r<rows; r++) {
          let peak = 0;
          for (let i=0; i<=48; i++) {
            const value = random();
            input[r*stride+i] = value;
            peak = Math.max(peak, value);
          }
          input[r*stride+49] = peak*350-160;
        }
        const output = new Float32Array(rows*cols*4);
        function cpu() {
          const start = performance.now();
          for (let r=0; r<rows; r++) {
            const age = (rows-1-r)/12/24;
            for (let c=0; c<cols; c++) {
              const tile = c<22 ? -1 : c<=54 ? 0 : 1;
              const u = tile<0 ? (22-c)/22 : tile>0 ? (c-54)/22 : (c-22)/32;
              const x = tile===0 ? (u-.5)*width :
                tile*(.5+(22/32)*u+(2-22/32)*u*u*u)*width;
              let index = tile===0 ? u*48 : tile<0 ? 0 : 48;
              const d = Math.min(index,48-index);
              if (d<3) {
                const eased = d*d*(6-d)/9;
                index = index<24 ? eased : 48-eased;
              }
              const lo = Math.floor(index), hi = Math.min(48,lo+1), f = index-lo;
              const height = input[r*stride+lo]*(1-f)+input[r*stride+hi]*f;
              const relief = tile===0 ? 1 : 1-u*u*(3-2*u);
              const bend = Math.max(0,Math.abs(x)/width-.30)**2*1500**2*.000085;
              const at = (r*cols+c)*4;
              output[at] = x;
              output[at+1] = 30+input[r*stride+49]-height*350*relief-bend;
              output[at+2] = 400-age*12600;
              output[at+3] = 1;
            }
          }
          return performance.now()-start;
        }
        const code = `
          const COLS: u32 = 77u;
          const WIDTH: f32 = ${width.toFixed(6)};
          @group(0) @binding(0) var<storage,read> samples: array<f32>;
          @group(0) @binding(1) var<storage,read_write> positions: array<vec4<f32>>;
          @compute @workgroup_size(64)
          fn main(@builtin(global_invocation_id) id: vec3<u32>) {
            let n = id.x;
            if (n >= ${rows*cols}u) { return; }
            let r = n / COLS;
            let c = n % COLS;
            var x: f32;
            var u: f32;
            var index: f32;
            var relief = 1.0;
            if (c>=22u && c<=54u) {
              u = f32(c-22u)/32.0;
              x = (u-0.5)*WIDTH;
              index = u*48.0;
            } else {
              let left = c<22u;
              if (left) { u = f32(22u-c)/22.0; index = 0.0; }
              else { u = f32(c-54u)/22.0; index = 48.0; }
              let sign = select(1.0,-1.0,left);
              x = sign*(0.5+(22.0/32.0)*u+(2.0-22.0/32.0)*u*u*u)*WIDTH;
              relief = 1.0-u*u*(3.0-2.0*u);
            }
            let d = min(index,48.0-index);
            if (d<3.0) {
              let eased = d*d*(6.0-d)/9.0;
              index = select(48.0-eased,eased,index<24.0);
            }
            let lo = u32(floor(index));
            let hi = min(48u,lo+1u);
            let f = index-f32(lo);
            let height = samples[r*50u+lo]*(1.0-f)+samples[r*50u+hi]*f;
            let bendX = max(0.0,abs(x)/WIDTH-0.30)*1500.0;
            let bend = bendX*bendX*0.000085;
            let age = f32(${rows-1}u-r)/12.0/24.0;
            positions[n] = vec4<f32>(x,30.0+samples[r*50u+49u]-height*350.0*relief-bend,400.0-age*12600.0,1.0);
          }`;
        async function bench(name,input,output,cpu,code,count){
          const module = device.createShaderModule({code});
          const pipeline = await device.createComputePipelineAsync({
            layout:'auto', compute:{module,entryPoint:'main'}
          });
          const source = device.createBuffer({size:input.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});
          const target = device.createBuffer({size:output.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC});
          const staging = device.createBuffer({size:output.byteLength,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST});
          const bind = device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[
            {binding:0,resource:{buffer:source}}, {binding:1,resource:{buffer:target}}
          ]});
          async function run() {
            let start = performance.now();
            device.queue.writeBuffer(source,0,input);
            await device.queue.onSubmittedWorkDone();
            const upload = performance.now()-start;
            start = performance.now();
            const encoder = device.createCommandEncoder();
            const pass = encoder.beginComputePass();
            pass.setPipeline(pipeline);
            pass.setBindGroup(0,bind);
            pass.dispatchWorkgroups(Math.ceil(count/64));
            pass.end();
            device.queue.submit([encoder.finish()]);
            await device.queue.onSubmittedWorkDone();
            const compute = performance.now()-start;
            start = performance.now();
            const copy = device.createCommandEncoder();
            copy.copyBufferToBuffer(target,0,staging,0,output.byteLength);
            device.queue.submit([copy.finish()]);
            await staging.mapAsync(GPUMapMode.READ);
            const data = new Float32Array(staging.getMappedRange()).slice();
            staging.unmap();
            const readback = performance.now()-start;
            return {upload,compute,readback,data};
          }
          for (let i=0; i<3; i++) { cpu(); await run(); }
          const samples = [];
          let maxError = 0;
          for (let i=0; i<10; i++) {
            // Batch the reference loop to resolve work below the timer quantum.
            const start=performance.now();
            for(let k=0;k<8;k++)cpu();
            const cpuMs=(performance.now()-start)/8;
            const gpu = await run();
            for (let j=0; j<output.length; j++) {
              const error = Math.abs(output[j]-gpu.data[j]);
              if (!Number.isFinite(error)) throw Error('Non-finite output');
              maxError = Math.max(maxError,error);
            }
            samples.push({cpu:cpuMs,upload:gpu.upload,compute:gpu.compute,readback:gpu.readback});
          }
          const median = key => {
            const sorted = samples.map(s=>s[key]).sort((a,b)=>a-b);
            return (sorted[4]+sorted[5])/2;
          };
          const info = adapter.info;
          source.destroy();target.destroy();staging.destroy();
          return {name,count, inputBytes:input.byteLength, outputBytes:output.byteLength,
            adapter:info ? {vendor:info.vendor,architecture:info.architecture,description:info.description} : {},
            maxError, medianMs:{cpu:median('cpu'),upload:median('upload'),compute:median('compute'),readback:median('readback')},samples};
        }
        const kernels=[await bench('terrain-positions',input,output,cpu,code,rows*cols)];
        // Same geometry as wireframe.js project() for a sphere with no inset.
        const count=32768, vertices=new Float32Array(count*4), positions=new Float32Array(count*4);
        for(let i=0;i<vertices.length;i+=4){
          const theta=random()*Math.PI*2,z=random()*2-1,r=Math.sqrt(1-z*z);
          vertices.set([r*Math.cos(theta),r*Math.sin(theta),z,.35*random()],i);
        }
        function project(){
          const start=performance.now();
          for(let i=0;i<vertices.length;i+=4){
            const k=1+vertices[i+3],x=vertices[i]*k,y=vertices[i+1]*k,z=vertices[i+2]*k;
            const away=z*.8-x*.6,depth=away*.96-y*.28,scale=1080*.35*4/(4-depth);
            const px=(x*.8+z*.6)*scale,py=-(y*.96+away*.28)*scale;
            const lens=1+.24*(px*px+py*py)/(1080*1080);
            positions[i]=px*lens;positions[i+1]=py*lens;positions[i+2]=depth;positions[i+3]=1;
          }
          return performance.now()-start;
        }
        const header=`
          @group(0) @binding(0) var<storage,read> src: array<vec4<f32>>;
          @group(0) @binding(1) var<storage,read_write> dst: array<vec4<f32>>;
          @compute @workgroup_size(64)
          fn main(@builtin(global_invocation_id) id: vec3<u32>) {
            let i=id.x;
            if(i>=arrayLength(&src)){return;}
        `;
        kernels.push(await bench('wireframe-project',vertices,positions,project,header+`
          let p=src[i].xyz*(1.0+src[i].w);
          let away=p.z*.8-p.x*.6;
          let depth=away*.96-p.y*.28;
          let xy=vec2f(p.x*.8+p.z*.6,-(p.y*.96+away*.28))*(1512.0/(4.0-depth));
          dst[i]=vec4f(xy*(1.0+.24*dot(xy,xy)/1166400.0),depth,1.0);
        }`,count));
        // One stone() evaluation per sample. The shipped Menger shader
        // already executes this on the GPU, so JS is only a numerical oracle.
        function stone(){
          const start=performance.now();
          const fold=(p,c)=>Math.abs(p-2*c*Math.floor((p+c)/(2*c)));
          for(let i=0;i<vertices.length;i+=4){
            let cell=1,d=-1;
            for(let j=0;j<5;j++){
              const x=fold(vertices[i],cell),y=fold(vertices[i+1],cell),z=fold(vertices[i+2],cell);
              d=Math.max(d,.32*cell-Math.max(Math.min(x,y),Math.min(Math.max(x,y),z)));
              cell/=3;
              if(cell<.0015||d>=cell*.32)break;
            }
            positions[i]=d;positions[i+1]=positions[i+2]=positions[i+3]=0;
          }
          return performance.now()-start;
        }
        kernels.push(await bench('menger-stone',vertices,positions,stone,header+`
          var cell=1.0;
          var d=-1.0;
          let p=src[i].xyz;
          for(var j=0;j<5;j++){
            let v=abs(p-2.0*cell*floor((p+vec3f(cell))/(2.0*cell)));
            d=max(d,.32*cell-max(min(v.x,v.y),min(max(v.x,v.y),v.z)));
            cell/=3.0;
            if(cell<.0015||d>=cell*.32){break;}
          }
          dst[i]=vec4f(d,0,0,0);
        }`,count));
        return kernels;
      } finally { device.destroy(); }
    }, rows);
    console.log(JSON.stringify(result,null,2));
    for(const test of result)assert.ok(test.maxError<=(test.name==='menger-stone'?.00001:.05),test.name+' exceeded tolerance');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode=1; });
