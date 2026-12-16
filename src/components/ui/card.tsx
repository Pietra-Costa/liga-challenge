export type CardProps={children:React.ReactNode;title?:string;description?:string;header?:React.ReactNode;footer?:React.ReactNode;variant?:'default'|'outlined'|'elevated';padding?:'none'|'sm'|'md'|'lg';className?:string};
export default function Card({children,title,description,header,footer,variant='default',padding='md',className=''}:CardProps){
  return <section className={`card card-${variant} card-pad-${padding} ${className}`.trim()}>{header??(title?<header className="card-header"><h2>{title}</h2>{description&&<p>{description}</p>}</header>:null)}<div className="card-content">{children}</div>{footer&&<footer className="card-footer">{footer}</footer>}</section>;
}
