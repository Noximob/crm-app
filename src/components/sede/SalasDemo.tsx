'use client';
/**
 * As salas do modo demonstração: cada uma mostra, em miniatura, o que a aba do
 * CRM faz. No modo real nada disto roda: a sala abre a página verdadeira.
 */
import React, { useEffect, useRef, useState } from 'react';
import { JOGADAS, NIVEIS, nivelDe } from '@/lib/jogo';
import { ABAS_ADMIN, climaDe, salaDe, visualDe, type SalaId, type Visual } from '@/lib/sede/salas';
import { som } from '@/lib/sede/som';
import { proximaFaixa } from '@/lib/sede/bolso';
import type { Colega, Mundo } from '@/lib/sede/mundo';
import { Aparencia, Barra, Rosto } from './Pecas';
import { ALUGUEIS, ATRASOS, CONTATOS, DONOS, DONO_FALA, IMOVEIS, IMOVEL_CAPTADO, OBJETOS, PREDIO_UNIDADES, SEMANA, TREINO, precoUnidade, type Contato, type Opcao } from './roteiro';

export interface EstadoDemo {
  /** clientes da rua já atendidos (id) */
  resolvidos: string[]; contatos: number; leads: number; vez: number; cliente: Contato | null; vai: 'vitrine' | 'war' | null; treino: number; captado: boolean; aluguel: number[]; reservada: string | null;
  conta: { valor: number; entrada: number; obra: number; meses: number }; itens: string[]; minhas: number; marquei: number; vou: string[]; cabecao: boolean;
}
export const DEMO_INICIAL: EstadoDemo = { resolvidos: [], contatos: 7, leads: 0, vez: 0, cliente: null, vai: null, treino: 0, captado: false, aluguel: [], reservada: null, conta: { valor: 420, entrada: 10, obra: 30, meses: 36 }, itens: [], minhas: 0, marquei: 0, vou: ['Seg', 'Sex'], cabecao: false };

export interface Jogo {
  e: EstadoDemo; muda: (p: Partial<EstadoDemo>) => void; mundo: () => Mundo | null; nome: string; visual: Visual; mudarVisual: (v: Visual) => void;
  pontuar: (n: number, texto: string) => void; conquistar: (id: string) => void; avisar: (t: string, quente?: boolean) => void; fechar: () => void; levar: (s: SalaId) => void;
  /** atendeu um cliente da rua por dentro do CRM */
  resolver: (id: string) => void; contato: () => void;
  colegas: Colega[]; juntar: (s: SalaId, ms: number, ids?: string[]) => void; ranking: { id: string; nome: string; pontos: number; eu?: boolean }[]; pontosTemporada: number;
  marcar: (c: Contato) => void; mostrou: () => void; vender: () => void; marcadas: number; vendas: number; metaVendas: number; metaMarcadas: number;
}
const PTS = Object.fromEntries(JOGADAS.map((j) => [j.id, j.pontos])) as Record<string, number>;
export const mil = (n: number) => (n >= 1000 ? `R$ ${(n / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} mi` : `R$ ${n.toLocaleString('pt-BR', { maximumFractionDigits: 0 })} mil`);
const reais = (n: number) => `R$ ${Math.round(n).toLocaleString('pt-BR')}`;

/** Lista de respostas: mostra por que cada uma ajuda ou atrapalha */
function Escolha({ opcoes, aoAcertar, depois }: { opcoes: Opcao[]; aoAcertar?: () => void; depois?: React.ReactNode }) {
  const [esc, setEsc] = useState<number | null>(null); const certa = esc !== null && !!opcoes[esc].certa;
  return (<>
    <div className="sd-ops">{opcoes.map((o, i) => <button key={o.t} disabled={certa} className={esc === i ? (o.certa ? 'certa' : 'errada') : ''} onClick={() => { setEsc(i); if (o.certa) { som.ponto(); aoAcertar?.(); } else som.erro(); }}>{o.t}{esc === i && <small>{o.porque}</small>}</button>)}</div>
    {certa ? depois : esc !== null && <p className="leve">Tenta outra.</p>}
  </>);
}
function Faixa({ nome, valor, min, max, passo = 1, mostra, aoMudar }: { nome: string; valor: number; min: number; max: number; passo?: number; mostra: string; aoMudar: (n: number) => void }) {
  const id = `sd-${nome.replace(/\W/g, '')}`;
  return <div className="sd-faixa"><label htmlFor={id}>{nome}<span className="d">{mostra}</span></label><input id={id} type="range" min={min} max={max} step={passo} value={valor} onChange={(e) => aoMudar(Number(e.target.value))} /></div>;
}

