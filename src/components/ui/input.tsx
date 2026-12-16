import type { InputHTMLAttributes } from 'react';

export type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>,'value'|'defaultValue'|'onChange'|'size'|'name'|'type'> & {
  id: string; name: string; label: string; value: string;
  onChange: (value: string) => void; onBlur?: () => void;
  type?: string; error?: string; helperText?: string; leftIcon?: React.ReactNode; rightIcon?: React.ReactNode;
};

export default function Input({ id,name,label,value,onChange,onBlur,placeholder,type='text',error,helperText,disabled,readOnly,required,leftIcon,rightIcon,maxLength,autoComplete,className='',...props }:InputProps) {
  const helpId=`${id}-help`; const errorId=`${id}-error`;
  return <label className={`field ${className}`} htmlFor={id}><span>{label}{required?' *':''}</span><span className="input-wrap">{leftIcon}<input {...props} id={id} name={name} type={type} value={value} placeholder={placeholder} onChange={(event)=>onChange(event.target.value)} onBlur={onBlur} disabled={disabled} readOnly={readOnly} required={required} maxLength={maxLength} autoComplete={autoComplete} aria-invalid={Boolean(error)} aria-describedby={error?errorId:helperText?helpId:undefined}/>{rightIcon}</span>{error?<small className="form-error" id={errorId}>{error}</small>:helperText?<small className="muted" id={helpId}>{helperText}</small>:null}</label>;
}
