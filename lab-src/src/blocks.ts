export type Stage='frame'|'pixel';
export type Block={
  target:string; source:string; curve:string; amount:number; rate:number;
  mode:'add'|'set'|'multiply'; enabled:boolean;
};
export type LocatedBlock=Block & {line:number};

type Target={label:string;amount:number};
const motion:Record<string,Target>={
  zoom:{label:'Zoom',amount:.025}, rot:{label:'Rotação',amount:.025},
  warp:{label:'Distorção',amount:.45}, dx:{label:'Deslocar X',amount:.01}, dy:{label:'Deslocar Y',amount:.01},
  cx:{label:'Centro X',amount:.15}, cy:{label:'Centro Y',amount:.15},
  sx:{label:'Escala X',amount:.075}, sy:{label:'Escala Y',amount:.075},
};
export const targets:Record<Stage,Record<string,Target>>={
  pixel:motion,
  frame:{
    ...motion, decay:{label:'Persistência',amount:.02}, wave_a:{label:'Opacidade da onda',amount:.8},
    wave_r:{label:'Vermelho da onda',amount:.5}, wave_g:{label:'Verde da onda',amount:.5},
    wave_b:{label:'Azul da onda',amount:.5}, q1:{label:'Canal q1',amount:1}, q2:{label:'Canal q2',amount:1},
  },
};
const signals:Record<string,string>={
  time:'Tempo', 'bass - 1':'Variação dos graves', 'mid - 1':'Variação dos médios', 'treb - 1':'Variação dos agudos',
  bass:'Graves', mid:'Médios', treb:'Agudos', bass_att:'Graves suaves', mid_att:'Médios suaves', treb_att:'Agudos suaves',
  q1:'Canal q1', q2:'Canal q2', '1':'Constante',
};
export const sources:Record<Stage,Record<string,string>>={
  frame:signals,
  pixel:{'rad * 8 - time':'Anéis em movimento','ang * 6 + time':'Espiral angular',rad:'Raio',ang:'Ângulo',x:'Posição X',y:'Posição Y',...signals},
};
export const curves:Record<string,string>={
  sin:'Seno',cos:'Cosseno','abs(sin)':'Pulso','sqr(sin)':'Pulso suave','sign(sin)':'Onda quadrada',
  direct:'Direto',abs:'Valor absoluto',sqr:'Quadrado',sqrt:'Raiz',
};

export function recipe(stage:Stage,target:string,source:string,curve:string):Block {
  return {target,source,curve,rate:1,amount:targets[stage][target].amount,mode:'add',enabled:true};
}

export function equation(block:Block) {
  const {target,source,curve,rate,amount,mode}=block;
  const input='('+source+') * '+rate;
  const transform=curve==='direct'?input:curve.endsWith('(sin)')
    ?curve.split('(')[0]+'(sin('+input+'))':curve+'('+input+')';
  const effect=amount+' * '+transform;
  const rhs=mode==='add'?target+' + '+effect:mode==='multiply'?target+' * (1 + '+effect+')':effect;
  return target+' = '+rhs+';';
}

export function blockLine(block:Block) {
  return (block.enabled?'':'// ')+equation(block)+' // @bloco';
}

// Accept changes to spacing and decimal notation, but never reinterpret a different expression.
function tokens(line:string) {
  return line.match(/[a-z_]\w*|(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?|\/\/|\S/gi)
    ?.map(token=>/^\d|^\./.test(token)?String(Number(token)):token).join(' ');
}

function parseLine(line:string,stage:Stage):Block|undefined {
  if(!line.endsWith('// @bloco'))return;
  const enabled=!line.startsWith('//');
  const compact=line.replace(/^\/\//,'').replace(/\s/g,'');
  const [target,rhs]=compact.split('=');
  if(!rhs||!Object.hasOwn(targets[stage],target))return;
  const mode=rhs.startsWith(target+'+')?'add':rhs.startsWith(target+'*')?'multiply':'set';
  const prefix=mode==='add'?target+'+':mode==='multiply'?target+'*(1+':'';
  const effect=rhs.slice(prefix.length);
  const amount=Number(effect.split('*')[0]);
  const match=effect.match(/\(([^()]+)\)\*([\d.eE+-]+)/);
  if(!match||!Number.isFinite(amount))return;
  const rate=Number(match[2]);
  const source=Object.keys(sources[stage]).find(s=>s.replaceAll(' ','')===match[1]);
  if(!source||!Number.isFinite(rate))return;
  const original=tokens(line);
  for(const curve of Object.keys(curves)){
    const block:Block={target,source,curve,amount,rate,mode,enabled};
    if(tokens(blockLine(block))===original)return block;
  }
}

export function readBlocks(code:string,stage:Stage) {
  const blocks:LocatedBlock[]=[];
  const manual:number[]=[];
  const lines=code.split('\n');
  let comment=false;
  lines.forEach((text,line)=>{
    if(!comment) {
      const block=parseLine(text.trim(),stage);
      if(block)blocks.push({...block,line});
      else if(text.trimEnd().endsWith('// @bloco'))manual.push(line+1);
    }
    for(const [symbol] of text.matchAll(/\/\/|\/\*|\*\//g)){
      if(comment){if(symbol==='*/')comment=false;}
      else if(symbol==='//')break;
      else if(symbol==='/*')comment=true;
    }
  });
  return {blocks,lines,comment,manual};
}

export function appendBlock(code:string,block:Block) {
  const newline=code.includes('\r\n')?'\r\n':'\n';
  return code+(code&&!code.endsWith('\n')?newline:'')+blockLine(block)+newline;
}