function Crm({ j }: { j: Jogo }) {
  const { e } = j; const pend = ATRASOS.filter((x) => !e.resolvidos.includes(x.id)); const a = pend[0]; const cont = [26 + (e.vez % 3), 19, 10 + e.marquei, 5 - Math.min(1, e.minhas ? 1 : 0), 3 + (e.minhas ? 1 : 0)]; const cs = ['#9fcbe8', '#efc981', '#e3a8cf', '#e8a39d', '#94d3b0'];
  return (<>
    <div className="sd-tubos">{['Entrada', 'Em contato', 'Marcados', 'Proposta', 'Venda'].map((t, i) => <div key={t} style={{ background: cs[i] }}><b>{cont[i]}</b>{t}</div>)}</div>
    {a ? (<><h3>{pend.length === 1 ? 'Falta 1 atrasado' : `${pend.length} atrasados`}</h3><div className="sd-bloco"><p><b>{a.nome}</b>, parado há {a.dias} dias</p><p>{a.nota}.</p></div><p>O que tu faz com esse cliente?</p><Escolha key={a.id} opcoes={a.opcoes} aoAcertar={() => setTimeout(() => j.resolver(a.id), 1500)} /></>)
      : <div className="sd-bloco"><h3>Nada atrasado</h3><p>Tua carteira tá em dia. Agora é ir atrás de visita.</p></div>}
  </>);
}

function Ligacao({ j }: { j: Jogo }) {
  const { e } = j; const c = CONTATOS[e.vez % CONTATOS.length]; const [fase, setFase] = useState<'ficha' | 'tocando' | 'caiu' | 'fala'>('ficha'); const t = useRef<ReturnType<typeof setTimeout>>(); useEffect(() => () => clearTimeout(t.current), []);
  if (e.cliente) return <p>{e.cliente.nome} tá contigo agora. Termina esse atendimento e depois volta pra ligar.</p>;
  const ligar = () => { setFase('tocando'); som.tocar(); t.current = setTimeout(() => { j.contato(); setFase(c.atende ? 'fala' : 'caiu'); }, 1500); }; const proximo = () => { setFase('ficha'); j.muda({ vez: e.vez + 1 }); };
  const px = proximaFaixa(e.contatos);
  return (<>
    <div className="sd-bloco"><p><b>{e.contatos} contatos hoje.</b> {px ? `Com ${px.n}, tu ganha ${px.moedas} moedas.` : 'Bateu todas as faixas do dia.'}</p><Barra v={e.contatos} max={px?.n || 30} cor="#e8953c" /></div>
    <div className="sd-quem"><Rosto v={c.visual || { pele: '#f0b98f', cabelo: '#e4ddd2', camisa: '#b48cff', corte: 0, extra: 'oculos' }} t={62} /><div style={{ flex: 1 }}><h3>{c.nome}</h3><p className="leve">{c.perfil}</p></div></div>
    {fase === 'ficha' && <div className="sd-acoes"><button className="sd-bt" onClick={ligar}>Ligar</button><button className="sd-bt sec" onClick={proximo}>Próximo da lista</button></div>}
    {fase === 'tocando' && <p role="status">Chamando...</p>}
    {fase === 'caiu' && <><p>Não atendeu. O contato conta igual, e ele volta pra tua lista de tarde.</p><div className="sd-acoes"><button className="sd-bt" onClick={proximo}>Próximo da lista</button></div></>}
    {fase === 'fala' && <><div className="sd-fala">{c.fala}</div><Escolha opcoes={c.opcoes!} depois={<div className="sd-acoes"><button className="sd-bt" onClick={() => j.marcar(c)}>Marcar a visita</button></div>} /></>}
  </>);
}

