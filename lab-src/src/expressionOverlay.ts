import { getLocale, t } from './i18n';
import * as monaco from 'monaco-editor/esm/vs/editor/editor.api';
import { expressionAt } from './expressionValues';
import type { Telemetry } from './telemetry';

export function installExpressionOverlay(
  editor:monaco.editor.IStandaloneCodeEditor,
  feed:Telemetry['variables'],
  enabled:()=>boolean,
) {
  const box=document.createElement('div');
  box.className='expression-overlay';
  const decorations=editor.createDecorationsCollection();
  let position:monaco.IPosition|null=null;
  let unsubscribe:(()=>void)|undefined;
  const widget:monaco.editor.IContentWidget={
    getId:()=> 'milk-expression-values',
    getDomNode:()=>box,
    getPosition:()=>position?{position,preference:[monaco.editor.ContentWidgetPositionPreference.ABOVE,monaco.editor.ContentWidgetPositionPreference.BELOW]}:null,
  };
  editor.addContentWidget(widget);

  function clear(){
    unsubscribe?.();
    unsubscribe=undefined;
    position=null;
    decorations.clear();
    editor.layoutContentWidget(widget);
  }
  function refresh(){
    clear();
    box.dir=getLocale()==='ar'?'rtl':'ltr';
    box.setAttribute('aria-label',t('Valores da expressão'));
    const cursor=editor.getPosition(), model=editor.getModel();
    if(!enabled()||!cursor||!model||!editor.hasTextFocus()) return;
    const found=expressionAt(model.getValue(),model.getOffsetAt(cursor));
    if(!found)return;
    const {root,focus,path}=found;
    const items=[...path.slice(0,5),...focus.children].slice(0,6);
    box.replaceChildren();
    const header=document.createElement('small');
    header.textContent=t('Estimativa no fim do quadro');
    box.append(header);
    const cells=items.map((node,index)=>{
      const row=document.createElement('div');
      row.className=index?'expression-part':'expression-result';
      const code=document.createElement('code');
      code.textContent=node.text;
      code.title=node.text;
      const value=document.createElement('span');
      value.title=t('O traço indica que o valor não está disponível no fim do quadro.');
      row.append(code,value);
      box.append(row);
      return {node,value};
    });
    const draw=()=>{
      const values=feed.get();
      for(const {node,value} of cells){
        const number=node.read(values);
        value.textContent=Number.isFinite(number)?Number(number.toPrecision(5)).toString():'—';
      }
    };
    draw();
    unsubscribe=feed.subscribe(draw);
    position=model.getPositionAt(root.start);
    const range=monaco.Range.fromPositions(position,model.getPositionAt(root.end));
    decorations.set([{range,options:{inlineClassName:'expression-range'}}]);
    editor.layoutContentWidget(widget);
  }
  const listeners=[
    editor.onDidChangeCursorPosition(refresh),editor.onDidFocusEditorText(refresh),
    editor.onDidBlurEditorText(clear),editor.onDidChangeModel(clear),editor.onDidChangeModelContent(refresh),
  ];
  return {refresh,dispose(){
    clear();
    listeners.forEach(listener=>listener.dispose());
    editor.removeContentWidget(widget);
  }};
}
