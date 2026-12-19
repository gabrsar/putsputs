import { memo, useState } from 'react';
import { ListFilter, RotateCcw } from 'lucide-react';

export type ParameterRow = { name:string; value:number; inherited:boolean };

type Props = {
  rows: ParameterRow[];
  onSelect: (row:ParameterRow)=>void;
  hasOverrides: boolean;
  onNeutral: ()=>void;
};

export default memo(function BaseParameters({rows,onSelect,hasOverrides,onNeutral}:Props) {
  const [nonzero,setNonzero] = useState(false);
  const shown = nonzero ? rows.filter(row=>row.value!==0) : rows;

  return <section className="inherited-parameters" aria-label="Lista de parâmetros base">
    <div className="inherited-heading">
      <strong>Parâmetros base</strong>
      <div className="parameter-actions">
        <button type="button" className="parameter-filter" aria-pressed={nonzero}
          aria-label="Mostrar só valores diferentes de zero" title="Mostrar só valores diferentes de zero" onClick={()=>setNonzero(!nonzero)}>
          <ListFilter size={12}/> <span>Com valor</span>
        </button>
        <button type="button" aria-label="Aplicar valores neutros" title="Aplicar valores neutros neste bloco base"
          onClick={onNeutral} disabled={!hasOverrides}><RotateCcw size={12}/> <span>Aplicar neutros</span></button>
      </div>
    </div>
    {shown.length?<div className="inherited-grid">
      {shown.map(row=><button key={row.name} type="button" className={row.inherited?'parameter-inherited':'parameter-explicit'}
        aria-label={`Editar valor ${row.inherited?'herdado':'definido'}: ${row.name} = ${row.value}`} onClick={()=>onSelect(row)}>
        <code>{row.name}</code><code>{String(row.value)}</code>
      </button>)}
    </div>:<p className="parameter-empty">Nenhum valor diferente de zero.</p>}
  </section>;
});
