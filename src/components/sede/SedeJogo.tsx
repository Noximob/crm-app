'use client';

/**
 * A SEDE — o jogo por cima do mundo: placar, a gerente, o mapa, a rua e as salas.
 *
 * Nos dois modos, cada sala abre a aba verdadeira do CRM numa janela por cima do mundo, e atender
 * um cliente da fila abre a ficha dele (trabalha sem sair do jogo). O jogo não inventa tela de CRM.
 * modo="demo": o Espelho. Os clientes são os leads de demonstração do próprio CRM (nada é salvo),
 *   e a aba conta pro jogo o que a pessoa fez (sede/ponte.ts), pra moeda cair igual.
 * modo="real": os números e os clientes vêm do CRM de verdade.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { JOGADAS, META_MARCACOES_SEMANA, nivelDe, ymd } from '@/lib/jogo';
import { ENERGIA_LEAD, ENERGIA_MAX, ESTILOS, SORTE_NEGA, abrirDia, bolsoValido, bolsoVazio, comprar, comprarLead, sorteDaNega, energiaDe, faixaDe, fazer, guardarCliente, pagarContatos, pagarLead, type Bolso, type Estilo, type Feito, type Produto } from '@/lib/sede/bolso';
import { proximosPassos, saudacao, type Dia } from '@/lib/sede/gerente';
import { INTERVALO, frase, type Gatilho } from '@/lib/sede/humor';
import { REGIAO_EXEMPLO, type Regiao } from '@/lib/sede/regiao';
import { TAREFA, clientesNaRua, comoChamar, ehVip, fichaDe, type Pendencia, type Solto } from '@/lib/sede/rua';
import { ABAS_ADMIN, COR_TOM, JANETE, SALAS, VISUAL_PADRAO, climaDe, salaDe, visualDe, type AlvoId, type PontoId, type SalaId, type Visual } from '@/lib/sede/salas';
import { ligarSom, musica, prepararSom, som } from '@/lib/sede/som';
import type { Colega, Gesto, Hora, Mundo, SomDoMundo } from '@/lib/sede/mundo';
import { CSS_SEDE } from './estilo';
import { lembrarNoNavegador, querAbrirDireto } from '@/lib/sede/padrao';
import { Celular, canalDm, canalSala, type Msg } from './Celular';
import { Carteira, ComoJogar, Conversa, Extrato, Lojinha, Missoes, Moeda, Social } from './Lazer';
import { MapaInteiro, MiniMapa } from './Mapa';
import { MenuAlumma, type SeloMenu } from './MenuAlumma';
import { Alavanca, Aparencia, Barra, IC, Ic, Rosto, RostoJanete } from './Pecas';
import { CHAT_INICIAL, PAPOS, PASSEIO, RESPOSTAS } from './roteiro';
import { sinalDaAba, type SinalDaAba } from '@/lib/sede/ponte';
import { visualCliente } from '@/lib/sede/perfis';

/** O que a demonstração lembra da visita (o CRM do Espelho não salva nada) */
interface EstadoDemo { /** clientes da fila já atendidos (id) */ resolvidos: string[]; contatos: number; leads: number; marquei: number; /** objetos que aparecem na sala particular */ itens: string[] }
const DEMO_INICIAL: EstadoDemo = { resolvidos: [], contatos: 7, leads: 0, marquei: 0, itens: [] };

export interface DadosSede {
  eu: string; nome: string;
  /** pontos da semana (placar) e da temporada (nível) */
  pontos: number; pontosTemporada: number;
  ranking: { id: string; nome: string; pontos: number; eu?: boolean }[];
  /** vendas assinadas na temporada: cada uma é um andar do prédio */
  vendas: number; metaVendas: number;
  /** visitas marcadas pela casa na semana: cada uma é uma lenha na costela */
  marcadas: number;
  /** o que a Janete olha pra dizer o próximo passo */
  dia: Dia;
  colegas: Colega[];
  /** salas que esta pessoa pode usar */
  pode: SalaId[];
  regiao?: Regiao;
  /** clientes meus que precisam de alguma coisa hoje (só no CRM de verdade) */
  pendencias?: Pendencia[];
  /** troca quando chega lead novo, e null quando não tem */
  lead?: string | null;
  /** 0 a ENERGIA_MAX. No CRM de verdade vem do que já foi registrado hoje. */
  energia?: number;
  /** contatos que valeram e leads que pegou hoje: abrem (ou não) o lead extra da lojinha */
  contatosHoje?: number; leadsHoje?: number;
  /** visitas e reuniões que eu marquei hoje: cada uma é uma lenha */
  marqueiHoje?: number;
  /** sem energia, não pega lead? Desligado, a barra só aparece e o lead extra some da lojinha */
  energiaTrava?: boolean;
}
/** Áudio da sala. Quem liga isto num serviço de voz é a página (ver o guia). Sem isto, a sala oferece vídeo. */
export interface Voz { sala: SalaId | null; entrar: (s: SalaId) => void; sair: () => void; mudo: boolean; aoMudo: () => void; pessoas: { id: string; nome: string; falando: boolean }[] }
interface Props {
  modo: 'demo' | 'real'; dados: DadosSede; visualInicial?: Visual | null; bolsoInicial?: unknown; /** o que a pessoa deixou escrito embaixo do nome */ recadoInicial?: string; aoBolso?: (b: Bolso) => void;
  chat?: { msgs: Msg[]; enviar: (canal: string, texto: string) => void }; voz?: Voz;
  invisivel?: boolean; aoInvisivel?: (v: boolean) => void;
  /** abrir direto na Sede ao entrar no CRM (o padrão é o modo normal) */
  abrirDiretoInicial?: boolean; aoAbrirDireto?: (v: boolean) => void;
  aoPresenca?: (p: { sala?: SalaId; x?: number; z?: number; ocupado?: boolean; recado?: string }) => void;
  aoEscolherVisual?: (v: Visual) => void;
  /** tocou na caixa do lead: devolve se conseguiu pegar */
  aoPegarLead?: () => Promise<boolean>;
  aoSair?: () => void;
}
const PTS = Object.fromEntries(JOGADAS.map((j) => [j.id, j.pontos])) as Record<string, number>;
const SONS: Record<SomDoMundo, () => void> = { palma: som.palma, brinde: som.brinde, abre: som.abre, cao: som.cao };
const REACOES: [Gesto, string, string][] = [['acena', 'Acenar', '👋'], ['pula', 'Pular', '🙌'], ['danca', 'Dançar', '💃'], ['joinha', 'Joinha', '👍'], ['palmas', 'Palmas', '👏'], ['ri', 'Rir', '😂']];
/** Os primeiros passos: na primeira vez, a Janete ensina fazendo. Cada um é marcado quando a pessoa faz de verdade. */
const PASSOS = ['andar', 'janete', 'cliente', 'crm', 'sentar'] as const; type Passo = typeof PASSOS[number];
const horaDoDia = (): Hora => { const h = new Date().getHours(); return h >= 6 && h < 16 ? 'dia' : h >= 16 && h < 19 ? 'tarde' : 'noite'; };
const guarda = { ler: (k: string) => { try { return localStorage.getItem(`sede_${k}`); } catch { return null; } }, por: (k: string, v: string) => { try { localStorage.setItem(`sede_${k}`, v); } catch { /* sem espaço: segue */ } } };

