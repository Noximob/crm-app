'use client';
/** O lado jogo: a conversa com os colegas, a carteira, a lojinha, o extrato, a ajuda e a churrasqueira. */
import React, { useEffect, useRef, useState } from 'react';
import { ETAPA_DO_PERFIL, FICHAS, TAREFA, comoChamar, fichaDe, type Solto } from '@/lib/sede/rua';
import { LOJA, MOEDAS, PREMIO_BAU, comprarLead, extrato, missoesDoDia, type Bolso, type Produto } from '@/lib/sede/bolso';
import { COR_TOM, climaDe, visualDe, type SalaId, type Visual } from '@/lib/sede/salas';
import { som } from '@/lib/sede/som';
import type { Colega } from '@/lib/sede/mundo';
import { visualCliente } from '@/lib/sede/perfis';
import { Barra, Rosto } from './Pecas';
import { JEITO } from '@/lib/sede/jeitos';

export const Moeda = ({ n }: { n: number }) => <span className="sd-moeda"><i aria-hidden="true" />{n}<span className="so-leitor"> moedas</span></span>;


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
  { tipo: ['roupa'], nome: 'Roupas e skins' }, { tipo: ['cabeca'], nome: 'Cabeça' }, { tipo: ['patinete', 'rastro'], nome: 'Patinete e rastro' }, { tipo: ['pet'], nome: 'A Nega' },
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

/** As moedas: de onde veio cada uma (hoje e desde o começo) e a tabela do que paga. Moeda só sai de ação no CRM. */
export function Extrato({ bolso, aoFechar }: { bolso: Bolso; aoFechar: () => void }) {
  const hoje = extrato(bolso.ganhos); const total = extrato(bolso.total); const somaHoje = hoje.reduce((t, m) => t + m.n, 0);
  return (
    <div className="sd-ajuda" onClick={(e) => { if (e.target === e.currentTarget) aoFechar(); }}>
      <section className="sd-papel" role="dialog" aria-modal="true" aria-label="Moedas">
        <header><h2>Moedas</h2><span className="saldo"><Moeda n={bolso.moedas} /></span><button className="sd-fecha" aria-label="Fechar" autoFocus onClick={aoFechar}>✕</button></header>
        <div className="dentro">
          <div><h3>Hoje: +{somaHoje}</h3>{hoje.length ? <ul className="sd-extrato">{hoje.map((m) => <li key={m.fonte}><span>{m.acao}</span><b>+{m.n}</b></li>)}</ul> : <p className="leve">Nada ainda hoje. Um contato registrado no CRM já paga.</p>}</div>
          <div><h3>Desde o começo</h3>{total.length ? <ul className="sd-extrato">{total.map((m) => <li key={m.fonte}><span>{m.acao}</span><b>{m.n}</b></li>)}</ul> : <p className="leve">O extrato conta a partir de agora.</p>}</div>
          <div className="largo"><h3>O que paga</h3><p className="leve">Moeda só sai de ação no CRM. Andar, passear e ficar num lugar não pagam nada.</p>
            <table className="sd-tabela"><thead><tr><th>Ação</th><th>Moedas</th><th>Trava</th></tr></thead><tbody>{MOEDAS.map((m) => <tr key={m.fonte}><td>{m.acao}</td><td><b>{m.paga}</b></td><td>{m.trava}</td></tr>)}</tbody></table></div>
        </div>
      </section>
    </div>
  );
}

export function Missoes({ bolso, claro }: { bolso: Bolso; /** no papel claro (a ajuda), em vez da chapa escura */ claro?: boolean }) {
  const ms = missoesDoDia(bolso.ultimoDia || '2027-01-01', bolso.estilo);
  return <ul className={`sd-missoes${claro ? ' claro' : ''}`}>{ms.map((m) => { const n = Math.min(m.alvo, bolso.hoje[m.feito] || 0); const ok = bolso.pagas.includes(m.id); return <li key={m.id} className={ok ? 'ok' : ''}><i aria-hidden="true" /><span>{m.texto}</span><b>{ok ? `+${m.premio}` : m.alvo > 1 ? `${n}/${m.alvo}` : ''}</b></li>; })}<li className={bolso.bau ? 'ok bau' : 'bau'}><i aria-hidden="true" /><span>{bolso.bau ? 'Baú aberto' : 'As três abrem o baú'}</span><b>+{PREMIO_BAU}</b></li></ul>;
}

