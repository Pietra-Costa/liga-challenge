'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import type { AppProfile } from '@/server/auth';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { useTheme } from '@/components/theme-provider';

const items = [
  { href: '/inicio', label: 'Início', icon: '⌂' },
  { href: '/manual', label: 'Como cotar', icon: '?' },
  { href: '/negociacoes', label: 'Negociações', icon: '↗' },
  { href: '/cotacoes', label: 'Cotações', icon: '▤' },
  { href: '/pipeline', label: 'Funil', icon: '◫' },
  { href: '/configuracao', label: 'Configuração', icon: '⚙', admin: true },
];

export default function AppShell({ profile, children }: { profile: AppProfile; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const { theme, toggle } = useTheme();
  async function logout() {
    const supabase = createSupabaseBrowserClient();
    await supabase?.auth.signOut();
    router.replace('/login');
    router.refresh();
  }
  return <div className="app-shell">
    <aside className={`sidebar${menuOpen ? ' sidebar-open' : ''}`}>
      <Link className="brand-link" href="/inicio"><img src="/brand/logos/logo-light.svg" alt="Zelo" /></Link>
      <nav aria-label="Navegação principal" className="nav-list">
        {items.filter((item) => !item.admin || profile.role === 'admin').map((item) => <Link key={item.href} href={item.href} aria-current={pathname === item.href ? 'page' : undefined} className={`nav-item${pathname.startsWith(item.href) ? ' nav-active' : ''}`} onClick={() => setMenuOpen(false)}><span aria-hidden="true">{item.icon}</span>{item.label}</Link>)}
      </nav>
      <div className="sidebar-bottom"><button className="theme-toggle" onClick={toggle} aria-label={`Ativar tema ${theme === 'light' ? 'escuro' : 'claro'}`}><span aria-hidden="true">{theme === 'light' ? '☾' : '☀'}</span>{theme === 'light' ? 'Tema escuro' : 'Tema claro'}</button><div className="profile-chip"><span className="avatar">{profile.name.slice(0, 1).toUpperCase()}</span><span><strong>{profile.name}</strong><small>{profile.role === 'admin' ? 'Administrador' : 'Vendedor'}</small></span></div><button className="logout-button" onClick={logout}>Sair da conta</button></div>
    </aside>
    <div className="app-content">
      <header className="mobile-topbar"><button className="icon-button" aria-label="Abrir menu" onClick={() => setMenuOpen((value) => !value)}>☰</button><img src="/brand/logos/logo-primary.svg" alt="Zelo" /></header>
      <main className="page-main">{children}</main>
    </div>
    {menuOpen && <button className="nav-backdrop" aria-label="Fechar menu" onClick={() => setMenuOpen(false)} />}
  </div>;
}
