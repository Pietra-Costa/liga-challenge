import ConfigurationEditor from '@/components/configuration-editor';

export default function ConfigurationPage() {
  return <><div className="page-heading"><div><p className="eyebrow">ADMINISTRAÇÃO</p><h1>Configuração</h1><p>Gerencie as regionais, planos e tabelas usadas nas próximas cotações.</p></div></div><ConfigurationEditor /></>;
}
