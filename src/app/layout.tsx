import type { Metadata } from 'next';
import './globals.css';
import { ThemeProvider } from '@/components/theme-provider';

export const metadata: Metadata = {
  title: 'Zelo | Motor de cotações',
  description: 'Negociações e propostas de proteção veicular com clareza.',
  icons: { icon: '/brand/icons/favicon.svg' },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pt-BR"><body><ThemeProvider>{children}</ThemeProvider></body></html>;
}
