'use client';

/**
 * O Jogo — a temporada do corretor: pontos, missão da semana, ranking e pote.
 *
 * A regra mora em lib/jogo.ts (pura, com teste), a leitura do CRM em
 * lib/jogoDados.ts e o placar ao vivo em lib/useJogo.ts. Esta tela só mostra.
 * A temporada é o MESMO trimestre do Financeiro (configFinanceiro.periodoInicio):
 * placar e faixa de comissão zeram juntos. Quem o admin tirou do coletivo em
 * Meets & Visitas fica fora daqui também.
 */
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { collection, doc, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import LoadingState from '@/components/ui/LoadingState';
import {
  JOGADAS, JOGO_INICIO, META_MARCACOES_SEMANA, META_VENDAS_CORRETOR,
  contagemVazia, fimMs, inicioMs, missaoDe, pontosDe, ranking, somar,
} from '@/lib/jogo';
import { useJogo } from '@/lib/useJogo';
import { useAuth } from '@/context/AuthContext';
import { lerConfig } from '@/lib/sede/banco';

const DIA = 86_400_000;
const brDia = (s: string) => `${s.slice(8, 10)}/${s.slice(5, 7)}`;
const reais = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

const CORES: Record<string, string> = {
  contato: '#C4A6FF', leadRapido: '#5EEAD4', diaLimpo: '#34D399', marcou: '#E8C547', fez: '#FB923C', proposta: '#FF7A97', venda: '#FFE9A6',
};

function Barra({ pct, cor }: { pct: number; cor: string }) {
  return (
    <div className="h-2.5 rounded-full bg-white/[0.07] overflow-hidden">
      <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.max(2, Math.min(100, pct * 100))}%`, background: cor, boxShadow: '0 0 14px rgba(232,197,71,0.35)' }} />
    </div>
  );
}

function Titulo({ children, extra }: { children: React.ReactNode; extra?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 mb-3">
      <h2 className="al-display text-[15px] font-bold text-white uppercase tracking-[0.14em]">{children}</h2>
      {extra}
    </div>
  );
}

export default function JogoPage() {
  const { uid, hoje, aquecimento, nomes, placar, recalculando, isEspelhoDemo } = useJogo();
  const [atrasadas, setAtrasadas] = useState(0);
  const [trava, setTrava] = useState<{ ligada: boolean; horas: number }>({ ligada: false, horas: 24 });
  const [visao, setVisao] = useState<'semana' | 'temporada'>('semana');
  // o valor do pote fica no banco (Ajustes da Sede): o repositório é público
  const imob = useAuth().userData?.imobiliariaId; const [pote, setPote] = useState(0);
  useEffect(() => { if (isEspelhoDemo) { setPote(100); return; } if (imob) lerConfig(imob).then((c) => setPote(Math.max(0, Number(c?.potePorVenda) || 0))).catch(() => undefined); }, [imob, isEspelhoDemo]);

  useEffect(() => {
    if (isEspelhoDemo || !uid) return;
    return onSnapshot(doc(db, 'distribuicaoAds', 'config'), (s) => setTrava({ ligada: s.data()?.exigirCrmEmDia === true, horas: Number(s.data()?.crmEmDiaToleranciaHoras ?? 48) }), () => undefined);
  }, [uid, isEspelhoDemo]);

  // Minhas tarefas vencidas além da tolerância — é o que pausa o lead novo
  useEffect(() => {
    if (isEspelhoDemo || !uid) return;
    return onSnapshot(query(collection(db, 'leads'), where('userId', '==', uid)), (s) => {
      const corte = Date.now() - trava.horas * 3_600_000;
      let n = 0;
      s.forEach((d) => ((d.data().tarefasPendentes || []) as { dueDate?: any }[]).forEach((t) => {
        const v = t?.dueDate?.toMillis?.() ?? (typeof t?.dueDate?.seconds === 'number' ? t.dueDate.seconds * 1000 : NaN);
        if (v < corte) n++;
      }));
      setAtrasadas(n);
    }, () => undefined);
  }, [uid, isEspelhoDemo, trava.horas]);

  if (!placar) return <LoadingState label="Carregando o jogo..." className="py-16" />;
  const { temporada, participantes, contagensSemana, contagensTemporada } = placar;

  const linhas = ranking(visao === 'semana' ? contagensSemana : contagensTemporada, participantes);
  const minha = contagensSemana[uid] || contagemVazia();
  const meusPontos = pontosDe(minha);
  const minhaPos = ranking(contagensSemana, participantes).find((l) => l.uid === uid)?.posicao;
  const casaSemana = somar(participantes.map((id) => contagensSemana[id]));
  const casaTemporada = somar(participantes.map((id) => contagensTemporada[id]));
  const metaVendas = participantes.length * META_VENDAS_CORRETOR;
  const missao = missaoDe(hoje);
  const jogadaDaMissao = JOGADAS.find((j) => j.id === missao.jogada)!;
  // no aquecimento a contagem é até começar valendo; depois, até o fim da temporada
  const diasRestantes = Math.max(0, Math.ceil(((aquecimento ? inicioMs(JOGO_INICIO) : fimMs(temporada.fim)) - Date.now()) / DIA));
  const lider = Math.max(1, linhas[0]?.pontos || 0);

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-4 pb-16 pt-5 space-y-3">
      {/* Cabeçalho da temporada */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="gx-tag"><span>{aquecimento ? 'Aquecimento' : 'Temporada'} · {brDia(temporada.inicio)} a {brDia(temporada.fim)}</span></span>
          <h1 className="al-display text-[30px] font-bold text-white uppercase tracking-[0.06em] leading-none mt-3">O Jogo</h1>
          <p className="text-[13px] text-text-secondary mt-1.5">
            {aquecimento
              ? `Os pontos já contam pra treinar. Dia ${brDia(JOGO_INICIO)} tudo zera e começa valendo.`
              : 'Ponto vale igual em casa ou no escritório. Placar e faixa de comissão zeram juntos.'}
            {isEspelhoDemo && <span className="text-amber-300 font-bold"> Modo demonstração.</span>}
          </p>
        </div>
        <div className="sm:text-right flex sm:block items-baseline gap-2">
          <p className="al-display text-[26px] font-bold text-white tabular-nums leading-none">{diasRestantes}</p>
          <p className="text-[11px] font-bold text-text-secondary mt-1">{diasRestantes === 1 ? 'dia' : 'dias'} {aquecimento ? 'pra valer' : 'pro fim'}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        {/* Meu placar */}
        <section className="lg:col-span-5 rounded-[24px] border border-[#E8C547]/25 relative overflow-hidden p-5 al-rise" style={{ background: 'linear-gradient(150deg, #16121d 0%, #0d0b12 52%, #120e08 100%)' }}>
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[12px] font-bold text-text-secondary">Seus pontos nesta semana</p>
              <p className="al-display text-[72px] font-bold al-grad-text leading-[0.95] tabular-nums">{meusPontos}</p>
            </div>
            {minhaPos && (
              <div className="text-center rounded-2xl border-2 border-[#E8C547]/50 bg-[#E8C547]/[0.08] px-4 py-2.5">
                <p className="al-display text-[28px] font-bold text-[#E8C547] leading-none">{minhaPos}º</p>
                <p className="text-[11px] font-bold text-white/60 mt-1">lugar</p>
              </div>
            )}
          </div>
          {atrasadas > 0 ? (
            <Link href="/dashboard/crm?tarefa=atraso" className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-[#FF1E56]/50 bg-[#FF1E56]/[0.1] px-3.5 py-3 hover:bg-[#FF1E56]/[0.18] transition-colors">
              <span className="text-[13px] text-white">
                <b>{atrasadas} {atrasadas === 1 ? 'tarefa vencida' : 'tarefas vencidas'}</b> há mais de {trava.horas} h.{' '}
                {trava.ligada ? 'Seu lead novo está em pausa.' : 'Zere pra ganhar o dia limpo.'}
              </span>
              <span className="text-[12px] font-bold text-[#FF9EB5] shrink-0">Resolver</span>
            </Link>
          ) : (
            <p className="mt-4 rounded-xl border border-[#34D399]/35 bg-[#34D399]/[0.08] px-3.5 py-3 text-[13px] text-emerald-200">CRM em dia. Nada vencido na sua carteira.</p>
          )}
        </section>

        {/* Missão */}
        <section className="lg:col-span-7 al-card gx-stripes relative overflow-hidden p-5 al-rise al-d1 flex flex-col justify-between gap-4">
          <div>
            <p className="text-[12px] font-bold text-[#FF9EB5]">Missão da {missao.n}ª semana do mês</p>
            <p className="al-display text-[30px] font-bold text-white uppercase tracking-[0.04em] leading-tight mt-1">{missao.titulo}</p>
            <p className="text-[14px] text-white/75 mt-1">{missao.texto}</p>
          </div>
          <div className="flex items-center gap-4 rounded-xl border border-white/10 bg-black/25 px-4 py-3">
            <p className="al-display text-[34px] font-bold tabular-nums leading-none" style={{ color: CORES[missao.jogada] }}>{minha[missao.jogada]}</p>
            <p className="text-[13px] text-white/80">
              {jogadaDaMissao.plural} suas nesta semana. Cada uma vale <b className="text-white">{jogadaDaMissao.pontos} pontos</b>.
              O destaque sai na sexta, às 16h.
            </p>
          </div>
        </section>

        {/* Meta da casa */}
        <section className="lg:col-span-4 al-card p-5 al-rise al-d2">
          <Titulo>A casa junta</Titulo>
          <div className="space-y-5">
            <div>
              <div className="flex items-baseline justify-between gap-2 mb-2">
                <span className="text-[13px] text-white/80">Marcadas na semana</span>
                <span className="al-display text-[20px] font-bold text-white tabular-nums">{casaSemana.marcou}<span className="text-white/45">/{META_MARCACOES_SEMANA}</span></span>
              </div>
              <Barra pct={casaSemana.marcou / META_MARCACOES_SEMANA} cor="linear-gradient(90deg,#C89210,#FFD569)" />
            </div>
            <div>
              <div className="flex items-baseline justify-between gap-2 mb-2">
                <span className="text-[13px] text-white/80">Vendas na temporada</span>
                <span className="al-display text-[20px] font-bold text-white tabular-nums">{casaTemporada.venda}<span className="text-white/45">/{metaVendas}</span></span>
              </div>
              <Barra pct={metaVendas ? casaTemporada.venda / metaVendas : 0} cor="linear-gradient(90deg,#A50D38,#FF3364)" />
            </div>
            {pote > 0 && <div className="rounded-xl border border-[#E8C547]/35 bg-[#E8C547]/[0.07] px-4 py-3">
              <p className="text-[12px] font-bold text-[#FFE9A6]">Pote de prêmios</p>
              <p className="al-display text-[28px] font-bold al-grad-text tabular-nums leading-tight">{reais(casaTemporada.venda * pote)}</p>
              <p className="text-[12px] text-white/60">Cada venda assinada põe mais {reais(pote)}.</p>
            </div>}
          </div>
        </section>

        {/* Ranking */}
        <section className="lg:col-span-8 al-card p-5 al-rise al-d3">
          <Titulo extra={
            <div className="flex rounded-xl border border-white/10 bg-white/[0.03] p-1" role="tablist" aria-label="Período do ranking">
              {(['semana', 'temporada'] as const).map((v) => (
                <button key={v} role="tab" aria-selected={visao === v} onClick={() => setVisao(v)}
                  className={`px-3 py-1.5 rounded-lg text-[12px] font-bold capitalize transition-colors ${visao === v ? 'bg-[#FF1E56] text-white' : 'text-text-secondary hover:text-white'}`}>{v}</button>
              ))}
            </div>
          }>Ranking</Titulo>
          <ol className="space-y-1.5">
            {linhas.map((l) => {
              const eu = l.uid === uid;
              return (
                <li key={l.uid} className={`relative overflow-hidden rounded-xl border px-3.5 py-2.5 ${eu ? 'border-[#FF1E56]/60 bg-[#FF1E56]/[0.08]' : 'border-white/[0.08] bg-white/[0.02]'}`}>
                  <span className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#E8C547]/[0.16] to-transparent" style={{ width: `${(l.pontos / lider) * 100}%` }} />
                  <div className="relative flex items-center gap-3">
                    <span className={`al-display w-8 text-[18px] font-bold tabular-nums ${l.posicao === 1 && l.pontos > 0 ? 'text-[#E8C547]' : 'text-white/50'}`}>{l.posicao}º</span>
                    <span className="flex-1 min-w-0 truncate text-[14px] font-semibold text-white">{nomes[l.uid]}{eu && !isEspelhoDemo && <span className="text-[#FF9EB5] font-bold"> (você)</span>}</span>
                    <span className="hidden sm:block text-[12px] text-white/55 tabular-nums">{l.contagem.marcou} marcadas, {l.contagem.fez} feitas, {l.contagem.venda} {l.contagem.venda === 1 ? 'venda' : 'vendas'}</span>
                    <span className="al-display w-16 text-right text-[20px] font-bold text-white tabular-nums">{l.pontos}</span>
                  </div>
                </li>
              );
            })}
            {linhas.length === 0 && <li className="text-[13px] text-text-secondary py-6 text-center">Ninguém no placar ainda.</li>}
          </ol>
          {recalculando && <p className="text-[12px] text-text-secondary mt-3">Atualizando o placar com o CRM...</p>}
        </section>

        {/* Como pontua */}
        <section className="lg:col-span-12 al-card p-5 al-rise al-d4">
          <Titulo extra={<span className="text-[12px] text-text-secondary">Tudo sai do CRM. O que não foi registrado não conta.</span>}>Como se ganha ponto</Titulo>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {JOGADAS.map((j) => (
              <div key={j.id} className="rounded-xl border border-white/[0.08] bg-white/[0.02] px-4 py-3 flex items-start gap-3">
                <span className="al-display text-[24px] font-bold tabular-nums leading-none w-11 shrink-0" style={{ color: CORES[j.id] }}>{j.pontos}</span>
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-white leading-snug">{j.nome}</p>
                  <p className="text-[12px] text-white/55 leading-snug mt-0.5">{j.regra}</p>
                  <p className="text-[12px] text-white/80 mt-1.5 tabular-nums">Você: {minha[j.id]} na semana</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
