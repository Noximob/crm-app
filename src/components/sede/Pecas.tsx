'use client';
/** Peças pequenas da Sede: rosto, barra, ícones, alavanca, escolha de aparência. */
import React, { useRef, useState } from 'react';
import { CABELOS, CAMISAS, CORTES, EXTRAS, PELES, VISUAL_JANETE, type Visual } from '@/lib/sede/salas';

export const Ic = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
export const IC = {
  som: 'M11 5 6 9H3v6h3l5 4zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13',
  mudo: 'M11 5 6 9H3v6h3l5 4zM16 9l5 6M21 9l-5 6',
  dia: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19',
  tarde: 'M3 18h18M6 18a6 6 0 0 1 12 0M12 5v3M4.5 10.5l1.8 1.3M19.5 10.5l-1.8 1.3M8 21.5h8',
  noite: 'M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z',
  carteira: 'M4 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 7a2 2 0 0 1 2-2h10v2M15.5 13.5h.01M4 11',
  celular: 'M8 3h8a1.6 1.6 0 0 1 1.6 1.6v14.8A1.6 1.6 0 0 1 16 21H8a1.6 1.6 0 0 1-1.6-1.6V4.6A1.6 1.6 0 0 1 8 3zM11 18h2',
  mapa: 'M9 4 3 6.5v13L9 17l6 2.5 6-2.5V4l-6 2.5zM9 4v13M15 6.5v13',
  oi: 'M8 13V6a1.5 1.5 0 0 1 3 0v5M11 11V4.5a1.5 1.5 0 0 1 3 0V11M14 11V6a1.5 1.5 0 0 1 3 0v8a7 7 0 0 1-7 7 7 7 0 0 1-6-3.5l-2-3.6a1.5 1.5 0 0 1 2.5-1.6L8 15',
  pula: 'M12 19V6M6 11l6-6 6 6',
  camera: 'M3 7.5h11a1.5 1.5 0 0 1 1.5 1.5v7A1.5 1.5 0 0 1 14 17.5H4.5A1.5 1.5 0 0 1 3 16zM15.5 11l5.5-3v9l-5.5-3',
  danca: 'M9 18V6l10-2v12M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM19 16a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z',
  sair: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
};

/** Rostinho em SVG com a mesma aparência do boneco */
export function Rosto({ v, t = 42 }: { v: Visual; t?: number }) {
  const c = v.cabelo; const cap = v.extra === 'capacete';
  return (
    <svg width={t} height={t} viewBox="0 0 44 44" aria-hidden="true">
      <rect width="44" height="44" rx="13" fill={v.camisa} opacity=".32" /><path d="M9 44c0-8 6-11 13-11s13 3 13 11z" fill={v.camisa} />
      {!cap && v.corte === 1 && <rect x="8.5" y="12" width="27" height="24" rx="11" fill={c} />}
      {!cap && v.corte === 2 && <circle cx="22" cy="6.5" r="5" fill={c} />}
      <rect x="17.5" y="30" width="9" height="8" rx="3" fill={v.pele} /><circle cx="9.6" cy="23" r="2.6" fill={v.pele} /><circle cx="34.4" cy="23" r="2.6" fill={v.pele} /><ellipse cx="22" cy="22" rx="12.4" ry="12" fill={v.pele} />
      {v.extra === 'barba' && <path d="M9.8 23c.6 8 6 12.4 12.2 12.4S33.6 31 34.2 23c-2 3.4-5 4.6-12.2 4.6S11.8 26.4 9.8 23z" fill={v.corte === 5 ? '#4a3a33' : c} />}
      <circle cx="17" cy="22.5" r="1.9" fill="#231a2c" /><circle cx="27" cy="22.5" r="1.9" fill="#231a2c" />
      <path d="M18.6 27.4q3.4 3 6.8 0" stroke="#7a2f3d" strokeWidth="1.7" fill="none" strokeLinecap="round" />
      {!cap && v.corte !== 5 && (v.corte === 4 ? <g fill={c}>{[10, 15.5, 22, 28.5, 34].map((x, i) => <circle key={x} cx={x} cy={[16, 11.5, 9.8, 11.5, 16][i]} r="4.8" />)}</g> : <path d={v.corte === 3 ? 'M9.9 20c0-8.5 5.4-12 12.1-12s12.1 3.5 12.1 12c-2-4.5-4-6-12.1-6S11.9 15.5 9.9 20z' : 'M9.6 21c-.8-9.5 5-13.5 12.4-13.5S35.2 11.5 34.4 21c-1.5-3-3-4.5-5.2-6.5-3.8 2.6-11 2.8-14.6 0C12.6 16.5 11 18 9.6 21z'} fill={c} />)}
      {cap && <><path d="M9 18.5C9 10.5 14.5 6.5 22 6.5s13 4 13 12z" fill="#ffcc2b" /><rect x="6.6" y="17.2" width="30.8" height="3.2" rx="1.6" fill="#f0a800" /></>}
      {v.extra === 'bone' && <><path d="M9.6 17.5C9.6 10 15 7 22 7s12.4 3 12.4 10.5z" fill="#ff3f5f" /><path d="M9.6 16.8h22c5 0 7 1.4 7 3.2H9.6z" fill="#d1264a" /></>}
      {v.extra === 'palha' && <><ellipse cx="22" cy="14" rx="19" ry="3.6" fill="#e3bd72" /><path d="M11 13.5C11 7 16 5 22 5s11 2 11 8.5z" fill="#efcf8c" /><rect x="11" y="10.5" width="22" height="2.6" fill="#c9674f" /></>}
      {v.extra === 'cartola' && <><rect x="13" y="1.5" width="18" height="12" rx="1.5" fill="#2d2440" /><rect x="13" y="9.5" width="18" height="2.6" fill="#c9674f" /><rect x="8.5" y="12.6" width="27" height="2.6" rx="1.3" fill="#2d2440" /></>}
      {v.extra === 'coroa' && <path d="M11.5 13.5l-1-8 5.5 3.6L22 3.5l6 5.6 5.5-3.6-1 8z" fill="#ffd04a" stroke="#c98a00" strokeWidth="1" />}
      {v.extra === 'antena' && <g stroke="#2a2338" strokeWidth="1.5"><path d="M16 10 12 3M28 10l4-7" /><circle cx="12" cy="3" r="2.4" fill="#ff4d8d" stroke="none" /><circle cx="32" cy="3" r="2.4" fill="#ff4d8d" stroke="none" /></g>}
      {v.extra === 'oculos' && <g fill="none" stroke="#2a2338" strokeWidth="1.5"><circle cx="17" cy="22.5" r="4.1" /><circle cx="27" cy="22.5" r="4.1" /></g>}
    </svg>
  );
}
export const RostoJanete = ({ t = 42 }: { t?: number }) => <Rosto v={VISUAL_JANETE} t={t} />;