/** Como jogar: as missões de hoje, o que a pessoa faz na cidade e as teclas. Abre no "?" e em qualquer tamanho de tela. */
export function ComoJogar({ bolso, toque, aoFechar, aoRever }: { bolso: Bolso; toque: boolean; aoFechar: () => void; aoRever: () => void }) {
  const teclas: [string[], string][] = toque
    ? [[['Alavanca'], 'Anda (no canto de baixo)'], [['Botão rosa'], 'Usa o que tá perto: senta, atende, fala, abre a sala'], [['😀'], 'Reagir: joinha, palmas, risada, dança'], [['Mapa'], 'Toca num lugar e tu já tá lá']]
    : [[['↑', '↓', '←', '→'], 'Anda (ou W A S D, ou clica no chão)'], [['E'], 'Usa o que tá perto: senta, atende, fala, abre a sala'], [['Shift'], 'Patinete'], [['M'], 'Mapa: toca num lugar e tu já tá lá'], [['T'], 'Celular e conversa'], [['1', '2', '3'], 'Acena, pula, dança'], [['4', '5', '6'], 'Joinha, palmas, risada'], [['Esc'], 'Fecha a janela aberta']];
  return (
    <div className="sd-ajuda" onClick={(e) => { if (e.target === e.currentTarget) aoFechar(); }}>
      <section className="sd-papel" role="dialog" aria-modal="true" aria-label="Como jogar">
        <header><h2>Como jogar</h2><button className="sd-fecha" aria-label="Fechar" autoFocus onClick={aoFechar}>✕</button></header>
        <div className="dentro">
          <div>
            <h3>O que tu faz aqui</h3>
            <ol className="sd-loop">
              <li><span><b>O menu do lado é o mesmo do Alumma</b> (Início, CRM, Agenda, Ligação Ativa, Captações...): toca num item e tu já tá lá, com a tela de verdade aberta. Ninguém precisa andar procurando. Os números em cima são os do CRM: atraso em vermelho.</span></li>
              <li><span><b>Os clientes na fila do atendimento são os teus leads</b> que precisam de alguma coisa hoje, o mais urgente na frente. O sinal em cima da cabeça diz o quê.</span></li>
              <li><span><b>Toca em Atender</b> (ou vai no balcão e aperta E): o cliente chega no balcão e a ficha dele abre, igualzinha à do CRM (Falei, Não atendeu, Remarcar).</span></li>
              <li><span><b>Terminou o atendimento na ficha, o cliente te cumprimenta</b> e paga moedas. Deixou pra depois, ele vai pro fim da fila.</span></li>
              <li><span><b>A cidade é de gente:</b> chega perto de um colega pra puxar papo, dar um toca aqui ou brindar na churrasqueira. Na Nega dá pra fazer carinho, coçar a barriga e jogar a bolinha. Senta em qualquer banco.</span></li>
              <li><span><b>Moeda compra roupa e enfeite no Quiosque.</b> No outro lado da loja tem o lead extra, que abre depois de 10 contatos no dia.</span></li>
            </ol>
          </div>
          <div><h3>Hoje</h3><Missoes bolso={bolso} claro /></div>
          <div className="largo"><h3>{toque ? 'No celular' : 'Teclas'}</h3><dl className="sd-teclas">{teclas.map(([ks, o]) => <React.Fragment key={o}><dt>{ks.map((k) => <kbd key={k}>{k}</kbd>)}</dt><dd>{o}</dd></React.Fragment>)}</dl></div>
          <div className="largo rodape"><button className="sd-bt sec peq" onClick={aoRever}>Ver os primeiros passos de novo</button></div>
        </div>
      </section>
    </div>
  );
}

