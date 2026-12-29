'use client';

import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { PipelineStagesProvider } from '@/context/PipelineStagesContext';
import { db } from '@/lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { FunilVendasIndividualSlide } from '@/app/dashboard/admin/dashboards-tv/_components/FunilVendasIndividualSlide';
import { FunilVendasSlide } from '@/app/dashboard/admin/dashboards-tv/_components/FunilVendasSlide';
import { AgendaTvSlide } from '@/app/dashboard/admin/dashboards-tv/_components/AgendaTvSlide';
import { MetasResultadosSlide } from '@/app/dashboard/admin/dashboards-tv/_components/MetasResultadosSlide';
import { SelecaoNoxSlide } from '@/app/dashboard/admin/dashboards-tv/_components/SelecaoNoxSlide';
import { UnidadesSelecaoSlide } from '@/app/dashboard/admin/dashboards-tv/_components/UnidadesSelecaoSlide';
import { useAgendaTvData } from '@/app/dashboard/admin/dashboards-tv/_components/useAgendaTvData';
import { useFunilVendasData } from '@/app/dashboard/admin/dashboards-tv/_components/useFunilVendasData';
import { useMetasResultadosData } from '@/app/dashboard/admin/dashboards-tv/_components/useMetasResultadosData';
import type { ImovelSelecaoNox, NoticiaSemanaData } from '@/app/dashboard/admin/dashboards-tv/types';
import type { UnidadesSelecaoData } from '@/app/dashboard/admin/dashboards-tv/types';

function getUnidadesSelecaoIndex(slideId: string): number | null {
  if (slideId === 'unidades-selecao-0') return 0;
  if (slideId === 'unidades-selecao-1') return 1;
  if (slideId === 'unidades-selecao-2') return 2;
  return null;
}

export interface SlideConfig {
  id: string;
  name: string;
  enabled: boolean;
  durationSeconds: number;
}

const TvIcon = (p: React.SVGProps<SVGSVGElement>) => (
  <svg {...p} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
    <rect x="2" y="7" width="20" height="15" rx="2" ry="2" />
    <polyline points="17,2 12,7 7,2" />
  </svg>
);

function TvPageFallback() {
  return (
    <div className="min-h-screen bg-particles flex items-center justify-center">
      <div className="animate-spin rounded-full h-12 w-12 border-2 border-[#FF1E56] border-t-transparent" />
    </div>
  );
}

function TvPageWithParams() {
  const searchParams = useSearchParams();
  const { currentUser, userData, isApproved, loading } = useAuth();
  const imobiliariaIdFromUrl = searchParams.get('imobiliariaId') ?? undefined;
  const imobiliariaId = imobiliariaIdFromUrl || userData?.imobiliariaId;
  if (loading) return <TvPageFallback />;
  // O banco só abre pra cadastro aprovado: a TV entra UMA vez com uma conta da
  // casa e a sessão fica salva no navegador dela (persistência local).
  if (!currentUser || !isApproved) {
    return (
      <div className="min-h-screen bg-particles flex flex-col items-center justify-center gap-5 text-white text-center p-8">
        <TvIcon className="w-16 h-16 text-[#FF5C7E]" />
        <p className="text-2xl font-semibold">Esta TV precisa entrar uma vez</p>
        <p className="text-text-secondary max-w-md">Entre com uma conta aprovada da imobiliária e volte pra esta página. O acesso fica salvo neste navegador.</p>
        <a href="/entrar/" className="px-6 py-3 rounded-xl bg-[#FF1E56] font-bold">Entrar</a>
      </div>
    );
  }
  return (
    <PipelineStagesProvider imobiliariaId={imobiliariaId ?? undefined}>
      <TvPageContent imobiliariaId={imobiliariaId ?? undefined} />
    </PipelineStagesProvider>
  );
}

export default function TvPage() {
  return (
    <React.Suspense fallback={<TvPageFallback />}>
      <TvPageWithParams />
    </React.Suspense>
  );
}

