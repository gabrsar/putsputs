import { t } from './i18n';
import { useState } from 'react';
import { ListFilter, RotateCcw } from 'lucide-react';

export type ParameterRow = { name:string; value:number; inherited:boolean };

type Props = {
  rows: ParameterRow[];
  onSelect: (row:ParameterRow)=>void;
  hasOverrides: boolean;
  onNeutral: ()=>void;
};

export default function BaseParameters({rows,onSelect,hasOverrides,onNeutral}:Props) {
  const [nonzero,setNonzero] = useState(false);
  const shown = nonzero ? rows.filter(row=>row.value!==0) : rows;

  return <section className="inherited-parameters" aria-label={t('Lista de parâmetros base')}>
    <div className="inherited-heading">
      <strong>{t('Parâmetros base')}</strong>
      <div className="parameter-actions">
        <button type="button" className="parameter-filter" aria-pressed={nonzero}
          aria-label={t('Mostrar só valores diferentes de zero')} title={t('Mostrar só valores diferentes de zero')} onClick={()=>setNonzero(!nonzero)}>
          <ListFilter size={12}/> <span>{t('Com valor')}</span>
        </button>
        <button type="button" aria-label={t('Aplicar valores neutros')} title={t('Aplicar valores neutros neste bloco base')}
          onClick={onNeutral} disabled={!hasOverrides}><RotateCcw size={12}/> <span>{t('Aplicar neutros')}</span></button>
      </div>
    </div>
    {shown.length?<div className="inherited-grid">
      {shown.map(row=><button key={row.name} type="button" className={row.inherited?'parameter-inherited':'parameter-explicit'}
        aria-label={t(row.inherited?'Editar valor herdado: {value}':'Editar valor definido: {value}',{value:row.name+' = '+row.value})} onClick={()=>onSelect(row)}>
        <code>{row.name}</code><code>{String(row.value)}</code>
      </button>)}
    </div>:<p className="parameter-empty">{t('Nenhum valor diferente de zero.')}</p>}
  </section>;
}