function Vitrine({ j }: { j: Jogo }) {
  const c = j.e.cliente; const [esc, setEsc] = useState<number | null>(null); const lista = j.e.captado ? [...IMOVEIS, IMOVEL_CAPTADO] : IMOVEIS; const pede = c && j.e.vai === 'vitrine'; const certo = pede && esc === c.imovel;
  return (<>
    {pede ? <><div className="sd-quem"><Rosto v={c.visual!} t={58} /><div className="sd-fala">{c.querer}</div></div><p>Qual tu mostra primeiro?</p></> : <p>{c ? 'Visita feita. Agora leva pra War Room e monta a proposta.' : 'Sem cliente contigo agora. Marca uma visita na Sala de ligação e traz ele pra cá.'}</p>}
    <div className="sd-ops">{lista.map((m, i) => <button key={m.nome} disabled={!pede || !!certo} className={pede && esc === i ? (i === c.imovel ? 'certa' : 'errada') : ''} onClick={() => { setEsc(i); if (i === c?.imovel) som.ponto(); else som.erro(); }}>{m.nome}<small>{m.texto}. {mil(m.valor)}</small></button>)}</div>
    {certo ? <div className="sd-acoes"><button className="sd-bt" onClick={j.mostrou}>Terminar a visita</button></div> : pede && esc !== null && <p className="leve">Não bate com o que foi pedido. Olha a fala de novo.</p>}
  </>);
}

function War({ j }: { j: Jogo }) {
  const c = j.e.cliente; const [mandou, setMandou] = useState(false);
  if (!c || j.e.vai !== 'war') return (<><p>{c ? `Antes, mostra o imóvel pra ${c.nome} na Vitrine.` : 'Aqui é onde a turma senta pra fechar. Cada venda da casa sobe um andar do prédio.'}</p><div className="sd-bloco"><p><b>{j.vendas} de {j.metaVendas} andares</b></p><Barra v={j.vendas} max={j.metaVendas} cor="#ff5c7e" /><p className="leve">{j.vendas < j.metaVendas ? `Faltam ${j.metaVendas - j.vendas} pra completar a temporada.` : 'Prédio completo. Meta batida!'}</p></div></>);
  const v = IMOVEIS[c.imovel!].valor; const g = c.guardado || 50; const ops: Opcao[] = [30, 10, 20].map((p) => { const ent = Math.round((v * p) / 100); return { t: `${p}% de entrada: ${mil(ent)}`, certa: ent <= g, porque: ent <= g ? `Cabe, e ainda sobra ${mil(g - ent)}.` : 'Passa do que tem guardado hoje.' }; });
  if (mandou) return (<><div className="sd-quem"><Rosto v={c.visual!} t={58} /><div className="sd-fala">Fechado. Onde eu assino?</div></div><p>{c.nome} aceitou a proposta.</p><div className="sd-acoes"><button className="sd-bt" onClick={j.vender}>Assinar a venda</button></div></>);
  return (<>
    <div className="sd-quem"><Rosto v={c.visual!} t={58} /><div className="sd-fala">Gostei muito. Tenho {mil(g)} guardados.</div></div><p>{IMOVEIS[c.imovel!].nome} custa {mil(v)}. Qual entrada cabe?</p>
    <Escolha opcoes={ops} depois={<div className="sd-acoes"><button className="sd-bt" onClick={() => { setMandou(true); j.pontuar(PTS.proposta, 'proposta'); }}>Mandar a proposta</button></div>} />
  </>);
}

function Treino({ j }: { j: Jogo }) {
  const n = j.e.treino; const q = TREINO[n];
  if (!q) return <div className="sd-bloco"><h3>Treino feito</h3><p>Usa essas três respostas na próxima ligação. Semana que vem tem outras.</p></div>;
  return (<><p className="leve">Fala {n + 1} de {TREINO.length}</p><div className="sd-fala">{q.diz}</div><p>O que tu responde?</p><Escolha key={n} opcoes={q.opcoes} depois={<div className="sd-acoes"><button className="sd-bt" onClick={() => { j.muda({ treino: n + 1 }); if (n + 1 === TREINO.length) { j.conquistar('planta'); j.mundo()?.gesticular('pula'); } }}>{n + 1 < TREINO.length ? 'Próxima fala' : 'Terminar o treino'}</button></div>} /></>);
}

