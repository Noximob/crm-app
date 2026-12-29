'use client';

/**
 * Liga A Sede no CRM de verdade. O jogo (components/sede/SedeJogo.tsx) não
 * conhece banco nenhum: tudo o que ele mostra sai daqui.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { collection, doc, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/context/AuthContext';
import { usePipelineStages } from '@/context/PipelineStagesContext';
import { aceitarAdsLead, type AdsLead } from '@/lib/adsLeads';
import { prepararSomDeAlerta, tocarAlertaLead } from '@/lib/alertaLead';
import { CAPTACAO_COLECAO } from '@/lib/captacaoPenha';
import { META_VENDAS_CORRETOR, feitosVazios, inicioMs, nivelDe, pontosDe, somar, ymd, type Feitos } from '@/lib/jogo';
import { useJogo } from '@/lib/useJogo';
import { showToast } from '@/components/ui/toast';
import type { DadosSede } from '@/components/sede/SedeJogo';
import type { Msg } from '@/components/sede/Celular';
import {
  cofre, entrarNaSede, gravarConfig, gravarPerfil, lerBolso, lerConfig, lerInteracoes, mandarMensagem, ouvirAceitosHoje, ouvirConversa,
  ouvirInteracoes, ouvirLeadNovo, ouvirListaFria, ouvirPresenca, recontarPredios, type ConfigDaSede, type OndeEstou, type Presenca,
} from '@/lib/sede/banco';
import { bolsoValido, type Bolso } from '@/lib/sede/bolso';
import {
  aTurma, comoChamar, depoisDoCalculo, diaDaJanete, donosPraCaptar, emMs, estiloValido, folegoDeHoje, pendenciasDosLeads, permissoesDe,
  recadoDeHoje, regiaoValida, salasQuePode, type ColegaDaSede, type Evento, type LeadDaSede, type PerfilDaSede, type QuemSou, type SinalDePresenca,
} from '@/lib/sede/pendencias';
import { visualValido, type Visual } from '@/lib/sede/salas';

/** Quantos clientes são conferidos quando a Sede abre (os mais novos primeiro) */
const MAX_CONFERIR = 200;
/** Guarda a última escolha: quem sai da Sede e volta não pode ver o boneco antigo */
let ultimoVisual: Visual | null = null;
/** Leads extras comprados hoje na lojinha: cada um devolve a energia de um lead */
const extrasDe = (b: Bolso, hoje: string) => (b.ultimoDia === hoje ? b.hoje.leadsExtra || 0 : 0);

