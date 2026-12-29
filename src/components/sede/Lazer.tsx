'use client';
/** O lado jogo: o atendimento na rua, a carteira, a lojinha, a roleta e os lugares de convivência. */
import React, { useEffect, useRef, useState } from 'react';
import { FICHAS, fichaDe, type Solto } from '@/lib/sede/rua';
import { APOSTAS, FATIAS, GIROS_DIA, LOJA, PREMIO_BAU, comprarLead, girar, missoesDoDia, type Bolso, type Produto } from '@/lib/sede/bolso';
import { COR_TOM, climaDe, visualDe, type SalaId, type Visual } from '@/lib/sede/salas';
import { som } from '@/lib/sede/som';
import type { Colega } from '@/lib/sede/mundo';
import { visualCliente } from '@/lib/sede/perfis';
import { Barra, Rosto } from './Pecas';
import { JEITO } from '@/lib/sede/jeitos';
import type { Opcao } from './roteiro';

export const Moeda = ({ n }: { n: number }) => <span className="sd-moeda"><i aria-hidden="true" />{n}<span className="so-leitor"> moedas</span></span>;

/** Acerta o tempo: o ponteiro vai e volta, tu estende a mão na faixa clara */
function Mira({ facil, aoSoltar }: { facil: number; aoSoltar: (r: 'errou' | 'pegou' | 'perfeito') => void }) {
  const pos = useRef(0); const el = useRef<HTMLElement>(null); const [parado, setParado] = useState(false); const solta = useRef(() => undefined as void);
  useEffect(() => { let r = 0; const t0 = performance.now(); const vel = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.55 : 1; const laco = (t: number) => { if (!parado) { pos.current = (Math.sin(((t - t0) / 1000) * 2.7 * vel - Math.PI / 2) + 1) / 2; if (el.current) el.current.style.left = `${pos.current * 100}%`; } r = requestAnimationFrame(laco); }; r = requestAnimationFrame(laco); return () => cancelAnimationFrame(r); }, [parado]);
  solta.current = () => { if (parado) return; setParado(true); const d = Math.abs(pos.current - 0.5); const res = d < 0.045 ? 'perfeito' : d < facil / 2 ? 'pegou' : 'errou'; if (res === 'errou') { som.erro(); setTimeout(() => setParado(false), 650); } aoSoltar(res); };
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === ' ' || e.key.toLowerCase() === 'e') { e.preventDefault(); solta.current(); } }; window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); }, []);
  return <><div className="sd-mira" aria-hidden="true"><s style={{ left: `${50 - facil * 50}%`, width: `${facil * 100}%` }} /><u /><i ref={el as React.RefObject<HTMLElement>} /></div><div className="sd-acoes"><button className="sd-bt" onClick={() => solta.current()}>Apertar a mão</button></div></>;
}

export function Encontro({ b, visual, fala, opcoes, aoErrar, aoPegar, aoFechar, aoAtender }: { b: Solto; visual?: Visual; fala?: string; opcoes?: Opcao[]; aoErrar: () => void; aoPegar: (perfeito: boolean) => void; aoFechar: () => void; aoAtender?: () => void }) {
  const f = fichaDe(b.perfil); const [esc, setEsc] = useState<number | null>(null); const [mira, setMira] = useState(!opcoes && !aoAtender); const [quase, setQuase] = useState(false); const certa = esc !== null && !!opcoes?.[esc].certa;
  return (
    <section className="sd-encontro sd-papel" role="dialog" aria-label={`Atender ${b.nome}`} style={{ ['--cor' as string]: f.cor }}>
      <button className="sd-fecha" aria-label="Deixar pra depois" onClick={aoFechar}>✕</button>
      <div className="quem"><Rosto v={visual || visualCliente(b.perfil, b.id)} t={84} /><div><p className="tipo">{f.oque}{b.vip ? ', VIP' : ''}</p><h2>{b.nome}</h2><p>{b.nota}</p></div></div>
      {!mira && fala && <div className="sd-fala">{fala}</div>}
      {!mira && opcoes && <div className="sd-ops">{opcoes.map((o, i) => <button key={o.t} disabled={certa} className={esc === i ? (o.certa ? 'certa' : 'errada') : ''} onClick={() => { setEsc(i); if (o.certa) som.ponto(); else { som.erro(); aoErrar(); } }}>{o.t}{esc === i && <small>{o.porque}</small>}</button>)}</div>}
      {!mira && certa && <div className="sd-acoes"><button className="sd-bt" onClick={() => setMira(true)}>Fechar o atendimento</button></div>}
      {!mira && aoAtender && <><p className="leve">{f.historia}</p><div className="sd-acoes"><button className="sd-bt" onClick={aoAtender}>Atender agora</button><button className="sd-bt sec" onClick={aoFechar}>Depois</button></div></>}
      {mira && <><p>{quase ? 'Quase! Espera o ponteiro chegar no meio.' : 'Aperto de mão tem hora certa: aperta quando o ponteiro passar na faixa clara.'}</p><Mira facil={f.raridade === 'comum' ? 0.36 : f.raridade === 'raro' ? 0.28 : 0.22} aoSoltar={(r) => { if (r === 'errou') { setQuase(true); aoErrar(); } else aoPegar(r === 'perfeito'); }} /></>}
    </section>
  );
}

