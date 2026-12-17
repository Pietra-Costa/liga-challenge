import type { ButtonHTMLAttributes, MouseEvent } from 'react';

export type ButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'|'onClick'|'disabled'|'children'> & {
  children: React.ReactNode;
  variant?: 'primary'|'secondary'|'outline'|'ghost'|'danger';
  size?: 'sm'|'md'|'lg';
  type?: 'button'|'submit'|'reset';
  disabled?: boolean;
  loading?: boolean;
  loadingLabel?: string;
  fullWidth?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
};

export default function Button({ children, variant='primary', size='md', type='button', disabled=false, loading=false, loadingLabel='Aguarde…', fullWidth=false, leftIcon, rightIcon, className='', onClick, ...props }: ButtonProps) {
  const classes=['button',`button-${variant}`,size==='sm'?'button-small':size==='lg'?'button-large':'',fullWidth?'button-full':'',className].filter(Boolean).join(' ');
  return <button {...props} type={type} className={classes} disabled={disabled||loading} aria-busy={loading||undefined} onClick={onClick}>
    {loading?<span className="button-spinner" aria-hidden="true"><i/><i/><i/></span>:leftIcon}
    <span>{loading?loadingLabel:children}</span>{!loading&&rightIcon}
  </button>;
}
