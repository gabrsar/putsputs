import type { Values } from './preset';

type Node = { start:number; end:number; text:string; children:Node[]; read:(values:Values)=>number };
const unary:Record<string,(x:number)=>number> = {
  sin:Math.sin, cos:Math.cos, tan:Math.tan, asin:Math.asin, acos:Math.acos, atan:Math.atan,
  abs:Math.abs, sqr:x=>x*x, sqrt:x=>Math.sqrt(Math.abs(x)), exp:Math.exp,
  log:Math.log, log10:Math.log10, floor:Math.floor, int:Math.floor, ceil:Math.ceil, sign:Math.sign,
};
const binary:Record<string,(a:number,b:number)=>number> = {
  min:Math.min, max:Math.max, pow:Math.pow, atan2:Math.atan2,
  '+':(a,b)=>a+b, '-':(a,b)=>a-b, '*':(a,b)=>a*b, '/':(a,b)=>b===0?0:a/b,
};
const priority:Record<string,number> = {'+':1,'-':1,'*':2,'/':2};

export function parseExpression(source:string, offset=0):Node|undefined {
  const tokens=[...source.matchAll(/[a-z_]\w*|(?:\d+\.?\d*|\.\d+)|[^\s]/gi)];
  // Bound work for pasted or deeply nested source. The parser never runs preset code.
  if(!tokens.length||tokens.length>180) return;
  let cursor=0;
  function make(start:number,end:number,children:Node[],read:Node['read']):Node {
    return {start:start+offset,end:end+offset,text:source.slice(start,end).trim(),children,read};
  }
  function atom():Node {
    const match=tokens[cursor++];
    if(!match) throw new Error();
    const token=match[0].toLowerCase(), start=match.index, end=start+token.length;
    if(token==='+'||token==='-'){
      const operand=atom();
      return make(start,operand.end-offset,[operand],v=>(token==='-'?-1:1)*operand.read(v));
    }
    if(token==='('){
      const inner=expression(1);
      const close=tokens[cursor++];
      if(close?.[0]!==')') throw new Error();
      return make(start,close.index+1,inner.children,inner.read);
    }
    if(/^[\d.]/.test(token)) return make(start,end,[],()=>Number(token));
    if(!/^[a-z_]/.test(token)) throw new Error();
    if(tokens[cursor]?.[0]!=='(') return make(start,end,[],v=>Object.hasOwn(v,token)?v[token]:NaN);
    cursor++;
    const args=[expression(1)];
    if(tokens[cursor]?.[0]===','){cursor++;args.push(expression(1));}
    const close=tokens[cursor++];
    if(close?.[0]!==')') throw new Error();
    const fn=args.length===1?unary[token]:binary[token];
    return make(start,close.index+1,args,v=>{
      const a=args[0].read(v), b=args[1]?.read(v);
      if(!Object.hasOwn(args.length===1?unary:binary,token)||!Number.isFinite(a)) return NaN;
      return b===undefined?(fn as (x:number)=>number)(a):Number.isFinite(b)?fn(a,b):NaN;
    });
  }
  function expression(min:number):Node {
    let left=atom();
    while((priority[tokens[cursor]?.[0]]??0)>=min){
      const op=tokens[cursor++][0], previous=left;
      const right=expression(priority[op]+1);
      left=make(previous.start-offset,right.end-offset,[previous,right],v=>{
        const a=previous.read(v), b=right.read(v);
        return Number.isFinite(a)&&Number.isFinite(b)?binary[op](a,b):NaN;
      });
    }
    return left;
  }
  try {
    const node=expression(1);
    if(cursor===tokens.length) return node;
  } catch { /* An incomplete or unsupported expression has no result. */ }
}

export function expressionAt(source:string,offset:number) {
  const masked=source.replace(/\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)/g,s=>s.replace(/[^\n]/g,' '));
  if(masked[offset]!==source[offset]) return;
  const start=masked.lastIndexOf(';',offset-1)+1;
  const end=masked.indexOf(';',offset);
  const statement=masked.slice(start,end<0?undefined:end);
  const assignment=/^\s*[a-z_]\w*\s*(?:[+\-*/])?=(?!=)/i.exec(statement);
  const rhs=start+(assignment?.[0].length??0);
  const root=parseExpression(masked.slice(rhs,end<0?undefined:end),rhs);
  if(!root||offset<root.start||offset>root.end) return;
  const path=[root];
  let focus=root;
  for(;;){
    const child=focus.children.find(node=>node.start<=offset&&offset<node.end);
    if(!child) break;
    focus=child;
    path.push(focus);
  }
  return {root,focus,path};
}