/** Os oito perfis de cliente que o corretor já atendeu, com o jeito de cada um */
export function Carteira({ bolso, fotos, aoFechar }: { bolso: Bolso; fotos: Record<string, string>; aoFechar: () => void }) {
  const total = Object.values(bolso.carteira).reduce((a, n) => a + n, 0);
  return (
    <div className="sd-mapa" onClick={(e) => { if (e.target === e.currentTarget) aoFechar(); }}>
      <section className="sd-papel" role="dialog" aria-modal="true" aria-label="Carteira de clientes">
        <header><h2>Carteira</h2><span>{total} {total === 1 ? 'atendimento' : 'atendimentos'}</span><button className="sd-fecha" aria-label="Fechar a carteira" autoFocus onClick={aoFechar}>✕</button></header>
        <div className="sd-album">{FICHAS.map((f) => { const n = bolso.carteira[f.id] || 0; const vip = bolso.carteira[`${f.id}+`] || 0; const v = n + vip > 0; return (
          <article key={f.id} className={v ? '' : 'falta'} style={{ ['--b' as string]: f.cor }}><div className="foto">{fotos[f.id] && <img src={fotos[f.id]} alt="" />}</div><h3>{f.nome}</h3><p className="tipo">{f.oque}, {f.raridade}</p><p>{f.historia}</p><p className="conta">{v ? `${n + vip} na carteira${vip ? `, ${vip} VIP` : ''}` : 'Ainda não apareceu'}</p></article>); })}</div>
      </section>
    </div>
  );
}

const GRUPOS: { tipo: Produto['tipo'][]; nome: string }[] = [
  { tipo: ['roupa'], nome: 'Roupas' }, { tipo: ['cabeca'], nome: 'Cabeça' }, { tipo: ['patinete', 'rastro'], nome: 'Patinete e rastro' }, { tipo: ['pet'], nome: 'A Nega' },
];
/** A loja tem dois lados: o Visual (o que tu veste) e os Leads (o diamante, que vira cliente novo). Moeda nunca vira ponto. */
export function Lojinha({ bolso, visual, contatosHoje, leadsHoje, comLead, aoComprar, aoUsar }: { bolso: Bolso; visual: Visual; contatosHoje: number; leadsHoje: number; comLead: boolean; aoComprar: (p: Produto) => void; aoUsar: (p: Produto, usar: boolean) => void }) {
  const [lado, setLado] = useState<'visual' | 'leads'>('visual');
  const usando = (p: Produto) => (p.tipo === 'roupa' ? visual.roupa === p.valor : p.tipo === 'cabeca' ? visual.extra === p.valor : p.tipo === 'rastro' ? visual.rastro === p.valor : p.tipo === 'patinete' ? visual.patinete === p.valor : !!bolso.usando.pet);
  const item = (p: Produto) => { const tem = bolso.comprados.includes(p.id); const u = tem && usando(p); return <li key={p.id} className={u ? 'eu' : ''}><div>{p.nome}<small>{p.texto}</small></div>{tem ? <button className={`sd-bt peq${u ? '' : ' sec'}`} aria-pressed={u} onClick={() => aoUsar(p, !u)}>{u ? 'Usando' : 'Usar'}</button> : <button className="sd-bt peq" disabled={bolso.moedas < p.preco} onClick={() => aoComprar(p)}><Moeda n={p.preco} /></button>}</li>; };
  const lead = LOJA.find((p) => p.tipo === 'lead')!; const r = comprarLead(bolso, contatosHoje, leadsHoje); const nao = 'motivo' in r ? r.motivo : '';
  return (<><div className="sd-saldo"><Moeda n={bolso.moedas} /><span>Moeda compra visual e lead. Ponto é outra coisa.</span></div>
    <div className="sd-lados" role="tablist" aria-label="Lado da loja">
      <button role="tab" aria-selected={lado === 'visual'} onClick={() => setLado('visual')}><span aria-hidden="true">👕</span> Visual</button>
      <button role="tab" aria-selected={lado === 'leads'} onClick={() => setLado('leads')}><span aria-hidden="true">💎</span> Leads</button>
    </div>
    {lado === 'visual' ? GRUPOS.map((g) => { const itens = LOJA.filter((p) => g.tipo.includes(p.tipo)); return itens.length ? <div key={g.nome} className="sd-grupo"><h4>{g.nome}</h4><ul className="sd-lista">{itens.map(item)}</ul></div> : null; }) : (
      <div className="sd-grupo">
        {comLead ? <ul className="sd-lista"><li className="destaque"><div><span aria-hidden="true">💎 </span>{lead.nome}<small>{nao || lead.texto}</small></div><button className="sd-bt peq" disabled={!!nao} onClick={() => aoComprar(lead)}><Moeda n={lead.preco} /></button></li></ul>
          : <p className="leve">O lead com moeda abre quando o gestor ligar a energia nos Ajustes da Sede.</p>}
        <p className="leve">O diamante é o teu lead extra: cliente a mais, além do rodízio. O rodízio normal não depende de moeda.</p>
      </div>
    )}</>);
}

