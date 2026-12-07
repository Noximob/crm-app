'use client';

/**
 * Importar Ligação Ativa — a importação em massa NÃO cria mais leads no CRM.
 * Ela abastece a TABELA da Ligação Ativa do corretor: uma lista fria com nome
 * de origem (ex.: "Feirão Barra Velha") que o corretor trabalha ligando; o
 * contato só vira lead de verdade quando atende ("Incluir no CRM").
 *
 * Coleções: ligacaoAtivaListas/{id} {nome, imobiliariaId, corretorId, criadaEm,
 * criadaPor, total} + subcoleção contatos/{cid} {nome, telefone, whatsapp,
 * status pendente|descartado|crm, anotacoes, qualificacao, ordem, leadId?}.
 */
import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '@/context/AuthContext';
import { db } from '@/lib/firebase';
import { collection, query, where, getDocs, doc, writeBatch, serverTimestamp, deleteDoc, deleteField, Timestamp, arrayUnion, increment } from 'firebase/firestore';
import { showToast } from '@/components/ui/toast';
import { confirmDialog } from '@/components/ui/ConfirmDialog';
import { QUALIFICATION_QUESTIONS } from '@/lib/qualificacao';
import { ETAPAS_DO_ADMIN, MOTIVOS_DESCARTE, mapEtapaCircuito } from '@/lib/circuito';
import { deleteLeadsComSubcolecoes } from '@/lib/leadDelete';
import { ehNetworking } from '@/lib/funilVendas';
import ListasAtivas from './listas';
import PainelCentral from './painel';
import { topicoDoMotivo, ordemDoTopico } from '@/lib/centralLeads';

/**
 * Bucket do motivo de descarte pro filtro: motivos padrão passam direto;
 * qualquer texto livre digitado no "Outro" vira o bucket único "Outros".
 */
const MOTIVOS_PADRAO = new Set<string>(MOTIVOS_DESCARTE.filter(m => m !== 'Outro'));
const motivoBucket = (motivo?: string): string => {
  const m = (motivo || '').trim();
  if (!m) return 'Sem motivo';
  return MOTIVOS_PADRAO.has(m) ? m : 'Outros';
};

interface Corretor {
  id: string;
  nome: string;
}

interface ContatoPreview {
  nome: string;
  telefone: string;
  anotacoes: string;
}

interface EventoBolsao { tipo: string; detalhe?: string; em: any; por?: string }

interface DescartadoBolsao {
  listaId: string;
  listaNome: string;
  contatoId: string;
  nome: string;
  telefone: string;
  whatsapp?: string;
  motivo?: string;
  tentativas?: number;
  anotacoes?: string;
  qualificacao?: Record<string, any>;
  eventos?: EventoBolsao[];
  descartadoEm?: any;
}

const demoTs = (hAtras: number) => Timestamp.fromMillis(Date.now() - hAtras * 3600_000);
const DEMO_BOLSAO: DescartadoBolsao[] = [
  { listaId: 'demo-lista', listaNome: 'Feirão Litoral — Stand Barra Velha', contatoId: 'dc5', nome: 'Vera Lúcia', telefone: '(47) 95555-6677', motivo: 'Número errado', tentativas: 3, anotacoes: 'Caixa postal direto.', eventos: [
    { tipo: 'tentativa', em: demoTs(120) }, { tipo: 'tentativa', em: demoTs(96) }, { tipo: 'tentativa', em: demoTs(80) }, { tipo: 'descartado', detalhe: 'Número errado', em: demoTs(79) },
  ] },
  { listaId: 'demo-lista', listaNome: 'Feirão Litoral — Stand Barra Velha', contatoId: 'dc8', nome: 'Gilmar Souza', telefone: '(47) 92288-9900', motivo: 'Não atende', tentativas: 4, eventos: [
    { tipo: 'tentativa', em: demoTs(200) }, { tipo: 'tentativa', em: demoTs(170) }, { tipo: 'tentativa', em: demoTs(150) }, { tipo: 'tentativa', em: demoTs(122) }, { tipo: 'descartado', detalhe: 'Não atende', em: demoTs(120) },
  ] },
  { listaId: 'demo-lista-2', listaNome: 'Portaria Condomínios — Penha', contatoId: 'dx1', nome: 'Osmar Teles', telefone: '(47) 91111-0000', motivo: 'Não quer', tentativas: 2, eventos: [
    { tipo: 'tentativa', em: demoTs(300) }, { tipo: 'tentativa', em: demoTs(260) }, { tipo: 'descartado', detalhe: 'Não quer', em: demoTs(255) },
  ] },
];

/** Lead do CRM no bolsão do admin: DESCARTADO por um corretor (única porta de saída do funil). */
interface LeadDescartado {
  id: string;
  nome: string;
  telefone: string;
  motivo?: string;
  descartadoPor?: string; // uid de quem descartou
  descartadoEm?: any;
  origem?: string;
  userId?: string; // dono atual do lead
  etapa?: string;  // Descartado | Bolsão (legado)
  /** Perfil do cliente (qualificação do CRM) — usado nos filtros do bolsão */
  qualificacao?: Record<string, string | string[]>;
  /** Networking (contato do corretor) — não se redistribui; dá pra apagar */
  networking?: boolean;
}

const DEMO_CRM_BOLSAO: LeadDescartado[] = [
  { id: 'dl1', nome: 'Marcos Paulo', telefone: '(47) 98123-4567', motivo: 'Não responde', descartadoPor: 'demo-c2', descartadoEm: demoTs(30), origem: 'Propaganda · Lançamento Vista Mar', qualificacao: { tipo: ['Apartamento'], valor: ['< 500k'], localizacao: ['Penha'], finalidade: ['Moradia'] } },
  { id: 'dl2', nome: 'Luciana Freitas', telefone: '(47) 97234-5678', motivo: 'Adiou a compra', descartadoPor: 'demo-c2', descartadoEm: demoTs(52), origem: 'Networking', networking: true, qualificacao: { tipo: ['Casa'], valor: ['800k-1.2M'], localizacao: ['Barra Velha'], finalidade: ['Veraneio'] } },
  { id: 'dl3', nome: 'Edson Vargas', telefone: '(47) 96345-6789', motivo: 'Comprou com outro', descartadoPor: 'demo-c3', descartadoEm: demoTs(80), origem: 'Ligação Ativa · Feirão Litoral', qualificacao: { tipo: ['Apartamento'], valor: ['500k-800k'], localizacao: ['Piçarras'], finalidade: ['Investimento'] } },
  { id: 'dl4', nome: 'Renata Souza', telefone: '(47) 95456-7890', motivo: 'Não responde', descartadoPor: 'demo-c2', descartadoEm: demoTs(96), origem: 'Networking', qualificacao: { tipo: ['Apartamento'], valor: ['< 500k'], localizacao: ['Penha'] } },
];

const p2 = (n: number) => String(n).padStart(2, '0');
const fmtEv = (em: any) => {
  const d = em?.toDate ? em.toDate() : em?.seconds ? new Date(em.seconds * 1000) : null;
  return d ? `${p2(d.getDate())}/${p2(d.getMonth() + 1)} ${p2(d.getHours())}:${p2(d.getMinutes())}` : '—';
};
const EV_ROTULO: Record<string, (d?: string, por?: string) => string> = {
  tentativa: (_d, por) => `💬 Tentativa de contato${por ? ` (${por.split(' ')[0]})` : ''}`,
  descartado: (d, por) => `🗑 Descartado${por ? ` por ${por.split(' ')[0]}` : ''}${d ? ` — ${d}` : ''}`,
  restaurado: (_d, por) => `↩ Voltou pra lista${por ? ` (${por.split(' ')[0]})` : ''}`,
  crm: (_d, por) => `✅ Virou lead no CRM${por ? ` por ${por.split(' ')[0]}` : ''}`,
  realocado: (d, por) => `🔄 Realocado${d ? ` pra ${d}` : ''}${por ? ` (${por.split(' ')[0]})` : ''}`,
};

