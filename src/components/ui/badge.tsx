export type BadgeProps={children:React.ReactNode;variant?:'default'|'success'|'warning'|'danger'|'info';size?:'sm'|'md';className?:string};
export default function Badge({children,variant='default',size='sm',className=''}:BadgeProps){return <span className={`badge badge-${variant} badge-${size} ${className}`.trim()}>{children}</span>;}
