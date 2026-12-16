import Input from '@/components/ui/input';
export type PhoneInputProps={id:string;name:string;value:string;onChange:(digits:string)=>void;label:string;error?:string;disabled?:boolean;required?:boolean};
export default function PhoneInput({id,name,value,onChange,label,error,disabled,required}:PhoneInputProps){return <Input id={id} name={name} label={label} type="tel" autoComplete="tel" value={value} onChange={(raw)=>onChange(raw.replace(/\D/g,'').slice(0,13))} error={error} disabled={disabled} required={required} placeholder="(11) 99999-9999"/>;}