export default function SedeJogo({ modo, dados, visualInicial, bolsoInicial, recadoInicial, aoBolso, chat, voz, invisivel, aoInvisivel, abrirDiretoInicial, aoAbrirDireto, aoPresenca, aoEscolherVisual, aoPegarLead, aoSair }: Props) {
  const [direto, setDireto] = useState(() => abrirDiretoInicial ?? querAbrirDireto(undefined));
  const trocarDireto = () => { const v = !direto; setDireto(v); lembrarNoNavegador(v); aoAbrirDireto?.(v); };
  const demo = modo === 'demo'; const caixa = useRef<HTMLDivElement>(null); const mundo = useRef<Mundo | null>(null);
  const [pronto, setPronto] = useState(false); const [semWebgl, setSemWebgl] = useState(false); const [dentro, setDentro] = useState(false);
  const [nome, setNome] = useState(dados.nome); const [visual, setVisual] = useState<Visual>(visualInicial || (demo ? VISUAL_PADRAO : visualDe(dados.eu + dados.nome)));
  const [perto, setPerto] = useState<AlvoId | null>(null); const [painel, setPainel] = useState<AlvoId | null>(null); const [aba, setAba] = useState<string | null>(null); const [mapa, setMapa] = useState(false); const [carteira, setCarteira] = useState(false);
  const [celular, setCelular] = useState<false | 'papo' | 'gente' | 'ajustes'>(false); const [canal, setCanal] = useState('geral'); const [lidas, setLidas] = useState(0);
  const [comSom, setComSom] = useState(true); const [tocaMusica, setTocaMusica] = useState(true); const [plano, setPlano] = useState(false); const [leve, setLeve] = useState(false); const [hora, setHora] = useState<Hora>('dia'); const [toque, setToque] = useState(false);
  const [feed, setFeed] = useState<{ id: number; t: string; q?: boolean }[]>([]); const [subiu, setSubiu] = useState<{ n: number; titulo: string } | null>(null); const [visitadas, setVisitadas] = useState<Set<string>>(new Set()); const [fotos, setFotos] = useState<Record<string, string>>({});
  const [salaAqui, setSalaAqui] = useState<SalaId | null>(null); const [salaFixa, setSalaFixa] = useState<SalaId>('recepcao'); const [recado, setRecado] = useState(recadoInicial || ''); const [extratoAberto, setExtratoAberto] = useState(false); const [visita, setVisita] = useState<string | null>(null);
  const [e, setE] = useState<EstadoDemo>(DEMO_INICIAL); const [ganho, setGanho] = useState({ pontos: 0, marcadas: 0, vendas: 0 }); const [praca, setPraca] = useState(false); const [falou, setFalou] = useState(!demo);
  /** o cliente da fila que está sendo atendido agora (a ficha dele está aberta na janela) */
  const [atendendo, setAtendendo] = useState<Solto | null>(null); const contados = useRef(new Set<string>());
  const [colegas, setColegas] = useState<Colega[]>(dados.colegas); const [msgsDemo, setMsgsDemo] = useState<Msg[]>(() => (demo ? CHAT_INICIAL.map((m, i) => ({ ...m, id: `i${i}`, em: i })) : [])); const [mudoDemo, setMudoDemo] = useState(false); const [falando, setFalando] = useState<string | null>(null);
  const [passeio, setPasseio] = useState<number | null>(null); const [chegou, setChegou] = useState(false); const [depo, setDepo] = useState<string | null>(null); const [humor, setHumor] = useState(true); const [retro, setRetro] = useState(false);
  const nFeed = useRef(0); const temporiza = useRef<ReturnType<typeof setTimeout>[]>([]); const depois = useCallback((ms: number, f: () => void) => { temporiza.current.push(setTimeout(f, ms)); }, []); useEffect(() => () => temporiza.current.forEach(clearTimeout), []);
  /** primeiros passos feitos (null = acabou ou pulou) e quem marca cada um */
  const [inicio, setInicio] = useState<Passo[] | null>(null); const inicioAgora = useRef<Passo[] | null>(null); const cumprir = useRef<(p: Passo) => void>(() => undefined);
  /** a praça de agora (pra conferir depois de fechar o CRM), o último cliente atendido e de quem é a ficha aberta */
  const naRuaAgora = useRef<Solto[]>([]); const ultimoCli = useRef<string | null>(null); const voltaDe = useRef<Solto | null>(null);
  const [ajuda, setAjuda] = useState(false); const [reagir, setReagir] = useState(false); const [menuVisto, setMenuVisto] = useState(true);
  useEffect(() => { setMenuVisto(guarda.ler('menu') === '1'); }, []); const [assentoGuia, setAssentoGuia] = useState<number | null>(null); const partida = useRef<{ x: number; z: number } | null>(null);
  const avisar = useCallback((t: string, q = false) => { const id = ++nFeed.current; setFeed((f) => [...f.slice(-2), { id, t, q }]); depois(5200, () => setFeed((f) => f.filter((x) => x.id !== id))); }, [depois]);

  // ── o bolso: moeda, carteira, missões. Nada disto mexe em ponto. ──
  const [bolso, setBolso] = useState<Bolso>(() => abrirDia(bolsoVazio(), ymd(new Date()))); const bolsoAgora = useRef(bolso); const jaLeu = useRef(false);
  const poeBolso = useCallback((b: Bolso) => { bolsoAgora.current = b; setBolso(b); if (demo) guarda.por('bolso', JSON.stringify(b)); else aoBolso?.(b); }, [demo, aoBolso]);
  useEffect(() => { if (jaLeu.current || (!demo && bolsoInicial === undefined)) return; jaLeu.current = true; let cru: unknown = bolsoInicial; if (demo) { try { cru = JSON.parse(guarda.ler('bolso') || 'null'); } catch { cru = null; } } const b = abrirDia(bolsoValido(cru), ymd(new Date())); bolsoAgora.current = b; setBolso(b); }, [demo, bolsoInicial]);
  const fiz = useCallback((f: Feito, n = 1) => { const r = fazer(bolsoAgora.current, f, n); poeBolso(r.bolso); r.prontas.forEach((m) => { avisar(`Missão feita: ${m.texto}. +${m.premio} moedas`, true); som.lead(); }); if (r.bau) depois(900, () => { avisar('As três missões do dia! Baú aberto', true); som.nivel(); mundo.current?.chuvaDeMoedas(); }); }, [poeBolso, avisar, depois]);
  const pontuar = useCallback((n: number, texto: string) => { setGanho((g) => ({ ...g, pontos: g.pontos + n })); mundo.current?.aviso(`+${n} ${texto}`); mundo.current?.moedas(n); som.ponto(); }, []);
  const conquistar = useCallback((k: string) => setE((s) => (s.itens.includes(k) ? s : { ...s, itens: [...s.itens, k] })), []); const itensVistos = useRef(0);
  useEffect(() => { if (e.itens.length > itensVistos.current) avisar('Objeto novo na tua sala'); itensVistos.current = e.itens.length; }, [e.itens, avisar]);
  useEffect(() => { if (!pronto) return; const c = visita ? colegas.find((x) => x.id === visita) : null; mundo.current?.salaDeQuem(c ? c.nome : nome || 'Você', c ? ['planta', 'foguete', 'predinho', 'caneca', 'chave'].filter((_, i) => (c.nome.charCodeAt(0) + i) % 2 === 0) : e.itens); }, [pronto, visita, colegas, nome, e.itens]);
  const muda = useCallback((p: Partial<EstadoDemo>) => setE((s) => ({ ...s, ...p })), []); const fechar = useCallback(() => { setAtendendo(null); setPainel((p) => { if (p === 'churrasco') contar.current('churrasco', 1500); if (p && !p.includes(':') && p !== 'janete') { const s = salaDe(p as SalaId); if (s.social && !s.id.startsWith('churrasco')) mundo.current?.ficar(s.id); } return null; }); setAba(null);
    const v = voltaDe.current; if (v) { voltaDe.current = null; const t = TAREFA[v.perfil]; temporiza.current.push(setTimeout(() => { if (naRuaAgora.current.some((c) => c.id === v.id)) { const id = ++nFeed.current; setFeed((f) => [...f.slice(-2), { id, t: `${comoChamar(v.nome)} ainda tá esperando. Falta: ${t.passos[t.passos.length - 1].toLowerCase()}`, q: true }]); temporiza.current.push(setTimeout(() => setFeed((f) => f.filter((x) => x.id !== id)), 6500)); } }, 2600)); }
  }, []);
  const eAgora = useRef(e); eAgora.current = e;
  /** Depoimento pra câmera: espera a hora boa (nada aberto, ninguém andando no passeio) e respeita o intervalo */
  const contar = useRef<(g: Gatilho, ms?: number, ja?: boolean) => void>(() => undefined); const ultimoDepo = useRef(-1e9); const ocupada = useRef(false);
  contar.current = (g, ms = 900, ja = false) => { if (!ja && (!humor || performance.now() - ultimoDepo.current < INTERVALO[modo] * 1000)) return; if (!ja) ultimoDepo.current = performance.now(); depois(ms, () => { if (ocupada.current) { if (!ja) ultimoDepo.current = -1e9; return; } ultimoDepo.current = performance.now(); setDepo(frase(g)); }); };
  /** Um contato: 1 ponto, 1 de energia e um troco. Cruzou a faixa do dia, moeda extra. */
  const contato = useCallback(() => { const antes = eAgora.current.contatos; pontuar(PTS.contato, 'contato'); setE((s) => ({ ...s, contatos: s.contatos + 1 })); eAgora.current = { ...eAgora.current, contatos: antes + 1 }; const f = faixaDe(antes, antes + 1); poeBolso(pagarContatos(bolsoAgora.current, antes, antes + 1)); fiz('contato'); if (f) { avisar(`${f.n} contatos hoje! +${f.moedas} moedas`, true); som.nivel(); if (f.n === 10) contar.current('dez', 5200); } }, [pontuar, poeBolso, fiz, avisar]);
  // CRM de verdade: o que foi registrado lá paga moeda e conta missão aqui, uma vez só, mesmo recarregando a página
  useEffect(() => {
    if (demo || !pronto || !jaLeu.current) return; const dia = ymd(new Date()); if (bolsoAgora.current.ultimoDia !== dia) poeBolso(abrirDia(bolsoAgora.current, dia));
    const antes = bolsoAgora.current.hoje.contato || 0; const agora = dados.contatosHoje || 0; const n = agora - antes;
    if (n > 0) { const f = faixaDe(antes, agora); const b0 = bolsoAgora.current.moedas; poeBolso(pagarContatos(bolsoAgora.current, antes, agora)); const veio = bolsoAgora.current.moedas - b0; fiz('contato', n); mundo.current?.moedas(Math.min(30, veio)); if (f) { avisar(`${f.n} contatos hoje! +${f.moedas} moedas`, true); som.nivel(); } }
    const lenhas = (dados.marqueiHoje || 0) - (bolsoAgora.current.hoje.lenha || 0); if (lenhas > 0) { fiz('lenha', lenhas); avisar(lenhas === 1 ? 'Visita marcada. Mais uma lenha na costela' : `${lenhas} visitas marcadas. Mais lenha na costela`, true); contar.current('marcou', 2600); }
  }, [demo, pronto, dados.contatosHoje, dados.marqueiHoje, bolsoInicial, poeBolso, fiz, avisar]);
  const juntar = useCallback((s: SalaId, ms: number, ids?: string[]) => { setColegas((l) => l.map((c) => (!ids || ids.includes(c.id) ? { ...c, sala: s } : c))); depois(ms, () => setColegas((l) => l.map((c) => { const o = dados.colegas.find((d) => d.id === c.id); return o && c.sala === s && (!ids || ids.includes(c.id)) ? { ...c, sala: o.sala } : c; }))); }, [dados.colegas, depois]);
  /** Vai pra um lugar e abre. Com uma tela do CRM já aberta, troca a tela na hora (como no menu do CRM) e a pessoa muda de lugar por trás dela. */
  const abaAgora = useRef<string | null>(null); abaAgora.current = aba; const podeAgora = useRef(dados.pode); podeAgora.current = dados.pode;
  const levar = useCallback((s: PontoId) => {
    setMapa(false); setCarteira(false); const sala = SALAS.find((q) => q.id === s);
    if (abaAgora.current && sala?.rota && podeAgora.current.includes(sala.id)) { setAtendendo(null); voltaDe.current = null; mundo.current?.pularPara(sala.ponto[0], sala.ponto[1]); aoUsar.current(s); return; }
    setPainel(null); setAba(null); setTimeout(() => mundo.current?.irPara(s, true, true), 60);
  }, []);

  // ── a fila do balcão ──
  const pegos = e.resolvidos; const abertos = useRef(new Set<string>());
  // a fila vem do CRM nos dois modos; na demonstração, quem já foi atendido sai (o Espelho não salva)
  const naRua: Solto[] = useMemo(() => { const base = clientesNaRua(dados.pendencias || [], Date.now()); return demo ? base.filter((c) => !pegos.includes(c.id)) : base; }, [demo, pegos, dados.pendencias]);
  naRuaAgora.current = naRua; const errou = useRef(false); const contatosAgora = useRef(0);
  const [pulados, setPulados] = useState<string[]>([]);
  /** A fila do balcão: do mais urgente pro menos; quem a pessoa deixou pra depois vai pro fim */
  const fila: Solto[] = useMemo(() => { const p = new Set(pulados); return [...naRua.filter((c) => !p.has(c.id)), ...pulados.map((id) => naRua.find((c) => c.id === id)).filter((c): c is Solto => !!c)]; }, [naRua, pulados]);
  const filaAgora = useRef<Solto[]>([]); filaAgora.current = fila;
  const praDepois = (id: string) => setPulados((l) => [...l.filter((x) => x !== id), id]);
  const ganhou = useCallback((b: Solto, perfeito: boolean) => { cumprir.current('crm'); avisar(`${TAREFA[b.perfil].feito}: ${b.nome}`, true); const antes = bolsoAgora.current.moedas; poeBolso(guardarCliente(bolsoAgora.current, b.perfil, b.vip, fichaDe(b.perfil).moedas + (perfeito ? 5 : 0))); const veio = bolsoAgora.current.moedas - antes; mundo.current?.aviso(veio ? `+${veio} moedas` : 'Na carteira', 'info'); som.lead(); fiz('cliente'); }, [poeBolso, fiz, avisar]);
  const vistos = useRef<Solto[]>([]);
  useEffect(() => {
    if (!pronto) return; const ids = new Set(naRua.map((b) => b.id));
    // CRM de verdade: o cliente que eu abri e resolvi some da lista. Fecha com aperto de mão.
    if (!demo) vistos.current.filter((b) => !ids.has(b.id) && abertos.current.has(b.id)).forEach((b) => { abertos.current.delete(b.id); mundo.current?.cumprimentar(b.id, () => ganhou(b, false)); });
    vistos.current = naRua; mundo.current?.clientes(fila);
  }, [pronto, naRua, fila, demo, ganhou]);
  const resolver = useCallback((id: string) => { setE((s) => { if (s.resolvidos.includes(id)) return s; return { ...s, resolvidos: [...s.resolvidos, id] }; }); }, []);
  const atrasosPend = naRua.filter((c) => c.perfil === 'atrasado').length; const atrasosAntes = useRef(-1);
  useEffect(() => { if (demo && atrasosPend === 0 && atrasosAntes.current > 0) depois(700, () => { pontuar(PTS.diaLimpo, 'dia sem atraso'); conquistar('ampulheta'); contar.current('limpo', 2400); }); atrasosAntes.current = atrasosPend; }, [demo, atrasosPend, depois, pontuar, conquistar]);

  // ── energia: ligação puxa lead ──
  const energia = demo ? energiaDe(e.contatos, e.leads + 2, bolso.hoje.leadsExtra || 0) : dados.energia ?? ENERGIA_MAX; const energiaAgora = useRef(energia); energiaAgora.current = energia; const contatosHoje = demo ? e.contatos : dados.contatosHoje || 0; contatosAgora.current = contatosHoje; const leadsHoje = demo ? e.leads + 2 : dados.leadsHoje || 0; const trava = demo || !!dados.energiaTrava; const travaAgora = useRef(trava); travaAgora.current = trava;

  // ── o mundo avisa, a tela responde ──
  const aoUsar = useRef<(p: AlvoId) => void>(() => undefined); const aoChegar = useRef<(p: AlvoId | null) => void>(() => undefined); const aoLead = useRef<(x: number, z: number) => void>(() => undefined); const aoSala = useRef<(s: SalaId | null) => void>(() => undefined); const presenca = useRef(aoPresenca); presenca.current = aoPresenca;
  aoUsar.current = (p) => {
    // sentar e carinho na Nega não abrem janela nenhuma
    if (p.startsWith('assento:')) { const i = Number(p.slice(8)); if (mundo.current?.sentadoEm() === i) mundo.current.levantarDaqui(); else mundo.current?.sentar(i); return; } if (p === 'cao:nega') { mundo.current?.carinhoNaNega(); return; }
    if (p === 'balcao') { const c = filaAgora.current[0]; if (!c) { som.clique(); avisar('Fila vazia: ninguém esperando por ti agora'); return; } p = `cliente:${c.id}`; }
    if (p.startsWith('cliente:')) { const c = naRuaAgora.current.find((x) => x.id === p.slice(8)); if (c) atender.current(c); return; }
    som.clique(); setMapa(false); setPainel(p); if (p === 'janete') { setFalou(true); cumprir.current('janete'); return; } if (p.startsWith('gente:')) return; const s = salaDe(p as SalaId); if (s.id !== 'mesa') setVisita(null); if (!visitadas.has(p)) { setVisitadas((v) => new Set(v).add(p)); fiz('sala'); } setAba(s.rota || null); presenca.current?.({ sala: s.id, ocupado: true }); };
  aoChegar.current = setPerto;
  /** sentou do lado de colega: na demonstração, alguém puxa assunto (no CRM de verdade, só acenam) */
  const aoSentouPerto = useRef<(ids: string[]) => void>(() => undefined);
  aoSentouPerto.current = (ids) => { if (!demo) return; const id = ids[Math.floor(Math.random() * ids.length)]; depois(1300, () => mundo.current?.falar(id, ['Senta aí!', 'Chegou na hora!', 'Puxa uma cadeira!', 'Bora, tá bom o papo'][Math.floor(Math.random() * 4)], 3)); };
  /** Atender: o cliente chega no balcão e cumprimenta, e a ficha dele abre na janela, do jeito que é no CRM (Falei, Não atendeu, Remarcar) */
  const atender = useRef<(c: Solto) => void>(() => undefined);
  atender.current = (c) => { som.clique(); setMapa(false); ultimoCli.current = c.id; cumprir.current('cliente'); abertos.current.add(c.id); voltaDe.current = c; setAtendendo(c); mundo.current?.receber(c.id); depois(900, () => { setAba(c.rota || '/dashboard/crm'); setPainel(c.perfil === 'dono' ? 'captacao' : 'crm'); }); };
  aoSala.current = (s) => { setSalaAqui(s); if (s) setSalaFixa(s); presenca.current?.({ sala: s || 'recepcao' }); };
  aoLead.current = (x, z) => {
    setPraca(false);
    if (demo) { setE((s) => ({ ...s, leads: s.leads + 1 })); pontuar(PTS.leadRapido, 'lead rápido'); poeBolso(pagarLead(bolsoAgora.current)); mundo.current?.aviso('Lead teu!', 'info'); som.lead(); depois(350, () => { setPainel('crm'); setAba('/dashboard/crm'); }); return; }
    void aoPegarLead?.().then((ok) => { if (ok) { poeBolso(pagarLead(bolsoAgora.current)); mundo.current?.aviso('Lead teu!', 'info'); som.lead(); setPainel('crm'); setAba('/dashboard/crm'); } else avisar('Outro corretor pegou esse antes'); });
  };

  // O mundo só é baixado quando a Sede abre: o resto do CRM não paga por ele
  useEffect(() => {
    let vivo = true; let m: Mundo | null = null; const tocavel = window.matchMedia('(pointer: coarse)').matches; setToque(tocavel); const h = demo ? 'dia' : horaDoDia(); setHora(h); if (guarda.ler('humor') === '0') setHumor(false); if (guarda.ler('retro') === '1') setRetro(true); const nv = Number(guarda.ler('nivel') || NaN); if (guarda.ler('som') === '0') setComSom(false); if (guarda.ler('musica') === '0') setTocaMusica(false); const jaLeve = guarda.ler('leve') === '1'; setLeve(jaLeve);
    const nasce = () => import('@/lib/sede/mundo').then(({ Mundo: M }) => {
      if (!vivo || !caixa.current) return;
      try {
        m = new M(caixa.current, { nome: nome || 'Você', visual, pode: dados.pode, nivel: Number.isInteger(nv) ? nv : undefined, aoNivel: (n) => guarda.por('nivel', String(n)), leve: tocavel || (navigator.hardwareConcurrency || 8) <= 2, qualidadeFixa: process.env.NODE_ENV !== 'production' && navigator.webdriver, semMovimento: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
          aoChegarPerto: (p) => aoChegar.current(p), aoUsar: (p) => aoUsar.current(p), aoSala: (s) => aoSala.current(s), aoAndar: (x, z) => { presenca.current?.({ x, z, ocupado: false }); const p = partida.current; if (p && Math.hypot(x - p.x, z - p.z) > 3) cumprir.current('andar'); }, aoSentar: (a, quem) => { if (a) cumprir.current('sentar'); if (a && quem?.length) aoSentouPerto.current(quem); }, aoSom: (q) => SONS[q](),
          podeLead: () => !travaAgora.current || energiaAgora.current >= ENERGIA_LEAD, aoNegarLead: () => { som.erro(); avisar(`Falta energia. Faz ${ENERGIA_LEAD - energiaAgora.current} ${ENERGIA_LEAD - energiaAgora.current === 1 ? 'contato' : 'contatos'} e volta aqui`, true); }, aoPegarLead: (x, z) => aoLead.current(x, z),
          aoGol: () => { som.gol(); avisar('Goool!', true); }, aoAgradar: () => { som.cao(); fiz('carinho'); },
          podeSorteNega: () => sorteDaNega(bolsoAgora.current, contatosAgora.current) !== null, aoSorteNega: () => { const b = sorteDaNega(bolsoAgora.current, contatosAgora.current); if (!b) return; poeBolso(b); som.cao(); avisar(`A Nega te deu sorte: +${SORTE_NEGA.moedas} moedas`, true); } });
      } catch (erro) { console.error('A Sede não abriu:', erro); setSemWebgl(true); return; }
      mundo.current = m; m.travar(true); m.hora(h); if (jaLeve) m.modoLeve(true); m.regiao(dados.regiao || REGIAO_EXEMPLO); if (process.env.NODE_ENV !== 'production') (window as any).__sede = m; setPronto(true);
    }).catch((erro) => { console.error('A Sede não carregou:', erro); setSemWebgl(true); });
    // os letreiros são desenhados com a fonte: espera ela, mas não pra sempre
    void Promise.race([document.fonts.load('700 40px Rajdhani').catch(() => undefined), new Promise((r) => setTimeout(r, 1500))]).then(nasce);
    return () => { vivo = false; musica(false); m?.destruir(); mundo.current = null; };
    // o mundo nasce uma vez só; o que muda depois entra pelos efeitos abaixo
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const estadoPainel: AlvoId | null = atendendo ? `cliente:${atendendo.id}` : painel; const cobre = !!painel || !!atendendo || mapa || carteira || ajuda || extratoAberto || depo !== null; ocupada.current = cobre || passeio !== null || !dentro || salaAqui === 'ligacao';
  useEffect(() => { if (!demo) setColegas(dados.colegas); }, [demo, dados.colegas]);
  useEffect(() => { if (pronto) mundo.current?.colegas(colegas); }, [pronto, colegas]);
  const andares = useRef(-1); useEffect(() => { if (!pronto) return; const n = dados.vendas; if (!demo && andares.current >= 0 && n > andares.current && dentro) { mundo.current?.subirAndar(!cobre); som.venda(); avisar('Venda na casa! O prédio subiu um andar', true); } else mundo.current?.definirAndares(n); andares.current = n; /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [pronto, dados.vendas]);
  useEffect(() => { mundo.current?.travar(!dentro || cobre || passeio !== null, estadoPainel); }, [dentro, cobre, estadoPainel, pronto, passeio !== null]);
  useEffect(() => { mundo.current?.depor(depo !== null); if (depo === null) return; som.clique(); const t = setTimeout(() => setDepo(null), 2600 + depo.length * 48); return () => clearTimeout(t); }, [depo]);
  // ── o passeio: vai de lugar em lugar e conta o que cada um é ──
  useEffect(() => { const m = mundo.current; if (!pronto || !m) return; if (passeio === null) { m.aerea(false); m.pararPasseio(); return; } const q = PASSEIO[passeio]; setChegou(false); const t = setTimeout(() => { m.aerea(!!q.aerea); if (q.aerea) setChegou(true); else m.passear(q.alvo!, () => setChegou(true)); }, 90); return () => clearTimeout(t); }, [passeio, pronto]);
  useEffect(() => { if (passeio === null || !chegou) return; const t = setTimeout(() => setPasseio(passeio + 1 < PASSEIO.length ? passeio + 1 : null), PASSEIO[passeio].ms || 7000); return () => clearTimeout(t); }, [passeio, chegou]);
  const passear = () => { setMapa(false); setCelular(false); setPainel(null); setFalou(true); setPasseio(0); };
  useEffect(() => { if (pronto) mundo.current?.vista2D(plano && dentro, retro); }, [plano, dentro, pronto, retro]);
  useEffect(() => { if (pronto) mundo.current?.hora(hora); }, [hora, pronto]);
  useEffect(() => { ligarSom(comSom); if (dentro) musica(comSom && tocaMusica); }, [comSom, tocaMusica, dentro]);
  useEffect(() => { if (pronto) mundo.current?.petSegue(!!bolso.usando.pet); }, [pronto, bolso.usando.pet]);
  useEffect(() => { if (demo || !pronto || !dentro) return; if (dados.lead) { mundo.current?.tirarLead(); mundo.current?.soltarLead(); som.lead(); avisar('Lead novo no atendimento! Toca em Me leva', true); setPraca(true); } else { mundo.current?.tirarLead(); setPraca(false); } }, [demo, dados.lead, pronto, dentro, avisar]);

  // ── a gerente ──
  const dia: Dia = useMemo(() => (demo ? { ...dados.dia, leadEsperando: praca, atrasadas: atrasosPend, marquei: e.marquei } : { ...dados.dia, leadEsperando: praca || dados.dia.leadEsperando }), [demo, praca, atrasosPend, e.marquei, dados.dia]);
  const passos = useMemo(() => proximosPassos(dia).filter((p) => dados.pode.includes(p.sala)), [dia, dados.pode]);
  const primeiro = passos[0]; const atrasadoNaRua = primeiro?.id === 'atraso' ? naRua.find((c) => c.perfil === 'atrasado') : undefined;
  // ── primeiros passos ──
  useEffect(() => { const v = guarda.ler('inicio'); if (v === 'fim') return; let l: Passo[] = []; try { const q: unknown = JSON.parse(v || '[]'); if (Array.isArray(q)) l = q.filter((x): x is Passo => (PASSOS as readonly string[]).includes(x)); } catch { /* começa do zero */ } inicioAgora.current = l; setInicio(l); }, []);
  cumprir.current = (p) => { const l = inicioAgora.current; if (!l || l.includes(p)) return; const n = [...l, p]; inicioAgora.current = n; setInicio(n);
    if (n.length < PASSOS.length) { guarda.por('inicio', JSON.stringify(n)); som.ponto(); return; }
    guarda.por('inicio', 'fim'); depois(900, () => { avisar('Primeiros passos feitos! Agora a cidade é tua', true); som.nivel(); mundo.current?.confete(); }); depois(4500, () => { inicioAgora.current = null; setInicio(null); }); };
  const pularInicio = () => { guarda.por('inicio', 'fim'); inicioAgora.current = null; setInicio(null); };
  const passoInicio: Passo | null = inicio && dentro && passeio === null ? PASSOS.find((p) => !inicio.includes(p)) || null : null;
  // praça vazia (carteira em dia): não tem cliente pra ensinar, esses dois ficam feitos
  useEffect(() => { if (pronto && dentro && inicio && naRua.length === 0) { cumprir.current('cliente'); cumprir.current('crm'); } }, [pronto, dentro, inicio, naRua.length]);
  useEffect(() => { if (passoInicio === 'sentar') setAssentoGuia(mundo.current?.assentoProximo() ?? null); }, [passoInicio]);
  const aperta = toque ? 'toca no botão rosa' : 'aperta E';
  const textoInicio: Record<Passo, string> = {
    andar: toque ? 'Arrasta a alavanca pra andar' : 'Anda com as setas (ou W A S D), ou clica no chão',
    janete: `Fala com a Janete no balcão: chega perto e ${aperta}`,
    cliente: 'Atende o primeiro da fila no balcão de atendimento. O sinal em cima da cabeça diz o que ele precisa',
    crm: 'Abre a ficha no CRM e resolve. O cliente te cumprimenta e paga moedas',
    sentar: `Senta num banco ou cadeira: chega perto e ${aperta}`,
  };
  const clienteGuia = naRua.find((c) => c.id === ultimoCli.current) || naRua[0];
  const alvoInicio: AlvoId | null = passoInicio === 'janete' ? 'janete' : (passoInicio === 'cliente' || passoInicio === 'crm') && clienteGuia ? 'balcao' : passoInicio === 'sentar' && assentoGuia !== null ? `assento:${assentoGuia}` : null;
  const alvoJanete: AlvoId | null = !falou ? 'janete' : atrasadoNaRua ? 'balcao' : primeiro?.sala || null;
  const alvo: AlvoId | null = !dentro || mapa ? null : passoInicio ? alvoInicio : alvoJanete; const objetivo = passoInicio ? textoInicio[passoInicio] : !falou ? 'Fala com a Janete no balcão' : praca ? (energia >= ENERGIA_LEAD ? 'Lead novo no atendimento! Toca em Me leva' : `Tem lead no atendimento. Faz ${ENERGIA_LEAD - energia} contato pra ter energia`) : atrasadoNaRua ? `${comoChamar(atrasadoNaRua.nome)} te espera no balcão de atendimento` : primeiro?.texto || 'Tudo em dia';
  useEffect(() => { mundo.current?.apontar(alvo); }, [alvo, pronto]);
  const irAgora = () => { if (passoInicio === 'sentar' && assentoGuia !== null) { mundo.current?.sentar(assentoGuia); return; } if (praca && falou && !passoInicio) { if (energia >= ENERGIA_LEAD) mundo.current?.irAoLead(); else mundo.current?.irPara('ligacao', true); } else if (alvo?.includes(':')) mundo.current?.irAte(alvo, true); else if (alvo) mundo.current?.irPara(alvo as PontoId, true, true); };

  // ── o que o CRM conta em cada lugar: atraso em vermelho na Central, visita de hoje na Agenda ──
  const atrasados = demo ? atrasosPend : dados.dia.atrasadas || 0; const visitasHoje = dados.dia.hoje?.length || 0; const paradas = dados.dia.propostas || 0;
  useEffect(() => { if (!pronto) return; const l: { sala: SalaId; texto: string; alerta: boolean }[] = [];
    if (atrasados > 0) l.push({ sala: 'crm', texto: atrasados === 1 ? '1 atrasado' : `${atrasados} atrasados`, alerta: true });
    if (visitasHoje > 0) l.push({ sala: 'agenda', texto: visitasHoje === 1 ? '1 visita hoje' : `${visitasHoje} visitas hoje`, alerta: false });
    if (paradas > 0) l.push({ sala: 'war', texto: paradas === 1 ? '1 parada' : `${paradas} paradas`, alerta: true });
    if (contatosHoje > 0) l.push({ sala: 'ligacao', texto: `${contatosHoje} ${contatosHoje === 1 ? 'contato' : 'contatos'} hoje`, alerta: false });
    mundo.current?.selos(l.filter((x) => dados.pode.includes(x.sala))); }, [pronto, atrasados, visitasHoje, paradas, contatosHoje, dados.pode]);

  const selosMenu: Partial<Record<PontoId, SeloMenu>> = { ...(atrasados > 0 ? { crm: { n: atrasados, alerta: true } } : {}), ...(paradas > 0 ? { war: { n: paradas, alerta: true } } : {}), ...(visitasHoje > 0 ? { agenda: { n: visitasHoje } } : {}), ...(contatosHoje > 0 ? { ligacao: { n: contatosHoje } } : {}), ...(fila.length ? { balcao: { n: fila.length, alerta: true } } : {}) };
  // ── a praça ──
  const pracaAntes = useRef(-1); useEffect(() => { if (!pronto || !dentro) return; const n = naRua.length; if (pracaAntes.current > 0 && n === 0) { avisar('Fila zerada! Ninguém mais esperando por ti', true); som.venda(); mundo.current?.confete(undefined, 70); mundo.current?.fogosAqui(); } pracaAntes.current = n; }, [naRua.length, pronto, dentro, avisar]);
  const irProximo = () => { if (!fila[0]) return; som.clique(); mundo.current?.irPara('balcao', true, true); };

  // ── conversa ──
  const msgs = chat?.msgs || msgsDemo; const vistasMsg = useRef(new Set<string>()); const eu = dados.eu;
  useEffect(() => { msgs.forEach((m) => { if (vistasMsg.current.has(m.id)) return; const novo = vistasMsg.current.size > 0; vistasMsg.current.add(m.id); if (!novo || !dentro) return; const aqui = m.canal === 'geral' || m.canal === canalSala(salaFixa) || m.canal.startsWith('dm:'); if (!aqui) return; mundo.current?.falar(m.de === eu ? 'eu' : m.de, m.texto.slice(0, 90), 5); if (m.de !== eu && !celular) { avisar(`${m.nome.split(' ')[0]}: ${m.texto.slice(0, 60)}`, m.canal.startsWith('dm:')); som.clique(); } }); if (celular === 'papo') setLidas(msgs.length); }, [msgs, celular, dentro, eu, salaFixa, avisar]);
  const naoLidas = Math.max(0, msgs.filter((m) => m.de !== eu).length - (lidas ? msgs.slice(0, lidas).filter((m) => m.de !== eu).length : 0));
  const enviar = useCallback((texto: string, c = canal) => { fiz('chat'); if (chat) { chat.enviar(c, texto); return; } const põe = (de: string, n: string, t: string) => setMsgsDemo((l) => [...l, { id: `m${l.length}`, de, nome: n, texto: t, canal: c, em: l.length }]); põe(eu, nome || 'Você', texto); const dm = c.startsWith('dm:') ? colegas.find((k) => canalDm(k.id, eu) === c) : null; const r = RESPOSTAS.find((x) => x.se.test(texto)); const quem = dm || colegas.find((k) => (c.startsWith('sala:') ? canalSala(k.sala) === c : k.id === (r?.quem || 'a'))); if (quem) depois(1500 + Math.random() * 1200, () => { põe(quem.id, quem.nome, dm ? PAPOS[quem.id]?.[0] || 'Opa!' : r?.diz || 'Tamo junto!'); mundo.current?.gestoDe(quem.id, 'acena'); }); }, [canal, chat, eu, nome, colegas, fiz, depois]);
  const abrirPapo = (c: string) => { setCanal(c); setPainel(null); setCelular('papo'); setLidas(msgs.length); };

  // ── voz da sala (na demonstração, o áudio é de mentira) ──
  const salaVoz = salaAqui && salaDe(salaAqui).voz ? salaAqui : null; const daSala = useMemo(() => colegas.filter((c) => c.sala === salaVoz), [colegas, salaVoz]);
  useEffect(() => { if (voz) { if (salaVoz) voz.entrar(salaVoz); else voz.sair(); } /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [salaVoz]);
  useEffect(() => { if (!demo || !salaVoz || !daSala.length) { setFalando(null); return; } const t = setInterval(() => setFalando(Math.random() < 0.3 ? null : daSala[Math.floor(Math.random() * daSala.length)].id), 1600); return () => clearInterval(t); }, [demo, salaVoz, daSala]);
  const vozes = voz ? voz.pessoas : daSala.map((c) => ({ id: c.id, nome: c.nome, falando: falando === c.id })); const mudo = voz ? voz.mudo : mudoDemo;


  // A demonstração tem vida própria: colegas marcam, um lead cai do céu, alguém vende
  useEffect(() => {
    if (!demo || !dentro) return;
    const t = [
      setTimeout(() => mundo.current?.falar('janete', 'Oi! Vem cá que eu te digo por onde começar.', 7), 1800),
      setTimeout(() => { avisar('Bruno marcou uma visita'); mundo.current?.falar('b', 'Marquei!'); setGanho((g) => ({ ...g, marcadas: g.marcadas + 1 })); }, 24000),
      setTimeout(() => { mundo.current?.soltarLead(); setPraca(true); som.lead(); avisar('Lead novo no atendimento! Toca em Me leva', true); mundo.current?.falar('janete', 'Caiu lead! Quem chega primeiro leva.', 5); }, 48000),
      setTimeout(() => { setColegas((c) => c.map((x) => (x.id === 'c' ? { ...x, sala: 'ligacao' } : x))); setMsgsDemo((l) => [...l, { id: `m${l.length}`, de: 'c', nome: 'Caio', texto: 'Saí do treino, tô indo ligar. Alguém vem?', canal: 'geral', em: l.length }]); }, 70000),
      setTimeout(() => { avisar('Ana vendeu! O prédio subiu um andar', true); som.venda(); mundo.current?.subirAndar(false); mundo.current?.falar('a', 'VENDI!', 6); setGanho((g) => ({ ...g, vendas: g.vendas + 1 })); }, 115000),
      setTimeout(() => { mundo.current?.soltarLead(); setPraca(true); som.lead(); avisar('Mais um lead no atendimento!', true); }, 150000),
    ];
    return () => t.forEach(clearTimeout);
  }, [demo, dentro, avisar]);

  useEffect(() => {
    const f = (ev: KeyboardEvent) => { const digita = /^(INPUT|TEXTAREA)$/.test((ev.target as HTMLElement)?.tagName || ''); if (ev.key === 'Escape') { if (depo !== null) setDepo(null); else if (passeio !== null) setPasseio(null); else if (painel) fechar(); else if (mapa) setMapa(false); else if (carteira) setCarteira(false); else if (ajuda) setAjuda(false); else if (extratoAberto) setExtratoAberto(false); else setCelular(false); } if (digita || !dentro || painel) return; const k = ev.key.toLowerCase(); if (passeio !== null) { if (k.startsWith('arrow') || ['w', 'a', 's', 'd'].includes(k)) setPasseio(null); return; } if (k === 'm') setMapa((v) => !v); if (ev.key === '?') setAjuda((v) => !v); if (k === 't') { ev.preventDefault(); setCelular((v) => (v ? false : 'papo')); } };
    window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f);
  }, [dentro, painel, mapa, carteira, fechar, passeio, depo, ajuda, extratoAberto]);

  // ── placar ──
  const pontos = dados.pontos + ganho.pontos; const temporada = dados.pontosTemporada + ganho.pontos; const vendas = dados.vendas + ganho.vendas; const marcadas = dados.marcadas + ganho.marcadas; const nivel = nivelDe(temporada);
  const ranking = useMemo(() => dados.ranking.map((r) => (r.eu ? { ...r, nome: nome || r.nome, pontos } : r)).sort((a, b) => b.pontos - a.pontos), [dados.ranking, pontos, nome]); const posicao = ranking.findIndex((r) => r.eu) + 1;
  const nivelAntes = useRef(nivel.n); useEffect(() => { if (nivel.n > nivelAntes.current && dentro) { setSubiu({ n: nivel.n, titulo: nivel.titulo }); som.nivel(); mundo.current?.confete(); depois(3400, () => setSubiu(null)); } nivelAntes.current = nivel.n; }, [nivel.n, nivel.titulo, dentro, depois]);
  useEffect(() => { if (pronto) mundo.current?.aparencia(visual, nome || 'Você', nivel.n); }, [visual, nome, nivel.n, pronto]);
  const lenhas = useRef(-1); useEffect(() => { if (!pronto) return; mundo.current?.costela(marcadas, META_MARCACOES_SEMANA); if (lenhas.current >= 0 && marcadas > lenhas.current) { mundo.current?.lenha(false); if (marcadas === META_MARCACOES_SEMANA) { avisar('Costela pronta! Sexta tem churrasco', true); som.venda(); } } lenhas.current = marcadas; }, [pronto, marcadas, avisar]);
  const [pula, setPula] = useState(false); useEffect(() => { if (!dentro) return; setPula(true); const t = setTimeout(() => setPula(false), 460); return () => clearTimeout(t); }, [pontos, dentro]);

  // ── a aba do CRM aberta na janela conta o que a pessoa fez (sede/ponte.ts) ──
  /** Visita marcada na demonstração: mais uma lenha (no CRM de verdade, quem conta é o banco) */
  const marcou = () => { muda({ marquei: eAgora.current.marquei + 1 }); setGanho((g) => ({ ...g, marcadas: g.marcadas + 1 })); pontuar(PTS.marcou, 'visita marcada'); fiz('lenha'); avisar('Visita marcada. Mais uma lenha na costela', true); conquistar('foguete'); contar.current('marcou', 3200); };
  const aoSinal = useRef<(s: SinalDaAba) => void>(() => undefined);
  aoSinal.current = (s) => {
    if (s.sede === 'atendido') {
      // terminou o atendimento na ficha: volta pra cidade, e (na demonstração) o cliente agradece e paga. No CRM de verdade, o banco avisa quando ele sai da fila.
      const b = naRuaAgora.current.find((c) => c.id === s.id); if (!b) return; voltaDe.current = null;
      depois(demo ? 900 : 1500, () => { fechar(); if (demo) { abertos.current.delete(b.id); depois(250, () => mundo.current?.cumprimentar(b.id, () => { ganhou(b, false); resolver(b.id); })); } });
      return;
    }
    if (!demo) return;
    if (s.contato && s.id && !contados.current.has(s.id)) { contados.current.add(s.id); contato(); } // um contato por cliente, igual à regra da moeda
    if (s.marcou) marcou();
  };
  useEffect(() => { const f = (ev: MessageEvent) => { const s = sinalDaAba(ev); if (s) aoSinal.current(s); }; window.addEventListener('message', f); return () => window.removeEventListener('message', f); }, []);
  /** Reação do boneco; na demonstração, quem está perto responde do mesmo jeito */
  const reage = (g: Gesto) => { som.clique(); mundo.current?.gesticular(g); if (demo && g !== 'acena' && g !== 'pula') (mundo.current?.pertoDeMim(5) || []).forEach((id, k) => depois(380 + k * 260, () => mundo.current?.gestoDe(id, g))); };
  useEffect(() => { const f = (ev: KeyboardEvent) => { if (/^(INPUT|TEXTAREA)$/.test((ev.target as HTMLElement)?.tagName || '') || !dentro || cobre) return; const g = ({ '4': 'joinha', '5': 'palmas', '6': 'ri' } as Record<string, Gesto>)[ev.key]; if (g) reage(g); }; window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); });
  const usarProduto = (p: Produto, usar: boolean) => { if (p.tipo === 'pet') poeBolso({ ...bolsoAgora.current, usando: { ...bolsoAgora.current.usando, pet: usar } }); else { const v: Visual = { ...visual }; if (p.tipo === 'roupa') { if (usar) v.roupa = p.valor as Visual['roupa']; else delete v.roupa; } if (p.tipo === 'cabeca') v.extra = usar ? (p.valor as Visual['extra']) : 'nenhum'; if (p.tipo === 'rastro') { if (usar) v.rastro = p.valor; else delete v.rastro; } if (p.tipo === 'patinete') { if (usar) v.patinete = p.valor; else delete v.patinete; } setVisual(v); aoEscolherVisual?.(v); } };
  const comprarProduto = (p: Produto) => { if (p.tipo === 'lead') { const r = comprarLead(bolsoAgora.current, contatosHoje, leadsHoje); if ('motivo' in r) { som.erro(); avisar(r.motivo, true); return; } poeBolso(r.bolso); som.lead(); fechar(); if (demo) { mundo.current?.soltarLead(); setPraca(true); avisar('Lead extra no atendimento. É teu, toca em Me leva', true); } else avisar('Energia pra mais um lead. Pega o próximo no atendimento', true); return; } const b = comprar(bolsoAgora.current, p.id); if (!b) return; poeBolso(b); som.lead(); avisar(`${p.nome} é teu`, true); usarProduto(p, true); };

  const entrar = (comPasseio = false) => { if (comPasseio) { setFalou(true); setPasseio(0); } prepararSom(); som.ponto(); setDentro(true); mundo.current?.naEntrada(false); { const p = mundo.current?.posicao(); partida.current = p ? { x: p.x, z: p.z } : null; } if (recado) mundo.current?.recado(recado); aoEscolherVisual?.(visual); (document.activeElement as HTMLElement)?.blur(); depois(700, () => { const m = mundo.current; if (m) setFotos(m.retratos()); }); };
  const escolherEstilo = (id: Estilo) => poeBolso({ ...bolsoAgora.current, estilo: id });
  const gente = painel?.startsWith('gente:') ? colegas.find((c) => c.id === painel.slice(6)) : null;
  const sala = painel && !painel.includes(':') && painel !== 'janete' ? salaDe(painel as SalaId) : null; const cor = sala?.cor || (painel === 'janete' ? JANETE.cor : '#ffd04a');
  const pertoCli = perto?.startsWith('cliente:') ? naRua.find((c) => c.id === perto.slice(8)) : null; const pertoGente = perto?.startsWith('gente:') ? colegas.find((c) => c.id === perto.slice(6)) : null;
  const usavel = perto && !cobre ? (perto === 'janete' ? 'Falar com a Janete' : perto === 'balcao' ? (fila[0] ? `Atender ${comoChamar(fila[0].nome)}` : 'Fila vazia') : perto === 'cao:nega' || perto.startsWith('assento:') ? mundo.current?.verbo(perto) || null : pertoCli ? `Atender ${pertoCli.nome}` : pertoGente ? `Falar com ${pertoGente.nome.split(' ')[0]}` : perto.includes(':') ? null : salaDe(perto as SalaId).acao) : null;
  const naNega = perto === 'cao:nega' && !cobre; const naResenha = salaAqui === 'churrasco' && !cobre && !perto?.startsWith('gente:') && !naNega;
  const mais: [string, () => void][] = naNega ? [['Coçar a barriga', () => mundo.current?.cocarBarriga()], ['Jogar a bolinha', () => mundo.current?.jogarBolinha()], ...(bolso.comprados.includes('caramelo') ? [['Dar petisco', () => mundo.current?.darPetisco()] as [string, () => void]] : [])]
    : naResenha ? [['Pegar uma cerveja', () => mundo.current?.pegarCerveja()], ['Brindar', () => mundo.current?.brindar()], ['Fumar lá fora', () => mundo.current?.fumar()]] : [];
  const titulo = sala ? (sala.id === 'mesa' && visita ? `Sala: ${colegas.find((c) => c.id === visita)?.nome}` : sala.nome) : painel === 'janete' ? 'Janete' : gente?.nome || ''; const legenda = sala ? (sala.rota && !(sala.id === 'mesa' && visita) ? `No CRM: ${sala.aba}` : sala.rende || 'Só existe na Sede') : painel === 'janete' ? 'Gerente da Sede' : 'Colega';
  const janela = !!sala?.rota && !!aba && !(sala.id === 'mesa' && visita); const social = sala?.social || sala?.id === 'quiosque';

  if (semWebgl) return (
    <div className="sd"><style>{CSS_SEDE}</style><div className="sd-entra"><div><p className="sd-titulo d" role="heading" aria-level={1}>A Sede</p><div className="sd-papel"><p>Este aparelho não abre o mundo do jogo. As salas continuam aqui:</p><div className="sd-chips">{SALAS.filter((s) => s.rota && dados.pode.includes(s.id)).map((s) => (demo ? <span key={s.id}>{s.nome}</span> : <a key={s.id} href={s.rota}>{s.nome}</a>))}</div></div></div></div></div>
  );

  const abasGerencia = painel === 'gerencia' ? [['Início da gestão', '/dashboard/admin'], ...ABAS_ADMIN.flatMap((g) => g.itens)] : painel === 'war' ? [['Em andamento', '/dashboard/crm/andamento'], ['Todos os clientes', '/dashboard/crm']] : null;
  return (
    <div className={`sd${celular ? ' com-cel' : ''}${toque ? ' toque' : ''}${gente ? ' papo' : ''}`} style={{ ['--cor' as string]: cor }}>
      <style>{CSS_SEDE}</style>
      <div className="sd-mundo" ref={caixa} />

      {!dentro && (
        <div className="sd-entra"><div>
          <h1 className="sd-titulo">A Sede</h1>
          <div className="sd-papel">
            <p>{demo ? 'O Alumma virou uma cidade. O menu do lado é o mesmo do CRM: toca e tu já tá lá. Atende a fila no balcão, liga, marca visita e sobe o prédio junto com a turma.' : 'Anda pela cidade, vê quem tá online e trabalha sem sair do jogo.'}</p>
            {demo && <div className="sd-campo"><label htmlFor="sd-nome">Teu nome</label><input id="sd-nome" className="sd-cx" maxLength={14} value={nome} onChange={(ev) => setNome(ev.target.value)} autoComplete="off" /></div>}
            <Aparencia v={visual} aoMudar={setVisual} />
            <div className="sd-campo"><span>O que te move?</span><div className="sd-chips quatro">{ESTILOS.map((s) => <button key={s.id} type="button" title={s.texto} aria-pressed={bolso.estilo === s.id} onClick={() => escolherEstilo(s.id)}>{s.nome}</button>)}</div></div>
            <div className="sd-duas"><button className="sd-bt" onClick={() => entrar()} disabled={!pronto}>{pronto ? 'Entrar' : 'Abrindo a porta...'}</button><button className="sd-bt sec" onClick={() => entrar(true)} disabled={!pronto}>Ver o passeio</button></div>
            {demo && <p className="leve" style={{ fontSize: 13 }}>Demonstração. Pessoas, falas e números são inventados.</p>}
          </div>
        </div></div>
      )}

      {dentro && depo !== null && <div className="sd-depo" role="status" onClick={() => setDepo(null)}><i /><p><b>{nome || 'Você'}</b>{depo}</p><i /></div>}
      {dentro && passeio !== null && (
        <section className="sd-passeio sd-papel" aria-live="polite" key={passeio}><small>{passeio + 1} de {PASSEIO.length}</small><h2>{PASSEIO[passeio].titulo}</h2><p>{PASSEIO[passeio].texto}</p>
          <div className="sd-acoes"><button className="sd-bt peq" onClick={() => setPasseio(passeio + 1 < PASSEIO.length ? passeio + 1 : null)}>{passeio + 1 < PASSEIO.length ? 'Próxima parada' : 'Agora é contigo'}</button><button className="sd-bt sec peq" onClick={() => setPasseio(null)}>Sair do passeio</button></div><i className={chegou ? 'anda' : ''} style={{ animationDuration: `${PASSEIO[passeio].ms || 7000}ms` }} /></section>
      )}
      {dentro && depo === null && passeio === null && <MenuAlumma pode={dados.pode} aqui={painel && !painel.includes(':') ? painel : salaAqui} selos={selosMenu} aoIr={(id) => { som.clique(); setMenuVisto(true); guarda.por('menu', '1'); levar(id); }} />}
      {dentro && !menuVisto && !cobre && passeio === null && <div className="sd-dica-menu" role="status"><b>O menu do Alumma</b>Os mesmos itens do CRM. Toca num e tu já tá lá, com a tela aberta.<button type="button" onClick={() => { setMenuVisto(true); guarda.por('menu', '1'); }}>Entendi</button></div>}
      {dentro && depo === null && (<>
        <div className="sd-topo">
          <div className="sd-esq">
            <button className="sd-eu-card sd-chapa" onClick={() => levar('trofeus')} aria-label={`${nome}, nível ${nivel.n}, ${pontos} pontos na semana, ${posicao}º lugar. Ver o placar`}>
              <span className="rosto"><Rosto v={visual} t={52} /><b>{nivel.n}</b></span>
              <span><span className="n">{nome || 'Você'} <span>{nivel.titulo}</span></span><span className={`sd-pts${pula ? ' pula' : ''}`}><span className="d">{pontos}</span><small>{posicao ? `${posicao}º na semana` : 'na semana'}</small></span><Barra v={nivel.parte} max={1} /></span>
            </button>
            <div className="sd-recursos sd-chapa"><span className="energia" title="Energia: contato enche, lead gasta" role="img" aria-label={`Energia ${energia} de ${ENERGIA_MAX}`}>{Array.from({ length: ENERGIA_MAX }, (_, i) => <i key={i} className={i < energia ? 'on' : ''} />)}</span><button type="button" className="sd-moeda-bt" onClick={() => setExtratoAberto(true)} title="De onde vieram as moedas" aria-label={`${bolso.moedas} moedas. Ver de onde vieram`}><Moeda n={bolso.moedas} /></button>{bolso.sequencia > 1 && <span className="seq" title="Dias seguidos">{bolso.sequencia} dias</span>}</div>
            {passeio === null && (naRua.length ? <button className="sd-praca sd-chapa" onClick={irProximo} title="Vai pro balcão e atende o mais urgente" aria-label={`${naRua.length} ${naRua.length === 1 ? 'cliente' : 'clientes'} na fila. Atender o próximo`}><span className="caras" aria-hidden="true">{naRua.slice(0, 4).map((c) => <i key={c.id} style={{ background: fichaDe(c.perfil).cor }} />)}</span><span><b>{naRua.length}</b><i className="txt"> na fila</i></span><em>Atender</em></button> : <span className="sd-praca limpa sd-chapa">Fila zerada</span>)}
          </div>
          {passeio === null && !cobre && <div className={`sd-obj sd-chapa${passoInicio ? ' guia' : ''}`} role="status"><RostoJanete t={44} /><p><small>{passoInicio && inicio ? <>Primeiros passos · {inicio.length + 1} de {PASSOS.length}<button type="button" className="pula" onClick={pularInicio}>pular</button></> : 'Janete'}</small>{objetivo}</p>{(alvo || (praca && !passoInicio)) && <button className="sd-bt peq" onClick={irAgora}>{passoInicio === 'sentar' ? 'Sentar' : 'Me leva'}</button>}</div>}
          <div className="sd-ferr">
            <button className="sd-ic" aria-label="Como jogar e missões de hoje" title="Como jogar (?)" onClick={() => setAjuda(true)}>?</button>
            <button className="sd-ic sd-ic-mapa" aria-label="Mapa" title="Mapa (M): toca num lugar e vai na hora" onClick={() => setMapa(true)}><Ic d={IC.mapa} /><span>Mapa</span></button>
            <button className="sd-ic" aria-label="Carteira de clientes" title="Carteira de clientes" onClick={() => setCarteira(true)}><Ic d={IC.carteira} /></button>
            <button className="sd-ic" aria-label={`Celular${naoLidas ? `, ${naoLidas} mensagens novas` : ''}`} title="Celular (T)" aria-pressed={!!celular} onClick={() => { setCelular(celular ? false : 'papo'); setLidas(msgs.length); }}><Ic d={IC.celular} />{naoLidas > 0 && !celular && <b className="bolha">{Math.min(9, naoLidas)}</b>}</button>
            <button className="sd-ic" aria-label={plano ? 'Ver em 3D' : 'Ver em 2D'} title={plano ? 'Ver em 3D' : 'Ver em 2D'} onClick={() => setPlano(!plano)}>{plano ? '3D' : '2D'}</button>
            <button className="sd-ic larga" aria-label={comSom ? 'Tirar o som' : 'Ligar o som'} title="Som" onClick={() => { setComSom(!comSom); guarda.por('som', comSom ? '0' : '1'); prepararSom(); }}><Ic d={comSom ? IC.som : IC.mudo} /></button>
            {aoSair && <button className="sd-ic" onClick={aoSair} aria-label="Voltar pro CRM">CRM</button>}
          </div>
        </div>
        {passeio === null && <div className="sd-casa sd-chapa"><p className="tit">Hoje</p><Missoes bolso={bolso} /><p className="tit">A casa</p><ul><li><span>Prédio da temporada<b>{vendas}/{dados.metaVendas}</b></span><Barra v={vendas} max={dados.metaVendas} cor="#e07a63" /></li><li><span>Costela da semana<b>{marcadas}/{META_MARCACOES_SEMANA}</b></span><Barra v={marcadas} max={META_MARCACOES_SEMANA} cor="#f0a24a" /></li></ul></div>}
        <div className="sd-feed" aria-live="polite">{feed.map((f) => <div key={f.id} className={f.q ? 'quente' : ''}>{f.t}</div>)}</div>
        {subiu && <div className="sd-nivel sd-chapa" role="status"><b>Nível {subiu.n}</b><span>{subiu.titulo}</span></div>}
        {!cobre && (<>
          {passeio === null && <div className="sd-baixo">
            {salaVoz && (vozes.length > 0 || voz) && <div className="sd-voz sd-chapa"><span className="on" aria-hidden="true" /><span><b>No áudio</b> {[...vozes.map((v) => v.nome.split(' ')[0]), 'tu'].join(', ')}</span><span className="caras">{vozes.map((v) => { const c = colegas.find((x) => x.id === v.id); return <i key={v.id} className={v.falando ? 'fala' : ''}><Rosto v={c?.visual || visualDe(v.id + v.nome)} t={30} /></i>; })}</span><button className="sd-bt sec peq" aria-pressed={mudo} onClick={() => (voz ? voz.aoMudo() : setMudoDemo(!mudoDemo))}>{mudo ? 'Abrir microfone' : 'Fechar microfone'}</button></div>}
            {salaAqui && !usavel && <div className="sd-lugar sd-chapa"><i style={{ background: COR_TOM[climaDe(salaAqui).tom] }} /><b>{salaDe(salaAqui).nome}</b>{salaDe(salaAqui).rende || climaDe(salaAqui).como}</div>}
            {mais.length > 0 && <div className="sd-mais">{mais.map(([t, f]) => <button key={t} className="sd-bt sec peq" onClick={() => { som.clique(); f(); }}>{t}</button>)}</div>}
            {usavel ? <button className="sd-bt sd-usar" onClick={() => aoUsar.current(perto!)}>{usavel}<kbd>E</kbd></button> : !toque && !salaAqui && <div className="sd-dica sd-chapa">Anda com as setas ou clica no chão. Shift corre</div>}
          </div>}
          <MiniMapa mundo={mundo} aoAbrir={() => setMapa(true)} />
          {!celular && passeio === null && <div className="sd-gestos">{reagir && <div className="leque">{REACOES.map(([g, t, emo], i) => <button key={g} className="sd-ic sd-emo" aria-label={t} title={`${t} (${i + 1})`} onClick={() => reage(g)}>{emo}</button>)}</div>}<button className="sd-ic" aria-pressed={reagir} aria-label="Reagir" title="Reagir: acenar, joinha, palmas..." onClick={() => setReagir(!reagir)}>{reagir ? '✕' : '😀'}</button><button className="sd-ic" aria-label="Dar um depoimento pra câmera" title="Depoimento" onClick={() => contar.current(salaAqui === 'quiosque' ? 'praia' : salaAqui === 'churrasco' ? 'churrasco' : 'parado', 60, true)}><Ic d={IC.camera} /></button></div>}
          {toque && !celular && passeio === null && <Alavanca aoMover={(x, y) => mundo.current?.mover(x, y)} />}
        </>)}
        {celular && !cobre && <Celular eu={eu} msgs={msgs} canal={canal} mudarCanal={setCanal} enviar={(t) => enviar(t)} colegas={colegas} sala={salaFixa} aba={celular} mudarAba={setCelular} aoFechar={() => setCelular(false)} recado={recado} aoIr={(s) => { setCelular(false); levar(s); }} aoAte={(id) => { setCelular(false); setTimeout(() => mundo.current?.irAte(`gente:${id}`), 60); }}
          aoRecado={(t) => { setRecado(t); mundo.current?.recado(t); aoPresenca?.({ recado: t }); if (t) avisar(`Tu: ${t}`); }}
          ajustes={{ humor, aoHumor: () => { setHumor(!humor); guarda.por('humor', humor ? '0' : '1'); }, retro, aoRetro: () => { setRetro(!retro); guarda.por('retro', retro ? '0' : '1'); if (!retro) setPlano(true); }, aoPasseio: passear, leve, aoLeve: () => { setLeve(!leve); guarda.por('leve', leve ? '0' : '1'); mundo.current?.modoLeve(!leve); }, hora, aoHora: setHora, musica: tocaMusica, aoMusica: () => { setTocaMusica(!tocaMusica); guarda.por('musica', tocaMusica ? '0' : '1'); }, invisivel, aoInvisivel, direto, aoDireto: trocarDireto }} />}
      </>)}

      {mapa && <MapaInteiro mundo={mundo} pode={dados.pode} colegas={colegas} clientes={naRua} regiao={dados.regiao || REGIAO_EXEMPLO} objetivo={alvo} aoIr={levar} aoPasseio={passear} aoCliente={(id) => { setMapa(false); setTimeout(() => mundo.current?.irAte(`cliente:${id}`, true), 60); }} aoPonto={(x, z) => { setMapa(false); setTimeout(() => mundo.current?.pularPara(x, z), 60); }} aoFechar={() => setMapa(false)} />}
      {extratoAberto && <Extrato bolso={bolso} aoFechar={() => setExtratoAberto(false)} />}
      {ajuda && <ComoJogar bolso={bolso} toque={toque} aoFechar={() => setAjuda(false)} aoRever={() => { guarda.por('inicio', '[]'); inicioAgora.current = []; setInicio([]); setAjuda(false); }} />}
      {carteira && <Carteira bolso={bolso} fotos={fotos} aoFechar={() => setCarteira(false)} />}


      {gente && <div className="sd-fundo baixo"><Conversa key={gente.id} c={gente} demo={demo} aoFechar={fechar}
        aoPapo={() => { const n = gente.nome.split(' ')[0]; const minha = [`E aí, ${n}! Como tá o dia?`, `Fala, ${n}! Bora vender hoje?`, `Opa, ${n}! Tudo certo por aí?`, `${n}, deu bom aquela visita?`][Math.floor(Math.random() * 4)]; const l = PAPOS[gente.id] || ['Opa! Tudo certo.']; mundo.current?.papo(gente.id, minha, l[Math.floor(Math.random() * l.length)]); fiz('papo'); }}
        aoToca={() => { mundo.current?.tocaAqui(gente.id); fiz('papo'); }}
        aoBrinde={salaAqui === 'churrasco' ? () => { mundo.current?.brindar([gente.id]); fiz('papo'); conquistar('caneca'); } : undefined}
        aoOi={() => { mundo.current?.gesticular('acena'); if (chat) chat.enviar(canalDm(gente.id, eu), 'Oi! 👋'); fiz('papo'); avisar(`Mandou um oi pra ${gente.nome.split(' ')[0]}`); }}
        aoMensagem={() => abrirPapo(canalDm(gente.id, eu))}
        aoChurrasco={() => { if (demo) { juntar('churrasco', 45000, [gente.id]); mundo.current?.falar(gente.id, 'Bora, te encontro lá!'); } else chat?.enviar(canalDm(gente.id, eu), 'Bora pra churrasqueira? Tô indo pra lá.'); levar('churrasco'); }}
        aoSala={() => { setVisita(gente.id); fechar(); setTimeout(() => { mundo.current?.irPara('mesa', false); }, 60); }} /></div>}
      {painel && !janela && (sala || painel === 'janete') && (
        <div className="sd-fundo" onClick={(ev) => { if (ev.target === ev.currentTarget) fechar(); }}>
          <section className="sd-painel sd-papel" role="dialog" aria-modal="true" aria-label={titulo} key={painel}>
            <header><div><h2>{titulo}</h2><small>{legenda}</small></div><button className="sd-fecha" aria-label="Fechar" autoFocus onClick={fechar}>✕</button></header>
            <div className="sd-corpo">
              {sala?.rende && sala.rota && !(sala.id === 'mesa' && visita) && <p className="sd-rende">{sala.rende}</p>}
              {painel === 'janete' ? (<>
                <div className="sd-quem"><RostoJanete t={64} /><div className="sd-fala">{saudacao(nome, new Date().getHours(), dia)}</div></div>
                <ol className="sd-passos">{passos.map((p) => <li key={p.id}><div><b>{p.texto}</b><small>{p.porque}</small></div><button className="sd-bt peq" onClick={() => { if (p.id === 'lead' && praca) { fechar(); setTimeout(irAgora, 80); } else if (p.id === 'atraso' && atrasadoNaRua) { fechar(); setTimeout(() => mundo.current?.irPara('balcao', true, true), 80); } else levar(p.sala); }}>Me leva</button></li>)}</ol>
                <div className="sd-bloco"><p><b>Energia {energia} de {ENERGIA_MAX}.</b> Cada contato enche 1. Cada lead novo gasta {ENERGIA_LEAD}.</p></div>
              </>) : sala?.id === 'quiosque' ? <Lojinha bolso={bolso} visual={visual} contatosHoje={contatosHoje} leadsHoje={leadsHoje} comLead={trava} aoComprar={comprarProduto} aoUsar={usarProduto} />
                  : social && sala ? <Social id={sala.id} colegas={colegas} aoCerveja={sala.id === 'churrasco' ? () => { fechar(); setTimeout(() => mundo.current?.pegarCerveja(), 80); } : undefined} aoCigarro={sala.id === 'churrasco' ? () => { fechar(); setTimeout(() => mundo.current?.fumar(), 80); } : undefined} aoDeitar={sala.id === 'churrasco' ? () => { fechar(); setTimeout(() => mundo.current?.deitarPerto(sala.x, sala.z), 80); } : undefined} aoPapo={() => abrirPapo(canalSala(sala.id))} aoVideo={!demo && !voz && sala.voz ? () => window.open('https://meet.google.com/new', '_blank', 'noopener') : undefined} aoBrindar={sala.id === 'churrasco' ? () => { fechar(); if (demo) juntar('churrasco', 30000); depois(demo ? 2600 : 400, () => { mundo.current?.brindar(); conquistar('caneca'); }); } : undefined} />
                    : sala?.id === 'mesa' && visita ? <p>Aqui fica o que {colegas.find((c) => c.id === visita)?.nome} já conquistou. Olha a mesa.</p>
                      : <p>{sala ? climaDe(sala.id).como : ''}</p>}
            </div>
          </section>
        </div>
      )}

      {/* CRM de verdade: a aba verdadeira, numa janela por cima do mundo */}
      {janela && sala && (
        <div className="sd-janela" onClick={(ev) => { if (ev.target === ev.currentTarget) fechar(); }}>
          <section className="sd-papel" role="dialog" aria-modal="true" aria-label={sala.nome}>
            <header>{atendendo ? <div className="sd-atende"><Rosto v={atendendo.visual || visualCliente(atendendo.perfil, atendendo.id)} t={38} /><div><h2>{atendendo.nome}</h2><small>{TAREFA[atendendo.perfil].titulo} · <b>+{fichaDe(atendendo.perfil).moedas} moedas</b> quando resolver</small></div></div> : <h2>{sala.nome}</h2>}<div className="abas">{abasGerencia?.map(([t, r]) => <button key={r} aria-pressed={aba === r} onClick={() => setAba(r)}>{t}</button>)}{sala.rende && !abasGerencia && <span>{sala.rende}</span>}</div>
              {atendendo && <button className="sd-bt sec peq" onClick={() => { praDepois(atendendo.id); fechar(); }}>Depois</button>}{atendendo && demo && <button className="sd-bt peq" title="No Espelho nada é salvo: isto faz de conta que o atendimento terminou" onClick={() => aoSinal.current({ sede: 'atendido', id: atendendo.id })}>Concluir</button>}<a className="sd-fecha" style={{ display: 'grid', placeItems: 'center' }} href={aba!} aria-label="Abrir em tela cheia" title="Tela cheia"><Ic d={IC.sair} /></a><button className="sd-fecha" aria-label="Fechar e voltar pra cidade" autoFocus onClick={fechar}>✕</button></header>
            <iframe key={aba} src={aba!} title={`${sala.nome}: ${sala.aba}`} allow="clipboard-write; microphone; camera" />
          </section>
        </div>
      )}
    </div>
  );
}
