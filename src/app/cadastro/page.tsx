import Link from 'next/link';
import RegisterForm from '@/components/register-form';

export default function RegisterPage() {
  return <main className="login-page">
    <section className="login-card register-card" aria-labelledby="register-title">
      <div className="login-form-panel register-form-panel">
        <img className="login-logo" src="/brand/logos/logo-primary.svg" alt="Zelo — Proteção veicular com quem te move" />
        <p className="eyebrow">ACESSO AO SISTEMA</p>
        <h1 id="register-title">Solicite seu cadastro</h1>
        <p className="muted">Crie sua conta para pedir acesso como vendedor. Um administrador atribuirá sua base e ativará seu perfil.</p>
        <RegisterForm />
        <p className="auth-switch"><Link href="/login">Voltar para entrar</Link></p>
        {!process.env.NEXT_PUBLIC_SUPABASE_URL && <p className="setup-note">Configure as variáveis do Supabase no arquivo `.env.local` para habilitar o cadastro.</p>}
      </div>
      <aside className="login-art register-art" aria-label="Proteção veicular Zelo">
        <img className="login-art-symbol" src="/brand/logos/logo-symbol.svg" alt="" />
        <div className="login-art-copy"><span className="login-art-kicker">ZELO · TIME DE VENDAS</span><h2>Vamos seguir<br/>juntos.</h2><p>Peça acesso à plataforma. A administração libera sua base e seu perfil.</p></div>
        <img className="login-art-pattern" src="/brand/patterns/zelo-flow-pattern.svg" alt="" />
        <div className="register-steps"><span>01 <b>Solicite</b></span><i/><span>02 <b>Aguarde a aprovação</b></span><i/><span>03 <b>Acesse sua base</b></span></div>
      </aside>
    </section>
  </main>;
}