export function useSedeReal() {
  const { currentUser, userData } = useAuth();
  const { stages, normalizeEtapa } = usePipelineStages();
  const { placar, nomes, pessoas } = useJogo({ renovar: true });
  const uid = currentUser?.uid || '';
  const imob = userData?.imobiliariaId || '';
  const nomeInteiro = userData?.nome || 'Corretor';
  const quem = userData as (QuemSou & PerfilDaSede) | null;
  const admin = permissoesDe(quem).admin;

  const [relogio, setRelogio] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setRelogio(Date.now()), 30_000); return () => clearInterval(t); }, []);
  const hoje = ymd(new Date(relogio));
  const desde = inicioMs(hoje);
  const nome = useMemo(() => comoChamar(uid, { ...nomes, [uid]: nomeInteiro }), [uid, nomes, nomeInteiro]);

  // ── configuração e bolso: o jogo só abre depois deles ──
  const [config, setConfig] = useState<ConfigDaSede | null | undefined>(undefined);
  const [bolso, setBolso] = useState<unknown>(undefined);
  const [extras, setExtras] = useState(0);
  const estilo = useRef(bolsoValido(null).estilo);
  useEffect(() => {
    if (!imob || !uid) return;
    let vivo = true;
    lerConfig(imob).then((c) => vivo && setConfig(c)).catch(() => vivo && setConfig(null));
    void lerBolso(uid).then((b) => {
      if (!vivo) return;
      // o jeito da pessoa mora no cadastro: o administrador pode ter preenchido
      const cru = { ...((b as object) || {}), ...(estiloValido(quem?.sedeEstilo) ? { estilo: quem!.sedeEstilo } : {}) };
      const v = bolsoValido(cru); estilo.current = v.estilo; setExtras(extrasDe(v, ymd(new Date()))); setBolso(cru);
    });
    return () => { vivo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imob, uid]);

  const contou = useRef(false);
  useEffect(() => {
    if (!admin || contou.current || !config?.predios?.length) return;
    contou.current = true; const antes = config.predios;
    recontarPredios(imob, antes).then((p) => (JSON.stringify(p) !== JSON.stringify(antes) ? gravarConfig(imob, { predios: p }) : undefined)).catch(() => undefined);
  }, [admin, config, imob]);

  const guarda = useRef<ReturnType<typeof cofre> | null>(null);
  useEffect(() => {
    if (!uid || !imob) return;
    const c = cofre(uid, imob); guarda.current = c;
    const some = () => { if (document.visibilityState === 'hidden') c.agora(); };
    document.addEventListener('visibilitychange', some);
    return () => { document.removeEventListener('visibilitychange', some); c.agora(); };
  }, [uid, imob]);
  const aoBolso = useCallback((b: Bolso) => {
    guarda.current?.guardar(b); setExtras(extrasDe(b, ymd(new Date())));
    if (b.estilo !== estilo.current) { estilo.current = b.estilo; void gravarPerfil(uid, { sedeEstilo: b.estilo }); }
  }, [uid]);

  // ── meus clientes (a mesma consulta que o resto do CRM já faz) ──
  const [leads, setLeads] = useState<LeadDaSede[]>([]);
  const leadsAgora = useRef(leads); leadsAgora.current = leads;
  const [chegou, setChegou] = useState(false);
  const mexidos = useRef(new Set<string>()); const [mexeu, setMexeu] = useState(0);
  useEffect(() => {
    if (!uid) return;
    let primeira = true;
    return onSnapshot(query(collection(db, 'leads'), where('userId', '==', uid)), (s) => {
      setLeads(s.docs.map((d) => ({ id: d.id, ...d.data() } as LeadDaSede)));
      if (!primeira) { s.docChanges().forEach((c) => { if (c.type !== 'removed') mexidos.current.add(c.doc.id); }); if (mexidos.current.size) setMexeu((n) => n + 1); }
      primeira = false; setChegou(true);
    }, (e) => { console.error('Sede: não li os clientes', e); setChegou(true); });
  }, [uid]);
  const [marcas, setMarcas] = useState<Record<string, unknown> | null>(null);
  useEffect(() => (uid ? onSnapshot(doc(db, CAPTACAO_COLECAO, uid), (s) => setMarcas(s.data() || null), () => undefined) : undefined), [uid]);

  // ── o que eu já fiz hoje: enche a energia e adianta o meu ponto ──
  const [historico, setHistorico] = useState<Record<string, Evento[]>>({});
  const [lista, setLista] = useState<{ cliente: string; ms: number }[]>([]);
  const [aceitos, setAceitos] = useState<Feitos['leadsAceitos']>([]);
  const achar = (id: string) => leadsAgora.current.find((l) => l.id === id) || { id };
  useEffect(() => { setHistorico({}); setLista([]); setAceitos([]); }, [desde]);
  useEffect(() => {
    if (!chegou) return;
    let vivo = true;
    const vivos = leadsAgora.current.filter((l) => l.guardado !== true && !['Fechamento', 'Descartado'].includes(normalizeEtapa(l.etapa)))
      .sort((a, b) => emMs(b.createdAt) - emMs(a.createdAt)).slice(0, MAX_CONFERIR);
    void lerInteracoes(vivos, nomeInteiro, desde).then((r) => vivo && setHistorico((h) => ({ ...r, ...h })));
    return () => { vivo = false; };
  }, [chegou, desde, nomeInteiro, normalizeEtapa]);
  useEffect(() => {
    if (!mexeu) return;
    const t = setTimeout(() => { const ids = Array.from(mexidos.current); mexidos.current.clear(); void lerInteracoes(ids.map(achar), nomeInteiro, desde).then((r) => setHistorico((h) => ({ ...h, ...r }))); }, 1200);
    return () => clearTimeout(t);
  }, [mexeu, nomeInteiro, desde]);
  useEffect(() => { if (!uid) return; const a = ouvirListaFria(uid, desde, setLista); const b = ouvirAceitosHoje(uid, desde, setAceitos); return () => { a(); b(); }; }, [uid, desde]);
  // A página do cliente aberta na janela avisa quem ela é (dashboard/layout.tsx): escuta o histórico dos três últimos
  useEffect(() => {
    const ouvindo = new Map<string, () => void>();
    const f = (ev: MessageEvent) => {
      const id = ev.origin === window.location.origin && ev.data?.sede === 'lead' ? String(ev.data.id || '') : ''; if (!id) return;
      ouvindo.get(id)?.(); ouvindo.delete(id);
      ouvindo.set(id, ouvirInteracoes(achar(id), nomeInteiro, desde, (e) => setHistorico((h) => ({ ...h, [id]: e }))));
      const velho = Array.from(ouvindo.keys())[0]; if (ouvindo.size > 3) { ouvindo.get(velho)!(); ouvindo.delete(velho); }
    };
    window.addEventListener('message', f);
    return () => { window.removeEventListener('message', f); ouvindo.forEach((parar) => parar()); };
  }, [nomeInteiro, desde]);
  const feitos = useMemo((): Feitos => {
    const f = feitosVazios();
    Object.entries(historico).forEach(([id, evs]) => evs.forEach((e) => { if (e.tipo === 'contato') f.contatos.push({ cliente: id, ms: e.ms }); else (e.tipo === 'marcou' ? f.marcouMs : f.fezMs).push(e.ms); }));
    f.contatos.push(...lista); f.leadsAceitos = aceitos;
    f.propostas = leads.flatMap((l) => (l.etapasHist || []).filter((h) => h?.para === 'Negociação' && emMs(h.em) >= desde).map((h) => ({ cliente: l.id, ms: emMs(h.em) })));
    return f;
  }, [historico, lista, aceitos, leads, desde]);

  // ── lead novo ──
  const [lead, setLead] = useState<AdsLead | null>(null);
  const leadAgora = useRef(lead); leadAgora.current = lead; const pegando = useRef(false);
  useEffect(() => { prepararSomDeAlerta(); return uid && imob ? ouvirLeadNovo(uid, imob, setLead) : undefined; }, [uid, imob]);
  useEffect(() => { if (lead?.id) tocarAlertaLead(lead.id); }, [lead?.id]);
  const aoPegarLead = useCallback(async () => {
    const l = leadAgora.current; if (!l || pegando.current) return false; pegando.current = true;
    try { return (await aceitarAdsLead({ adsLeadId: l.id, uid, nomeCorretor: nomeInteiro, imobiliariaId: imob, etapaInicial: stages[0] ?? '' })).status === 'ok'; } finally { pegando.current = false; }
  }, [uid, nomeInteiro, imob, stages]);

  // ── a turma: quem está na cidade e quem está de fora ──
  const [sinais, setSinais] = useState<SinalDePresenca[]>([]);
  const horaServidor = useRef<() => number>(() => Date.now());
  const [entrou, setEntrou] = useState(false);
  const [invisivel, setInvisivel] = useState(quem?.sedeInvisivel === true);
  const recadoInicial = recadoDeHoje(quem || undefined, hoje);
  const presenca = useRef<Presenca | null>(null);
  const onde = useRef<OndeEstou>({ sala: 'recepcao', ...(recadoInicial ? { recado: recadoInicial } : {}) });
  const visualInicial = useMemo(() => ultimoVisual || visualValido(quem?.sedeVisual), [quem?.sedeVisual]);
  useEffect(() => (imob && uid ? ouvirPresenca(imob, uid, (s, h) => { horaServidor.current = h; setSinais(s); }) : undefined), [imob, uid]);
  useEffect(() => {
    if (!entrou || invisivel || !uid || !imob) return;
    const p = entrarNaSede(uid, { imobiliariaId: imob, nome }, onde.current); presenca.current = p;
    const sai = (ev: PageTransitionEvent) => { if (!ev.persisted) p.parar(); };
    window.addEventListener('pagehide', sai);
    return () => { window.removeEventListener('pagehide', sai); p.parar(); presenca.current = null; };
  }, [entrou, invisivel, uid, imob, nome]);
  const aoPresenca = useCallback((p: OndeEstou) => {
    onde.current = { ...onde.current, ...p }; presenca.current?.mudar(p);
    if (p.recado !== undefined) void gravarPerfil(uid, { sedeRecado: p.recado, sedeRecadoDia: ymd(new Date()) }); // é o que fica quando a pessoa sai
  }, [uid]);
  const aoEscolherVisual = useCallback((v: Visual) => {
    if (JSON.stringify(v) !== JSON.stringify(ultimoVisual || visualInicial)) void gravarPerfil(uid, { sedeVisual: v });
    ultimoVisual = v; aoPresenca({ visual: v }); setEntrou(true);
  }, [uid, visualInicial, aoPresenca]);
  const aoInvisivel = useCallback((v: boolean) => { setInvisivel(v); void gravarPerfil(uid, { sedeInvisivel: v }); }, [uid]);
  const ultimaTurma = useRef<ColegaDaSede[]>([]);
  const colegas = useMemo(() => {
    const pontosTemporada = Object.fromEntries(Object.keys(pessoas).map((id) => [id, pontosDe(placar?.contagensTemporada[id])]));
    const t = aTurma({ sinais, pessoas, eu: uid, agoraNoServidor: horaServidor.current(), hoje: ymd(new Date(relogio)), pontosTemporada, ultimaVenda: placar?.ultimaVenda || {} });
    if (JSON.stringify(t) !== JSON.stringify(ultimaTurma.current)) ultimaTurma.current = t; // só troca a lista quando algo mudou
    return ultimaTurma.current;
  }, [sinais, pessoas, uid, placar, relogio]);

  // ── conversa ──
  const [msgs, setMsgs] = useState<Msg[]>([]);
  useEffect(() => (imob && uid ? ouvirConversa(imob, uid, setMsgs) : undefined), [imob, uid]);
  const chat = useMemo(() => ({
    msgs,
    enviar: (canal: string, texto: string) => { void mandarMensagem({ uid, nome, imobiliariaId: imob }, canal, texto).then((ok) => { if (!ok) showToast('A mensagem não foi. Tenta de novo.', 'error'); }); },
  }), [msgs, uid, nome, imob]);

  // ── tudo junto, do jeito que o jogo pede ──
  const regiao = useMemo(() => regiaoValida(config), [config]);
  const pode = useMemo(() => salasQuePode(quem), [quem]);
  const adiantado = useMemo(() => depoisDoCalculo(feitos, placar?.calculadoMs || 0, relogio), [feitos, placar?.calculadoMs, relogio]);
  const pendencias = useMemo(() => [...pendenciasDosLeads(leads, normalizeEtapa, relogio), ...donosPraCaptar(marcas, relogio)], [leads, normalizeEtapa, relogio, marcas]);
  const semContato = pendencias.filter((p) => p.perfil === 'novo' && !historico[p.id]?.some((e) => e.tipo === 'contato')).length;
  const folego = useMemo(() => folegoDeHoje(feitos, semContato, extras, Date.now()), [feitos, semContato, extras]);
  const dados = useMemo((): DadosSede | null => {
    if (!placar) return null;
    const semana = { ...placar.contagensSemana, [uid]: somar([placar.contagensSemana[uid], adiantado]) };
    return {
      eu: uid, nome, pontos: pontosDe(semana[uid]), pontosTemporada: pontosDe(somar([placar.contagensTemporada[uid], adiantado])),
      ranking: placar.participantes.map((id) => ({ id, nome: id === uid ? nome : comoChamar(id, nomes), pontos: pontosDe(semana[id]), ...(id === uid ? { eu: true } : {}) })),
      vendas: somar(placar.participantes.map((id) => placar.contagensTemporada[id])).venda, metaVendas: Math.max(1, placar.participantes.length * META_VENDAS_CORRETOR),
      marcadas: somar(placar.participantes.map((id) => semana[id])).marcou,
      dia: diaDaJanete(leads, normalizeEtapa, relogio, semana[uid].marcou, !!lead), colegas, pode, regiao, pendencias, lead: lead?.id || null,
      energia: folego.energia, contatosHoje: folego.contatos, marqueiHoje: feitos.marcouMs.length, leadsHoje: aceitos.length, energiaTrava: config?.energiaTrava === true,
    };
  }, [placar, nomes, uid, nome, adiantado, leads, normalizeEtapa, relogio, lead, colegas, pode, regiao, pendencias, folego, feitos.marcouMs.length, aceitos.length, config?.energiaTrava]);
  const nivel = dados ? nivelDe(dados.pontosTemporada).n : 1;
  useEffect(() => { onde.current.nivel = nivel; presenca.current?.mudar({ nivel }); }, [nivel]);

  return {
    pronto: config !== undefined && bolso !== undefined && !!dados, config, admin, entrou, lead, dados, visualInicial, recadoInicial, bolso,
    aoBolso, chat, invisivel, aoInvisivel, aoPresenca, aoEscolherVisual, aoPegarLead,
  };
}
