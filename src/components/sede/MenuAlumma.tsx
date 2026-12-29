'use client';
/**
 * O menu do Alumma dentro da Sede: os mesmos itens, ícones, cores e grupos da barra do CRM
 * (dashboard/layout.tsx), com o "N" da Nox em cima. Tocou num item, a pessoa já está lá e a tela abre:
 * ninguém precisa andar pela cidade procurando onde fica cada coisa.
 */
import React from 'react';
import { BanknoteIcon, BinocularsIcon, CalendarIcon, CodeIcon, FolderIcon, HomeIcon, KanbanIcon, KeyIcon, PhoneIcon, ReceiptIcon, ShieldIcon, SparklesIcon, TrophyIcon, UsersIcon } from '@/components/IconesAlumma';
import type { PontoId, SalaId } from '@/lib/sede/salas';

type Icone = React.ComponentType<React.SVGProps<SVGSVGElement>>;
/** Os ícones que só existem na Sede, no mesmo traço dos do CRM */
const desenho = (d: React.ReactNode): Icone => {
  const I = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{d}</svg>;
  return I;
};
const SinoIcon = desenho(<><path d="M3 20a1 1 0 0 1-1-1v-1a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v1a1 1 0 0 1-1 1Z" /><path d="M20 16a8 8 0 1 0-16 0" /><path d="M12 4v4" /><path d="M10 4h4" /></>);
const FogoIcon = desenho(<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z" />);
const SacolaIcon = desenho(<><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" /><path d="M3 6h18" /><path d="M16 10a4 4 0 0 1-8 0" /></>);
const CapeloIcon = desenho(<><path d="M22 10v6M2 10l10-5 10 5-10 5z" /><path d="M6 12v5c3 3 9 3 12 0v-5" /></>);
const PastaIcon = desenho(<><rect width="20" height="14" x="2" y="7" rx="2" /><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" /></>);

export interface ItemMenu { id: PontoId; rotulo: string; Icone: Icone; cor: string }
/** A ordem e as cores do menu do CRM; os lugares que só existem na Sede ficam no grupo deles */
export const MENU: { titulo: string | null; itens: ItemMenu[] }[] = [
  { titulo: null, itens: [
    { id: 'recepcao', rotulo: 'Início', Icone: HomeIcon, cor: '#FF3364' },
    { id: 'balcao', rotulo: 'Atendimento', Icone: SinoIcon, cor: '#FF1E56' },
    { id: 'trofeus', rotulo: 'O Jogo', Icone: TrophyIcon, cor: '#E8C547' },
  ] },
  { titulo: 'Vendas', itens: [
    { id: 'stand', rotulo: 'Ayra', Icone: SparklesIcon, cor: '#E8CF8A' },
    { id: 'crm', rotulo: 'CRM', Icone: UsersIcon, cor: '#FF7A97' },
    { id: 'war', rotulo: 'Andamento dos Leads', Icone: KanbanIcon, cor: '#FB7185' },
    { id: 'agenda', rotulo: 'Agenda', Icone: CalendarIcon, cor: '#60A5FA' },
    { id: 'ligacao', rotulo: 'Ligação Ativa', Icone: PhoneIcon, cor: '#E8C547' },
    { id: 'captacao', rotulo: 'Captações', Icone: BinocularsIcon, cor: '#5EEAD4' },
  ] },
  { titulo: 'Ferramentas', itens: [
    { id: 'vitrine', rotulo: 'Materiais de apoio', Icone: FolderIcon, cor: '#34D399' },
    { id: 'calculadora', rotulo: 'Calculadora', Icone: ReceiptIcon, cor: '#C4A6FF' },
    { id: 'cofre', rotulo: 'Comissões', Icone: BanknoteIcon, cor: '#FFD569' },
    { id: 'treino', rotulo: 'Treino', Icone: CapeloIcon, cor: '#2DD4BF' },
    { id: 'mesa', rotulo: 'Minha sala', Icone: PastaIcon, cor: '#B48CFF' },
  ] },
  { titulo: 'Na Sede', itens: [
    { id: 'churrasco', rotulo: 'Churrasqueira', Icone: FogoIcon, cor: '#FF8A3D' },
    { id: 'quiosque', rotulo: 'Loja', Icone: SacolaIcon, cor: '#5FE3C0' },
  ] },
  { titulo: 'Gestão', itens: [
    { id: 'locacao', rotulo: 'Setor de Locação', Icone: KeyIcon, cor: '#E8C547' },
    { id: 'gerencia', rotulo: 'Área administrador', Icone: ShieldIcon, cor: '#FF5C7E' },
    { id: 'maquinas', rotulo: 'Desenvolvedor', Icone: CodeIcon, cor: '#C4A6FF' },
  ] },
];

export interface SeloMenu { n: number | string; alerta?: boolean }
export function MenuAlumma({ pode, aqui, selos, aoIr }: { pode: SalaId[]; aqui: string | null; selos: Partial<Record<PontoId, SeloMenu>>; aoIr: (id: PontoId) => void }) {
  return (
    <nav className="sd-menu" aria-label="Menu do Alumma: vai direto pra cada lugar">
      <button type="button" className="marca" onClick={() => aoIr('recepcao')} title="Início"><span aria-hidden="true">N</span><b>Nox Imóveis</b></button>
      <i className="linha" aria-hidden="true" />
      <div className="itens">
        {MENU.map((g, gi) => {
          const itens = g.itens.filter((it) => it.id === 'balcao' || pode.includes(it.id as SalaId)); if (!itens.length) return null;
          return (
            <div key={g.titulo ?? gi} className="grupo">
              {g.titulo && <p>{g.titulo}</p>}
              <ul>{itens.map((it) => { const s = selos[it.id]; const ativo = aqui === it.id; return (
                <li key={it.id}><button type="button" className={ativo ? 'ativo' : ''} style={{ ['--c' as string]: it.cor }} onClick={() => aoIr(it.id)} title={it.rotulo} aria-current={ativo ? 'location' : undefined}>
                  <it.Icone className="ic" aria-hidden="true" /><span>{it.rotulo}</span>{s ? <em className={s.alerta ? 'alerta' : ''}>{s.n}</em> : null}
                </button></li>); })}</ul>
            </div>
          );
        })}
      </div>
    </nav>
  );
}
