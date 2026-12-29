'use client';

/**
 * O convite pra Sede no Início do CRM. O modo normal continua sendo o padrão de todo mundo:
 * daqui a pessoa entra na Sede quando quiser e, se gostar, marca pra abrir direto nela.
 * Só aparece pra quem pode abrir a Sede (aberta pra equipe nos Ajustes, ou administrador).
 */
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/context/AuthContext';
import { podeAbrirSede, type QuemSou } from '@/lib/sede/pendencias';
import { lembrarNoNavegador, querAbrirDireto } from '@/lib/sede/padrao';
import { gravarPerfil } from '@/lib/sede/banco';

export default function CartaoDaSede() {
  const { currentUser, userData, isEspelhoDemo } = useAuth();
  const [ligada, setLigada] = useState<boolean | null>(null);
  const [direto, setDireto] = useState(false);
  const imob = userData?.imobiliariaId;

  useEffect(() => {
    if (isEspelhoDemo || !imob) { setLigada(false); return; }
    getDoc(doc(db, 'sedeConfig', imob)).then((s) => setLigada(s.data()?.ligada === true)).catch(() => setLigada(false));
  }, [imob, isEspelhoDemo]);
  useEffect(() => { setDireto(querAbrirDireto((userData as { sedeAbrirDireto?: unknown } | null)?.sedeAbrirDireto)); }, [userData]);

  if (ligada === null) return null;
  if (!isEspelhoDemo && !podeAbrirSede(ligada, userData as unknown as QuemSou)) return null;

  const trocar = () => {
    const v = !direto; setDireto(v); lembrarNoNavegador(v);
    if (!isEspelhoDemo && currentUser?.uid) void gravarPerfil(currentUser.uid, { sedeAbrirDireto: v });
  };

  return (
    <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-[#7CC4FF]/25 px-4 py-2.5" style={{ background: 'linear-gradient(100deg, rgba(124,196,255,0.10), rgba(232,197,71,0.06))' }}>
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <span aria-hidden="true" className="grid place-items-center w-9 h-9 rounded-xl bg-[#7CC4FF]/15 text-[18px]">🏙️</span>
        <div className="min-w-0">
          <p className="text-white text-[14px] font-bold leading-tight">A Sede <span className="ml-1 align-middle text-[11px] font-semibold text-[#7CC4FF] bg-[#7CC4FF]/10 rounded-md px-1.5 py-0.5">modo jogo · em teste</span></p>
          <p className="text-text-secondary text-[12.5px] leading-snug">O CRM virou uma cidade. O modo normal continua sendo o padrão: entra quando quiser.</p>
        </div>
      </div>
      <label className="flex items-center gap-2 text-[12.5px] text-text-secondary cursor-pointer select-none">
        <input type="checkbox" checked={direto} onChange={trocar} className="w-4 h-4 accent-[#7CC4FF]" />
        Abrir direto na Sede quando eu entrar
      </label>
      <Link href="/dashboard/sede" className="shrink-0 rounded-xl bg-[#7CC4FF] hover:bg-[#9ad3ff] text-[#0d1b2a] font-bold text-[13px] px-4 py-2 transition-colors">Entrar na Sede</Link>
    </div>
  );
}