export function RoletaPainel({ bolso, aoGirar }: { bolso: Bolso; aoGirar: (aposta: number, fatia: number, fim: (ganho: number) => void) => void }) {
  const [aposta, setAposta] = useState(5); const [gira, setGira] = useState(false); const [saiu, setSaiu] = useState<{ v: number; a: number } | null>(null); const usados = bolso.hoje.giro || 0; const pode = !gira && bolso.moedas >= aposta && usados < GIROS_DIA;
  const vai = () => { const g = girar(bolso, aposta, Math.random()); if (!g) return; setGira(true); setSaiu(null); som.clique(); aoGirar(aposta, g.fatia, (ganho) => { setGira(false); setSaiu({ v: ganho, a: aposta }); if (ganho > aposta) som.gol(); else if (ganho === aposta) som.clique(); else som.erro(); }); };
  return (<><div className="sd-saldo"><Moeda n={bolso.moedas} /><span>{GIROS_DIA - usados} giros hoje</span></div>
    <p>Oito fatias iguais: {FATIAS.filter((f) => !f).length} perdem, {FATIAS.filter((f) => f === 1).length} devolvem, uma dobra e uma triplica.</p>
    <div className="sd-chips" role="group" aria-label="Aposta">{APOSTAS.map((a) => <button key={a} aria-pressed={aposta === a} disabled={gira} onClick={() => setAposta(a)}>Apostar {a}</button>)}</div>
    <div className="sd-acoes"><button className="sd-bt" disabled={!pode} onClick={vai}>{gira ? 'Girando...' : 'Girar'}</button></div>
    {saiu && <p role="status" className="sd-saiu">{saiu.v === 0 ? `Perdeu ${saiu.a}. Cada ligação te dá mais 2.` : saiu.v === saiu.a ? 'Devolveu a aposta.' : `Ganhou ${saiu.v - saiu.a} moedas!`}</p>}
    {!gira && bolso.moedas < aposta && <p className="leve">Faltam moedas. Liga, atende alguém na rua ou anda pela cidade.</p>}
    <p className="leve">A roleta só mexe com moeda. Ponto, prêmio e o teu lugar no rodízio de leads ninguém tira.</p></>);
}

export function Missoes({ bolso }: { bolso: Bolso }) {
  const ms = missoesDoDia(bolso.ultimoDia || '2027-01-01', bolso.estilo);
  return <ul className="sd-missoes">{ms.map((m) => { const n = Math.min(m.alvo, bolso.hoje[m.feito] || 0); const ok = bolso.pagas.includes(m.id); return <li key={m.id} className={ok ? 'ok' : ''}><i aria-hidden="true" /><span>{m.texto}</span><b>{ok ? `+${m.premio}` : m.alvo > 1 ? `${n}/${m.alvo}` : ''}</b></li>; })}<li className={bolso.bau ? 'ok bau' : 'bau'}><i aria-hidden="true" /><span>{bolso.bau ? 'Baú aberto' : 'As três abrem o baú'}</span><b>+{PREMIO_BAU}</b></li></ul>;
}

