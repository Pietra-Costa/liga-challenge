export type FormFieldProps={label:string;htmlFor:string;description?:string;error?:string;required?:boolean;children:React.ReactNode};
export default function FormField({label,htmlFor,description,error,required,children}:FormFieldProps){
  const descriptionId=`${htmlFor}-description`;const errorId=`${htmlFor}-error`;
  return <div className="field"><label htmlFor={htmlFor}>{label}{required?' *':''}</label>{children}{error?<small className="form-error" id={errorId}>{error}</small>:description?<small className="muted" id={descriptionId}>{description}</small>:null}</div>;
}
