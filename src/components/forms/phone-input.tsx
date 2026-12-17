import Input from '@/components/ui/input';
export type PhoneInputProps={id:string;name:string;value:string;onChange:(digits:string)=>void;label:string;error?:string;disabled?:boolean;required?:boolean};
export function phoneDigits(raw: string) { return raw.replace(/\D/g, '').slice(0, 11); }
export function formatPhone(raw: string) {
  const digits = phoneDigits(raw);
  if (digits.length < 3) return digits ? `(${digits}` : '';
  if (digits.length < 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  return digits.length < 11 ? `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}` : `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}
export default function PhoneInput({id,name,value,onChange,label,error,disabled,required}:PhoneInputProps){return <Input id={id} name={name} label={label} type="tel" inputMode="numeric" autoComplete="tel" value={formatPhone(value)} onChange={(raw)=>onChange(phoneDigits(raw))} error={error} disabled={disabled} required={required} maxLength={15} placeholder="(11) 99999-9999"/>;}