/** Cozinha, academia, coworking, reunião e churrasco: quem tá aqui e o que cabe aqui */
export function Social({ id, colegas, foco, aoFoco, aoPapo, aoVideo, aoBrindar }: { id: SalaId; colegas: Colega[]; foco: number | null; aoFoco: (min: number) => void; aoPapo: () => void; aoVideo?: () => void; aoBrindar?: () => void }) {
  const k = climaDe(id); const aqui = colegas.filter((c) => c.sala === id && !c.fora);
  return (<>
    <div className="sd-clima" style={{ ['--t' as string]: COR_TOM[k.tom] }}><i /><p>Enquanto tu tá aqui, a turma vê: <b>{k.estado}</b>. {k.como}</p></div>
    <h3>{aqui.length ? 'Quem tá aqui' : 'Ninguém aqui agora'}</h3>
    {aqui.length > 0 && <ul className="sd-lista">{aqui.map((c) => <li key={c.id}><Rosto v={c.visual || visualDe(c.id + c.nome)} t={36} /><div>{c.nome}{c.recado && <small>{c.recado}</small>}</div></li>)}</ul>}
    {id === 'coworking' && <><h3>Tempo de foco</h3><p className="leve">Enquanto o relógio corre, quem te chamar vê que tu tá focado. No fim, 10 moedas.</p><div className="sd-chips">{[15, 25, 50].map((m) => <button key={m} disabled={foco !== null} onClick={() => aoFoco(m)}>{m} minutos</button>)}</div></>}
    <div className="sd-acoes"><button className="sd-bt" onClick={aoPapo}>{id === 'cozinha' || id === 'churrasco' ? 'Puxar assunto' : 'Conversar aqui'}</button>{aoVideo && <button className="sd-bt sec" onClick={aoVideo}>Abrir o vídeo</button>}{aoBrindar && <button className="sd-bt sec" onClick={aoBrindar}>Brindar</button>}</div>
  </>);
}

export function CartaoGente({ c, aoOi, aoPapo, aoReuniao, aoSala }: { c: Colega; aoOi: () => void; aoPapo: () => void; aoReuniao: () => void; aoSala: () => void }) {
  const k = climaDe(c.sala); const j = c.estilo && JEITO[c.estilo];
  if (c.fora) return (<>
    <div className="sd-quem"><Rosto v={c.visual || visualDe(c.id + c.nome)} t={72} /><div style={{ flex: 1 }}><h3>{c.nome}{c.nivel ? `, nível ${c.nivel}` : ''}</h3><p className="leve">{c.recado || 'Dormindo'}</p></div></div>
    <p>{c.folga ? 'Vendeu e tirou o dia. Merecido.' : 'Tá fora agora. Deixa recado e a pessoa vê quando voltar.'}</p>
    <div className="sd-acoes"><button className="sd-bt" onClick={aoPapo}>Deixar recado</button><button className="sd-bt sec" onClick={aoSala}>Visitar a sala</button></div>
  </>);
  return (<>
    <div className="sd-quem"><Rosto v={c.visual || visualDe(c.id + c.nome)} t={72} /><div style={{ flex: 1 }}><h3>{c.nome}{c.nivel ? `, nível ${c.nivel}` : ''}</h3><p className="leve">{c.recado || k.estado}</p></div></div>
    <div className="sd-clima" style={{ ['--t' as string]: COR_TOM[k.tom] }}><i /><p>{k.como}</p></div>
    {j && <p className="sd-jeito"><i style={{ background: j.cor }} /><span><b>O que move: {j.nome.toLowerCase()}.</b> {j.dica}</span></p>}
    <div className="sd-acoes"><button className="sd-bt" onClick={aoOi}>Dar um oi</button><button className="sd-bt sec" onClick={aoPapo}>Mandar mensagem</button><button className="sd-bt sec" onClick={aoReuniao}>Chamar pra reunião</button><button className="sd-bt sec" onClick={aoSala}>Visitar a sala</button></div>
  </>);
}
