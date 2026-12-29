'use client';
/** O celular da Sede: conversa, quem tá onde e ajustes. Puxa da lateral e o mundo continua vivo atrás. */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { COR_TOM, ONDE_TO, climaDe, salaDe, visualDe, type SalaId } from '@/lib/sede/salas';
import type { Colega, Hora } from '@/lib/sede/mundo';
import { Rosto } from './Pecas';

export interface Msg { id: string; de: string; nome: string; texto: string; canal: string; em: number }
export const canalSala = (s: SalaId) => `sala:${s}`;
export const canalDm = (a: string, b: string) => `dm:${[a, b].sort().join('_')}`;
export const PRONTAS = ['Bora!', 'Marquei!', 'Alguém me ajuda?', 'Parabéns!', 'Já volto'];

interface Props {
  eu: string; msgs: Msg[]; canal: string; mudarCanal: (c: string) => void; enviar: (texto: string) => void;
  colegas: Colega[]; sala: SalaId; aoIr: (s: SalaId) => void; aoAte: (id: string) => void; recado: string; aoRecado: (t: string) => void; aba: 'papo' | 'gente' | 'ajustes'; mudarAba: (a: 'papo' | 'gente' | 'ajustes') => void; aoFechar: () => void;
  ajustes: { leve: boolean; aoLeve: () => void; hora: Hora; aoHora: (h: Hora) => void; musica: boolean; aoMusica: () => void; humor: boolean; aoHumor: () => void; retro: boolean; aoRetro: () => void; aoPasseio: () => void; invisivel?: boolean; aoInvisivel?: (v: boolean) => void; direto?: boolean; aoDireto?: () => void };
}
export function Celular(p: Props) {
  const [txt, setTxt] = useState(''); const fim = useRef<HTMLDivElement>(null); const [rec, setRec] = useState(p.recado);
  const lista = useMemo(() => p.msgs.filter((m) => m.canal === p.canal).slice(-60), [p.msgs, p.canal]);
  useEffect(() => { fim.current?.scrollIntoView({ block: 'end' }); }, [lista.length, p.aba, p.canal]);
  const dm = p.canal.startsWith('dm:') ? p.colegas.find((c) => canalDm(c.id, p.eu) === p.canal) : null; const manda = (t: string) => { const s = t.trim().slice(0, 240); if (s) p.enviar(s); setTxt(''); };
  return (
    <aside className="sd-cel" aria-label="Celular da Sede">
      <nav>{([['papo', 'Conversa'], ['gente', `Gente ${p.colegas.filter((c) => !c.fora).length + 1}`], ['ajustes', 'Ajustes']] as const).map(([k, t]) => <button key={k} aria-pressed={p.aba === k} onClick={() => p.mudarAba(k)}>{t}</button>)}<button className="x" aria-label="Guardar o celular" onClick={p.aoFechar}>✕</button></nav>
      {p.aba === 'papo' && (<>
        <div className="canais">{[['geral', 'Todo mundo'], [canalSala(p.sala), `Aqui: ${salaDe(p.sala).curto || salaDe(p.sala).nome}`], ...(dm ? [[p.canal, dm.nome]] : [])].map(([c, t]) => <button key={c} aria-pressed={p.canal === c} onClick={() => p.mudarCanal(c)}>{t}</button>)}</div>
        <div className="msgs" role="log" aria-live="polite">{lista.length === 0 && <p className="vazio">{p.canal === 'geral' ? 'Ninguém falou nada ainda. Puxa assunto.' : dm ? `Só tu e ${dm.nome} leem isto.` : 'Quem tá neste lugar lê isto.'}</p>}{lista.map((m, i) => <div key={m.id} className={m.de === p.eu ? 'minha' : ''}>{m.de !== p.eu && lista[i - 1]?.de !== m.de && <b>{m.nome}</b>}<span>{m.texto}</span></div>)}<div ref={fim} /></div>
        <div className="prontas">{PRONTAS.map((t) => <button key={t} onClick={() => manda(t)}>{t}</button>)}</div>
        <form onSubmit={(e) => { e.preventDefault(); manda(txt); }}><input aria-label="Mensagem" maxLength={240} value={txt} onChange={(e) => setTxt(e.target.value)} placeholder="Escreve aqui" autoComplete="off" /><button className="sd-bt peq" disabled={!txt.trim()}>Mandar</button></form>
      </>)}
      {p.aba === 'gente' && (<div className="rola">
        <h3>Onde tu tá agora?</h3><div className="sd-chips">{ONDE_TO.map((o) => <button key={o.t} aria-pressed={p.sala === o.sala} onClick={() => p.aoIr(o.sala)}><i style={{ background: COR_TOM[climaDe(o.sala).tom] }} />{o.t}</button>)}</div>
        <div className="linha"><input className="sd-cx" aria-label="O que tu tá fazendo" maxLength={36} value={rec} placeholder="O que tu tá fazendo?" onChange={(e) => setRec(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') p.aoRecado(rec.trim()); }} /><button className="sd-bt peq" onClick={() => p.aoRecado(rec.trim())}>Avisar</button></div>
        <h3>Na Sede agora</h3>
        <ul className="sd-lista">{p.colegas.filter((c) => !c.fora).map((c) => { const k = climaDe(c.sala); return <li key={c.id}><span className="ponto"><Rosto v={c.visual || visualDe(c.id + c.nome)} t={38} /><i style={{ background: COR_TOM[k.tom] }} /></span><div>{c.nome}<small>{c.recado || k.estado}</small></div><button className="sd-bt sec peq" onClick={() => p.aoAte(c.id)}>Ir lá</button></li>; })}{!p.colegas.some((c) => !c.fora) && <li>Só tu por enquanto.</li>}</ul>
        {p.colegas.some((c) => c.fora) && <><h3>Descansando na rede</h3><ul className="sd-lista">{p.colegas.filter((c) => c.fora).map((c) => <li key={c.id}><Rosto v={c.visual || visualDe(c.id + c.nome)} t={38} /><div>{c.nome}<small>{c.recado || 'Dormindo'}</small></div><button className="sd-bt sec peq" onClick={() => p.aoAte(c.id)}>Ir lá</button></li>)}</ul></>}
      </div>)}
      {p.aba === 'ajustes' && (<div className="rola">
        <h3>Hora do dia</h3><div className="sd-chips">{([['dia', 'Dia'], ['tarde', 'Fim de tarde'], ['noite', 'Noite']] as const).map(([h, t]) => <button key={h} aria-pressed={p.ajustes.hora === h} onClick={() => p.ajustes.aoHora(h)}>{t}</button>)}</div>
        <h3>Desempenho</h3><div className="sd-chips"><button aria-pressed={p.ajustes.leve} onClick={p.ajustes.aoLeve}>{p.ajustes.leve ? 'Modo leve ligado' : 'Ligar o modo leve'}</button></div><p className="leve">Tira brilho e sombra. Serve pra notebook simples e pra poupar bateria.</p>
        <h3>Som</h3><div className="sd-chips"><button aria-pressed={p.ajustes.musica} onClick={p.ajustes.aoMusica}>{p.ajustes.musica ? 'Música ligada' : 'Ligar a música'}</button></div>
        <h3>Do teu jeito</h3><div className="sd-chips"><button aria-pressed={p.ajustes.humor} onClick={p.ajustes.aoHumor}>{p.ajustes.humor ? 'Depoimentos ligados' : 'Ligar os depoimentos'}</button><button aria-pressed={p.ajustes.retro} onClick={p.ajustes.aoRetro}>{p.ajustes.retro ? 'Visual retrô ligado' : 'Visual retrô'}</button><button onClick={p.ajustes.aoPasseio}>Fazer o passeio</button></div>
        {p.ajustes.aoDireto && <><h3>Quando eu entrar no CRM</h3><div className="sd-chips"><button aria-pressed={!!p.ajustes.direto} onClick={p.ajustes.aoDireto}>{p.ajustes.direto ? 'Abro direto na Sede' : 'Abrir direto na Sede'}</button></div><p className="leve">O padrão é o modo normal. Ligado, tu cai aqui quando entra; o menu de sempre continua no botão CRM.</p></>}
        {p.ajustes.aoInvisivel && <><h3>Presença</h3><div className="sd-chips"><button aria-pressed={!!p.ajustes.invisivel} onClick={() => p.ajustes.aoInvisivel!(!p.ajustes.invisivel)}>{p.ajustes.invisivel ? 'Tu tá invisível' : 'Ficar invisível'}</button></div><p className="leve">Ninguém guarda o histórico de por onde tu andou.</p></>}
      </div>)}
    </aside>
  );
}
