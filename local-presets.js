(() => {
  const KEY='avs-local-presets-v1';
  const $=id=>document.getElementById(id),status=$('local-preset-status');
  let records=[];
  function validate(record,checkCode=true){
    if(!record||typeof record.name!=='string'||!record.name.trim()||typeof record.code!=='string')throw Error('Preset inválido: faltam nome ou código.');
    if(record.code.length>1000000)throw Error('Código muito grande (limite: 1 MB por preset).');
    // Stored records were validated on import. Recheck code when selected,
    // so a large personal library never parses every shader at startup.
    if(checkCode){
      if(ShaderStudio.isShader(record.code))ShaderStudio.parameters(record.code);
      else new Function('p','a','s',record.code);
    }
    return {name:record.name.trim().slice(0,100),code:record.code,seed:String(record.seed??'1337').slice(0,80)};
  }
  function storedRecords(){
    const saved=JSON.parse(localStorage.getItem(KEY)||'[]');
    if(!Array.isArray(saved))throw Error('Biblioteca inválida.');
    return saved.map(record=>({...validate(record,false),id:String(record.id),createdAt:record.createdAt,updatedAt:record.updatedAt}));
  }
  function refreshRecords(){
    try{
      records=storedRecords();
      window.presetLibrary.setLocals(records);
    }catch(error){status.textContent='Não foi possível ler a biblioteca local: '+error.message;}
  }
  const id=()=>crypto.randomUUID();
  const pause=()=>document.dispatchEvent(new Event('avs-editor-user-edit'));
  function persist(next,{showImports=false,changed=true}={}){
    // Never replace live entries or change the user's filters before the save succeeds.
    if(changed)localStorage.setItem(KEY,JSON.stringify(next));
    if(showImports){
      $('preset-category').value='local';
      $('preset-search').value='';
    }
    records=next;window.presetLibrary.setLocals(records);
  }
  function unique(name){let next=name,suffix=2;while(records.some(record=>record.name===next))next=name+' ('+(suffix++)+')';return next;}
  function save(copy){
    pause();
    try{
      const value=validate({name:$('local-preset-name').value||window.PutsI18n.t('Meu preset'),code:codeEditor.getValue(),seed:$('preset-seed').value});
      const selected=$('preset').value,existing=!copy&&selected.startsWith('local:')?records.find(record=>'local:'+record.id===selected):null;
      const now=new Date().toISOString();
      const record=existing?{...existing,...value,updatedAt:now}:{...value,name:unique(value.name),id:id(),createdAt:now,updatedAt:now};
      persist(existing?records.map(item=>item.id===existing.id?record:item):[...records,record]);
      window.presetLibrary.load('local:'+record.id);status.textContent='Salvo neste navegador: '+record.name;
    }catch(error){status.textContent='Não foi salvo: '+error.message;}
  }
  refreshRecords();
  window.addEventListener('storage',event=>{if(event.key===KEY)refreshRecords();});
  $('local-save').onclick=()=>save(false);$('local-copy').onclick=()=>save(true);
  $('new-shader').onclick=()=>{
    pause();$('local-preset-name').value=unique(window.PutsI18n.t('Meu shader'));$('preset').value='';
    codeEditor.setValue(ShaderStudio.template);apply();document.dispatchEvent(new Event('avs-preset-draft'));
    status.textContent='Ajuste os controles e salve o shader na sua biblioteca.';
  };
  $('local-new').onclick=()=>{
    pause();$('local-preset-name').value=unique(window.PutsI18n.t('Meu preset'));$('preset').value='';
    codeEditor.setValue(`// Novo preset: p = p5.js, a = áudio + interação, s = estado.
const dt=a.dt||1/60;
p.background(4,8,15,255*(1-Math.exp(-dt/.12)));
s.phase ??= a.rand(0,p.TWO_PI);
s.phase += dt*(.2+a.level*2);
const x=p.width*(.5+Math.sin(s.phase)*.28);
const y=p.height*(.5+Math.cos(s.phase*.7)*.24);
const hover=a.mouse.inside?Math.hypot(a.mouse.nx-.5,a.mouse.ny-.5):0;
p.noStroke();
p.fill(100+a.clock.hour*4,220,200,150);
p.circle(x,y,12+a.level*90+hover*25);
if(a.mouse.clicked)s.phase+=.3;
if(a.keyboard.pressed('Space'))s.phase=0;
// a.fps, a.elapsed, a.seed, a.mouse.ax/ay também estão disponíveis.
`);
    apply();document.dispatchEvent(new Event('avs-preset-draft'));status.textContent='Novo rascunho · dê um nome e clique em Salvar local.';
  };
  document.addEventListener('avs-preset-loaded',event=>{$('local-preset-name').value=event.detail.name;});
  $('local-load').onclick=()=>$('local-preset-files').click();
  $('local-preset-files').onchange=async event=>{
    pause();
    try{
      const incoming=[];
      for(const file of event.target.files){
        if(file.size>5000000)throw Error('Arquivo maior que 5 MB: '+file.name);
        const text=await file.text();
        if(file.name.toLowerCase().endsWith('.json')){
          const data=JSON.parse(text);const list=Array.isArray(data)?data:data.presets;
          if(!Array.isArray(list))throw Error('JSON sem uma lista presets.');
          incoming.push(...list.map(record=>validate(record)));
        }else incoming.push(validate({name:file.name.replace(/\.[^.]+$/,''),code:text,seed:$('preset-seed').value}));
      }
      if(!incoming.length)return;
      const now=new Date().toISOString(),next=[...records];
      for(const item of incoming){let name=item.name,n=2;while(next.some(record=>record.name===name))name=item.name+' ('+(n++)+')';next.push({...item,name,id:id(),createdAt:now,updatedAt:now});}
      persist(next);window.presetLibrary.load('local:'+next[records.length-incoming.length].id);
      status.textContent=incoming.length===1?'Preset carregado e salvo neste navegador.':
        'Presets carregados e salvos neste navegador: '+incoming.length+'.';
    }catch(error){status.textContent='Importação cancelada: '+error.message;}
    event.target.value='';
  };
  const milkdropInput=$('milkdrop-file'), milkdropStatus=$('milkdrop-status');
  const milkdropButton=$('milkdrop-import');
  milkdropButton.onclick=()=>milkdropInput.click();
  milkdropInput.onchange=()=>{
    const files=Array.from(milkdropInput.files);milkdropInput.value='';
    importMilkDrop(files);
  };
  let importResult, pendingFiles=[];
  function reportImport(){
    if(!importResult)return;
    const {saved,duplicates,failed=[],message}=importResult;
    const t=window.PutsI18n.t;
    const parts=[];
    if(message)parts.push(t(message));
    if(saved)parts.push(t('Salvos em Meus presets: {count}',{count:saved}));
    if(duplicates)parts.push(t('Já na biblioteca: {count}',{count:duplicates}));
    for(const {name,reason} of failed)parts.push(name+' — '+t(reason));
    milkdropStatus.textContent=parts.join(' · ');
    milkdropStatus.hidden=false;
  }
  document.addEventListener('puts-language-change',reportImport);
  $('library-dialog').addEventListener('close',()=>{
    if(!milkdropButton.disabled){importResult=null;milkdropStatus.hidden=true;}
  });
  async function importMilkDrop(files){
    if(!files.length)return;
    // Another drop can arrive while the converter is loading.
    pendingFiles.push(...files);
    if(milkdropButton.disabled)return;
    milkdropButton.disabled=true;
    importResult={message:'Importando presets MilkDrop…'};
    reportImport();
    const incoming=[],failed=[];
    try{
      for(const file of pendingFiles){
        try{
          const code=await MilkDrop.importFile(file);
          incoming.push(validate({name:file.name.replace(/\.milk$/i,''),code,seed:$('preset-seed').value}));
        }catch(error){failed.push({name:file.name,reason:error.message});}
      }
      let saved=0;
      if(incoming.length){
        // Merge with the latest on-disk library after asynchronous conversion.
        const next=storedRecords(),byName=new Map(next.map(record=>[record.name,record]));
        const now=new Date().toISOString();
        for(const item of incoming){
          let name=item.name,suffix=1;
          while(byName.has(name)&&byName.get(name).code!==item.code){
            const ending=' ('+(++suffix)+')';
            name=item.name.slice(0,100-ending.length)+ending;
          }
          if(byName.has(name))continue;
          const record={...item,name,id:id(),createdAt:now,updatedAt:now};
          next.push(record);byName.set(name,record);saved++;
        }
        persist(next,{showImports:true,changed:saved>0});
      }
      importResult={saved,duplicates:incoming.length-saved,failed};
    }catch(error){
      importResult={message:error.name==='QuotaExceededError'?
        'Sem espaço neste navegador. Os presets anteriores foram mantidos.':
        'Não foi possível salvar os presets neste navegador.',failed};
    }finally{
      pendingFiles=[];
      milkdropButton.disabled=false;
      reportImport();
      $('panel-explore').scrollTop=0;
    }
  }
  $('local-export').onclick=()=>{
    const blob=new Blob([JSON.stringify({format:'avs-lab-presets',version:1,presets:records},null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='meus-presets-avs.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    status.textContent='Biblioteca exportada como JSON. Use Carregar presets para restaurar.';
  };
  $('preset-seed').onchange=()=>{
    // Changing a bundled visual's seed does not turn its source into a draft.
    const value=$('preset').value;
    if((value.startsWith('file:')||value.startsWith('lab-published:'))&&
       window.presetLibrary.matchesSource(value,codeEditor.getValue()))window.presetLibrary.hold();
    else pause();
    apply();
    status.textContent='Seed aplicada. Salve o preset para guardá-la.';
  };
  $('new-seed').onclick=()=>{$('preset-seed').value=String(crypto.getRandomValues(new Uint32Array(1))[0]);$('preset-seed').onchange();};
  window.localPresets={importMilkDrop,count:()=>records.length};
})();