function TvPageContent({ imobiliariaId: imobiliariaIdProp }: { imobiliariaId?: string }) {
  const { userData } = useAuth();
  const searchParams = useSearchParams();
  const imobiliariaIdFromUrl = searchParams.get('imobiliariaId') ?? undefined;
  const imobiliariaId = imobiliariaIdProp ?? imobiliariaIdFromUrl ?? userData?.imobiliariaId;
  const [config, setConfig] = useState<SlideConfig[]>([]);
  const [agendaFraseSemana, setAgendaFraseSemana] = useState('');
  const [corretoresVisiveisIds, setCorretoresVisiveisIds] = useState<string[]>([]);
  const [corretoresStatusTv, setCorretoresStatusTv] = useState<Record<string, 'tarefa_atrasada' | 'tarefa_dia' | 'sem_tarefa'>>({});
  const [selecaoNox, setSelecaoNox] = useState<{ imoveis: ImovelSelecaoNox[]; fraseRolante: string }>({ imoveis: [], fraseRolante: '' });
  const [unidadesData, setUnidadesData] = useState<UnidadesSelecaoData>({ selecoes: [] });
  const [noticiaSemana, setNoticiaSemana] = useState<NoticiaSemanaData>({ titulo: '', imageUrl: '' });
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const funilData = useFunilVendasData(imobiliariaId ?? undefined, corretoresVisiveisIds);
  const metasData = useMetasResultadosData(imobiliariaId ?? undefined);
  const agendaTvData = useAgendaTvData(imobiliariaId ?? undefined, corretoresVisiveisIds, corretoresStatusTv);

  useEffect(() => {
    if (!imobiliariaId) {
      setLoading(false);
      return;
    }
    const load = async () => {
      const ref = doc(db, 'dashboardsTvConfig', imobiliariaId);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const data = snap.data()!;
        setAgendaFraseSemana(data.agendaFraseSemana ?? '');
        if (Array.isArray(data.corretoresVisiveisIds)) {
          setCorretoresVisiveisIds(data.corretoresVisiveisIds as string[]);
        }
        if (data.corretoresStatusTv && typeof data.corretoresStatusTv === 'object') {
          setCorretoresStatusTv(data.corretoresStatusTv as Record<string, 'tarefa_atrasada' | 'tarefa_dia' | 'sem_tarefa'>);
        }
        if (Array.isArray(data.slides)) {
          const raw = data.slides as SlideConfig[];
          const slides = raw
            .filter(s => s.enabled)
            .map(s => ({ ...s, durationSeconds: typeof s.durationSeconds === 'number' ? s.durationSeconds : 60 }));
          setConfig(slides);
          setCurrentIndex(prev => Math.min(prev, Math.max(0, slides.length - 1)));
        }
      }
      const refSelecao = doc(db, 'dashboardsTvSelecaoNox', imobiliariaId);
      const snapSelecao = await getDoc(refSelecao);
      if (snapSelecao.exists()) {
        const d = snapSelecao.data()!;
        setSelecaoNox({
          imoveis: Array.isArray(d.imoveis) ? d.imoveis : [],
          fraseRolante: d.fraseRolante ?? '',
        });
      }
      const refUnidades = doc(db, 'dashboardsTvUnidadesSelecao', imobiliariaId);
      const snapUnidades = await getDoc(refUnidades);
      if (snapUnidades.exists()) {
        const d = snapUnidades.data()!;
        setUnidadesData({
          selecoes: Array.isArray(d.selecoes) ? d.selecoes : [],
        });
      }
      const refNoticia = doc(db, 'dashboardsTvNoticiaSemana', imobiliariaId);
      const snapNoticia = await getDoc(refNoticia);
      if (snapNoticia.exists()) {
        const d = snapNoticia.data()!;
        setNoticiaSemana({ titulo: d.titulo ?? '', imageUrl: d.imageUrl ?? '' });
      }
      setLoading(false);
    };
    load();
    const interval = setInterval(load, 45000);
    return () => clearInterval(interval);
  }, [imobiliariaId]);

  const currentSlide = config[currentIndex];
  const duration = currentSlide?.durationSeconds ?? 60;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const configLengthRef = useRef(config.length);
  configLengthRef.current = config.length;

  // Carrossel automático: avança após X segundos (2+ telas)
  useEffect(() => {
    const len = configLengthRef.current;
    if (len <= 1) return;
    // Se duração for 0 (Fixo) mas há várias telas, usa 60s para não travar
    const segundos = duration > 0 ? duration : 60;
    timerRef.current = setTimeout(() => {
      setCurrentIndex(i => (i + 1) % configLengthRef.current);
    }, segundos * 1000);
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [currentIndex, config.length, duration]);

  if (!imobiliariaId) {
    return (
      <div className="min-h-screen bg-particles flex items-center justify-center text-white">
        <p>Faça login para exibir os dashboards na TV.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-particles flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-2 border-[#FF1E56] border-t-transparent" />
      </div>
    );
  }

  if (config.length === 0) {
    return (
      <div className="min-h-screen bg-particles flex flex-col items-center justify-center text-white p-8">
        <TvIcon className="w-16 h-16 text-[#FF5C7E] drop-shadow-[0_0_8px_rgba(255,30,86,0.5)] mb-4" />
        <p className="text-xl font-semibold mb-2">Nenhuma tela ativa</p>
        <p className="text-text-secondary text-center max-w-md">
          Configure as telas em Admin → Dashboards TV e ative pelo menos uma.
        </p>
      </div>
    );
  }

  // Agenda do Dia — em tempo real; itens que passaram somem
  if (currentSlide?.id === 'agenda-dia') {
    return (
      <div className="min-h-screen flex flex-col">
        {agendaTvData.loading ? (
          <div className="min-h-screen flex items-center justify-center bg-particles">
            <div className="animate-spin rounded-full h-14 w-14 border-2 border-[#FF1E56] border-t-transparent" />
          </div>
        ) : (
          <AgendaTvSlide
            events={agendaTvData.events}
            plantoes={agendaTvData.plantoes}
            mode="day"
            agendaCorporativaItems={agendaTvData.agendaCorporativaItems}
            corretoresStatus={agendaTvData.corretoresStatus}
            corretoresStatusLoading={agendaTvData.corretoresStatusLoading}
          />
        )}
      </div>
    );
  }

  // Agenda da Semana — próximos 7 dias; itens que passaram somem
  if (currentSlide?.id === 'agenda-semana') {
    return (
      <div className="min-h-screen flex flex-col">
        {agendaTvData.loading ? (
          <div className="min-h-screen flex items-center justify-center bg-particles">
            <div className="animate-spin rounded-full h-14 w-14 border-2 border-[#FF1E56] border-t-transparent" />
          </div>
        ) : (
          <AgendaTvSlide
            events={agendaTvData.events}
            plantoes={agendaTvData.plantoes}
            fraseSemana={agendaFraseSemana}
            mode="week"
            agendaCorporativaItems={agendaTvData.agendaCorporativaItems}
            corretoresStatus={agendaTvData.corretoresStatus}
            corretoresStatusLoading={agendaTvData.corretoresStatusLoading}
          />
        )}
      </div>
    );
  }

  // Conteúdo da tela "Top 3 Seleção Nox"
  if (currentSlide?.id === 'top3-selecao-nox') {
    return (
      <div className="min-h-screen flex flex-col">
        <SelecaoNoxSlide
          imoveis={selecaoNox.imoveis}
          fraseRolante={selecaoNox.fraseRolante}
        />
      </div>
    );
  }

  // Conteúdo das telas "Unidades da Seleção 1/2/3" (1 slide por seleção Nox, mesmo estilo: 3 cards com foto + texto embaixo)
  const unidadesIdx = currentSlide?.id ? getUnidadesSelecaoIndex(currentSlide.id) : null;
  if (unidadesIdx !== null) {
    const titulo = selecaoNox.imoveis[unidadesIdx]?.titulo || `Seleção ${unidadesIdx + 1}`;
    const unidades = unidadesData.selecoes[unidadesIdx]?.unidades ?? [];
    return (
      <div className="min-h-screen flex flex-col">
        <UnidadesSelecaoSlide tituloSelecao={titulo} unidades={unidades} />
      </div>
    );
  }

  // Notícia da Semana — 1 página: foto + título (sem rolagem)
  if (currentSlide?.id === 'noticia-semana') {
    const temConteudo = noticiaSemana.titulo?.trim() || noticiaSemana.imageUrl;
    return (
      <div className="h-screen max-h-screen flex flex-col bg-particles text-white overflow-hidden">
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          {noticiaSemana.imageUrl ? (
            <div className="flex-1 min-h-0 overflow-hidden relative">
              <img
                src={noticiaSemana.imageUrl}
                alt=""
                className="absolute inset-0 w-full h-full object-cover object-center"
              />
            </div>
          ) : (
            <div className="flex-1 min-h-0 flex items-center justify-center overflow-hidden">
              <div className="text-center text-text-secondary px-4">Sem imagem</div>
            </div>
          )}
          <div className="shrink-0 px-6 py-4 bg-[var(--bg-primary)]/95 border-t border-white/10 overflow-hidden">
            <h2 className="text-xl md:text-3xl font-bold text-white text-center md:text-left truncate">
              {noticiaSemana.titulo?.trim() || 'Notícia da Semana'}
            </h2>
          </div>
        </div>
        {!temConteudo && (
          <p className="shrink-0 text-center text-text-secondary text-sm py-2">Configure em Admin → Dashboards TV → Editar Notícia da Semana</p>
        )}
      </div>
    );
  }

  // Funil de Vendas Corporativo — total + etapas (uma página)
  if (currentSlide?.id === 'funil-vendas') {
    return (
      <div className="min-h-screen flex flex-col">
        {funilData.loading ? (
          <div className="min-h-screen flex items-center justify-center bg-particles">
            <div className="animate-spin rounded-full h-14 w-14 border-2 border-[#FF1E56] border-t-transparent" />
          </div>
        ) : (
          <FunilVendasSlide
            funilCorporativo={funilData.funilCorporativo}
            funilPorCorretor={funilData.funilPorCorretor}
            totalCorporativo={funilData.totalCorporativo}
            somenteCorporativo
          />
        )}
      </div>
    );
  }

  // Funil de Vendas Individual — top 9 corretores em cards (outra página)
  if (currentSlide?.id === 'funil-vendas-individual') {
    return (
      <div className="min-h-screen flex flex-col">
        {funilData.loading ? (
          <div className="min-h-screen flex items-center justify-center bg-particles">
            <div className="animate-spin rounded-full h-14 w-14 border-2 border-[#FF1E56] border-t-transparent" />
          </div>
        ) : (
          <FunilVendasIndividualSlide funilPorCorretor={funilData.funilPorCorretor} />
        )}
      </div>
    );
  }

  // Metas & Resultados — trimestral, mensal, quanto falta, quem vendeu
  if (currentSlide?.id === 'metas-resultados') {
    return (
      <div className="min-h-screen flex flex-col">
        {metasData.loading ? (
          <div className="min-h-screen flex items-center justify-center bg-particles">
            <div className="animate-spin rounded-full h-14 w-14 border-2 border-[#FF1E56] border-t-transparent" />
          </div>
        ) : (
          <MetasResultadosSlide
            metaTrimestral={metasData.metaTrimestral}
            metaMensal={metasData.metaMensal}
            contribuicoesPorCorretor={metasData.contribuicoesPorCorretor}
          />
        )}
      </div>
    );
  }

  // Placeholder para outras telas (em breve)
  return (
    <div className="min-h-screen bg-particles text-white overflow-hidden flex flex-col">
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[#FF1E56]/15 border border-[#FF1E56]/35 text-[#FF7A97] mb-6">
            <TvIcon className="w-8 h-8" />
          </div>
          <h1 className="text-3xl md:text-4xl font-bold mb-2">{currentSlide?.name}</h1>
          <p className="text-text-secondary">Conteúdo desta tela em breve.</p>
          {duration > 0 && (
            <p className="text-sm text-text-secondary/80 mt-4">Próxima tela em {duration}s</p>
          )}
        </div>
      </div>
    </div>
  );
}
