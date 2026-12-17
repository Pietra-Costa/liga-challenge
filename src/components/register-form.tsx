'use client';

import { useState, type FormEvent } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import Button from '@/components/ui/button';
import Input from '@/components/ui/input';

export default function RegisterForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setSuccess('');
    if (password !== confirmPassword) {
      setError('As senhas não coincidem.');
      return;
    }
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError('A autenticação ainda não foi configurada. Consulte o README para conectar o Supabase.');
      return;
    }

    setLoading(true);
    const { data, error: signupError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { name: name.trim() },
        emailRedirectTo: process.env.NEXT_PUBLIC_APP_URL ? `${process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, '')}/login` : undefined,
      },
    });
    setLoading(false);
    if (signupError) {
      setError('Não foi possível criar a solicitação. Confira os dados ou tente entrar caso já tenha uma conta.');
      return;
    }

    if (data.session) await supabase.auth.signOut();
    setSuccess(data.session
      ? 'Solicitação registrada. Um administrador precisa atribuir sua base e liberar o acesso antes do primeiro login.'
      : 'Solicitação registrada. Confira seu e-mail para confirmar a conta. Depois, um administrador atribuirá sua base e liberará o acesso.');
    setName('');
    setEmail('');
    setPassword('');
    setConfirmPassword('');
  }

  return <form className="stack" onSubmit={submit}>
    <Input id="register-name" name="name" label="Nome completo" autoComplete="name" minLength={2} maxLength={120} required value={name} onChange={setName} />
    <Input id="register-email" name="email" label="E-mail" type="email" autoComplete="email" required value={email} onChange={setEmail} />
    <Input id="register-password" name="password" label="Senha" type="password" autoComplete="new-password" minLength={10} helperText="Use pelo menos 10 caracteres." required value={password} onChange={setPassword} />
    <Input id="register-confirm-password" name="confirmPassword" label="Confirme a senha" type="password" autoComplete="new-password" minLength={10} required value={confirmPassword} onChange={setConfirmPassword} />
    {error && <p className="form-error" role="alert">{error}</p>}
    {success && <p className="notice" role="status">{success}</p>}
    <Button fullWidth loading={loading} type="submit">Solicitar cadastro</Button>
  </form>;
}