/** A churrasqueira e a praia: quem tá aqui e o que cabe aqui */
export function Social({ id, colegas, aoPapo, aoVideo, aoBrindar, aoCerveja, aoCigarro, aoDeitar }: { id: SalaId; colegas: Colega[]; aoPapo: () => void; aoVideo?: () => void; aoBrindar?: () => void; aoCerveja?: () => void; aoCigarro?: () => void; aoDeitar?: () => void }) {
  const k = climaDe(id); const aqui = colegas.filter((c) => c.sala === id && !c.fora);
  return (<>
    <div className="sd-clima" style={{ ['--t' as string]: COR_TOM[k.tom] }}><i /><p>Enquanto tu tá aqui, a turma vê: <b>{k.estado}</b>. {k.como}</p></div>
    {(aoCerveja || aoCigarro || aoDeitar) && <><h3>Enquanto tá aqui</h3><div className="sd-chips">{aoCerveja && <button onClick={aoCerveja}>Pegar uma cerveja</button>}{aoCigarro && <button onClick={aoCigarro}>Fumar um cigarro lá fora</button>}{aoDeitar && <button onClick={aoDeitar}>Deitar na espreguiçadeira</button>}</div><p className="leve">Aqui é resenha: não paga moeda nem ponto.</p></>}
    <h3>{aqui.length ? 'Quem tá aqui' : 'Ninguém aqui agora'}</h3>
    {aqui.length > 0 && <ul className="sd-lista">{aqui.map((c) => <li key={c.id}><Rosto v={c.visual || visualDe(c.id + c.nome)} t={36} /><div>{c.nome}{c.recado && <small>{c.recado}</small>}</div></li>)}</ul>}
    <div className="sd-acoes"><button className="sd-bt" onClick={aoPapo}>{id === 'churrasco' ? 'Puxar assunto' : 'Conversar aqui'}</button>{aoVideo && <button className="sd-bt sec" onClick={aoVideo}>Abrir o vídeo</button>}{aoBrindar && <button className="sd-bt sec" onClick={aoBrindar}>Brindar</button>}</div>
  </>);
}

/**
 * A conversa com um colega, ali na cidade: os dois se viram um pro outro e a câmera enquadra.
 * Na demonstração o colega responde (é gente inventada). No CRM de verdade ninguém fala pelo outro:
 * o oi vira mensagem de verdade, que a pessoa recebe.
 */
export function Conversa({ c, demo, aoPapo, aoToca, aoBrinde, aoOi, aoMensagem, aoChurrasco, aoSala, aoFechar }: { c: Colega; demo: boolean; aoPapo: () => void; aoToca: () => void; aoBrinde?: () => void; aoOi: () => void; aoMensagem: () => void; aoChurrasco: () => void; aoSala: () => void; aoFechar: () => void }) {
  const k = climaDe(c.sala); const j = c.estilo && JEITO[c.estilo];
  return (
    <section className="sd-conversa sd-papel" role="dialog" aria-label={`Conversa com ${c.nome}`}>
      <button className="sd-fecha" aria-label="Encerrar a conversa" onClick={aoFechar}>✕</button>
      <div className="quem"><Rosto v={c.visual || visualDe(c.id + c.nome)} t={56} /><div>
        <h2>{c.nome}{c.nivel ? <b>nível {c.nivel}</b> : null}</h2>
        <p className="faz">{c.fora ? c.recado || (c.folga ? 'Vendeu e tirou o dia' : 'Fora agora') : c.recado || k.estado}</p>
        {j && !c.fora && <p className="jeito"><i style={{ background: j.cor }} /><span>{j.nome}: {j.dica}</span></p>}
      </div></div>
      <div className="sd-acoes">
        {c.fora ? <button className="sd-bt" onClick={aoMensagem}>Deixar recado</button> : (<>
          {demo ? <button className="sd-bt" onClick={aoPapo}>Puxar papo</button> : <button className="sd-bt" onClick={aoOi} title="Manda um oi de verdade: chega no celular da pessoa">Dar um oi</button>}
          {demo && <button className="sd-bt sec" onClick={aoToca}>Toca aqui</button>}
          {demo && aoBrinde && <button className="sd-bt sec" onClick={aoBrinde}>Brindar</button>}
          <button className="sd-bt sec" onClick={aoMensagem}>Mandar mensagem</button>
          <button className="sd-bt sec" onClick={aoChurrasco}>Chamar pra churrasqueira</button>
        </>)}
        <button className="sd-bt sec" onClick={aoSala}>Visitar a sala</button>
      </div>
    </section>
  );
}