function Captacao({ j }: { j: Jogo }) {
  const [sel, setSel] = useState<number | null>(null); const d = sel === null ? null : DONOS[sel];
  if (j.e.captado) return <div className="sd-bloco"><h3>{IMOVEL_CAPTADO.nome}</h3><p>Já tá na Vitrine, no pedestal que era vazio. Imóvel teu, cliente vem atrás.</p></div>;
  return (<>
    <p>Acha quem tá vendendo sozinho. Toca num ponto do mapa.</p>
    <div className="sd-caca"><svg viewBox="0 0 160 90" width="100%" height="100%" aria-hidden="true"><path d="M160 0h-38c-16 26 14 58-6 90h44z" fill="#7fd0f2" /><path d="M160 0h-46c-16 26 14 58-6 90h8c20-32-10-64 6-90z" fill="#ffe3ae" /><path d="M0 44l118 8M30 0l14 90M74 0l6 90" stroke="#fff" strokeWidth="5" /><g fill="#fff6ea">{[[8, 10], [52, 14], [52, 62], [8, 60], [90, 20], [90, 66]].map(([x, y]) => <rect key={`${x}${y}`} x={x} y={y} width="14" height="12" rx="2" />)}</g></svg>
      {DONOS.map((o, i) => <button key={o.nome} style={{ left: `${o.x}%`, top: `${o.y}%` }} aria-label={o.nome} onClick={() => { setSel(i); if (o.nao) som.erro(); else som.ponto(); }}>?</button>)}</div>
    {d && <div className="sd-bloco"><p><b>{d.nome}</b></p><p>{d.pista}.{d.nao ? ` ${d.nao}` : ''}</p></div>}
    {d && !d.nao && <><div className="sd-fala">{DONO_FALA.diz}</div><Escolha opcoes={DONO_FALA.opcoes} depois={<div className="sd-acoes"><button className="sd-bt" onClick={() => { j.muda({ captado: true }); j.mundo()?.mostrarCaptado(true); j.conquistar('binoculo'); j.avisar('Imóvel novo na Vitrine', true); j.fechar(); }}>Captar o imóvel</button></div>} /></>}
  </>);
}

function Calculadora({ j }: { j: Jogo }) {
  const c = j.e.conta; const m = (p: Partial<typeof c>) => j.muda({ conta: { ...c, ...p } }); const chaves = Math.max(0, 100 - c.entrada - c.obra); const parcela = (c.valor * 1000 * c.obra) / 100 / c.meses;
  return (<>
    <p>Mexe nos valores com o cliente do lado. A conta muda na hora.</p>
    <Faixa nome="Valor do imóvel" valor={c.valor} min={180} max={1200} passo={10} mostra={mil(c.valor)} aoMudar={(valor) => m({ valor })} />
    <Faixa nome="Entrada" valor={c.entrada} min={5} max={50} mostra={`${c.entrada}%`} aoMudar={(entrada) => m({ entrada, obra: Math.min(c.obra, 100 - entrada) })} />
    <Faixa nome="Parcelas durante a obra" valor={c.obra} min={10} max={Math.min(70, 100 - c.entrada)} mostra={`${c.obra}%`} aoMudar={(obra) => m({ obra })} />
    <Faixa nome="Meses de obra" valor={c.meses} min={12} max={60} mostra={String(c.meses)} aoMudar={(meses) => m({ meses })} />
    <dl className="sd-contas"><div><dt>Entrada</dt><dd>{reais((c.valor * 1000 * c.entrada) / 100)}</dd></div><div><dt>Por mês</dt><dd>{reais(parcela)}</dd></div><div><dt>Nas chaves</dt><dd>{reais((c.valor * 1000 * chaves) / 100)}</dd></div></dl>
    <p className="leve">Conta simples, sem correção da obra. No CRM, a calculadora usa a tabela de cada empreendimento.</p>
  </>);
}

