import Link from 'next/link';
import RegisterForm from '@/components/register-form';

export default function RegisterPage() {
  return <main className="login-page">
    <section className="login-card" aria-labelledby="register-title">
      <img className="login-logo" src="/brand/logos/logo-primary.svg" alt="Zelo — Proteção veicular com quem te move" />
      <p className="eyebrow">ACESSO AO SISTEMA</p>
      <h1 id="register-title">Solicite seu cadastro</h1>
      <p className="muted">Crie sua conta para pedir acesso como vendedor. Um administrador atribuirá sua base e ativará seu perfil.</p>
      <RegisterForm />
      <p className="auth-switch"><Link href="/login">Voltar para entrar</Link></p>
      {!process.env.NEXT_PUBLIC_SUPABASE_URL && <p className="setup-note">Configure as variáveis do Supabase no arquivo `.env.local` para habilitar o cadastro.</p>}
    </section>
  </main>;
}
