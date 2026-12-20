import { reference } from './reference';
import type { Address } from './preset';

const eelChoices = reference.filter(entry => entry.group === 'Funções EEL' &&
  !['exec2','exec3','if','loop','while','assign','megabuf','gmegabuf','rand'].includes(entry.name))
  .map(entry => ({
    name:entry.name, signature:entry.syntax, description:entry.description,
    arity:entry.syntax.slice(entry.syntax.indexOf('(')+1,-1).split(',').length,
  }));

const glslGroups = [
  ['sin','cos','tan','asin','acos','atan','exp','exp2','log','log2','sqrt','inversesqrt','floor','ceil','round','trunc','fract','radians','degrees'],
  ['min','max'],
  ['dFdx','dFdy','fwidth'],
];

export function functionChoices(name:string,shader:boolean,args:number) {
  if (!shader) {
    if (!eelChoices.some(item=>item.name===name.toLowerCase()&&item.arity===args)) return [];
    return eelChoices.filter(item=>item.arity===args);
  }
  const group = glslGroups.find(names=>names.includes(name));
  if (!group || args!==(group.includes('min')?2:1)) return [];
  return group.map(candidate=>({name:candidate,signature:`${candidate}(${args===2?'x, y':'x'})`,description:''}));
}

const lex = /\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[A-Za-z_]\w*|0[xX][\da-fA-F]+[uU]?|(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?[fFuU]?|[^\s]/g;
const decimal = /^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;
type Span = { start:number; end:number; text:string };
type Lexeme = Span & { number:boolean };
export type NumberToken = Span & { kind:'number'; value:number; shader:boolean; integer:boolean; suffix:string; hex:boolean; assignment?:string; modulatable:boolean };
export type FunctionToken = Span & { kind:'function'; choices:ReturnType<typeof functionChoices> };
export type VariableToken = Span & { kind:'variable'; shader:boolean };
export type ControlToken = NumberToken | FunctionToken | VariableToken;

export function signalChoices(address:Address) {
  if(address.tab==='base'||address.part==='base') return [];
  const names=['time','bass','mid','treb','bass_att','mid_att','treb_att','q1','q2','q3'];
  if(address.tab==='pixel') names.push('x','y','rad','ang');
  if(isShader(address)) names.push('uv.x','uv.y','rad','ang','vol','vol_att');
  if(address.tab==='waves'&&address.part==='point') names.push('sample','value1','value2');
  if(address.tab==='shapes'&&address.part==='frame') names.push('instance','x','y');
  if(address.tab==='init'||address.part==='init') return ['q1','q2','q3'];
  return names;
}

const unaryAfter = /^(?:[=,([{;:?+*/%!<>\x26|^-]|return)$/;

export function isShader(address:Address) { return address.tab==='warp'||address.tab==='comp'; }

function arity(tokens:Lexeme[],open:number) {
  let depth=0, commas=0;
  for(let i=open+1;i<tokens.length;i++){
    const {text}=tokens[i];
    if(text===')' && depth===0) return i===open+1?0:commas+1;
    if(text===';' && depth===0) return -1;
    if(depth===0 && text===',') commas++;
    if('([{'.includes(text)) depth++;
    if(')]}'.includes(text)) depth--;
  }
  return -1;
}

export function controlTokens(code:string,address:Address,includeVariables=false):ControlToken[] {
  const shader=isShader(address);
  const base=address.tab==='base'||address.part==='base';
  const tokens:Lexeme[]=[];
  for (const match of code.matchAll(lex)) {
    const text=match[0];
    if (text.startsWith('//')||text.startsWith('/*')||text.startsWith('"')||text.startsWith("'")) continue;
    const bare=shader?text.replace(/[fFuU]$/,''):text;
    const number=decimal.test(bare) || (shader&&/^0[xX][\da-fA-F]+[uU]?$/.test(text));
    tokens.push({start:match.index,end:match.index+text.length,text,number});
  }
  const result:ControlToken[]=[];
  const scalarNames=new Set(signalChoices(address));
  if(includeVariables) for(let i=0;i<tokens.length;i++){
    const name=tokens[i].text;
    if(!/^[a-z_]\w*$/i.test(name)) continue;
    if(shader ? tokens[i-1]?.text==='float'&&['=',';',',',')'].includes(tokens[i+1]?.text)
      : /^\s*=(?!=)/.test(code.slice(tokens[i].end))) scalarNames.add(shader?name:name.toLowerCase());
  }
  for(let i=0;i<tokens.length;i++){
    const token=tokens[i],previous=tokens[i-1],next=tokens[i+1];
    if(token.number){
      const hex=/^0[xX]/.test(token.text);
      const suffix=shader?(hex?/[uU]$/:/[fFuU]$/).exec(token.text)?.[0]??'':'';
      const bare=suffix?token.text.slice(0,-1):token.text;
      // A sign following an operator belongs to a literal. In a-b the minus remains a binary operator.
      const signed=(previous?.text==='-'||previous?.text==='+') && (!tokens[i-2]||unaryAfter.test(tokens[i-2].text))
        && !code.slice(previous.end,token.start).includes('\n') && /^[ \t]*$/.test(code.slice(previous.end,token.start));
      const start=signed?previous.start:token.start;
      const sign=signed&&previous.text==='-'?-1:1;
      const value=sign*Number(bare);
      if(!Number.isFinite(value)) continue;
      const before=code.slice(code.lastIndexOf('\n',start-1)+1,start);
      const assignment=(!next||next.text===';'||code.slice(token.end,next.start).includes('\n'))
        ? /(?:^|;)\s*(?:[\w]+\s+)?([a-z_]\w*)\s*=\s*$/i.exec(before)?.[1]?.toLowerCase()
        : undefined;
      const integer=shader && (hex||(!/[.eE]/.test(bare)&&!/^[fF]$/.test(suffix)));
      result.push({kind:'number',start,end:token.end,text:code.slice(start,token.end),value,shader,integer,suffix,hex,assignment,modulatable:!shader&&!base});
    } else if(!base && next?.text==='(' && previous?.text!=='.' && /^[A-Za-z_]\w*$/.test(token.text)) {
      const choices=functionChoices(token.text,shader,arity(tokens,i+1));
      if(choices.length>1) result.push({...token,kind:'function',choices});
    } else if(includeVariables&&!base&&/^[A-Za-z_]\w*$/.test(token.text)&&previous?.text!=='.'&&next?.text!=='.') {
      const after=code.slice(token.end);
      if(/^\s*(?:(?:[+\-*/%|&^])?=(?!=)|\+\+|--)/.test(after)) continue;
      if(shader&&!scalarNames.has(token.text)) continue;
      if(!shader&&!scalarNames.has(token.text.toLowerCase())&&!reference.some(item=>item.name===token.text.toLowerCase())) continue;
      result.push({...token,kind:'variable',shader});
    }
  }
  return result;
}

const domains:Record<string,readonly [number,number,number]> = {
  decay:[0,1,.001], zoom:[.5,1.5,.001], rot:[-.3,.3,.001],
  warp:[0,4,.01], dx:[-.2,.2,.001], dy:[-.2,.2,.001],
  cx:[0,1,.001], cy:[0,1,.001], x:[0,1,.001], y:[0,1,.001],
  wave_a:[0,1,.001], echo_alpha:[0,1,.001], rad:[0,1,.001], gammaadj:[.1,4,.01],
  sides:[3,100,1], enabled:[0,1,1], num_inst:[1,32,1], samples:[1,512,1], wave_mode:[0,7,1],
  r:[0,1,.001],g:[0,1,.001],b:[0,1,.001],a:[0,1,.001],
};

export function sliderDomain(token:NumberToken) {
  const value=token.value;
  const domain=token.assignment?domains[token.assignment]:undefined;
  const magnitude=Math.abs(value);
  const scale=magnitude ? 10**Math.floor(Math.log10(magnitude)) : 1;
  const step=Math.max(token.integer?1:Number.MIN_VALUE,domain?.[2]??(Number.isInteger(value)?1:scale/100));
  const minUnsigned=/^[uU]$/.test(token.suffix)?0:-1e300;
  const maxInt=token.integer?(/^[uU]$/.test(token.suffix)?4294967295:2147483647):1e300;
  const minInt=token.integer?Math.max(minUnsigned,-2147483648):minUnsigned;
  const minimum=Math.max(minInt,Math.min(value,domain?.[0]??(value-scale*2)));
  const maximum=Math.min(maxInt,Math.max(value,domain?.[1]??(value+scale*2)));
  return {min:minimum,max:maximum,step};
}

const eelNumber = new Intl.NumberFormat('en-US',{useGrouping:false,maximumSignificantDigits:15});

export function renderNumber(token:NumberToken,value:number) {
  if(!Number.isFinite(value)) return token.text;
  let text:string;
  if(token.integer) {
    const integer=Math.round(value);
    const sign=integer<0?'-':'';
    text=token.hex?sign+'0x'+Math.abs(integer).toString(16):String(integer);
  } else {
    text=token.shader?String(Number(value.toPrecision(15))):eelNumber.format(value);
    if(token.shader && !/[.e]/i.test(text)) text+='.0';
  }
  return text+token.suffix;
}