function Cofre({ j }: { j: Jogo }) {
  const [meta, setMeta] = useState(15); const [com, setCom] = useState(8); const [vis, setVis] = useState(4); const vendas = Math.ceil(meta / com); const visitas = vendas * vis; const sem = Math.max(1, Math.round((visitas / 4.3) * 10) / 10);
  return (<>
    {j.e.minhas > 0 && <div className="sd-bloco"><p>Vendido por ti nesta temporada</p><p className="d" style={{ fontSize: 34, lineHeight: 1 }}>{mil(j.e.minhas)}</p></div>}
    <p>Quanto tu quer ganhar? O cofre transforma isso em visita.</p>
    <Faixa nome="Quero ganhar por mês" valor={meta} min={3} max={80} mostra={mil(meta)} aoMudar={setMeta} /><Faixa nome="Minha comissão média por venda" valor={com} min={2} max={30} mostra={mil(com)} aoMudar={setCom} /><Faixa nome="Visitas até sair uma venda" valor={vis} min={2} max={12} mostra={String(vis)} aoMudar={setVis} />
    <dl className="sd-contas"><div><dt>Vendas no mês</dt><dd>{vendas}</dd></div><div><dt>Visitas no mês</dt><dd>{visitas}</dd></div><div><dt>Por semana</dt><dd>{sem.toLocaleString('pt-BR')}</dd></div></dl>
    <p className="leve">Números de exemplo. No CRM, o cofre mostra a tua comissão de verdade.</p>
  </>);
}

function Agenda({ j }: { j: Jogo }) {
  const hoje = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'][new Date().getDay()]; const ev = SEMANA.find((s) => s.dia === hoje) || SEMANA[0];
  return (<>
    <p>A semana mistura sala, casa e rua. É convite: marca onde tu vai estar.</p>
    <ul className="sd-lista">{SEMANA.map((s) => { const v = j.e.vou.includes(s.dia); return <li key={s.dia} className={s.dia === hoje ? 'eu' : ''}><span className="d" style={{ width: 38 }}>{s.dia}</span><div>{s.o}<small>{s.onde}</small></div><button className={`sd-bt peq${v ? '' : ' sec'}`} aria-pressed={v} onClick={() => { j.muda({ vou: v ? j.e.vou.filter((d) => d !== s.dia) : [...j.e.vou, s.dia] }); som.clique(); }}>{v ? 'Vou' : 'Marcar'}</button></li>; })}</ul>
    <div className="sd-acoes"><button className="sd-bt" onClick={() => { j.juntar(ev.sala!, 30000); j.avisar(`A turma tá indo: ${ev.o}`, true); j.levar(ev.sala!); }}>Juntar a turma agora</button></div>
  </>);
}

function Stand({ j }: { j: Jogo }) {
  const [sel, setSel] = useState<string | null>(null); const st = (u: string) => (j.e.reservada === u ? 'reservado' : PREDIO_UNIDADES[u]);
  return (<>
    <p>O prédio inteiro na tua mão. Toca numa unidade livre.</p>
    <div className="sd-unid">{Object.keys(PREDIO_UNIDADES).sort((a, b) => Number(b[0]) - Number(a[0]) || Number(a) - Number(b)).map((u) => <button key={u} className={st(u)} disabled={st(u) !== 'livre'} aria-pressed={sel === u} aria-label={`Unidade ${u}, ${st(u)}`} onClick={() => { setSel(u); som.clique(); }}>{u}</button>)}</div>
    <p className="sd-legenda"><span><i style={{ background: '#dcf6e6', borderColor: '#7bcf9f' }} />Livre</span><span><i style={{ background: '#fff0c2', borderColor: '#ffd04a' }} />Reservado</span><span><i style={{ background: '#eee6db', borderColor: '#dccfbb' }} />Vendido</span></p>
    {j.e.reservada ? <div className="sd-bloco"><p><b>Unidade {j.e.reservada} reservada no teu nome.</b></p><p>Agora corre atrás do cliente pra ela.</p></div> : sel && <div className="sd-bloco"><p><b>Unidade {sel}</b>, dois quartos, {mil(precoUnidade(sel))}</p><div className="sd-acoes"><button className="sd-bt peq" onClick={() => { j.muda({ reservada: sel }); som.lead(); j.mundo()?.confete(); }}>Reservar</button></div></div>}
  </>);
}

