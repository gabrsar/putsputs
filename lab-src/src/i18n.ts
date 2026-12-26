import { messages } from './messages';

export const locales=['pt-BR','en','zh-CN','hi','es','ar'] as const;
export type Locale=typeof locales[number];
const preference='putsputs-language';

function resolve(value:string|null|undefined):Locale|undefined {
  const primary=value?.toLowerCase().split(/[-_]/,1)[0];
  return locales.find(code=>code.split('-')[0]===primary);
}

export function detectLanguage(saved:string|null,languages:readonly string[]):Locale {
  return resolve(saved) ?? languages.map(resolve).find(Boolean) ?? 'en';
}

function readLocale():Locale {
  if(typeof window==='undefined') return 'pt-BR';
  let saved=null;
  try {saved=localStorage.getItem(preference);} catch { /* Browser preference still works. */ }
  return detectLanguage(saved,[...(navigator.languages??[]),navigator.language]);
}

let active=readLocale();
export const getLocale=()=>active;
export function translate(rows:readonly string[],locale=getLocale()):string {
  return rows[locales.indexOf(locale)];
}

export function t(key:string,values:Record<string,string|number>={}):string {
  const row=messages.get(key);
  const template=row?translate(row):key;
  return template.replace(/\{(\w+)\}/g,(slot,name)=>{
    const value=values[name];
    if(value===undefined)return slot;
    return active==='ar'?'\u2068'+value+'\u2069':String(value);
  });
}

// Presentation-only bidi controls must never become part of stored names.
export function projectName(key:'{nome} — solução'|'{nome} — cópia',name:string) {
  return t(key).replace('{nome}',()=>name);
}

export function subscribeLanguage(notify:()=>void) {
  const refresh=()=>{
    const next=readLocale();
    if(next===active)return;
    active=next;
    notify();
  };
  const storage=(event:StorageEvent)=>{
    if(event.key===preference||event.key===null)refresh();
  };
  window.addEventListener('storage',storage);
  window.addEventListener('languagechange',refresh);
  window.addEventListener('pageshow',refresh);
  refresh();
  return ()=>{
    window.removeEventListener('storage',storage);
    window.removeEventListener('languagechange',refresh);
    window.removeEventListener('pageshow',refresh);
  };
}

export function localizeDocument() {
  document.documentElement.lang=active;
  document.documentElement.dir=active==='ar'?'rtl':'ltr';
  document.title='MilkDrop Lab · '+t('Editor de presets MilkDrop')+' | putsputs';
  const description=t('Crie e edite presets MilkDrop no navegador. Importe arquivos .milk, ajuste fórmulas e veja o resultado em tempo real antes de exportar.');
  document.querySelectorAll<HTMLMetaElement>('meta[name="description"],meta[property="og:description"]').forEach(tag=>tag.content=description);
  document.querySelector('meta[property="og:title"]')?.setAttribute('content',document.title);
  document.querySelector('meta[property="og:locale"]')?.setAttribute('content',({en:'en_US',es:'es_ES',hi:'hi_IN',ar:'ar_SA','zh-CN':'zh_CN','pt-BR':'pt_BR'})[active]);
}

// Keep the English section headers in exported source stable.
const sectionLabels:Record<string,string>={
  'Base parameters':'Parâmetros base','Init equations':'Equações de inicialização',
  'Per-frame equations':'Equações por quadro','Per-pixel equations':'Equações por pixel',
  'Per-point equations':'Equações por ponto','Custom shapes':'Formas personalizadas',
  'Custom waves':'Ondas personalizadas','Warp shader':'Shader Warp','Composite shader':'Shader Composite',
};
export const sectionLabel=(label:string)=>t(sectionLabels[label]??label);

// Keep the original diagnostics in memory. Markers, notices and the error list
// can then all switch language without recompiling the current preset.
export function diagnostic(source:string):string {
  if(messages.has(source))return t(source);
  const param=/^(Parâmetro (?:sem suporte|repetido)): (.+)\.$/.exec(source);
  if(param)return t(param[1]+': {key}.',{key:param[2]});
  const parse=/Parse Error: .*got '([^']+)'/.exec(source);
  if(parse)return parse[1]==='EOF'?t('Expressão incompleta no fim do código.'):t('Erro de sintaxe perto de {token}.',{token:parse[1]});
  const missing=/^"([^"]+)" is not defined\.|^'([^']+)'\s*:\s*undeclared identifier/.exec(source);
  if(missing)return t('{token} não foi definido.',{token:missing[1]??missing[2]});
  const syntax=/^'([^']+)'\s*:\s*syntax error/.exec(source);
  if(syntax)return t('Erro de sintaxe perto de {token}.',{token:syntax[1]});
  const args=/arguments passed to (.+)\. Expected (\d+) but (?:only )?got (\d+)/.exec(source);
  if(args)return t('{fn} · Argumentos esperados: {expected}. Recebidos: {actual}.',{fn:args[1],expected:args[2],actual:args[3]});
  // Leave unrecognized compiler output intact so developers can diagnose it.
  return t('Erro de compilação')+' · '+(active==='ar'?'\u2066'+source+'\u2069':source);
}

export function errorKey(error:unknown,fallback:string) {
  if(error instanceof Error && (messages.has(error.message)||error.message.startsWith('Parâmetro ')))return error.message;
  return fallback;
}
