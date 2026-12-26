const test=require('node:test');
const assert=require('node:assert/strict');
const src=require('node:fs').readFileSync(require.resolve('../presets/frequencia-materia.js'),'utf8');
const start=src.indexOf('function createScore()'),end=src.indexOf('function createRenderer(');
assert.ok(start>=0&&end>start);
const createScore=new Function(src.slice(start,end)+'\nreturn createScore;')();
const frame=(extra={})=>({dt:.1,analysisDt:.1,binHz:48000/2048,
 spectrum:new Float32Array(1024).fill(.4),bass:.6,mid:.4,treble:.3,level:.6,rhythm:{},...extra});
const advance=(score,a,n)=>{for(let i=0;i<n;i++)score.advance(a);};

test('Silence waits; a reliable beat opens the terrain, with a time fallback',()=>{
 const quiet=frame({bass:0,mid:0,treble:0,level:0,spectrum:new Float32Array(1024)});
 const beat=createScore();
 advance(beat,quiet,100);
 const still=beat.data.slice();
 advance(beat,quiet,100);
 assert.equal(beat.elapsed,0);
 assert.equal(beat.opening,null);
 assert.deepEqual(beat.data,still);
 advance(beat,frame(),49);
 assert.equal(beat.opening,null);
 beat.advance(frame({rhythm:{phaseConfidence:.9,beatPulse:.8}}));
 assert.ok(beat.opening>=4.8&&beat.opening<5.45);
 const fallback=createScore();
 advance(fallback,frame(),56);
 assert.ok(fallback.opening>=5.45&&fallback.opening<5.6);
});

test('Recorded rows remain sealed and the mesh stays bounded through dissolution',()=>{
 const score=createScore();
 advance(score,frame(),65);
 const row=score.data.slice(0,score.cols*4);
 assert.ok(score.head>0);
 advance(score,frame({spectrum:new Float32Array(1024).fill(.9)}),200);
 assert.deepEqual(score.data.slice(0,score.cols*4),row);
 assert.notEqual(score.dissolve,null);
 assert.ok(score.decay>0);
 assert.equal(score.head,score.rows-1);
 assert.equal(score.data.length,score.cols*score.rows*4);
 const sealed=score.data.slice();
 advance(score,frame(),200);
 assert.equal(score.head,score.rows-1);
 assert.deepEqual(score.data,sealed);
});

test('Bass and treble drive separate responses; a pause slows progression',()=>{
 const bass=createScore(),treble=createScore();
 advance(bass,frame({bass:1,mid:0,treble:0}),5);
 advance(treble,frame({bass:0,mid:0,treble:1}),5);
 assert.ok(bass.bass>treble.bass);
 assert.ok(treble.high>bass.high);
 const quiet=frame({bass:0,mid:0,treble:0,level:0,spectrum:new Float32Array(1024)});
 advance(bass,quiet,30);
 const elapsed=bass.elapsed;
 advance(bass,quiet,30);
 assert.ok(bass.elapsed-elapsed<.05);
 const resumed=bass.elapsed;
 bass.advance(frame());
 assert.ok(bass.elapsed>resumed);
});
