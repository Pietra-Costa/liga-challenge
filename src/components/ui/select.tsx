import type { SelectHTMLAttributes } from 'react';

export type SelectOption={label:string;value:string;disabled?:boolean};
export type SelectProps=Omit<SelectHTMLAttributes<HTMLSelectElement>,'value'|'defaultValue'|'onChange'|'name'> & {
  id:string;name:string;label:string;value:string;options:readonly SelectOption[];
  onChange:(value:string)=>void;placeholder?:string;error?:string;helperText?:string;clearable?:boolean;
};
export default function Select({id,name,label,value,options,onChange,placeholder='Selecione uma opção',error,helperText,disabled,required,clearable=false,className='',...props}:SelectProps){
  const errorId=`${id}-error`;const helpId=`${id}-help`;
  return <label className={`field ${className}`} htmlFor={id}><span>{label}{required?' *':''}</span><select {...props} id={id} name={name} value={value} disabled={disabled} required={required&&!clearable} onChange={(event)=>onChange(event.target.value)} aria-invalid={Boolean(error)} aria-describedby={error?errorId:helperText?helpId:undefined}><option value="">{placeholder}</option>{options.map((option)=><option key={option.value} value={option.value} disabled={option.disabled}>{option.label}</option>)}</select>{error?<small className="form-error" id={errorId}>{error}</small>:helperText?<small className="muted" id={helpId}>{helperText}</small>:null}</label>;
}
