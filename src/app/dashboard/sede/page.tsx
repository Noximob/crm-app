'use client';

/**
 * A SEDE — a imobiliária como uma cidade: cada aba do CRM é um lugar.
 *
 * Ocupa a tela inteira (o layout tira o menu nesta rota). Cada sala abre a aba
 * de verdade numa janela; dentro da janela o layout também sai de cena.
 * No modo Espelho roda a demonstração, com gente inventada.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import LoadingState from '@/components/ui/LoadingState';
import { showToast } from '@/components/ui/toast';
import type { AdsLead } from '@/lib/adsLeads';
import { ENERGIA_LEAD } from '@/lib/sede/bolso';
import { podeAbrirSede, type QuemSou } from '@/lib/sede/pendencias';
import { demonstracao } from './_components/demonstracao';
import { gravarPerfil } from '@/lib/sede/banco';
import { querAbrirDireto } from '@/lib/sede/padrao';
import { useSedeReal } from './_components/useSedeReal';

const Abrindo = () => <div className="fixed inset-0 z-40 grid place-items-center bg-[#0d0b12]"><LoadingState label="Abrindo a Sede..." /></div>;
const SedeJogo = dynamic(() => import('@/components/sede/SedeJogo'), { ssr: false, loading: Abrindo });

/** A janela do CRM (o iframe do jogo) está tapando a cidade? */
function useJanelaAberta(caixa: React.RefObject<HTMLDivElement>): boolean {
  const [aberta, setAberta] = useState(false);
  useEffect(() => {
    const el = caixa.current; if (!el) return;
    const olha = () => setAberta(!!el.querySelector('iframe'));
    const o = new MutationObserver(olha); o.observe(el, { childList: true, subtree: true }); olha();
    return () => o.disconnect();
  }, [caixa]);
  return aberta;
}

/** Lead que chegou com a janela aberta: a caixa caiu na praça e a pessoa não vê. Ninguém perde lead por estar trabalhando. */
function LeadPorCimaDaJanela({ caixa, lead, falta, aoPegar }: { caixa: React.RefObject<HTMLDivElement>; lead: AdsLead | null; falta: number; aoPegar: () => Promise<boolean> }) {
  return useJanelaAberta(caixa) && lead ? <AvisoDeLead key={lead.id} lead={lead} falta={falta} aoPegar={aoPegar} /> : null;
}
function AvisoDeLead({ lead, falta, aoPegar }: { lead: AdsLead; falta: number; aoPegar: () => Promise<boolean> }) {
  const [indo, setIndo] = useState(false);
  const pegar = async () => {
    setIndo(true); const ok = await aoPegar(); setIndo(false);
    showToast(ok ? 'Lead aceito! Ele já está no seu CRM.' : 'Outro corretor pegou esse antes.', ok ? 'success' : 'info');
  };
  return (
    <div role="alert" className="absolute left-1/2 top-3 -translate-x-1/2 z-10 flex items-center gap-3 rounded-2xl bg-[#2b2a3d] text-white pl-4 pr-2 py-2 border-[3px] border-[#f5c451] shadow-[0_12px_30px_rgba(0,0,0,0.45)] max-w-[calc(100%-24px)]">
      <p className="text-[14px] min-w-0 truncate"><b>Lead novo:</b> {lead.nome || 'sem nome'}</p>
      {falta > 0 ? <p className="shrink-0 pr-2 text-[14px] text-[#f5c451] font-semibold">Falta energia: {falta === 1 ? 'mais 1 contato' : `mais ${falta} contatos`}</p> : <button onClick={pegar} disabled={indo} className="shrink-0 h-10 px-4 rounded-xl bg-[#f5c451] text-[#2b2a3d] font-bold text-[14px] active:translate-y-px disabled:opacity-60">{indo ? 'Pegando...' : 'Pegar agora'}</button>}
    </div>
  );
}

function SedeReal() {
  const { userData, currentUser } = useAuth();
  const router = useRouter();
  const s = useSedeReal();
  const caixa = useRef<HTMLDivElement>(null);
  if (!s.pronto || !s.dados) return <Abrindo />;
  if (!podeAbrirSede(s.config?.ligada, userData as QuemSou)) return (
    <div className="fixed inset-0 z-40 grid place-items-center bg-[#0d0b12] p-6 text-center">
      <div><p className="text-white text-[17px] font-bold">A Sede ainda não abriu pra equipe.</p><p className="mt-2 text-[13px] text-white/60">Quem libera é a área do desenvolvedor, na coluna Sede.</p><Link href="/dashboard" className="inline-block mt-4 text-[14px] font-bold text-[#FF7A97]">Voltar pro CRM</Link></div>
    </div>
  );
  return (
    <div ref={caixa} className="fixed inset-0 z-40">
      <SedeJogo modo="real" dados={s.dados} visualInicial={s.visualInicial} bolsoInicial={s.bolso} recadoInicial={s.recadoInicial} aoBolso={s.aoBolso} chat={s.chat} invisivel={s.invisivel} aoInvisivel={s.aoInvisivel}
        aoPresenca={s.aoPresenca} aoEscolherVisual={s.aoEscolherVisual} aoPegarLead={s.aoPegarLead} aoSair={() => router.push('/dashboard')}
        abrirDiretoInicial={querAbrirDireto((userData as { sedeAbrirDireto?: unknown } | null)?.sedeAbrirDireto)} aoAbrirDireto={(v) => { if (currentUser?.uid) void gravarPerfil(currentUser.uid, { sedeAbrirDireto: v }); }} />
      <LeadPorCimaDaJanela caixa={caixa} lead={s.lead} falta={s.dados.energiaTrava ? Math.max(0, ENERGIA_LEAD - (s.dados.energia ?? ENERGIA_LEAD)) : 0} aoPegar={s.aoPegarLead} />
      {s.admin && !s.entrou && (
        <Link href="/dashboard/sede/ajustes" className="absolute right-4 bottom-4 z-10 rounded-2xl bg-[#2b2a3d] text-white px-4 py-3 text-[14px] font-semibold shadow-[0_10px_24px_rgba(0,0,0,0.35)] hover:bg-[#3a3950]">
          Ajustes da Sede <span className="block text-[12px] font-medium text-white/70">{s.config?.ligada ? 'Aberta pra equipe' : 'Por enquanto só administrador vê'}</span>
        </Link>
      )}
    </div>
  );
}

export default function SedePage() {
  const { isEspelhoDemo } = useAuth();
  const router = useRouter();
  // a demonstração usa os mesmos leads do CRM do Espelho, com as tarefas na hora de agora
  const demo = useMemo(() => (isEspelhoDemo ? demonstracao() : null), [isEspelhoDemo]);
  // a Sede dentro da janela da própria Sede não faz sentido: volta pro início
  const [dentroDeJanela, setDentroDeJanela] = useState(false);
  useEffect(() => { if (window.self !== window.top) { setDentroDeJanela(true); router.replace('/dashboard'); } }, [router]);
  if (dentroDeJanela) return <Abrindo />;
  return demo ? <div className="fixed inset-0 z-40"><SedeJogo modo="demo" dados={demo} aoSair={() => router.push('/dashboard')} /></div> : <SedeReal />;
}