export default function ImportarLigacaoAtivaPage() {
  const { currentUser, userData, isEspelhoDemo } = useAuth();
  const [corretores, setCorretores] = useState<Corretor[]>([]);
  const [corretorDestino, setCorretorDestino] = useState('');
  const [nomeLista, setNomeLista] = useState('');
  const [input, setInput] = useState('');
  const [preview, setPreview] = useState<ContatoPreview[]>([]);
  const [linhasIgnoradas, setLinhasIgnoradas] = useState(0);
  const [jaExistentes, setJaExistentes] = useState(0); // telefones que já são leads do CRM (pulados)
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // --- Bolsão de descartados (achar, retirar, realocar) ---
  const [bolsao, setBolsao] = useState<DescartadoBolsao[]>([]);
  const [bolsaoCarregado, setBolsaoCarregado] = useState(false);
  const [selBolsao, setSelBolsao] = useState<Set<string>>(new Set());
  const [bolsaoCorretor, setBolsaoCorretor] = useState('');
  const [bolsaoNome, setBolsaoNome] = useState('');
  const [realocando, setRealocando] = useState(false);
  const [bolsaoBusca, setBolsaoBusca] = useState('');
  const [bolsaoLista, setBolsaoLista] = useState<string>('todas');
  const [bolsaoMotivo, setBolsaoMotivo] = useState<string>('todos');
  const [bolsaoExpandido, setBolsaoExpandido] = useState<string | null>(null);
  const [removendo, setRemovendo] = useState(false);

  const carregarBolsao = React.useCallback(async () => {
    if (isEspelhoDemo) {
      setBolsao(DEMO_BOLSAO);
      setBolsaoCarregado(true);
      return;
    }
    if (!userData?.imobiliariaId) return;
    try {
      const listasSnap = await getDocs(query(
        collection(db, 'ligacaoAtivaListas'),
        where('imobiliariaId', '==', userData.imobiliariaId)
      ));
      const itens: DescartadoBolsao[] = [];
      for (const l of listasSnap.docs) {
        const lNome = (l.data() as any).nome || 'Lista';
        try {
          const descSnap = await getDocs(query(collection(l.ref, 'contatos'), where('status', '==', 'descartado')));
          descSnap.docs.forEach(d => {
            const c = d.data() as any;
            itens.push({
              listaId: l.id, listaNome: lNome, contatoId: d.id,
              nome: c.nome || '', telefone: c.telefone || '', whatsapp: c.whatsapp,
              motivo: c.descartadoMotivo, tentativas: c.tentativas,
              anotacoes: c.anotacoes, qualificacao: c.qualificacao,
              eventos: c.eventos || [], descartadoEm: c.descartadoEm,
            });
          });
        } catch { /* lista sem acesso — segue */ }
      }
      setBolsao(itens);
    } catch { /* silencioso */ }
    setBolsaoCarregado(true);
  }, [isEspelhoDemo, userData?.imobiliariaId]);

  useEffect(() => { carregarBolsao(); }, [carregarBolsao]);

  const toggleSelBolsao = (chave: string) => {
    setSelBolsao(prev => {
      const n = new Set(prev);
      if (n.has(chave)) n.delete(chave); else n.add(chave);
      return n;
    });
  };

  const realocarSelecionados = async () => {
    const escolhidos = bolsao.filter(b => selBolsao.has(`${b.listaId}:${b.contatoId}`));
    if (!escolhidos.length || !bolsaoCorretor || !currentUser) return;
    if (isEspelhoDemo) { showToast('Modo demonstração — nada é salvo.', 'info'); return; }
    setRealocando(true);
    try {
      const nome = bolsaoNome.trim() || `Bolsão · ${new Date().toLocaleDateString('pt-BR')}`;
      const listaRef = doc(collection(db, 'ligacaoAtivaListas'));
      let batch = writeBatch(db);
      batch.set(listaRef, {
        nome,
        imobiliariaId: userData?.imobiliariaId || '',
        corretorId: bolsaoCorretor,
        criadaPor: currentUser.uid,
        criadaEm: serverTimestamp(),
        total: escolhidos.length,
        veioDoBolsao: true,
      });
      const corretorNome = corretores.find(c => c.id === bolsaoCorretor)?.nome || '';
      const adminNome = (userData as any)?.nome || '';
      let ops = 1;
      for (let i = 0; i < escolhidos.length; i++) {
        const b = escolhidos[i];
        // O HISTÓRICO INTEIRO viaja com o cliente: eventos anteriores + o realocado
        const eventosCompletos = [
          ...(b.eventos || []),
          { tipo: 'realocado', detalhe: corretorNome, em: Timestamp.now(), por: adminNome },
        ];
        batch.set(doc(collection(listaRef, 'contatos')), {
          nome: b.nome,
          telefone: b.telefone,
          whatsapp: b.whatsapp || b.telefone.replace(/\D/g, ''),
          status: 'pendente',
          anotacoes: b.anotacoes || '',
          qualificacao: b.qualificacao || {},
          tentativas: 0,
          tentativasAnteriores: b.tentativas || 0,
          motivoAnterior: b.motivo || '',
          eventos: eventosCompletos,
          ordem: i,
          criadoEm: serverTimestamp(),
        });
        // Original sai do bolsão (fica no histórico como realocado)
        batch.update(doc(db, 'ligacaoAtivaListas', b.listaId, 'contatos', b.contatoId), {
          status: 'realocado',
          realocadoEm: serverTimestamp(),
          realocadoPara: bolsaoCorretor,
          eventos: eventosCompletos,
        });
        ops += 2;
        if (ops >= 398) { await batch.commit(); batch = writeBatch(db); ops = 0; }
      }
      if (ops > 0) await batch.commit();
      showToast(`Lista "${nome}" criada com ${escolhidos.length} contato${escolhidos.length > 1 ? 's' : ''} pra ${corretores.find(c => c.id === bolsaoCorretor)?.nome || 'o corretor'}!`, 'success');
      setSelBolsao(new Set());
      setBolsaoNome('');
      carregarBolsao();
    } catch (e) {
      console.error(e);
      showToast('Erro ao realocar os contatos.', 'error');
    } finally {
      setRealocando(false);
    }
  };

  /** Retira DE VEZ os selecionados do bolsão (apaga os contatos descartados). */
  const retirarSelecionados = async () => {
    const escolhidos = bolsao.filter(b => selBolsao.has(`${b.listaId}:${b.contatoId}`));
    if (!escolhidos.length) return;
    if (isEspelhoDemo) { showToast('Modo demonstração — nada é salvo.', 'info'); return; }
    const ok = await confirmDialog({
      message: `Retirar ${escolhidos.length} contato${escolhidos.length > 1 ? 's' : ''} do bolsão DE VEZ? Eles são apagados e não voltam mais.`,
      confirmLabel: 'Retirar de vez',
    });
    if (!ok) return;
    setRemovendo(true);
    try {
      await Promise.all(escolhidos.map(b => deleteDoc(doc(db, 'ligacaoAtivaListas', b.listaId, 'contatos', b.contatoId))));
      showToast(`${escolhidos.length} contato${escolhidos.length > 1 ? 's retirados' : ' retirado'} do bolsão.`, 'success');
      setSelBolsao(new Set());
      carregarBolsao();
    } catch (e) {
      console.error(e);
      showToast('Erro ao retirar do bolsão.', 'error');
    } finally {
      setRemovendo(false);
    }
  };

  // Filtros do bolsão (busca + lista + motivo)
  const bolsaoFiltrado = useMemo(() => {
    const termo = bolsaoBusca.trim().toLowerCase();
    return bolsao.filter(b => {
      if (bolsaoLista !== 'todas' && b.listaId !== bolsaoLista) return false;
      if (bolsaoMotivo !== 'todos' && topicoDoMotivo(b.motivo) !== bolsaoMotivo) return false;
      if (termo && !(`${b.nome} ${b.telefone}`.toLowerCase().includes(termo))) return false;
      return true;
    });
  }, [bolsao, bolsaoBusca, bolsaoLista, bolsaoMotivo]);

  const bolsaoListas = useMemo(() => {
    const m = new Map<string, string>();
    bolsao.forEach(b => m.set(b.listaId, b.listaNome));
    return Array.from(m.entries());
  }, [bolsao]);

  const bolsaoMotivos = useMemo(() => Array.from(new Set(bolsao.map(b => b.motivo || 'Sem motivo'))), [bolsao]);

  /**
   * A SOBRA AGRUPADA POR MOTIVO.
   *
   * Antes cada bolsão era uma lista corrida com o motivo escrito num chip no
   * fim de cada linha. Com seis listas de vinte, os "Interesse futuro" ficam
   * espalhados entre trezentas linhas e não existem como grupo — e é
   * justamente por motivo que se decide se vale ligar de novo: um "Não
   * atende" na quarta tentativa é osso, um "Interesse futuro" de três meses
   * atrás é a melhor ligação do dia.
   *
   * Ordena pelo tamanho do grupo: o padrão que mais se repete na operação
   * aparece primeiro. "Sem motivo" desce pro fim — é ruído, não decisão.
   */
  const bolsaoPorMotivo = useMemo(() => {
    const m = new Map<string, typeof bolsaoFiltrado>();
    bolsaoFiltrado.forEach(b => {
      const k = topicoDoMotivo(b.motivo);
      m.set(k, [...(m.get(k) || []), b]);
    });
    return Array.from(m.entries()).sort((a, b) => ordemDoTopico(a[0]) - ordemDoTopico(b[0]));
  }, [bolsaoFiltrado]);

  // --- Bolsão do CRM: leads descartados pelos corretores, organizados POR CORRETOR ---
  const [crmBolsao, setCrmBolsao] = useState<LeadDescartado[]>([]);
  const [crmBolsaoCarregado, setCrmBolsaoCarregado] = useState(false);
  const [selCrm, setSelCrm] = useState<Set<string>>(new Set());
  const [crmDestino, setCrmDestino] = useState('');
  const [redistribuindo, setRedistribuindo] = useState(false);
  const [excluindoCrm, setExcluindoCrm] = useState(false);
  const [crmAgrupar, setCrmAgrupar] = useState<'motivo' | 'corretor'>('motivo');
  // Aba ativa da Central de Leads
  const [secao, setSecao] = useState<'painel' | 'importar' | 'listas' | 'redistribuir' | 'transferir'>('painel');
  // --- Transferência de carteira entre corretores (função da antiga Gestão de Corretores) ---
  const [transfOrigem, setTransfOrigem] = useState('');
  const [transfDestino, setTransfDestino] = useState('');
  const [transfLeads, setTransfLeads] = useState<{ id: string; nome: string; telefone: string; etapa: string }[] | null>(null);
  // Networking do corretor: contato DELE — não se transfere (fica com ele; só mostramos quantos são)
  const [transfNetworking, setTransfNetworking] = useState(0);
  const [transferindo, setTransferindo] = useState(false);
  // Filtro + seleção da carteira: passa TODOS, alguns ou por etapa
  const [transfBusca, setTransfBusca] = useState('');
  const [transfEtapaF, setTransfEtapaF] = useState('');
  const [selTransf, setSelTransf] = useState<Set<string>>(new Set());

  useEffect(() => {
    setTransfLeads(null);
    setTransfNetworking(0);
    setSelTransf(new Set());
    setTransfBusca('');
    setTransfEtapaF('');
    if (!transfOrigem || !userData?.imobiliariaId || isEspelhoDemo) return;
    getDocs(query(
      collection(db, 'leads'),
      where('imobiliariaId', '==', userData.imobiliariaId),
      where('userId', '==', transfOrigem)
    ))
      .then(snap => {
        // Networking é contato do corretor: NÃO entra na transferência (fica com ele)
        const daCasa = snap.docs.filter(d => !ehNetworking(d.data() as any));
        setTransfNetworking(snap.docs.length - daCasa.length);
        const lista = daCasa.map(d => {
          const l = d.data() as any;
          return { id: d.id, nome: l.nome || 'Sem nome', telefone: l.telefone || '', etapa: mapEtapaCircuito(l.etapa) };
        }).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
        setTransfLeads(lista);
        // Começa com TODOS marcados (o caso comum "passar a carteira inteira" continua 1 clique)
        setSelTransf(new Set(lista.map(l => l.id)));
      })
      .catch(e => { console.error('Erro ao carregar leads do corretor:', e); showToast('Não foi possível carregar os leads do corretor.', 'error'); });
  }, [transfOrigem, userData?.imobiliariaId, isEspelhoDemo]);

  // Filtro da carteira: busca (nome/telefone) + etapa
  const transfFiltrados = useMemo(() => {
    if (!transfLeads) return [];
    const busca = transfBusca.trim().toLowerCase();
    const buscaDigitos = transfBusca.replace(/\D/g, '');
    return transfLeads.filter(l => {
      if (busca) {
        const nomeOk = l.nome.toLowerCase().includes(busca);
        const telOk = buscaDigitos.length >= 3 && l.telefone.replace(/\D/g, '').includes(buscaDigitos);
        if (!nomeOk && !telOk) return false;
      }
      if (transfEtapaF && l.etapa !== transfEtapaF) return false;
      return true;
    });
  }, [transfLeads, transfBusca, transfEtapaF]);

  // Etapas presentes na carteira (com contagem) — chips do filtro
  const transfEtapas = useMemo(() => {
    const m = new Map<string, number>();
    (transfLeads || []).forEach(l => m.set(l.etapa, (m.get(l.etapa) || 0) + 1));
    return Array.from(m.entries()).sort((a, b) => b[1] - a[1]);
  }, [transfLeads]);

  /** Transfere os leads SELECIONADOS preservando etapa, tarefas e histórico (só muda o dono). */
  const transferirCarteira = async () => {
    const escolhidos = (transfLeads || []).filter(l => selTransf.has(l.id));
    if (!transfOrigem || !transfDestino || transfOrigem === transfDestino || !escolhidos.length || !currentUser) return;
    if (isEspelhoDemo) { showToast('Modo demonstração — nada é salvo.', 'info'); return; }
    const nomeOrigem = corretores.find(c => c.id === transfOrigem)?.nome || 'corretor';
    const nomeDestino = corretores.find(c => c.id === transfDestino)?.nome || 'corretor';
    const ehTudo = escolhidos.length === (transfLeads?.length || 0);
    const ok = await confirmDialog({
      title: `Transferir ${escolhidos.length} lead${escolhidos.length > 1 ? 's' : ''}?`,
      message: `${ehTudo ? 'TODA a carteira' : `${escolhidos.length} lead${escolhidos.length > 1 ? 's' : ''} selecionado${escolhidos.length > 1 ? 's' : ''}`} de ${nomeOrigem} passa pra ${nomeDestino} — etapa, tarefas e linha do tempo vão juntas.`,
      confirmLabel: 'Transferir',
    });
    if (!ok) return;
    setTransferindo(true);
    try {
      const adminNome = (userData as any)?.nome || '';
      let batch = writeBatch(db);
      let ops = 0;
      for (const l of escolhidos) {
        // Além de trocar o dono, guarda a transferência de forma consultável.
        // Antes isso virava só um texto na linha do tempo — não dava pra contar
        // quantas vezes um lead rodou nem cruzar com a conversão depois.
        batch.update(doc(db, 'leads', l.id), {
          userId: transfDestino,
          transferidoEm: serverTimestamp(),
          transferidoDe: transfOrigem,
          transferidoPor: currentUser.uid,
          transferenciasCount: increment(1),
          transferencias: arrayUnion({
            de: transfOrigem, deNome: nomeOrigem,
            para: transfDestino, paraNome: nomeDestino,
            em: Timestamp.now(),
            por: currentUser.uid, porNome: adminNome,
          }),
        });
        batch.set(doc(collection(db, 'leads', l.id, 'interactions')), {
          type: 'Etapa',
          notes: `🔄 Lead transferido de ${nomeOrigem.split(' ')[0]} pra ${nomeDestino.split(' ')[0]}`,
          timestamp: serverTimestamp(),
          circuito: true,
          por: adminNome,
        });
        ops += 2;
        if (ops >= 398) { await batch.commit(); batch = writeBatch(db); ops = 0; }
      }
      if (ops > 0) await batch.commit();
      showToast(`${escolhidos.length} lead${escolhidos.length > 1 ? 's' : ''} transferido${escolhidos.length > 1 ? 's' : ''} pra ${nomeDestino} — com etapa, tarefas e histórico.`, 'success');
      if (ehTudo) {
        setTransfOrigem('');
        setTransfDestino('');
        setTransfLeads(null);
        setSelTransf(new Set());
      } else {
        // Sobraram leads na carteira: atualiza a lista local e segue na tela
        setTransfLeads(prev => (prev || []).filter(l => !selTransf.has(l.id)));
        setSelTransf(new Set());
      }
      carregarCrmBolsao();
    } catch (e) {
      console.error('Erro ao transferir carteira:', e);
      showToast('Erro ao transferir — tente de novo.', 'error');
    } finally {
      setTransferindo(false);
    }
  };
  // Filtros do bolsão: busca, motivo, corretor e PERFIL do cliente (qualificação)
  const [crmBusca, setCrmBusca] = useState('');
  const [crmMotivoF, setCrmMotivoF] = useState('');
  const [crmCorretorF, setCrmCorretorF] = useState('');
  const [crmQualF, setCrmQualF] = useState<Record<string, string>>({});
  const [crmPerfilAberto, setCrmPerfilAberto] = useState(false);

  const carregarCrmBolsao = React.useCallback(async () => {
    if (isEspelhoDemo) {
      setCrmBolsao(DEMO_CRM_BOLSAO);
      setCrmBolsaoCarregado(true);
      return;
    }
    if (!userData?.imobiliariaId) return;
    try {
      // SEM filtro de etapa na query: etapas legadas com 'descart' no nome
      // normalizam pra Descartado só no cliente — query por etapa literal
      // deixaria esses leads num limbo.
      const snap = await getDocs(query(
        collection(db, 'leads'),
        where('imobiliariaId', '==', userData.imobiliariaId)
      ));
      setCrmBolsao(snap.docs
        .filter(d => (ETAPAS_DO_ADMIN as readonly string[]).includes(mapEtapaCircuito((d.data() as any).etapa)))
        .map(d => {
          const l = d.data() as any;
          return {
            id: d.id,
            nome: l.nome || '',
            telefone: l.telefone || '',
            motivo: l.descartadoMotivo,
            descartadoPor: l.descartadoPor,
            descartadoEm: l.descartadoEm,
            origem: l.origem,
            userId: l.userId,
            etapa: mapEtapaCircuito(l.etapa),
            qualificacao: l.qualificacao || {},
            networking: ehNetworking(l),
          };
        }));
    } catch (e) { console.error('Erro ao carregar bolsão do CRM:', e); }
    setCrmBolsaoCarregado(true);
  }, [isEspelhoDemo, userData?.imobiliariaId]);

  useEffect(() => { carregarCrmBolsao(); }, [carregarCrmBolsao]);

  const nomeCorretor = React.useCallback((uid?: string) => {
    if (!uid) return 'Sem registro de quem descartou';
    if (isEspelhoDemo) return uid === 'demo-c2' ? 'Bruno Mendes' : uid === 'demo-c3' ? 'Carla Oliveira' : 'Corretor';
    return corretores.find(c => c.id === uid)?.nome || 'Corretor (saiu da equipe)';
  }, [corretores, isEspelhoDemo]);

  /** Redistribui leads descartados: o lead RENASCE em Entrada no CRM do novo corretor. */
  const redistribuirCrm = async () => {
    // Networking é contato do corretor: não se redistribui (só dá pra apagar)
    const marcados = crmBolsao.filter(l => selCrm.has(l.id));
    const escolhidos = marcados.filter(l => !l.networking);
    const deNetworking = marcados.length - escolhidos.length;
    if (deNetworking > 0) {
      showToast(`${deNetworking} de networking ficaram de fora — contato do corretor não se redistribui.`, 'info');
    }
    if (!escolhidos.length || !crmDestino || !currentUser) return;
    if (isEspelhoDemo) { showToast('Modo demonstração — nada é salvo.', 'info'); return; }
    setRedistribuindo(true);
    try {
      const nomeDestino = corretores.find(c => c.id === crmDestino)?.nome || 'novo corretor';
      const adminNome = (userData as any)?.nome || '';
      let batch = writeBatch(db);
      let ops = 0;
      for (const l of escolhidos) {
        batch.update(doc(db, 'leads', l.id), {
          userId: crmDestino,
          etapa: 'Entrada',
          'circuito.tentativas': 0,
          'circuito.desde': serverTimestamp(),
          descartadoMotivo: deleteField(),
          descartadoEm: deleteField(),
          descartadoPor: deleteField(),
        });
        batch.set(doc(collection(db, 'leads', l.id, 'interactions')), {
          type: 'Etapa',
          notes: `🔄 Redistribuído do bolsão: descartado por ${nomeCorretor(l.descartadoPor).split(' ')[0]}${l.motivo ? ` (${l.motivo})` : ''}, agora com ${nomeDestino}`,
          timestamp: serverTimestamp(),
          circuito: true,
          por: adminNome,
        });
        ops += 2;
        if (ops >= 398) { await batch.commit(); batch = writeBatch(db); ops = 0; }
      }
      if (ops > 0) await batch.commit();
      showToast(`${escolhidos.length} lead${escolhidos.length > 1 ? 's' : ''} redistribuído${escolhidos.length > 1 ? 's' : ''} pra ${nomeDestino}! Renascem em Entrada, com todo o histórico.`, 'success');
      setSelCrm(new Set());
      carregarCrmBolsao();
    } catch (e) {
      console.error(e);
      showToast('Erro ao redistribuir os leads.', 'error');
    } finally {
      setRedistribuindo(false);
    }
  };

  // Filtros aplicados: busca (nome/telefone), motivo, corretor e perfil (qualificação)
  const crmFiltrado = useMemo(() => {
    const busca = crmBusca.trim().toLowerCase();
    const buscaDigitos = crmBusca.replace(/\D/g, '');
    const qualAtivas = Object.entries(crmQualF).filter(([, v]) => !!v);
    return crmBolsao.filter(l => {
      if (busca) {
        const nomeOk = (l.nome || '').toLowerCase().includes(busca);
        const telOk = buscaDigitos.length >= 3 && (l.telefone || '').replace(/\D/g, '').includes(buscaDigitos);
        if (!nomeOk && !telOk) return false;
      }
      if (crmMotivoF && topicoDoMotivo(l.motivo) !== crmMotivoF) return false;
      if (crmCorretorF && (l.descartadoPor || '') !== crmCorretorF) return false;
      for (const [key, valor] of qualAtivas) {
        const v = l.qualificacao?.[key];
        const lista = Array.isArray(v) ? v : (v ? [v] : []);
        if (!lista.includes(valor)) return false;
      }
      return true;
    });
  }, [crmBolsao, crmBusca, crmMotivoF, crmCorretorF, crmQualF]);

  // Chips de motivo (com contagem) e corretores presentes no bolsão.
  // Motivos digitados no "Outro" do descarte são AGRUPADOS num único chip
  // "Outros" — senão cada texto livre viraria um chip e a linha explodia.
  const crmMotivos = useMemo(() => {
    const m = new Map<string, number>();
    crmBolsao.forEach(l => { const k = motivoBucket(l.motivo); m.set(k, (m.get(k) || 0) + 1); });
    return Array.from(m.entries()).sort((a, b) => b[1] - a[1]);
  }, [crmBolsao]);
  const crmCorretoresDoBolsao = useMemo(() => {
    const uids = new Set<string>();
    crmBolsao.forEach(l => uids.add(l.descartadoPor || ''));
    return Array.from(uids);
  }, [crmBolsao]);
  const temFiltroCrm = !!(crmBusca.trim() || crmMotivoF || crmCorretorF || Object.values(crmQualF).some(Boolean));

  // Agrupa (JÁ FILTRADO) pelo corretor que descartou
  /**
   * O bolsão do CRM agrupa por MOTIVO por padrão, pela mesma razão do frio.
   * Por corretor continua disponível no botão — serve pra outra pergunta
   * ("quem está largando lead?"), que também é legítima, só não é a da
   * redistribuição.
   */
  const crmGrupos = useMemo(() => {
    const m = new Map<string, LeadDescartado[]>();
    crmFiltrado.forEach(l => {
      const k = crmAgrupar === 'motivo' ? topicoDoMotivo(l.motivo) : (l.descartadoPor || '');
      m.set(k, [...(m.get(k) || []), l]);
    });
    return Array.from(m.entries()).sort((a, b) => crmAgrupar === 'motivo'
      ? ordemDoTopico(a[0]) - ordemDoTopico(b[0])
      : b[1].length - a[1].length);
  }, [crmFiltrado, crmAgrupar]);

  /**
   * OS MOTIVOS DA CASA — os dois bolsões somados, um chip por motivo.
   * É o índice do "achar por tópico": o gestor não procura "a sobra do
   * Feirão", procura "quem vale ligar de novo", e isso está no motivo.
   */
  const motivosDaCasa = useMemo(() => {
    const m = new Map<string, [number, number]>();
    const por = (motivo: string, i: 0 | 1) => {
      const k = topicoDoMotivo(motivo);
      const [a, b] = m.get(k) || [0, 0];
      m.set(k, i === 0 ? [a + 1, b] : [a, b + 1]);
    };
    bolsao.forEach(b => por(b.motivo || '', 0));
    crmBolsao.forEach(l => por(l.motivo || '', 1));
    return Array.from(m.entries())
      .map(([motivo, [frios, doCrm]]) => [motivo, frios, doCrm] as const)
      .sort((a, b) => ordemDoTopico(a[0]) - ordemDoTopico(b[0]));
  }, [bolsao, crmBolsao]);

  /** Excluir DE VEZ os selecionados (lead + tarefas + interações — sem volta). */
  const excluirCrmSelecionados = async () => {
    const escolhidos = crmBolsao.filter(l => selCrm.has(l.id));
    if (!escolhidos.length) return;
    if (isEspelhoDemo) { showToast('Modo demonstração — nada é salvo.', 'info'); return; }
    const ok = await confirmDialog({
      title: `Excluir ${escolhidos.length} lead${escolhidos.length > 1 ? 's' : ''} de vez?`,
      message: 'Apaga o lead com todo o histórico (tarefas e linha do tempo). Não tem como desfazer.',
      confirmLabel: 'Excluir de vez',
      danger: true,
    });
    if (!ok) return;
    setExcluindoCrm(true);
    try {
      await deleteLeadsComSubcolecoes(escolhidos.map(l => l.id));
      showToast(`${escolhidos.length} lead${escolhidos.length > 1 ? 's' : ''} excluído${escolhidos.length > 1 ? 's' : ''} de vez.`, 'success');
      setSelCrm(new Set());
      carregarCrmBolsao();
    } catch (e) {
      console.error(e);
      showToast('Erro ao excluir os leads.', 'error');
    } finally {
      setExcluindoCrm(false);
    }
  };

  /**
   * Networking que ficou no bolsão (descartado antes da regra nova): contato do
   * corretor não se redistribui — o gestor pediu pra apagar todos de uma vez.
   */
  const networkingNoBolsao = useMemo(() => crmBolsao.filter(l => l.networking), [crmBolsao]);
  const apagarNetworkingDoBolsao = async () => {
    if (!networkingNoBolsao.length) return;
    if (isEspelhoDemo) { showToast('Modo demonstração — nada é salvo.', 'info'); return; }
    const n = networkingNoBolsao.length;
    const ok = await confirmDialog({
      title: `Apagar ${n} lead${n > 1 ? 's' : ''} de networking do bolsão?`,
      message: 'São contatos dos corretores — não se redistribuem. Apaga cada um com todo o histórico (tarefas e linha do tempo). Não tem como desfazer.',
      confirmLabel: 'Apagar de vez',
      danger: true,
    });
    if (!ok) return;
    setExcluindoCrm(true);
    try {
      await deleteLeadsComSubcolecoes(networkingNoBolsao.map(l => l.id));
      showToast(`${n} lead${n > 1 ? 's' : ''} de networking apagado${n > 1 ? 's' : ''} do bolsão.`, 'success');
      setSelCrm(new Set());
      carregarCrmBolsao();
    } catch (e) {
      console.error(e);
      showToast('Erro ao apagar — tente de novo (o que já foi apagado fica apagado).', 'error');
    } finally {
      setExcluindoCrm(false);
    }
  };

  // Buscar corretores aprovados
  useEffect(() => {
    if (!userData?.imobiliariaId) return;
    const fetchCorretores = async () => {
      const q = query(
        collection(db, 'usuarios'),
        where('imobiliariaId', '==', userData.imobiliariaId),
        where('tipoConta', 'in', ['corretor-vinculado', 'corretor-autonomo', 'imobiliaria']),
        where('aprovado', '==', true)
      );
      const snapshot = await getDocs(q);
      setCorretores(snapshot.docs.map(doc => ({ id: doc.id, nome: doc.data().nome })));
    };
    fetchCorretores();
  }, [userData]);

  // Parsing inteligente do input (nome/telefone em qualquer ordem; 1 coluna = telefone)
  useEffect(() => {
    setJaExistentes(0);
    if (!input) {
      setPreview([]);
      setLinhasIgnoradas(0);
      return;
    }
    const lines = input.split(/\r?\n/).filter(Boolean);

    const looksLikePhone = (value: string | undefined | null) => {
      if (!value) return false;
      const digits = value.replace(/\D/g, '');
      return digits.length >= 8;
    };

    const contatos: ContatoPreview[] = lines.map(line => {
      // Tab (Excel/Sheets) e ";" separam colunas com segurança; vírgula só
      // separa as 2 primeiras — o RESTO vira anotação inteira (endereços têm vírgula!)
      let partes: string[];
      if (line.includes('\t')) partes = line.split('\t');
      else if (line.includes(';')) partes = line.split(';');
      else partes = line.split(',');

      const rawA = partes[0] ?? '';
      const rawB = partes[1] ?? '';
      const resto = partes.slice(2).join(line.includes('\t') || line.includes(';') ? ' · ' : ', ').trim();

      let nome = rawA;
      let telefone = rawB;
      if (!telefone) {
        telefone = nome;
        nome = '';
      } else {
        const aIsPhone = looksLikePhone(rawA);
        const bIsPhone = looksLikePhone(rawB);
        if (aIsPhone && !bIsPhone) {
          telefone = rawA;
          nome = rawB;
        }
      }
      return { nome: nome?.trim() || '', telefone: telefone?.trim() || '', anotacoes: resto };
    });

    const validos = contatos.filter(l => l.telefone.replace(/\D/g, '').length >= 8);
    const vistos = new Set<string>();
    const unicos = validos.filter(l => {
      const digitos = l.telefone.replace(/\D/g, '');
      if (vistos.has(digitos)) return false;
      vistos.add(digitos);
      return true;
    });
    setPreview(unicos);
    setLinhasIgnoradas(contatos.length - unicos.length);
  }, [input]);

  const handleImportar = async () => {
    if (!corretorDestino || !nomeLista.trim() || preview.length === 0 || !currentUser) return;
    if (isEspelhoDemo) {
      showToast('Modo demonstração — nada é salvo.', 'info');
      return;
    }
    setLoading(true);
    setMensagem(null);
    try {
      // Quem já é lead no CRM não entra na lista fria (não faz sentido ligar frio
      // pra quem já está sendo atendido).
      const existentesSnap = await getDocs(query(
        collection(db, 'leads'),
        where('imobiliariaId', '==', userData?.imobiliariaId || '')
      ));
      const telefonesExistentes = new Set<string>();
      existentesSnap.docs.forEach((d) => {
        const dados = d.data() as { whatsapp?: string; telefone?: string };
        const w = String(dados.whatsapp || '').replace(/\D/g, '');
        const t = String(dados.telefone || '').replace(/\D/g, '');
        if (w) telefonesExistentes.add(w);
        if (t) telefonesExistentes.add(t);
      });

      const novos = preview.filter(l => !telefonesExistentes.has(l.telefone.replace(/\D/g, '')));
      const pulados = preview.length - novos.length;
      setJaExistentes(pulados);

      if (novos.length === 0) {
        setMensagem(`Nenhum contato novo — ${pulados === 1 ? 'esse telefone já é lead' : `esses ${pulados} telefones já são leads`} no CRM.`);
        return;
      }

      // Cria a lista + contatos em batches (≤400 gravações por batch)
      const listaRef = doc(collection(db, 'ligacaoAtivaListas'));
      let batch = writeBatch(db);
      batch.set(listaRef, {
        nome: nomeLista.trim(),
        imobiliariaId: userData?.imobiliariaId || '',
        corretorId: corretorDestino,
        criadaPor: currentUser.uid,
        criadaEm: serverTimestamp(),
        total: novos.length,
      });
      let ops = 1;
      for (let i = 0; i < novos.length; i++) {
        const c = novos[i];
        batch.set(doc(collection(listaRef, 'contatos')), {
          nome: c.nome,
          telefone: c.telefone,
          whatsapp: c.telefone.replace(/\D/g, ''),
          status: 'pendente',
          anotacoes: c.anotacoes || '',
          qualificacao: {},
          ordem: i,
          criadoEm: serverTimestamp(),
        });
        ops++;
        if (ops >= 400) {
          await batch.commit();
          batch = writeBatch(db);
          ops = 0;
        }
      }
      if (ops > 0) await batch.commit();

      setMensagem(
        `Lista "${nomeLista.trim()}" criada com ${novos.length} contato${novos.length > 1 ? 's' : ''} pra ${corretores.find(c => c.id === corretorDestino)?.nome || 'o corretor'}!` +
        (pulados > 0 ? ` ${pulados} já era${pulados > 1 ? 'm' : ''} lead no CRM (pulado${pulados > 1 ? 's' : ''}).` : '')
      );
      setInput('');
      setPreview([]);
      setNomeLista('');
    } catch (err) {
      console.error(err);
      setMensagem('Erro ao importar a lista.');
    } finally {
      setLoading(false);
    }
  };

  const inputCls = 'w-full px-3 py-2 rounded-lg border border-white/10 bg-white/[0.04] text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-[#FF1E56]/50 focus:border-[#FF1E56]/50';

  const pillCls = (ativo: boolean) => `px-4 py-1.5 rounded-full text-[12px] font-extrabold uppercase tracking-wider border transition-colors ${
    ativo ? 'bg-gradient-to-r from-[#FF1E56] to-[#A50D38] border-[#FF1E56]/60 text-white shadow-[0_8px_24px_-8px_rgba(255,30,86,0.5)]' : 'border-white/10 bg-white/[0.04] text-text-secondary hover:bg-white/[0.08] hover:text-white'
  }`;

  return (
    <div className="min-h-screen py-8 px-4">
      {/* Cabeçalho + navegação da Central de Leads */}
      <div className="max-w-4xl mx-auto mb-5">
        <span className="gx-tag mb-2 inline-flex"><span>Central de Leads</span></span>
        <h1 className="al-display text-[22px] font-bold text-white uppercase tracking-[0.1em]">Central de Leads</h1>
        <p className="text-text-secondary text-sm mt-1 mb-3">Importe listas frias, redistribua descartados e passe carteiras entre corretores — tudo num lugar.</p>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" onClick={() => setSecao('painel')} className={pillCls(secao === 'painel')}>📊 Painel</button>
          <button type="button" onClick={() => setSecao('importar')} className={pillCls(secao === 'importar')}>📥 Importar lista</button>
          <button type="button" onClick={() => setSecao('listas')} className={pillCls(secao === 'listas')}>📋 As listas</button>
          <button type="button" onClick={() => setSecao('redistribuir')} className={pillCls(secao === 'redistribuir')}>♻️ Redistribuir descartados</button>
          <button type="button" onClick={() => setSecao('transferir')} className={pillCls(secao === 'transferir')}>🔁 Transferir carteira</button>
        </div>
      </div>

      {secao === 'painel' && (
        <PainelCentral
          imobiliariaId={userData?.imobiliariaId}
          corretores={corretores}
          isEspelhoDemo={isEspelhoDemo}
          crmDescartados={crmBolsao.length}
          irPara={setSecao}
        />
      )}

      {secao === 'importar' && (
      <div className="max-w-4xl mx-auto al-card relative overflow-hidden p-6">
        <div className="absolute inset-x-0 top-0 gx-line" />
        <h2 className="al-display text-[18px] font-bold text-white uppercase tracking-[0.1em] mb-2 text-left">Importar Lista de Ligação</h2>
        <p className="text-text-secondary mb-6 text-left text-sm">
          Cole nome, telefone e, se tiver, uma <b className="text-white">anotação</b> na terceira coluna (endereço, condomínio, de onde veio…) — direto do Excel/Sheets. A lista vira a <b className="text-white">tabela da Ligação Ativa</b> do corretor —
          o contato só entra no CRM quando atender e o corretor clicar em &quot;Incluir no CRM&quot;.
        </p>
        {mensagem && <div className={`mb-4 p-3 rounded-xl border text-sm font-semibold ${mensagem.includes('Erro') ? 'bg-red-500/10 border-red-500/40 text-red-300' : mensagem.startsWith('Nenhum contato') ? 'bg-amber-500/10 border-amber-500/40 text-amber-200' : 'bg-[#34D399]/10 border-[#34D399]/35 text-emerald-200'}`}>{mensagem}</div>}

        <div className="grid sm:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-text-secondary block mb-1">Nome da lista (de onde veio)</label>
            <input
              className={inputCls}
              placeholder='Ex: Feirão Barra Velha — Stand'
              value={nomeLista}
              onChange={e => setNomeLista(e.target.value)}
            />
          </div>
          <div>
            <label className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-text-secondary block mb-1">Corretor que vai ligar</label>
            <select
              className={inputCls}
              value={corretorDestino}
              onChange={e => setCorretorDestino(e.target.value)}
              disabled={corretores.length === 0}
            >
              <option value="">Selecione o corretor</option>
              {corretores.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
            </select>
          </div>
        </div>

        <textarea
          className="w-full h-40 p-3 rounded-lg border border-white/10 bg-white/[0.04] text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-[#FF1E56]/50 focus:border-[#FF1E56]/50 mb-4"
          placeholder={'Exemplo:\nJoão Silva, (47) 99999-8888, Rua das Gaivotas 120 - Barra Velha\nMaria Souza\t(47) 98888-7777\tEd. Orla da Barra, apto 302\n(47) 97777-6666'}
          value={input}
          onChange={e => setInput(e.target.value)}
        />

        {(linhasIgnoradas > 0 || jaExistentes > 0) && (
          <div className="mb-4 p-3 rounded-xl border text-sm font-semibold bg-amber-500/10 border-amber-500/40 text-amber-200">
            {[
              linhasIgnoradas > 0 ? `${linhasIgnoradas} linha${linhasIgnoradas > 1 ? 's' : ''} ignorada${linhasIgnoradas > 1 ? 's' : ''} (telefone inválido ou duplicado na colagem)` : null,
              jaExistentes > 0 ? `${jaExistentes} já ${jaExistentes > 1 ? 'são leads' : 'é lead'} no CRM (pulado${jaExistentes > 1 ? 's' : ''})` : null,
            ].filter(Boolean).join(' · ')}
          </div>
        )}

        {preview.length > 0 && (
          <div className="mb-4 bg-white/[0.03] rounded-xl p-4 border border-white/[0.08] max-h-56 overflow-y-auto">
            <div className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-text-secondary mb-2">Prévia — {preview.length} contato{preview.length > 1 ? 's' : ''}:</div>
            <ul className="space-y-1">
              {preview.map((c, idx) => (
                <li key={idx} className="flex gap-2 items-baseline text-sm min-w-0">
                  <span className="font-bold text-white shrink-0">{c.nome || 'Sem nome'}</span>
                  <span className="text-text-secondary tabular-nums shrink-0">{c.telefone}</span>
                  {c.anotacoes && <span className="text-[12px] text-[#FFE9A6]/70 italic truncate" title={c.anotacoes}>📝 {c.anotacoes}</span>}
                </li>
              ))}
            </ul>
          </div>
        )}

        <button
          className="w-full px-6 py-3 bg-gradient-to-r from-[#FF1E56] to-[#A50D38] hover:brightness-110 text-white rounded-xl font-bold shadow-[0_8px_24px_-8px_rgba(255,30,86,0.5)] active:scale-[0.98] transition-all disabled:opacity-50"
          onClick={handleImportar}
          disabled={preview.length === 0 || !corretorDestino || !nomeLista.trim() || loading}
        >
          {loading ? 'Criando lista…' : `Criar lista da Ligação Ativa (${preview.length})`}
        </button>
      </div>
      )}

      {secao === 'listas' && (
        <ListasAtivas
          imobiliariaId={userData?.imobiliariaId}
          corretores={corretores}
          isEspelhoDemo={isEspelhoDemo}
        />
      )}

      {secao === 'redistribuir' && (<>
      {/* ═══ O CABEÇALHO ÚNICO — a sobra existe em dois lugares, o total é um só.
          Os chips de motivo daqui filtram OS DOIS bolsões ao mesmo tempo: é o
          "achar por tópico". Antes cada bolsão tinha os seus, e clicar num
          escondia metade do que se procurava. ═══ */}
      <div className="max-w-4xl mx-auto al-card relative overflow-hidden p-4 mb-3">
        <div className="absolute inset-x-0 top-0 gx-line" />
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 mb-2.5">
          <h2 className="al-display text-[15px] font-bold text-white uppercase tracking-[0.1em]">
            O que sobra pra redistribuir
          </h2>
          <span className="text-[12px] text-text-secondary">
            <b className="text-white tabular-nums">{bolsao.length + crmBolsao.length}</b> ao todo —
            {' '}{bolsao.length} de lista fria, {crmBolsao.length} do CRM
          </span>
        </div>
        {/* Networking que ficou no bolsão: contato do corretor não se redistribui — sai de vez */}
        {networkingNoBolsao.length > 0 && (
          <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-[#A78BFA]/40 bg-[#A78BFA]/[0.08] px-3 py-2">
            <span className="text-[12.5px] text-[#DDD6FE]">
              🤝 <b className="tabular-nums">{networkingNoBolsao.length}</b> de networking no bolsão — contato do corretor, não se redistribui.
            </span>
            <button
              type="button"
              onClick={apagarNetworkingDoBolsao}
              disabled={excluindoCrm}
              className="ml-auto px-3 py-1.5 rounded-lg text-[12px] font-bold border border-[#FF6B6B]/45 bg-[#FF6B6B]/10 text-[#FF8F8F] hover:bg-[#FF6B6B]/20 transition-colors disabled:opacity-50"
            >
              {excluindoCrm ? 'Apagando…' : networkingNoBolsao.length === 1 ? '🗑 Apagar esse de networking' : `🗑 Apagar os ${networkingNoBolsao.length} de networking`}
            </button>
          </div>
        )}
        {motivosDaCasa.length > 0 && (
          <>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-text-secondary mb-1.5">
              Achar por motivo — filtra os dois de uma vez
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                onClick={() => { setBolsaoMotivo('todos'); setCrmMotivoF(''); }}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors ${
                  bolsaoMotivo === 'todos' && !crmMotivoF
                    ? 'bg-[#FF1E56]/15 border-[#FF3364]/60 text-[#FF9EB5]'
                    : 'bg-white/[0.04] border-white/10 text-text-secondary hover:bg-white/[0.08]'}`}>
                Tudo ({bolsao.length + crmBolsao.length})
              </button>
              {motivosDaCasa.map(([motivo, frios, doCrm]) => {
                const ativo = bolsaoMotivo === motivo || crmMotivoF === motivo;
                return (
                  <button key={motivo}
                    onClick={() => {
                      const desligar = ativo;
                      setBolsaoMotivo(desligar ? 'todos' : motivo);
                      setCrmMotivoF(desligar ? '' : motivo);
                    }}
                    title={`${frios} de lista fria · ${doCrm} do CRM`}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors ${ativo
                      ? 'bg-[#E8C547]/15 border-[#E8C547]/60 text-[#FFE9A6]'
                      : 'bg-white/[0.04] border-white/10 text-text-secondary hover:bg-white/[0.08]'}`}>
                    {motivo} <span className="tabular-nums opacity-70">{frios + doCrm}</span>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* ===== Bolsão de descartados — achar, retirar, realocar ===== */}
      <div className="max-w-4xl mx-auto al-card relative overflow-hidden p-6">
        <div className="absolute inset-x-0 top-0 gx-line" />
        <div className="flex items-center justify-between gap-3 mb-1">
          <h2 className="al-display text-[17px] font-bold text-white uppercase tracking-[0.1em]">🧊 Bolsão da Ligação Ativa</h2>
          {bolsao.length > 0 && (
            <span className="text-[11px] font-bold text-text-secondary tabular-nums px-2 py-1 rounded-full bg-white/[0.06] border border-white/[0.08]">{bolsao.length} no bolsão</span>
          )}
        </div>
        <p className="text-text-secondary mb-4 text-sm">
          Contatos FRIOS descartados nas listas de ligação, agrupados <b className="text-white">pelo motivo</b> — clicar no motivo marca o grupo inteiro. Depois: <b className="text-white">realoque</b> pra outro corretor tentar de novo, ou <b className="text-white">retire de vez</b>.
        </p>

        {!bolsaoCarregado ? (
          <p className="text-sm text-text-secondary py-4">Carregando bolsão…</p>
        ) : bolsao.length === 0 ? (
          <p className="text-sm text-text-secondary py-4">Nenhum descartado no bolsão por enquanto. 👌</p>
        ) : (
          <>
            {/* Achar: busca + lista + motivo */}
            <div className="mb-3 space-y-2">
              <div className="grid sm:grid-cols-2 gap-2">
                <input
                  className={inputCls}
                  placeholder="🔎 Buscar por nome ou telefone…"
                  value={bolsaoBusca}
                  onChange={e => setBolsaoBusca(e.target.value)}
                />
                <select className={inputCls} value={bolsaoLista} onChange={e => setBolsaoLista(e.target.value)}>
                  <option value="todas">Todas as listas ({bolsao.length})</option>
                  {bolsaoListas.map(([id, nome]) => (
                    <option key={id} value={id}>{nome} ({bolsao.filter(b => b.listaId === id).length})</option>
                  ))}
                </select>
              </div>
              {/* os chips de motivo subiram pro cabeçalho da aba, onde
                  filtram os DOIS bolsões de uma vez */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  onClick={() => {
                    const todosSel = bolsaoFiltrado.every(b => selBolsao.has(`${b.listaId}:${b.contatoId}`));
                    setSelBolsao(prev => {
                      const n = new Set(prev);
                      bolsaoFiltrado.forEach(b => { const k = `${b.listaId}:${b.contatoId}`; if (todosSel) n.delete(k); else n.add(k); });
                      return n;
                    });
                  }}
                  className="ml-auto px-2.5 py-1 rounded-lg text-[11px] font-bold border border-[#E8C547]/40 bg-[#E8C547]/10 text-[#FFE9A6] hover:bg-[#E8C547]/20 transition-colors"
                >
                  {bolsaoFiltrado.length > 0 && bolsaoFiltrado.every(b => selBolsao.has(`${b.listaId}:${b.contatoId}`)) ? 'Desmarcar' : 'Selecionar'} os {bolsaoFiltrado.length} filtrados
                </button>
              </div>
            </div>

            {/* Lista filtrada com histórico expandível */}
            <div className="mb-4 max-h-80 overflow-y-auto rounded-xl border border-white/[0.08] bg-white/[0.02] divide-y divide-white/[0.05]">
              {bolsaoFiltrado.length === 0 ? (
                <p className="text-sm text-text-secondary p-4">Nada com esses filtros.</p>
              ) : bolsaoPorMotivo.map(([motivo, doGrupo]) => (
                <div key={motivo}>
                  {/* clicar no cabeçalho marca/desmarca o grupo inteiro: quase
                      sempre a decisão é do motivo todo, não de um por um */}
                  <button
                    onClick={() => {
                      const todos = doGrupo.every(x => selBolsao.has(`${x.listaId}:${x.contatoId}`));
                      setSelBolsao(prev => {
                        const nn = new Set(prev);
                        doGrupo.forEach(x => { const k = `${x.listaId}:${x.contatoId}`; if (todos) nn.delete(k); else nn.add(k); });
                        return nn;
                      });
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 bg-white/[0.03] text-left hover:bg-white/[0.05] transition-colors"
                  >
                    <span className={`h-3.5 w-3.5 rounded border grid place-items-center text-[9px] ${doGrupo.every(x => selBolsao.has(`${x.listaId}:${x.contatoId}`)) ? 'bg-[#E8C547]/20 border-[#E8C547]/60 text-[#FFE9A6]' : 'border-white/20 text-transparent'}`}>✓</span>
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#FFE9A6]">{motivo}</span>
                    <span className="text-[11px] text-text-secondary tabular-nums">({doGrupo.length})</span>
                  </button>
                  {doGrupo.map(b => {
                const chave = `${b.listaId}:${b.contatoId}`;
                const marcado = selBolsao.has(chave);
                const expandido = bolsaoExpandido === chave;
                return (
                  <div key={chave}>
                    <div
                      onClick={() => toggleSelBolsao(chave)}
                      className={`flex items-center gap-2.5 px-3 py-2 cursor-pointer transition-colors ${marcado ? 'bg-[#E8C547]/[0.07]' : 'hover:bg-white/[0.03]'}`}
                    >
                      <span className={`h-3.5 w-3.5 rounded border grid place-items-center text-[9px] shrink-0 ${marcado ? 'bg-[#E8C547]/20 border-[#E8C547]/60 text-[#FFE9A6]' : 'border-white/20 text-transparent'}`}>✓</span>
                      <span className="flex-1 min-w-0">
                        <span className="block text-[13px] font-semibold text-white truncate">{b.nome || <span className="text-white/40 italic font-normal">Sem nome</span>}</span>
                        <span className="block text-[10px] text-[#FFE9A6]/60 truncate">{b.listaNome}</span>
                      </span>
                      <span className="text-[12px] text-text-secondary tabular-nums shrink-0">{b.telefone}</span>
                      {/* o motivo já é o cabeçalho do grupo — aqui vale o que
                          o grupo não diz: quantas vezes se tentou */}
                      {(b.tentativas || 0) > 0 && <span className="shrink-0 text-[10px] text-[#FFE9A6]/70 tabular-nums" title={`${b.tentativas} tentativas de contato`}>💬 {b.tentativas}×</span>}
                      <button
                        onClick={e => { e.stopPropagation(); setBolsaoExpandido(expandido ? null : chave); }}
                        className="shrink-0 px-1.5 py-0.5 rounded text-[11px] text-white/40 hover:text-white hover:bg-white/10 transition-colors"
                        title="Ver histórico"
                      >
                        {expandido ? '▲' : '▼'}
                      </button>
                    </div>
                    {expandido && (
                      <div className="px-9 pb-2.5 pt-0.5 space-y-1">
                        {b.anotacoes && <p className="text-[12px] text-white/60 italic">“{b.anotacoes}”</p>}
                        {(b.eventos || []).length === 0 ? (
                          <p className="text-[11.5px] text-white/35">Sem registro de atividade.</p>
                        ) : [...(b.eventos || [])].reverse().map((ev, i) => (
                          <p key={i} className="text-[11.5px] text-white/55">
                            <span className="text-white/30 tabular-nums mr-1.5">{fmtEv(ev.em)}</span>
                            {(EV_ROTULO[ev.tipo] || (() => ev.tipo))(ev.detalhe, ev.por)}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                );
                  })}
                </div>
              ))}
            </div>

            {/* Realocar ou retirar */}
            <div className="grid sm:grid-cols-2 gap-2 mb-2">
              <select className={inputCls} value={bolsaoCorretor} onChange={e => setBolsaoCorretor(e.target.value)}>
                <option value="">Corretor que vai receber</option>
                {corretores.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
              </select>
              <input
                className={inputCls}
                placeholder={`Nome da nova lista (padrão: Bolsão · ${new Date().toLocaleDateString('pt-BR')})`}
                value={bolsaoNome}
                onChange={e => setBolsaoNome(e.target.value)}
              />
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <button
                onClick={realocarSelecionados}
                disabled={selBolsao.size === 0 || !bolsaoCorretor || realocando}
                className="flex-1 px-6 py-3 bg-[#7DD3FC]/10 border border-[#7DD3FC]/40 text-[#7DD3FC] hover:bg-[#7DD3FC]/20 rounded-xl font-bold transition-colors disabled:opacity-40"
              >
                {realocando ? 'Realocando…' : `🔄 Realocar ${selBolsao.size} selecionado${selBolsao.size === 1 ? '' : 's'}`}
              </button>
              <button
                onClick={retirarSelecionados}
                disabled={selBolsao.size === 0 || removendo}
                className="sm:w-56 px-6 py-3 bg-red-500/10 border border-red-500/40 text-red-300 hover:bg-red-500/20 rounded-xl font-bold transition-colors disabled:opacity-40"
              >
                {removendo ? 'Retirando…' : `🗑 Retirar de vez (${selBolsao.size})`}
              </button>
            </div>
          </>
        )}
      </div>

      {/* ===== Bolsão do CRM — leads descartados, organizados POR CORRETOR ===== */}
      <div className="max-w-4xl mx-auto al-card relative overflow-hidden p-6 mt-6">
        <div className="absolute inset-x-0 top-0 gx-line" />
        <div className="flex items-center justify-between gap-3 mb-1">
          <h2 className="al-display text-[17px] font-bold text-white uppercase tracking-[0.1em]">🗑 Bolsão do CRM</h2>
          {crmBolsao.length > 0 && (
            <span className="text-[11px] font-bold text-text-secondary tabular-nums px-2 py-1 rounded-full bg-white/[0.06] border border-white/[0.08]">
              {temFiltroCrm ? `${crmFiltrado.length} de ${crmBolsao.length}` : crmBolsao.length} lead{crmBolsao.length > 1 ? 's' : ''}
            </span>
          )}
        </div>
        <p className="text-text-secondary mb-4 text-sm">
          LEADS descartados pelos corretores no circuito, agrupados <b className="text-white">pelo motivo</b> (dá pra ver por corretor no botão à direita).
          Selecione um grupo inteiro ou avulsos e envie pra outro corretor: o lead <b className="text-white">renasce em Entrada</b> com todo o histórico na linha do tempo.
        </p>

        {!crmBolsaoCarregado ? (
          <p className="text-sm text-text-secondary py-4">Carregando…</p>
        ) : crmBolsao.length === 0 ? (
          <p className="text-sm text-text-secondary py-4">Nenhum lead descartado no bolsão. 👌</p>
        ) : (
          <>
            {/* Filtros: busca + motivo + corretor + perfil do cliente */}
            <div className="mb-3 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={crmBusca}
                  onChange={e => setCrmBusca(e.target.value)}
                  placeholder="🔍 Buscar por nome ou telefone…"
                  className={`${inputCls} flex-1 min-w-[180px]`}
                />
                <select className={`${inputCls} w-44`} value={crmCorretorF} onChange={e => setCrmCorretorF(e.target.value)}>
                  <option value="">Todos os corretores</option>
                  {crmCorretoresDoBolsao.map(uid => <option key={uid || 'sem'} value={uid}>{nomeCorretor(uid || undefined)}</option>)}
                </select>
                <button
                  type="button"
                  onClick={() => setCrmPerfilAberto(v => !v)}
                  className={`px-3 py-2 rounded-xl text-[11px] font-extrabold uppercase tracking-wider border transition-colors ${
                    crmPerfilAberto || Object.values(crmQualF).some(Boolean)
                      ? 'bg-[#9F6BFF]/15 border-[#9F6BFF]/50 text-[#C4A6FF]'
                      : 'bg-white/[0.04] border-white/15 text-text-secondary hover:border-white/30'
                  }`}
                  title="Filtrar pelo perfil do cliente (qualificação) — ex.: apareceu um apê de 500k, quem procura isso?"
                >
                  🎯 Perfil do cliente
                </button>
                {temFiltroCrm && (
                  <button
                    type="button"
                    onClick={() => { setCrmBusca(''); setCrmMotivoF(''); setCrmCorretorF(''); setCrmQualF({}); }}
                    className="px-2.5 py-2 rounded-xl text-[11px] font-bold text-[#FF9EB5] border border-[#FF1E56]/30 bg-[#FF1E56]/[0.06] hover:bg-[#FF1E56]/15 transition-colors"
                  >
                    ✕ Limpar
                  </button>
                )}
              </div>
              {crmPerfilAberto && (
                <div className="rounded-xl border border-[#9F6BFF]/25 bg-[#9F6BFF]/[0.04] p-2.5">
                  <p className="text-[10px] text-[#C4A6FF]/80 mb-2">Apareceu um produto? Filtra aqui quem procura esse perfil — ex.: Apartamento · &lt; 500k · Penha.</p>
                  <div className="flex flex-wrap gap-2">
                    {QUALIFICATION_QUESTIONS.map(g => (
                      <label key={g.key} className="flex flex-col gap-0.5">
                        <span className="text-[9px] font-extrabold uppercase tracking-[0.14em] text-white/40">{g.title}</span>
                        <select
                          className={`${inputCls} !py-1.5 text-[12px] w-40`}
                          value={crmQualF[g.key] || ''}
                          onChange={e => setCrmQualF(prev => ({ ...prev, [g.key]: e.target.value }))}
                        >
                          <option value="">Todos</option>
                          {g.options.map(op => <option key={op} value={op}>{op}</option>)}
                        </select>
                      </label>
                    ))}
                  </div>
                </div>
              )}
              {temFiltroCrm && crmFiltrado.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelCrm(new Set(crmFiltrado.map(l => l.id)))}
                  className="text-[11px] font-bold text-[#FFE9A6] hover:underline"
                >
                  ✓ Selecionar os {crmFiltrado.length} filtrados
                </button>
              )}
              <span className="ml-auto inline-flex rounded-lg border border-white/10 overflow-hidden">
                {([['motivo', 'por motivo'], ['corretor', 'por corretor']] as const).map(([v, rot]) => (
                  <button key={v} type="button" onClick={() => setCrmAgrupar(v)}
                    className={`px-2 py-1 text-[10.5px] font-bold transition-colors ${crmAgrupar === v
                      ? 'bg-[#E8C547]/15 text-[#FFE9A6]' : 'text-text-secondary hover:text-white hover:bg-white/[0.06]'}`}>
                    {rot}
                  </button>
                ))}
              </span>
            </div>

            {crmFiltrado.length === 0 ? (
              <p className="text-sm text-text-secondary py-4">Nenhum lead bate com esses filtros — limpa ou ajusta aí. 🔍</p>
            ) : (
            <div className="mb-4 max-h-80 overflow-y-auto rounded-xl border border-white/[0.08] bg-white/[0.02] divide-y divide-white/[0.05]">
              {crmGrupos.map(([uid, doGrupo]) => {
                const todos = doGrupo.every(l => selCrm.has(l.id));
                return (
                  <div key={uid || 'sem'}>
                    <button
                      onClick={() => {
                        setSelCrm(prev => {
                          const n = new Set(prev);
                          doGrupo.forEach(l => { if (todos) n.delete(l.id); else n.add(l.id); });
                          return n;
                        });
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 bg-white/[0.03] text-left hover:bg-white/[0.05] transition-colors"
                    >
                      <span className={`h-3.5 w-3.5 rounded border grid place-items-center text-[9px] ${todos ? 'bg-[#E8C547]/20 border-[#E8C547]/60 text-[#FFE9A6]' : 'border-white/20 text-transparent'}`}>✓</span>
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#FFE9A6]">
                        {crmAgrupar === 'motivo' ? uid : `Descartados por ${nomeCorretor(uid || undefined)}`}
                      </span>
                      <span className="text-[11px] text-text-secondary tabular-nums">({doGrupo.length})</span>
                    </button>
                    {doGrupo.map(l => {
                      const marcado = selCrm.has(l.id);
                      return (
                        <button
                          key={l.id}
                          onClick={() => setSelCrm(prev => { const n = new Set(prev); if (n.has(l.id)) n.delete(l.id); else n.add(l.id); return n; })}
                          className={`w-full flex items-center gap-2.5 px-3 py-2 text-left transition-colors ${marcado ? 'bg-[#E8C547]/[0.07]' : 'hover:bg-white/[0.03]'}`}
                        >
                          <span className={`h-3.5 w-3.5 rounded border grid place-items-center text-[9px] shrink-0 ${marcado ? 'bg-[#E8C547]/20 border-[#E8C547]/60 text-[#FFE9A6]' : 'border-white/20 text-transparent'}`}>✓</span>
                          <span className="flex-1 min-w-0">
                            <span className={`block text-[13px] font-semibold truncate ${l.networking ? 'text-[#DDD6FE]' : 'text-white'}`}>
                              {l.networking && <span className="mr-1" title="Networking — contato do corretor: não se redistribui, só dá pra apagar">🤝</span>}
                              {l.nome || 'Sem nome'}
                            </span>
                            {l.origem && <span className="block text-[10px] text-[#7DD3FC]/60 truncate">{l.origem}</span>}
                            {(() => {
                              const partes = ['tipo', 'valor', 'localizacao', 'quartos']
                                .flatMap(k => { const v = l.qualificacao?.[k]; return Array.isArray(v) ? v : (v ? [v] : []); });
                              return partes.length > 0
                                ? <span className="block text-[10px] text-[#C4A6FF]/70 truncate" title="Perfil do cliente (qualificação)">🎯 {partes.join(' · ')}</span>
                                : null;
                            })()}
                          </span>
                          <span className="text-[12px] text-text-secondary tabular-nums shrink-0">{l.telefone}</span>
                          {l.motivo && <span className="shrink-0 inline-flex items-center px-1.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider bg-white/[0.05] border border-white/15 text-text-secondary">{l.motivo}</span>}
                          {l.descartadoEm && <span className="shrink-0 text-[10px] text-white/30 tabular-nums">{fmtEv(l.descartadoEm).split(' ')[0]}</span>}
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2">
              <select className={`${inputCls} flex-1`} value={crmDestino} onChange={e => setCrmDestino(e.target.value)}>
                <option value="">Corretor que vai receber</option>
                {corretores.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
              </select>
              <button
                onClick={redistribuirCrm}
                disabled={selCrm.size === 0 || !crmDestino || redistribuindo}
                className="sm:w-72 px-6 py-3 bg-gradient-to-r from-[#FF1E56] to-[#A50D38] hover:brightness-110 text-white rounded-xl font-bold shadow-[0_8px_24px_-8px_rgba(255,30,86,0.5)] active:scale-[0.98] transition-all disabled:opacity-50"
              >
                {redistribuindo ? 'Enviando…' : `🔄 Enviar ${selCrm.size} lead${selCrm.size === 1 ? '' : 's'} pro corretor`}
              </button>
            </div>
            <div className="mt-2 flex justify-end">
              <button
                onClick={excluirCrmSelecionados}
                disabled={selCrm.size === 0 || excluindoCrm}
                className="px-4 py-2 rounded-xl text-[12px] font-bold border border-[#FF6B6B]/35 bg-[#FF6B6B]/[0.07] text-[#FF8F8F] hover:bg-[#FF6B6B]/15 transition-colors disabled:opacity-40"
                title="Apaga de vez os selecionados (lead + histórico). Sem volta."
              >
                {excluindoCrm ? 'Excluindo…' : `🗑 Excluir ${selCrm.size || ''} de vez`}
              </button>
            </div>
          </>
        )}
      </div>

      </>)}

      {secao === 'transferir' && (
      <div className="max-w-4xl mx-auto al-card relative overflow-hidden p-6">
        <div className="absolute inset-x-0 top-0 gx-line" />
        <h2 className="al-display text-[18px] font-bold text-white uppercase tracking-[0.1em] mb-1">🔁 Transferir carteira</h2>
        <p className="text-text-secondary mb-4 text-sm">
          Passa leads de um corretor pra outro (férias, saída do time, divisão de carteira…) —
          <b className="text-white"> todos ou só os que você marcar</b>; etapa, tarefas e linha do tempo vão juntas.
          Pra redistribuir só descartados, use a aba Redistribuir descartados.
          <span className="block mt-1 text-[#C4B5FD]">🤝 O networking do corretor (contato dele) não se transfere — fica com ele.</span>
        </p>
        <div className="flex flex-col sm:flex-row gap-2 mb-3">
          <select className={`${inputCls} flex-1`} value={transfOrigem} onChange={e => setTransfOrigem(e.target.value)}>
            <option value="">Corretor de ORIGEM</option>
            {corretores.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select>
          <span className="self-center text-white/30 hidden sm:block">→</span>
          <select className={`${inputCls} flex-1`} value={transfDestino} onChange={e => setTransfDestino(e.target.value)}>
            <option value="">Corretor de DESTINO</option>
            {corretores.filter(c => c.id !== transfOrigem).map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select>
        </div>
        {isEspelhoDemo ? (
          <p className="text-[11px] text-text-secondary">Modo demonstração — a transferência real acontece na conta de verdade.</p>
        ) : transfOrigem && transfLeads === null ? (
          <p className="text-[11px] text-text-secondary">Carregando a carteira…</p>
        ) : transfOrigem && transfLeads !== null ? (
          transfLeads.length === 0 ? (
            <p className="text-[12px] text-text-secondary">
              {transfNetworking > 0
                ? `Esse corretor só tem networking (${transfNetworking}) — contato dele, não se transfere.`
                : 'Esse corretor não tem nenhum lead na carteira.'}
            </p>
          ) : (
          <>
            {/* Filtros: busca + etapa (chips com contagem) + marcar/desmarcar filtrados */}
            <div className="space-y-2 mb-2">
              <input
                className={`${inputCls} w-full`}
                placeholder="🔎 Buscar por nome ou telefone…"
                value={transfBusca}
                onChange={e => setTransfBusca(e.target.value)}
              />
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[9.5px] font-extrabold uppercase tracking-[0.16em] text-text-secondary shrink-0">Etapa</span>
                <button
                  type="button"
                  onClick={() => setTransfEtapaF('')}
                  className={`px-2 py-1 rounded-full text-[10px] font-bold border transition-colors ${!transfEtapaF ? 'bg-[#E8C547]/15 border-[#E8C547]/60 text-[#FFE9A6]' : 'bg-white/[0.04] border-white/12 text-text-secondary hover:border-white/30'}`}
                >
                  Todas {transfLeads.length}
                </button>
                {transfEtapas.map(([etapa, n]) => (
                  <button
                    key={etapa}
                    type="button"
                    onClick={() => setTransfEtapaF(prev => prev === etapa ? '' : etapa)}
                    className={`px-2 py-1 rounded-full text-[10px] font-bold border transition-colors ${transfEtapaF === etapa ? 'bg-[#E8C547]/15 border-[#E8C547]/60 text-[#FFE9A6]' : 'bg-white/[0.04] border-white/12 text-text-secondary hover:border-white/30'}`}
                  >
                    {etapa} <span className="tabular-nums opacity-70">{n}</span>
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    const todosSel = transfFiltrados.length > 0 && transfFiltrados.every(l => selTransf.has(l.id));
                    setSelTransf(prev => {
                      const n = new Set(prev);
                      transfFiltrados.forEach(l => { if (todosSel) n.delete(l.id); else n.add(l.id); });
                      return n;
                    });
                  }}
                  className="ml-auto px-2.5 py-1 rounded-lg text-[11px] font-bold border border-[#E8C547]/40 bg-[#E8C547]/10 text-[#FFE9A6] hover:bg-[#E8C547]/20 transition-colors"
                >
                  {transfFiltrados.length > 0 && transfFiltrados.every(l => selTransf.has(l.id)) ? 'Desmarcar' : 'Marcar'} os {transfFiltrados.length} filtrados
                </button>
              </div>
            </div>

            {/* Lista com checkboxes */}
            <div className="mb-3 max-h-72 overflow-y-auto rounded-xl border border-white/[0.08] bg-white/[0.02] divide-y divide-white/[0.05]">
              {transfFiltrados.length === 0 ? (
                <p className="text-sm text-text-secondary p-4">Nada com esses filtros.</p>
              ) : transfFiltrados.map(l => {
                const marcado = selTransf.has(l.id);
                return (
                  <div
                    key={l.id}
                    onClick={() => setSelTransf(prev => { const n = new Set(prev); if (marcado) n.delete(l.id); else n.add(l.id); return n; })}
                    className={`flex items-center gap-2.5 px-3 py-2 cursor-pointer transition-colors ${marcado ? 'bg-[#E8C547]/[0.07]' : 'hover:bg-white/[0.03]'}`}
                  >
                    <span className={`h-3.5 w-3.5 rounded border grid place-items-center text-[9px] shrink-0 ${marcado ? 'bg-[#E8C547]/20 border-[#E8C547]/60 text-[#FFE9A6]' : 'border-white/20 text-transparent'}`}>✓</span>
                    <span className="flex-1 min-w-0 text-[13px] font-semibold text-white truncate">{l.nome}</span>
                    <span className="text-[12px] text-text-secondary tabular-nums shrink-0">{l.telefone}</span>
                    <span className="shrink-0 inline-flex items-center px-1.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider bg-[#E8C547]/10 border border-[#E8C547]/30 text-[#FFE9A6]">{l.etapa}</span>
                  </div>
                );
              })}
            </div>

            {/* Rodapé: contagem + transferir */}
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-[12px] text-white/80 tabular-nums">
                <b className="text-[#FFE9A6]">{selTransf.size}</b> de {transfLeads.length} selecionado{selTransf.size === 1 ? '' : 's'}
                {transfNetworking > 0 && (
                  <span className="text-[#C4B5FD]"> · 🤝 {transfNetworking} de networking ficam com o corretor</span>
                )}
              </span>
              <button
                onClick={transferirCarteira}
                disabled={!transfDestino || selTransf.size === 0 || transferindo}
                className="ml-auto px-6 py-2.5 bg-gradient-to-r from-[#FF1E56] to-[#A50D38] hover:brightness-110 text-white rounded-xl font-bold shadow-[0_8px_24px_-8px_rgba(255,30,86,0.5)] active:scale-[0.98] transition-all disabled:opacity-50"
              >
                {transferindo ? 'Transferindo…' : selTransf.size === transfLeads.length ? '🔁 Transferir a carteira inteira' : `🔁 Transferir ${selTransf.size} selecionado${selTransf.size === 1 ? '' : 's'}`}
              </button>
            </div>
          </>
          )
        ) : null}
      </div>
      )}
    </div>
  );
}