function Trofeus({ j }: { j: Jogo }) {
  const [aba, setAba] = useState<'rank' | 'nivel' | 'regra'>('rank'); const n = nivelDe(j.pontosTemporada);
  return (<>
    <div className="sd-chips" role="group" aria-label="O que ver">{([['rank', 'Ranking'], ['nivel', 'Meu nível'], ['regra', 'Quanto vale']] as const).map(([k, t]) => <button key={k} aria-pressed={aba === k} onClick={() => setAba(k)}>{t}</button>)}</div>
    {aba === 'rank' && <ol className="sd-lista">{j.ranking.map((r, i) => <li key={r.id} className={r.eu ? 'eu' : ''}><span className="d n">{i + 1}º</span><div>{r.nome}</div><span className="d">{r.pontos}</span></li>)}</ol>}
    {aba === 'nivel' && <><div className="sd-bloco"><h3>Nível {n.n}: {n.titulo}</h3><Barra v={n.parte} max={1} /><p className="leve">{n.falta ? `Faltam ${n.falta} pontos pro nível ${n.n + 1}.` : 'Tu chegou no topo da temporada.'}</p></div><p className="leve">São {NIVEIS.length} níveis. Zera junto com a temporada, pra todo mundo largar igual.</p></>}
    {aba === 'regra' && <ul className="sd-lista">{[...JOGADAS].reverse().map((x) => <li key={x.id}><span className="d" style={{ width: 40 }}>{x.pontos}</span><div>{x.nome}<small>{x.regra}</small></div></li>)}</ul>}
  </>);
}

function Mesa({ j }: { j: Jogo }) {
  const [ver, setVer] = useState<'mesa' | 'visual'>('mesa');
  return (<>
    <div className="sd-chips" role="group" aria-label="O que ver"><button aria-pressed={ver === 'mesa'} onClick={() => setVer('mesa')}>Minhas conquistas</button><button aria-pressed={ver === 'visual'} onClick={() => setVer('visual')}>Trocar o visual</button></div>
    {ver === 'mesa' ? <><p>O que tu conquista aparece na tua mesa. É enfeite, não vale ponto.</p><ul className="sd-lista">{OBJETOS.map((o) => { const t = j.e.itens.includes(o.id); return <li key={o.id} className={t ? 'feito' : ''}><div>{o.nome}<small>{t ? 'Já tá na mesa' : o.como}</small></div>{!t && <button className="sd-bt sec peq" onClick={() => j.levar(o.sala)}>Ir buscar</button>}</li>; })}</ul></> : <Aparencia v={j.visual} aoMudar={j.mudarVisual} />}
  </>);
}

function Locacao({ j }: { j: Jogo }) {
  const f = j.e.aluguel; const faz = (i: number) => { const n = [...f, i]; j.muda({ aluguel: n }); som.ponto(); if (n.length === ALUGUEIS.length) j.conquistar('chave'); };
  return (<><p>{f.length < ALUGUEIS.length ? 'Três coisas pra hoje. Quem mora de aluguel com a gente não pode ficar esperando.' : 'Dia da locação fechado. Todo mundo atendido.'}</p><ul className="sd-lista">{ALUGUEIS.map((a, i) => <li key={a.t} className={f.includes(i) ? 'feito' : ''}><div>{a.t}<small>{f.includes(i) ? a.fez : a.nota}</small></div>{!f.includes(i) && <button className="sd-bt peq" onClick={() => faz(i)}>{a.faz}</button>}</li>)}</ul></>);
}

