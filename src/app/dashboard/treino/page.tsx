'use client';

/**
 * Treino — os documentos da categoria "Treinamento" pra equipe inteira.
 *
 * ATENÇÃO: até aqui os documentos internos só apareciam pro administrador
 * (admin/documentos). Esta página abre SÓ a categoria Treinamento pro corretor;
 * contratação, processos e o resto continuam fora. Quem sobe e apaga é o admin.
 */
import React, { useEffect, useState } from 'react';
import { collection, getDocs, query, where, type Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/context/AuthContext';
import PdfPager from '@/components/PdfPager';
import LoadingState from '@/components/ui/LoadingState';

interface Treino { id: string; titulo: string; arquivoNome: string; url: string; tipo: 'pdf' | 'imagem' | 'video' | 'outro'; criadoEm?: Timestamp }
const ROTULO: Record<Treino['tipo'], string> = { pdf: 'PDF', imagem: 'Imagem', video: 'Vídeo', outro: 'Arquivo' };
const DEMO: Treino[] = [
  { id: 'demo-1', titulo: 'Abordagem no WhatsApp', arquivoNome: 'abordagem.pdf', url: '', tipo: 'pdf' },
  { id: 'demo-2', titulo: 'Vídeo de boas-vindas', arquivoNome: 'boas-vindas.mp4', url: '', tipo: 'video' },
];

function Aberto({ t, aoFechar }: { t: Treino; aoFechar: () => void }) {
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === 'Escape') aoFechar(); }; window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); }, [aoFechar]);
  return (
    <div className="fixed inset-0 z-[90] bg-[#0a0a0e] flex flex-col" role="dialog" aria-modal="true" aria-label={t.titulo}>
      <div className="shrink-0 flex items-center gap-3 px-4 py-2.5 border-b border-white/10 bg-[#101015]">
        <p className="flex-1 min-w-0 truncate text-sm font-bold text-white">{t.titulo}</p>
        {t.url && <a href={t.url} target="_blank" rel="noopener noreferrer" className="hidden sm:block text-xs font-semibold text-text-secondary hover:text-white">Abrir em nova aba</a>}
        <button autoFocus onClick={aoFechar} className="px-3 py-1.5 rounded-lg text-xs font-bold bg-white/10 text-white hover:bg-white/15">Fechar</button>
      </div>
      <div className="flex-1 min-h-0 relative">
        {!t.url ? <p className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-text-secondary">Na demonstração os arquivos reais não são carregados.</p>
          : t.tipo === 'pdf' ? <PdfPager url={t.url} />
            // eslint-disable-next-line @next/next/no-img-element
            : t.tipo === 'imagem' ? <img src={t.url} alt={t.titulo} className="absolute inset-0 m-auto max-w-full max-h-full object-contain" />
              : t.tipo === 'video' ? <video src={t.url} controls autoPlay playsInline className="absolute inset-0 w-full h-full object-contain bg-black" />
                : <p className="absolute inset-0 grid place-items-center p-6 text-center"><a href={t.url} target="_blank" rel="noopener noreferrer" className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FF1E56] to-[#A50D38] text-white font-bold text-sm">Baixar {t.arquivoNome}</a></p>}
      </div>
    </div>
  );
}

export default function TreinoPage() {
  const { userData, isEspelhoDemo } = useAuth();
  const [itens, setItens] = useState<Treino[] | null>(null);
  const [falhou, setFalhou] = useState(false);
  const [aberto, setAberto] = useState<Treino | null>(null);
  const imob = userData?.imobiliariaId;

  useEffect(() => {
    if (isEspelhoDemo) { setItens(DEMO); return; }
    if (!imob) return;
    getDocs(query(collection(db, 'documentosInternos'), where('imobiliariaId', '==', imob), where('categoria', '==', 'Treinamento')))
      .then((s) => setItens(s.docs.map((d) => ({ id: d.id, ...d.data() } as Treino)).sort((a, b) => (b.criadoEm?.toMillis?.() ?? 0) - (a.criadoEm?.toMillis?.() ?? 0))))
      .catch((e) => { console.error('Treino: não li os documentos', e); setFalhou(true); setItens([]); });
  }, [imob, isEspelhoDemo]);

  if (itens === null) return <LoadingState label="Abrindo os treinos..." className="py-16" />;
  return (
    <div className="max-w-4xl mx-auto w-full px-3 sm:px-4 pb-16 pt-5">
      <h1 className="al-display text-[28px] font-bold text-white uppercase tracking-[0.06em] leading-none">Treino</h1>
      <p className="text-[13px] text-text-secondary mt-1.5">Os materiais de treinamento da casa. É curto, e a próxima ligação já sai melhor.</p>
      {itens.length === 0 ? <p className="al-card p-6 mt-4 text-[14px] text-text-secondary">{falhou ? 'Não consegui abrir os treinos. Recarrega a página.' : 'Ainda não tem treino por aqui. O administrador sobe em Documentos, na categoria Treinamento.'}</p> : (
        <ul className="mt-4 grid sm:grid-cols-2 gap-2.5">
          {itens.map((t) => (
            <li key={t.id}><button onClick={() => setAberto(t)} className="al-card w-full text-left p-4 flex items-center gap-3 hover:brightness-125 transition">
              <span className="shrink-0 grid place-items-center h-11 w-14 rounded-xl bg-[#25d0b8]/15 text-[#5EEAD4] text-[11px] font-extrabold uppercase">{ROTULO[t.tipo] || 'Arquivo'}</span>
              <span className="min-w-0 text-[14px] font-semibold text-white line-clamp-2">{t.titulo}</span>
            </button></li>
          ))}
        </ul>
      )}
      {aberto && <Aberto t={aberto} aoFechar={() => setAberto(null)} />}
    </div>
  );
}
