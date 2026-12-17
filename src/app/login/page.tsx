import LoginForm from '@/components/login-form';
import Link from 'next/link';

export default function LoginPage() {
  return <main className="login-page">
    <section className="login-card" aria-labelledby="login-title">
      <img className="login-logo" src="/brand/logos/logo-primary.svg" alt="Zelo — Proteção veicular com quem te move" />
      <p className="eyebrow">ÁREA DO VENDEDOR</p>
      <h1 id="login-title">Entre na sua conta</h1>
      <p className="muted">Acesse suas negociações, cotações e propostas.</p>
      <LoginForm />
      <p className="auth-switch">Ainda não tem acesso? <Link href="/cadastro">Solicite seu cadastro</Link>.</p>
      {!process.env.NEXT_PUBLIC_SUPABASE_URL && <p className="setup-note">Configure as variáveis do Supabase no arquivo `.env.local` para habilitar o acesso.</p>}
    </section>
  </main>;
}