function Gerencia({ j }: { j: Jogo }) {
  const [rec, setRec] = useState(''); const manda = () => { if (!rec.trim()) return; j.avisar(`${j.nome}: ${rec.trim()}`, true); j.colegas.forEach((c, i) => setTimeout(() => j.mundo()?.falar(c.id, ['Boa!', 'Bora!', 'Fechado, chefe.', 'Tô dentro!'][i % 4]), 600 + i * 500)); setRec(''); j.fechar(); };
  return (<>
    <p>Daqui tu move a casa inteira.</p>
    <div className="sd-acoes"><button className="sd-bt" onClick={() => { j.mundo()?.soltarLead(); som.lead(); j.avisar('Lead novo no atendimento! Quem chega primeiro?', true); j.fechar(); }}>Soltar um lead</button><button className="sd-bt" onClick={() => { j.mundo()?.tocarSino(); som.sino(); j.juntar('gerencia', 24000); j.avisar('O sino tocou. A turma tá vindo'); j.fechar(); }}>Tocar o sino</button><button className="sd-bt sec" onClick={() => { j.mundo()?.fogosAqui(); som.fogo(); j.fechar(); }}>Soltar fogos</button></div>
    <div className="sd-campo"><label htmlFor="sd-rec">Recado pra todo mundo</label><div style={{ display: 'flex', gap: 9 }}><input id="sd-rec" className="sd-cx" maxLength={60} value={rec} placeholder="Ex.: bora fechar a semana" onChange={(e) => setRec(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') manda(); }} /><button className="sd-bt" onClick={manda} disabled={!rec.trim()}>Mandar</button></div></div>
    <h3>A equipe agora</h3>
    <ul className="sd-lista">{j.colegas.map((c) => <li key={c.id}><Rosto v={c.visual || visualDe(c.id + c.nome)} t={36} /><div>{c.nome}<small>{salaDe(c.sala).nome}</small></div><button className="sd-bt sec peq" onClick={() => { j.juntar('gerencia', 26000, [c.id]); j.mundo()?.falar(c.id, 'Tô indo!'); j.fechar(); }}>Chamar</button></li>)}</ul>
    <h3>As telas do administrador</h3>
    {ABAS_ADMIN.map((g) => <p key={g.grupo}><b>{g.grupo}:</b> {g.itens.map(([t]) => t).join(', ')}.</p>)}
    <p className="leve">No CRM, cada uma abre daqui, sem sair do jogo.</p>
  </>);
}

function Maquinas({ j }: { j: Jogo }) {
  const usa = (f: () => void) => () => { f(); j.conquistar('robo'); };
  return (<><p>Aqui ficam as alavancas da Sede. Só quem mexe no sistema entra.</p>
    <div className="sd-ops"><button onClick={usa(() => { j.mundo()?.modoFesta(16); som.venda(); j.fechar(); })}>Modo festa<small>Luz colorida, confete e todo mundo dançando</small></button><button aria-pressed={j.e.cabecao} onClick={usa(() => { j.mundo()?.cabecao(!j.e.cabecao); j.muda({ cabecao: !j.e.cabecao }); som.clique(); })}>{j.e.cabecao ? 'Cabeça normal' : 'Cabeção'}<small>Muda o tamanho da cabeça da turma inteira</small></button><button onClick={usa(() => { j.mundo()?.chuvaDeMoedas(); som.ponto(); j.fechar(); })}>Chuva de moedas<small>Só bonito, não vale ponto</small></button></div></>);
}

function Recepcao({ j }: { j: Jogo }) {
  const n = nivelDe(j.pontosTemporada);
  return (<>
    <div className="sd-bloco"><h3>Nível {n.n}: {n.titulo}</h3><Barra v={n.parte} max={1} /><p className="leve">{n.falta ? `Faltam ${n.falta} pontos pro próximo.` : 'Nível máximo da temporada.'}</p></div>
    <div className="sd-bloco"><p><b>A casa marcou {j.marcadas} de {j.metaMarcadas} visitas</b> nesta semana</p><Barra v={j.marcadas} max={j.metaMarcadas} cor="#ff4d8d" /></div>
    <h3>Quem tá na Sede</h3><ul className="sd-lista">{j.colegas.map((c) => <li key={c.id}><Rosto v={c.visual || visualDe(c.id + c.nome)} t={36} /><div>{c.nome}<small>{c.recado || climaDe(c.sala).estado}</small></div><button className="sd-bt sec peq" onClick={() => j.levar(c.sala)}>Ir até lá</button></li>)}</ul>
  </>);
}

const TELAS: Partial<Record<SalaId, (p: { j: Jogo }) => React.ReactNode>> = { recepcao: Recepcao, crm: Crm, ligacao: Ligacao, agenda: Agenda, treino: Treino, vitrine: Vitrine, calculadora: Calculadora, captacao: Captacao, war: War, trofeus: Trofeus, mesa: Mesa, cofre: Cofre, stand: Stand, locacao: Locacao, gerencia: Gerencia, maquinas: Maquinas };
export function SalaDemo({ id, j }: { id: SalaId; j: Jogo }) { const T = TELAS[id] as React.ComponentType<{ j: Jogo }> | undefined; return T ? <T j={j} /> : null; }