export function Barra({ v, max, cor }: { v: number; max: number; cor?: string }) {
  return <div className="sd-barra"><i style={{ width: `${max ? Math.max(0, Math.min(100, (v / max) * 100)) : 0}%`, ['--b' as string]: cor }} /></div>;
}

/** Alavanca do celular */
export function Alavanca({ aoMover }: { aoMover: (x: number, y: number) => void }) {
  const [p, setP] = useState<[number, number]>([0, 0]); const dedo = useRef<number | null>(null);
  const move = (e: React.PointerEvent) => {
    if (dedo.current !== e.pointerId) return; const r = e.currentTarget.getBoundingClientRect();
    let x = (e.clientX - r.left - r.width / 2) / (r.width / 2); let y = (e.clientY - r.top - r.height / 2) / (r.height / 2); const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } setP([x, y]); aoMover(x, y);
  };
  const solta = () => { dedo.current = null; setP([0, 0]); aoMover(0, 0); };
  return <div className="sd-alav" aria-hidden="true" onPointerDown={(e) => { dedo.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); move(e); }} onPointerMove={move} onPointerUp={solta} onPointerCancel={solta}><i style={{ transform: `translate(${p[0] * 36}px,${p[1] * 36}px)` }} /></div>;
}

/** Montar o próprio boneco */
export function Aparencia({ v, aoMudar }: { v: Visual; aoMudar: (v: Visual) => void }) {
  const bolas = (nome: string, lista: string[], atual: string, chave: 'pele' | 'cabelo' | 'camisa') => (
    <div className="sd-campo"><span>{nome}</span><div className="sd-cores">{lista.map((c, i) => <button key={c} type="button" aria-label={`${nome} ${i + 1}`} aria-pressed={atual === c} style={{ background: c }} onClick={() => aoMudar({ ...v, [chave]: c })} />)}</div></div>
  );
  const prox = <T,>(l: T[], a: T) => l[(l.indexOf(a) + 1) % l.length];
  return (<>
    {bolas('Camisa', CAMISAS, v.camisa, 'camisa')}{bolas('Pele', PELES, v.pele, 'pele')}{bolas('Cabelo', CABELOS, v.cabelo, 'cabelo')}
    <div className="sd-chips">
      <button type="button" onClick={() => { const corte = (v.corte + 1) % CORTES.length; aoMudar({ ...v, corte, extra: v.extra === 'capacete' || v.extra === 'bone' ? 'nenhum' : v.extra }); }}>Corte: {CORTES[v.corte]}</button>
      <button type="button" onClick={() => aoMudar({ ...v, extra: prox(EXTRAS.map((e) => e.id), v.extra) })}>Acessório: {EXTRAS.find((e) => e.id === v.extra)?.nome || 'Nada'}</button>
    </div>
  </>);
}
