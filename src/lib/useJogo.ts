'use client';

/**
 * O placar do Jogo, ao vivo, pra qualquer tela que precise dele (O Jogo e A Sede).
 * A regra mora em lib/jogo.ts e a leitura do CRM em lib/jogoDados.ts: aqui só
 * se escuta o que já está salvo e se pede o recálculo quando venceu.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { collection, doc, onSnapshot, query, where, type DocumentData } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/context/AuthContext';
import { fimDoPeriodo, normalizarConfig, periodoDe, type ConfigFinanceiro } from '@/lib/financeiro';
import { JOGO_INICIO, semanaDe, semanasDaTemporada, somar, ymd, type Contagem, type Janela } from '@/lib/jogo';
import { atualizarPlacar, type SemanaDoJogo } from '@/lib/jogoDados';

/** Exemplo do modo Espelho (demonstração) — nomes inventados. */
const DEMO_NOMES: Record<string, string> = { 'espelho-demo-uid': 'Você', a: 'Ana', b: 'Bruno', c: 'Caio', d: 'Duda' };
const DEMO_SEMANA: Record<string, Contagem> = {
  'espelho-demo-uid': { contato: 46, leadRapido: 6, diaLimpo: 3, marcou: 3, fez: 1, proposta: 0, venda: 0 },
  a: { contato: 38, leadRapido: 4, diaLimpo: 3, marcou: 2, fez: 2, proposta: 1, venda: 1 },
  b: { contato: 71, leadRapido: 9, diaLimpo: 2, marcou: 1, fez: 0, proposta: 0, venda: 0 },
  c: { contato: 22, leadRapido: 1, diaLimpo: 1, marcou: 1, fez: 1, proposta: 1, venda: 0 },
  d: { contato: 9, leadRapido: 0, diaLimpo: 0, marcou: 0, fez: 0, proposta: 0, venda: 0 },
};

export interface Placar {
  temporada: Janela; semana: Janela;
  /** ninguém que o admin tirou do coletivo em Meets & Visitas aparece aqui */
  participantes: string[];
  contagensSemana: Record<string, Contagem>; contagensTemporada: Record<string, Contagem>;
  /** quando a semana foi contada pela última vez (0 = ainda não foi) */
  calculadoMs: number;
  /** dia da última venda de cada um */
  ultimaVenda: Record<string, string>;
}
const UMA_HORA = 60 * 60 * 1000;

/** `renovar`: pra tela que fica aberta o dia todo. Confere de hora em hora se o placar venceu. */
export function useJogo({ renovar = false }: { renovar?: boolean } = {}) {
  const { currentUser, userData, isEspelhoDemo } = useAuth();
  const uid = currentUser?.uid || '';
  const imobId = userData?.imobiliariaId;

  const [cfgDoc, setCfgDoc] = useState<Partial<ConfigFinanceiro> | null | undefined>(undefined);
  const [salvas, setSalvas] = useState<SemanaDoJogo[] | null>(null);
  /** cadastro de quem está aprovado na casa (a conta da imobiliária vem junto) */
  const [pessoas, setPessoas] = useState<Record<string, DocumentData>>({});
  const [ocultos, setOcultos] = useState<Set<string>>(new Set());
  const [recalculando, setRecalculando] = useState(false);
  const [volta, setVolta] = useState(0);
  const atualizou = useRef(-1);

  useEffect(() => {
    if (isEspelhoDemo) { setCfgDoc(null); setSalvas([]); setPessoas(Object.fromEntries(Object.entries(DEMO_NOMES).map(([id, nome]) => [id, { nome }]))); return; }
    if (!imobId || !uid) return;
    const daCasa = where('imobiliariaId', '==', imobId);
    const parar = [
      onSnapshot(doc(db, 'configFinanceiro', imobId), (s) => setCfgDoc(s.exists() ? (s.data() as Partial<ConfigFinanceiro>) : null), () => setCfgDoc(null)),
      onSnapshot(query(collection(db, 'jogoSemanas'), daCasa), (s) => setSalvas(s.docs.map((d) => ({ id: d.id, ...d.data() } as SemanaDoJogo))), () => setSalvas([])),
      onSnapshot(query(collection(db, 'usuarios'), daCasa, where('aprovado', '==', true)), (s) =>
        setPessoas(Object.fromEntries(s.docs.map((d) => [d.id, d.data()]))), () => undefined),
      onSnapshot(doc(db, 'meetsVisitasConfig', imobId), (s) => setOcultos(new Set(Array.isArray(s.data()?.ocultos) ? s.data()!.ocultos : [])), () => undefined),
    ];
    return () => parar.forEach((f) => f());
  }, [imobId, uid, isEspelhoDemo]);

  const nomes = useMemo((): Record<string, string> => Object.fromEntries(Object.entries(pessoas).filter(([, p]) => p.tipoConta !== 'imobiliaria').map(([id, p]) => [id, String(p.nome || 'Corretor')])), [pessoas]);

  // Cada aparelho confere num minuto diferente, pra não recalcularem todos juntos
  useEffect(() => {
    if (!renovar || isEspelhoDemo) return;
    const t = setInterval(() => setVolta((v) => v + 1), UMA_HORA + Math.random() * 15 * 60 * 1000);
    return () => clearInterval(t);
  }, [renovar, isEspelhoDemo]);

  const hoje = ymd(new Date());
  const temporada: Janela | null = useMemo(() => {
    if (cfgDoc === undefined) return null;
    const inicio = periodoDe(hoje, normalizarConfig(cfgDoc));
    return { inicio, fim: fimDoPeriodo(inicio) };
  }, [cfgDoc, hoje]);
  const semana = useMemo(() => temporada && semanaDe(hoje, temporada), [temporada, hoje]);
  const aquecimento = hoje < JOGO_INICIO;

  // 1x por visita (ou por hora, com `renovar`): põe o placar em dia. A trava de
  // 1 hora mora no doc. No aquecimento só a semana corrente interessa.
  useEffect(() => {
    if (isEspelhoDemo || !imobId || !temporada || !semana || salvas === null || atualizou.current === volta) return;
    atualizou.current = volta;
    setRecalculando(true);
    atualizarPlacar(imobId, aquecimento ? [semana] : semanasDaTemporada(temporada), salvas).finally(() => setRecalculando(false));
  }, [imobId, temporada, semana, salvas, isEspelhoDemo, aquecimento, volta]);

  /** null enquanto carrega */
  const placar = useMemo((): Placar | null => {
    if (!temporada || !semana || salvas === null) return null;
    const daTemporada = salvas.filter((s) => s.inicio >= temporada.inicio && s.fim <= temporada.fim);
    const daSemana = daTemporada.find((s) => s.inicio === semana.inicio);
    const quando = daSemana?.recalculadoEm as { toMillis?: () => number } | null | undefined;
    return {
      temporada, semana, participantes: Object.keys(nomes).filter((id) => !ocultos.has(id)),
      contagensSemana: isEspelhoDemo ? DEMO_SEMANA : daSemana?.contagens || {},
      contagensTemporada: isEspelhoDemo ? DEMO_SEMANA : Object.fromEntries(Object.keys(nomes).map((id) => [id, somar(daTemporada.map((s) => s.contagens?.[id]))])),
      calculadoMs: quando?.toMillis?.() ?? 0, ultimaVenda: daSemana?.ultimaVenda || {},
    };
  }, [temporada, semana, salvas, nomes, ocultos, isEspelhoDemo]);

  return { uid, hoje, aquecimento, pessoas, nomes, placar, recalculando, isEspelhoDemo };
}
