import Input from '@/components/ui/input';
export type PlateInputProps={id:string;name:string;value:string;onChange:(plate:string)=>void;label:string;error?:string;disabled?:boolean;required?:boolean};
export default function PlateInput({id,name,value,onChange,label,error,disabled,required}:PlateInputProps){return <Input id={id} name={name} label={label} value={value} onChange={(raw)=>onChange(raw.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,7))} error={error} disabled={disabled} required={required} maxLength={7} autoComplete="off" placeholder="ABC1D23"/>;}
