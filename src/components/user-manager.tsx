'use client';

import Loader from '@/components/ui/loader';

import { useEffect, useState, type FormEvent } from 'react';

type Base = { id: string; nome: string };
type User = { id: string; name: string; email: string; role: 'admin' | 'seller'; base_id: string | null; active: boolean; created_at?: string };

export default function UserManager({ bases }: { bases: Base[] }) {
  const [users, setUsers] = useState<User[]>([]);
  const [baseDrafts, setBaseDrafts] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'admin' | 'seller'>('seller');
  const [baseId, setBaseId] = useState(bases[0]?.id ?? '');

  async function load(silent = false) {
    if (!silent) setLoading(true);
    try {
      const response = await fetch('/api/admin/users');
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error);
      setUsers(payload);
      setBaseDrafts(Object.fromEntries(payload.filter((user: User) => user.role === 'seller').map((user: User) => [user.id, user.base_id ?? ''])));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Falha ao carregar usuários.');
    } finally {
      if (!silent) setLoading(false);
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Trigger the initial list request after mount.
    void load();
    const refresh = () => { if (document.visibilityState === 'visible') void load(true); };
    const timer = window.setInterval(refresh, 30_000);
    window.addEventListener('focus', refresh);
    return () => { window.clearInterval(timer); window.removeEventListener('focus', refresh); };
  }, []);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const response = await fetch('/api/admin/users', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, role, baseId: role === 'seller' ? baseId : null }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error);
      setSuccess(`Acesso criado para ${payload.email}. Compartilhe a senha inicial pelo canal seguro.`);
      setName(''); setEmail(''); setPassword('');
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível criar o acesso.');
    } finally {
      setSaving(false);
    }
  }

  async function update(user: User, changes: Partial<Pick<User, 'base_id' | 'active' | 'role'>>) {
    setError(''); setSuccess('');
    const next = { ...user, ...changes };
    const response = await fetch('/api/admin/users', {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: user.id, role: next.role, baseId: next.base_id, active: next.active }),
    });
    const payload = await response.json();
    if (!response.ok) { setError(payload.error); return false; }
    setUsers((current) => current.map((item) => item.id === user.id ? { ...item, ...payload } : item));
    setBaseDrafts((current) => ({ ...current, [user.id]: payload.base_id ?? '' }));
    setSuccess('Perfil atualizado.');
    return true;
  }

  async function saveBase(user: User) {
    const draft = baseDrafts[user.id] || null;
    if (!draft) { setError('Selecione uma base antes de salvar.'); return; }
    await update(user, { base_id: draft });
  }

  async function toggle(user: User) {
    if (!user.active && user.role === 'seller' && !user.base_id) {
      setError('Atribua e salve uma base para este vendedor antes de ativar o acesso.');
      return;
    }
    await update(user, { active: !user.active });
  }

  return <div className="stack">
    <section className="card card-pad">
      <div className="section-heading"><div><h2>Novo acesso</h2><p>Crie contas de administrador ou vendedor. Use uma senha inicial forte.</p></div></div>
      {error && <p className="notice notice-error" role="alert">{error}</p>}
      {success && <p className="notice" role="status">{success}</p>}
      <form className="form-grid" onSubmit={create}>
        <label className="field"><span>Nome</span><input required minLength={2} value={name} onChange={(event) => setName(event.target.value)} /></label>
        <label className="field"><span>E-mail</span><input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} /></label>
        <label className="field"><span>Senha inicial</span><input required minLength={10} type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} /><small className="muted">Mínimo de 10 caracteres.</small></label>
        <label className="field"><span>Perfil</span><select value={role} onChange={(event) => setRole(event.target.value as 'admin' | 'seller')}><option value="seller">Vendedor</option><option value="admin">Administrador</option></select></label>
        {role === 'seller' && <label className="field"><span>Base</span><select required value={baseId} onChange={(event) => setBaseId(event.target.value)}>{bases.map((base) => <option key={base.id} value={base.id}>{base.nome}</option>)}</select></label>}
        <div className="form-actions field-wide"><button className="button button-primary" disabled={saving}>{saving ? 'Criando…' : 'Criar usuário'}</button></div>
      </form>
    </section>

    <section className="card card-pad">
      <div className="section-heading"><div><h2>Usuários e solicitações</h2><p>Cadastros públicos começam pendentes e precisam de base antes da ativação.</p></div><span className="sync-indicator"><i/> Atualização automática</span></div>
      {loading?<Loader label="Carregando seus dados" compact/> : <div className="table-wrap"><table><thead><tr><th>Usuário</th><th>Perfil</th><th>Base / ação</th><th>Status</th><th>Acesso</th></tr></thead><tbody>
        {users.map((user) => <tr key={user.id}>
          <td><strong>{user.name}</strong><br /><small className="muted">{user.email}</small></td>
          <td>{user.role === 'admin' ? 'Administrador' : 'Vendedor'}</td>
          <td>{user.role === 'seller' ? <div className="base-assignment"><select aria-label={`Base de ${user.name}`} value={baseDrafts[user.id] ?? ''} onChange={(event) => setBaseDrafts((current) => ({ ...current, [user.id]: event.target.value }))}><option value="">Selecione uma base</option>{bases.map((base) => <option key={base.id} value={base.id}>{base.nome}</option>)}</select><button className="text-button" disabled={(baseDrafts[user.id] ?? '') === (user.base_id ?? '')} onClick={() => void saveBase(user)}>Salvar base</button></div> : '—'}</td>
          <td><span className={`pill${user.active ? '' : ' pill-danger'}`}>{user.active ? 'Ativo' : 'Pendente / inativo'}</span></td>
          <td><button className="text-button" onClick={() => void toggle(user)}>{user.active ? 'Desativar' : 'Ativar'}</button></td>
        </tr>)}
      </tbody></table></div>}
    </section>
  </div>;
}
