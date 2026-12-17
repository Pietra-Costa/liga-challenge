'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import Button from '@/components/ui/button';
import Input from '@/components/ui/input';

export default function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError('A autenticação ainda não foi configurada. Consulte o README para conectar o Supabase.');
      return;
    }
    setLoading(true);
    try {
      const { data, error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (authError) {
        setError('Não foi possível entrar. Confira seu e-mail e senha ou solicite acesso à administração.');
        return;
      }
      const { data: profile, error: profileError } = await supabase.from('profiles').select('active').eq('id', data.user.id).maybeSingle();
      if (profileError) throw profileError;
      if (!profile?.active) {
        await supabase.auth.signOut();
        setError('Seu cadastro ainda aguarda aprovação. Um administrador precisa atribuir sua base e liberar o acesso.');
        return;
      }
      router.replace('/inicio');
      router.refresh();
    } catch {
      setError('Não foi possível conectar ao Supabase. Confira se NEXT_PUBLIC_SUPABASE_URL é a URL ativa do projeto e reinicie o servidor após alterar o .env.local.');
    } finally {
      setLoading(false);
    }
  }

  return <form className="stack" onSubmit={submit}>
    <Input id="email" name="email" label="E-mail" type="email" autoComplete="username" required value={email} onChange={setEmail} />
    <Input id="password" name="password" label="Senha" type="password" autoComplete="current-password" required value={password} onChange={setPassword} />
    {error && <p className="form-error" role="alert">{error}</p>}
    <Button className="login-submit" loadingLabel="Verificando acesso" fullWidth loading={loading} type="submit">Entrar</Button>
  </form>;
}
