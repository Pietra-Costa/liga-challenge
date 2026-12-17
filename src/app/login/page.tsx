import LoginForm from '@/components/login-form';
import Link from 'next/link';

export default function LoginPage() {
  return <main className="login-page">
    <section className="login-card" aria-labelledby="login-title">
      <div className="login-form-panel">
      <img className="login-logo" src="/brand/logos/logo-primary.svg" alt="Zelo — Proteção veicular com quem te move" />
      <p className="eyebrow">ÁREA DO VENDEDOR</p>
      <h1 id="login-title">Entre na sua conta</h1>
      <p className="muted">Acesse suas negociações, cotações e propostas.</p>
      <LoginForm />
      <p className="auth-switch">Ainda não tem acesso? <Link href="/cadastro">Solicite seu cadastro</Link>.</p>
      {!process.env.NEXT_PUBLIC_SUPABASE_URL && <p className="setup-note">Configure as variáveis do Supabase no arquivo `.env.local` para habilitar o acesso.</p>}
      </div>
      <aside className="login-art" aria-label="Proteção para seguir seu caminho">
        <div className="login-art-copy"><span className="login-art-kicker">ZELO · PROTEÇÃO VEICULAR</span><h2>Seu caminho,<br/>com mais tranquilidade.</h2><p>A gente cuida da proteção. Você segue em frente.</p></div>
        <span className="login-sun"/><span className="login-hill login-hill-back"/><span className="login-hill login-hill-front"/><span className="login-road"/>
        <img className="login-art-pattern" src="/brand/patterns/zelo-flow-pattern.svg" alt="" />
      </aside>
    </section>
  </main>;
}
