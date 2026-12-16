'use client';

import { useEffect, useState } from 'react';
export type CurrencyInputProps={id:string;name:string;label:string;value:number|null;onChange:(centavos:number|null)=>void;currency?:'BRL';locale?:'pt-BR';error?:string;helperText?:string;disabled?:boolean;readOnly?:boolean;required?:boolean;min?:number;max?:number};
function format(value:number|null,locale:string){return value==null?'':new Intl.NumberFormat(locale,{minimumFractionDigits:2,maximumFractionDigits:2}).format(value/100);}
function parse(value:string){const cleaned=value.replace(/[^\d,.-]/g,'').replace(/\./g,'').replace(',','.');if(!cleaned||cleaned==='-')return null;const amount=Number(cleaned);return Number.isSafeInteger(Math.round(amount*100))&&Number.isFinite(amount)?Math.round(amount*100):null;}
export default function CurrencyInput({id,name,label,value,onChange,currency='BRL',locale='pt-BR',error,helperText,disabled,readOnly,required,min,max}:CurrencyInputProps){
  const [draft,setDraft]=useState(()=>format(value,locale));const [focused,setFocused]=useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- Keep the display synchronized with controlled value changes.
  useEffect(()=>{if(!focused)setDraft(format(value,locale));},[value,locale,focused]);
  return <label className="field" htmlFor={id}><span>{label}{required?' *':''}</span><span className="input-wrap"><span className="currency-prefix">{currency==='BRL'?'R$':currency}</span><input id={id} name={name} type="text" inputMode="decimal" value={draft} disabled={disabled} readOnly={readOnly} required={required} aria-invalid={Boolean(error)} onFocus={()=>setFocused(true)} onChange={(event)=>{const raw=event.target.value;setDraft(raw);const cents=parse(raw);if(cents==null){if(!raw.trim())onChange(null);return;}if((min==null||cents>=min)&&(max==null||cents<=max))onChange(cents);}} onBlur={()=>{setFocused(false);const cents=parse(draft);if(cents!=null&&(min==null||cents>=min)&&(max==null||cents<=max))setDraft(format(cents,locale));}}/></span>{error?<small className="form-error">{error}</small>:helperText?<small className="muted">{helperText}</small>:null}</label>;
}
