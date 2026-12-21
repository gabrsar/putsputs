import { createContext } from 'react';
import { parse } from 'eel-wasm';
import { defaultsFor, isBaseAddress, neutralBaseValue, type Address } from './preset';

export const CodeMute = createContext<{
  active:boolean;
  target:{current:(()=>void)|null};
  toggle:(candidate?:{page:string;text:string;mark:()=>()=>void})=>void;
  cancel:()=>void;
} | null>(null);

type Node=ReturnType<typeof parse>;
type Span={start:number;end:number};
type Operand=Span & {neutral:number;name?:string};
type Assignment=Span & {name:string;lhs:Span;rhs:Span;op:string;operands:Operand[];cast?:string};

function identity(op:string,right=true){
  return op==='*'||op==='*='||op==='/='||(right&&(op==='/'||op==='^'))||op==='&&'?1:0;
}

// Parse arithmetic independently so unsupported shader syntax cannot invalidate other lines.
function assignments(mask:string,shader:boolean,base:boolean){
  const result:Assignment[]=[];
  const pattern=base?/[^;\n]+/g:shader?/[^;{}]+/g:/[^;]+/g;
  for(const match of mask.matchAll(pattern)){
    const statement=match[0];
    const head=/^\s*(?:(?:const\s+)?(float|int|vec[234])\s+)?([a-z_]\w*)\s*([+\-*/]?=)(?!=)\s*/i.exec(statement);
    if(!head) continue;
    const [,cast,name,op]=head;
    const start=match.index+statement.search(/\S/);
    const end=match.index+statement.trimEnd().length;
    const rhs={start:match.index+head[0].length,end};
    if(rhs.start>=end) continue;
    const left=match.index+head[0].lastIndexOf(name);
    const operands:Operand[]=[];
    const key=(s:string)=>shader?s:s.toLowerCase();
    const span=(n:Node)=>({start:rhs.start+n.loc.first_column,end:rhs.start+n.loc.last_column});
    function visit(node:Node,neutral:number){
      const range=span(node);
      const name=node.type==='IDENTIFIER'?key(mask.slice(range.start,range.end)):undefined;
      operands.push({...range,name,neutral});
      switch(node.type){
        case 'BINARY_EXPRESSION':case 'LOGICAL_EXPRESSION':
          visit(node.left,identity(node.operator,false));
          visit(node.right,identity(node.operator));
          break;
        case 'UNARY_EXPRESSION':visit(node.value,neutral);break;
        case 'CALL_EXPRESSION':
          node.arguments.forEach((arg,i)=>visit(arg,node.callee.value==='pow'&&i===1?1:0));
      }
    }
    // eel-wasm reports columns per line. Keep offsets stable across comments and line breaks.
    let expression=mask.slice(rhs.start,end).replace(/\s/g,' ');
    if(shader) expression=expression.replace(/([a-z_]\w*)\.(?=[a-z_])/gi,'$1_');
    try{
      const tree=parse(expression);
      if(tree.type==='SCRIPT'&&tree.body.length===1) visit(tree.body[0],identity(op));
    }catch{ /* The assignment itself can still be muted. */ }
    result.push({start,end,name:key(name),lhs:{start:left,end:left+name.length},rhs,op,operands,cast});
  }
  return result;
}

export function mutedSource(source:string,start:number,end:number,address:Address) {
  const shader=address.tab==='warp'||address.tab==='comp';
  const base=isBaseAddress(address);
  const mask=source.replace(/\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)/g,s=>s.replace(/[^\n]/g,' '));
  const selected=mask.slice(start,end);
  if(!selected.trim()) return;
  start+=selected.search(/\S/);
  end=start+selected.trim().replace(/;\s*$/,'').trimEnd().length;
  const rows=assignments(mask,shader,base);
  const edits:(Span & {text:string})[]=[];
  function replace(range:Span,value:number,cast?:string){
    const literal=shader&&cast!=='int'&&Number.isInteger(value)?value+'.0':String(value);
    edits.push({...range,text:cast?.startsWith('vec')?cast+'('+literal+')':literal});
  }
  function exact(span:Span){return span.start===start&&span.end===end;}
  // Walking backwards bounds each definition's reads at the next write and
  // propagates the destination's identity through simple aliases.
  const reads=new Map<string,Operand[]>();
  for(const row of rows.reverse()){
    const uses=reads.get(row.name)??[];
    reads.delete(row.name);
    const parameter=!shader&&Object.hasOwn(defaultsFor(address.tab),row.name);
    const value=row.op!=='='?identity(row.op):parameter?neutralBaseValue(address.tab,row.name):uses.at(-1)?.neutral??0;
    if((start<=row.start&&end>=row.end)||exact(row.lhs)||exact(row.rhs)){
      replace(row.rhs,value,row.cast);
      // A shared variable cannot be both 0 and 1. Override only the conflicting reads.
      if(row.op==='=') for(const use of uses) if(use.neutral!==value) replace(use,use.neutral,row.cast);
      continue;
    }
    if(!base){
      for(let i=row.operands.length-1;i>=0;i--){
        const operand=row.operands[i];
        if(!operand.name) continue;
        if(operand===row.operands[0]) operand.neutral=value;
        const list=reads.get(operand.name)??[];
        list.push(operand);
        reads.set(operand.name,list);
      }
    }
    if(start<row.rhs.start||end>row.end) continue;
    // Parentheses aren't included in all AST locations.
    const operand=row.operands.find(exact)??row.operands.find(node=>
      start<=node.start&&node.end<=end&&/^[\s(]*$/.test(mask.slice(start,node.start))&&
      /^[\s)]*$/.test(mask.slice(node.end,end)));
    if(operand) replace({start,end},operand.neutral);
  }
  if(!edits.length){
    const lineStart=mask.lastIndexOf('\n',start-1)+1;
    const lineEnd=mask.indexOf('\n',end);
    const wholeLine=!mask.slice(lineStart,start).trim()&&/^;?\s*$/.test(mask.slice(end,lineEnd<0?undefined:lineEnd));
    if(wholeLine&&!mask.slice(start,end).includes('=')) return source.slice(0,lineStart)+source.slice(lineEnd<0?source.length:lineEnd);
    const term=/^[+*/-]/.test(mask.slice(start,end))&&/[\w.)\]]\s*$/.test(mask.slice(0,start));
    if(term) return source.slice(0,start)+source.slice(end);
    return;
  }
  let boundary=0;
  const parts:string[]=[];
  for(const edit of edits.sort((a,b)=>a.start-b.start)){
    parts.push(source.slice(boundary,edit.start),edit.text);
    boundary=edit.end;
  }
  return parts.join('')+source.slice(boundary);
}
