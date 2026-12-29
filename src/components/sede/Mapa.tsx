'use client';
/** O mapa pequeno (canto da tela) e o mapa inteiro, que leva pra qualquer sala. */
import React, { useEffect, useRef } from 'react';
import { CAMPINHO, CASAS, CASINHA_NEGA, ESCRITORIO, KITNET, MUNDO, MURO_Z, PORTAO, PORTA_DA_NOX, PREDIO, RUA_DA_FRENTE, SALAS, TERRENO, type AlvoId, type PontoId, type SalaId } from '@/lib/sede/salas';
import type { Colega, Mundo } from '@/lib/sede/mundo';
import { fichaDe, type Solto } from '@/lib/sede/rua';
import { fracaoVendida, lugarDosPredios, type Regiao } from '@/lib/sede/regiao';
import { MENU } from './MenuAlumma';

const X0 = MUNDO.x0 - 1; const Z0 = MUNDO.z0 - 1; const W = MUNDO.x1 - X0 + 5; const H = MUNDO.z1 - Z0 + 1;

/**
 * O GPS do canto: redondo, com a pessoa sempre no meio (norte pra cima, como a câmera). Mostra as salas, a praça,
 * os clientes que esperam (na cor do que precisam), os colegas e o alvo de agora piscando. Tocou, abre o mapa inteiro.
 * Desenha 8 vezes por segundo, num canvas pequeno: não pesa.
 */
export function MiniMapa({ mundo, aoAbrir }: { mundo: React.RefObject<Mundo | null>; aoAbrir: () => void }) {
  const tela = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = tela.current; if (!c) return; const g = c.getContext('2d')!; let lado = 0; let r = 1; let t0 = 0;
    const desenha = () => {
      const m = mundo.current; if (!m || document.hidden) return; const quer = Math.round(c.clientWidth || 150); if (quer !== lado) { lado = quer; r = Math.min(2, window.devicePixelRatio || 1); c.width = lado * r; c.height = lado * r; }
      const p = m.posicao(); const RAIO = 24; const k = lado / 2 / RAIO; const X = (x: number) => lado / 2 + (x - p.x) * k; const Z = (z: number) => lado / 2 + (z - p.z) * k; t0 += 0.125;
      g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, lado, lado); g.save(); g.beginPath(); g.arc(lado / 2, lado / 2, lado / 2 - 1, 0, 7); g.clip();
      g.fillStyle = '#8fd66b'; g.fillRect(0, 0, lado, lado);
      g.fillStyle = '#f2e6d4'; for (const [a, b, w, h] of [[-36.6, -10.2, 73, 5.2], [-36.6, 6.1, 73.4, 6.4], [-36, 22.6, 72.4, 5.4], [-23.6, -9, 46, 21.4], [-36, 39.6, 72.4, 5.8], [-36, 54, 70, 1.8]]) g.fillRect(X(a), Z(b), w * k, h * k);
      g.fillStyle = '#ffe3ae'; g.fillRect(X(38), Z(-30), 11 * k, 120 * k); g.fillStyle = '#4fc3ee'; g.fillRect(X(47.5), Z(-30), 40 * k, 120 * k);
      g.fillStyle = '#63cf6d'; g.fillRect(X(CAMPINHO.x - CAMPINHO.w / 2), Z(CAMPINHO.z - CAMPINHO.d / 2), CAMPINHO.w * k, CAMPINHO.d * k);
      g.fillStyle = '#6b6e74'; g.fillRect(X(RUA_DA_FRENTE.x0), Z(RUA_DA_FRENTE.z0), (RUA_DA_FRENTE.x1 - RUA_DA_FRENTE.x0) * k, (RUA_DA_FRENTE.z1 - RUA_DA_FRENTE.z0) * k);
      g.fillStyle = '#9fd47a'; g.fillRect(X(TERRENO.x0), Z(TERRENO.z0), (TERRENO.x1 - TERRENO.x0) * k, (TERRENO.z1 - TERRENO.z0) * k); g.fillStyle = '#8b8f94'; g.fillRect(X(TERRENO.x0), Z(MURO_Z - 0.3), (TERRENO.x1 - TERRENO.x0) * k, 0.6 * k);
      g.fillStyle = '#f3f2ef'; for (const [x, z] of CASAS) g.fillRect(X(x - 4.3), Z(z - 4.5), 8.6 * k, 9 * k); g.fillRect(X(KITNET.x - KITNET.w / 2), Z(KITNET.z - KITNET.d / 2), KITNET.w * k, KITNET.d * k);
      g.fillStyle = '#2b2f36'; g.fillRect(X(ESCRITORIO.x - ESCRITORIO.w / 2), Z(ESCRITORIO.z - ESCRITORIO.d / 2), ESCRITORIO.w * k, ESCRITORIO.d * k); g.fillStyle = '#ff1e56'; g.fillRect(X(ESCRITORIO.x - ESCRITORIO.w / 2), Z(ESCRITORIO.z + ESCRITORIO.d / 2 - 1), ESCRITORIO.w * k, k);
      for (const q of SALAS) { g.fillStyle = q.cor; g.globalAlpha = 0.9; g.beginPath(); g.roundRect(X(q.x - q.w / 2), Z(q.z - q.d / 2), q.w * k, q.d * k, 3); g.fill(); g.globalAlpha = 1; }
      // o alvo de agora pisca; os clientes esperando têm a cor do que precisam; colegas em branco
      const a = m.alvoNoMapa(); if (a) { const ax = Math.max(9, Math.min(lado - 9, X(a.x))); const az = Math.max(9, Math.min(lado - 9, Z(a.z))); g.strokeStyle = '#ffd04a'; g.lineWidth = 3; g.beginPath(); g.arc(ax, az, 6 + Math.sin(t0 * 6) * 2, 0, 7); g.stroke(); }
      for (const q of m.clientesNoMapa()) { g.fillStyle = q.cor; g.beginPath(); g.arc(X(q.x), Z(q.z), 3.6, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.4; g.stroke(); }
      for (const n of m.posicoes()) { g.fillStyle = '#fff'; g.beginPath(); g.arc(X(n.x), Z(n.z), 2.4, 0, 7); g.fill(); g.strokeStyle = '#2d2440'; g.lineWidth = 1; g.stroke(); }
      g.restore();
      // a seta da pessoa no meio
      g.save(); g.translate(lado / 2, lado / 2); g.rotate(-p.rumo + Math.PI); g.fillStyle = '#2d2440'; g.beginPath(); g.moveTo(0, -9); g.lineTo(7, 7); g.lineTo(0, 3.5); g.lineTo(-7, 7); g.closePath(); g.fill(); g.fillStyle = '#ffd04a'; g.beginPath(); g.moveTo(0, -5.5); g.lineTo(4.3, 4.6); g.lineTo(0, 1.8); g.lineTo(-4.3, 4.6); g.closePath(); g.fill(); g.restore();
    };
    const t = setInterval(desenha, 125); desenha(); return () => clearInterval(t);
  }, [mundo]);
  return <button className="sd-mini sd-gps" aria-label="Abrir o mapa" title="Mapa (M)" onClick={aoAbrir}><canvas ref={tela} /><b aria-hidden="true">N</b></button>;
}

interface PropsMapa { mundo: React.RefObject<Mundo | null>; pode: SalaId[]; colegas: Colega[]; clientes: Solto[]; regiao: Regiao; objetivo: AlvoId | null; aoIr: (id: PontoId) => void; aoCliente: (id: string) => void; aoPasseio: () => void; aoFechar: () => void; /** vai num pulo pra um ponto (a porta da Nox) */ aoPonto?: (x: number, z: number) => void }
/** O mar do mapa é encolhido: os prédios ficam na ordem e na distância relativa de verdade, sem esmagar a cidade */
const MAR = 26; const noMar = (x: number) => 55.5 + (Math.min(92, x) - 64) * 0.56;
export function MapaInteiro({ mundo, pode, colegas, clientes, regiao, objetivo, aoIr, aoCliente, aoPasseio, aoFechar, aoPonto }: PropsMapa) {
  const p = mundo.current?.posicao() || { x: 0, z: 0 }; const livres = SALAS.filter((s) => pode.includes(s.id)); const onde = lugarDosPredios(regiao); const L = W + MAR - 5; const Zt = Z0 - 11;
  const linhas = (nome: string) => { const q = nome.split(' '); if (nome.length < 11 || q.length === 1) return [nome]; const m = Math.ceil(q.length / 2); return [q.slice(0, m).join(' '), q.slice(m).join(' ')]; };
  const tecla = (f: () => void) => (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); } };
  return (
    <div className="sd-mapa" onClick={(e) => { if (e.target === e.currentTarget) aoFechar(); }}>
      <section className="sd-papel" role="dialog" aria-modal="true" aria-label="Mapa da Sede">
        <header><h2>Mapa</h2><span>{regiao.cidade}{regiao.placas.length ? `, ${regiao.placas.join(' e ')}` : ''}</span><button className="sd-bt peq" onClick={aoPasseio}>Fazer o passeio</button><button className="sd-fecha" aria-label="Fechar o mapa" autoFocus onClick={aoFechar}>✕</button></header>
        <div className="dentro">
          <svg className="planta" viewBox={`${X0} ${Zt} ${L} ${H + 11}`} role="group" aria-label="Planta com as salas">
            <rect x={X0} y={Zt} width={L} height={H + 11} fill="#a5c07c" /><g fill="#ece2d2"><rect x="-36" y="-10" width="72" height="4" rx="1.5" /><rect x="-36" y="6.2" width="72" height="6.2" rx="1.5" /><rect x="-36" y="22.6" width="72" height="5" rx="1.5" /><rect x="-36" y="40" width="72" height="5" rx="1.5" /><rect x="-23.6" y="-10" width="46" height="23" rx="1" /><rect x="4.4" y="26" width="6.6" height="16" /><rect x="-11.6" y="26" width="2.8" height="16" /></g>
            <path d={`M38 ${Zt}V${MUNDO.z1 + 1}H90V${Zt}z`} fill="#e9d5ab" /><path d={`M48 ${Zt}V${MUNDO.z1 + 1}H90V${Zt}z`} fill="#5d9fb3" /><rect x={CAMPINHO.x - CAMPINHO.w / 2} y={CAMPINHO.z - CAMPINHO.d / 2} width={CAMPINHO.w} height={CAMPINHO.d} rx=".6" fill="#7aa764" stroke="#fff" strokeWidth=".35" /><circle cx={CAMPINHO.x} cy={CAMPINHO.z} r="1.7" fill="none" stroke="#fff" strokeWidth=".35" />
            {regiao.predios.slice(0, onde.length).map((q, i) => { const [x0, z] = onde[i]; const x = noMar(x0); const k = fracaoVendida(q); return (
              <g key={q.nome}><path d={`M47.4 ${z + 1}H${x - 2.2}`} stroke="#fff" strokeOpacity=".55" strokeWidth=".7" strokeDasharray="1 .9" /><path d={`M47.4 ${z + 1}H${47.4 + (x - 49.6) * k}`} stroke="#7d5a3c" strokeWidth="1.5" />
                <ellipse cx={x} cy={z + 1.8} rx="3.7" ry="1.9" fill="#e9d5ab" /><rect x={x - 1.8} y={z - 4.4} width="3.6" height="6" rx=".3" fill="#efe6d8" stroke="#4a4038" strokeWidth=".25" />{[0, 1, 2, 3].map((n) => <rect key={n} x={x - 1.3} y={z - 3.8 + n * 1.3} width="2.6" height=".7" fill="#7b97a6" />)}
                <text x={x} y={z + 5.6} textAnchor="middle" fontFamily="Rajdhani, Arial Narrow, sans-serif" fontWeight="700" fontSize="2.3" fill="#fff">{q.nome}</text>{q.progresso === undefined && <text x={x} y={z + 7.8} textAnchor="middle" fontFamily="Inter, sans-serif" fontWeight="600" fontSize="1.6" fill="#fff">{q.vendidas} de {q.total}</text>}</g>); })}
            {/* o terreno da Nox: a imobiliária (toca e vai pra porta), o gramadão da Nega, o muro com o portão, as casas e a kitnet */}
            <rect x={RUA_DA_FRENTE.x0} y={RUA_DA_FRENTE.z0} width={RUA_DA_FRENTE.x1 - RUA_DA_FRENTE.x0} height={RUA_DA_FRENTE.z1 - RUA_DA_FRENTE.z0} fill="#6b6e74" />
            <rect x={TERRENO.x0} y={TERRENO.z0} width={TERRENO.x1 - TERRENO.x0} height={TERRENO.z1 - TERRENO.z0} fill="#8cc06a" stroke="#8b8f94" strokeWidth=".6" />
            <rect x={TERRENO.x0} y={MURO_Z - 0.3} width={PORTAO.x - PORTAO.w / 2 - TERRENO.x0} height=".6" fill="#8b8f94" /><rect x={PORTAO.x + PORTAO.w / 2} y={MURO_Z - 0.3} width={TERRENO.x1 - PORTAO.x - PORTAO.w / 2} height=".6" fill="#8b8f94" />
            {CASAS.map(([x, z]) => <rect key={x} x={x - 4.3} y={z - 4.5} width="8.6" height="9" rx=".4" fill="#f3f2ef" stroke="#4a4038" strokeWidth=".25" />)}
            <rect x={KITNET.x - KITNET.w / 2} y={KITNET.z - KITNET.d / 2} width={KITNET.w} height={KITNET.d} rx=".3" fill="#f3f2ef" stroke="#4a4038" strokeWidth=".25" /><text x={KITNET.x} y={KITNET.z + 0.6} textAnchor="middle" fontFamily="Inter, sans-serif" fontWeight="700" fontSize="1.4" fill="#4a4038">kitnet</text>
            <text x={CASINHA_NEGA.x} y={CASINHA_NEGA.z + 0.5} textAnchor="middle" fontFamily="Inter, sans-serif" fontWeight="800" fontSize="1.6" fill="#211d20">🐾 Nega</text>
            <g role="button" tabIndex={0} aria-label="Ir pra porta da Nox" onClick={() => aoPonto?.(...PORTA_DA_NOX)} onKeyDown={tecla(() => aoPonto?.(...PORTA_DA_NOX))} style={{ cursor: 'pointer' }}>
              <rect className="sala" x={ESCRITORIO.x - ESCRITORIO.w / 2} y={ESCRITORIO.z - ESCRITORIO.d / 2} width={ESCRITORIO.w} height={ESCRITORIO.d} rx="1" fill="#2b2f36" stroke="#ff1e56" strokeWidth=".5" />
              <text x={ESCRITORIO.x} y={ESCRITORIO.z + 0.2} textAnchor="middle" fontFamily="Rajdhani, Arial Narrow, sans-serif" fontWeight="700" fontSize="3.2" fill="#fff">NOX</text><text x={ESCRITORIO.x} y={ESCRITORIO.z + 2.6} textAnchor="middle" fontFamily="Inter, sans-serif" fontWeight="600" fontSize="1.5" fill="#ff8aa6">a imobiliária</text>
            </g>
            <g transform={`translate(${PREDIO.x} ${PREDIO.z + 1})`}><rect x="-4.5" y="-4.5" width="9" height="6.5" rx=".5" fill="#a8644c" /><rect x="-3.9" y="-3.9" width="7.8" height="5.3" rx=".3" fill="#f1e8da" /></g>
            {SALAS.map((s) => { const pd = pode.includes(s.id); const l = linhas(s.curto || s.nome); const alvo = objetivo === s.id; const gente = colegas.filter((c) => c.sala === s.id && !c.fora).length; const fs = Math.min(2.15, (s.w * 1.75) / Math.max(...l.map((t) => t.length))); return (
              <g key={s.id} role={pd ? 'button' : undefined} tabIndex={pd ? 0 : undefined} aria-label={pd ? `Ir pra ${s.nome}` : undefined} opacity={pd ? 1 : 0.5} onClick={() => pd && aoIr(s.id)} onKeyDown={tecla(() => { if (pd) aoIr(s.id); })}>
                <rect className="sala" x={s.x - s.w / 2} y={s.z - s.d / 2} width={s.w} height={s.d} rx="1.1" fill={s.cor} stroke={alvo ? '#e0607e' : '#2b2a3d'} strokeWidth={alvo ? 0.8 : 0.3} />
                {l.map((t, i) => <text key={t} x={s.x} y={s.z + (i - (l.length - 1) / 2) * 2.1 + 0.75} textAnchor="middle" fontFamily="Rajdhani, Arial Narrow, sans-serif" fontWeight="700" fontSize={fs} fill="#23222f">{t}</text>)}
                {gente > 0 && <g transform={`translate(${s.x + s.w / 2 - 1.3} ${s.z - s.d / 2 + 1.3})`}><circle r="1.35" fill="#2b2a3d" /><text y=".62" textAnchor="middle" fontSize="1.7" fontWeight="700" fill="#fff" fontFamily="Inter, sans-serif">{gente}</text></g>}
              </g>); })}
            {clientes.map((c) => <g key={c.id} role="button" tabIndex={0} aria-label={`Ir até ${c.nome}, ${fichaDe(c.perfil).oque}`} transform={`translate(${c.x} ${c.z})`} onClick={() => aoCliente(c.id)} onKeyDown={tecla(() => aoCliente(c.id))}><path d="M0 1.6L-1 .2A1.7 1.7 0 1 1 1 .2z" fill={fichaDe(c.perfil).cor} stroke="#fff" strokeWidth=".4" /></g>)}
            <g transform={`translate(${p.x} ${p.z})`}><circle r="1.7" fill="#2b2a3d" /><circle r="1.15" fill="#f5c451" /></g>
          </svg>
          <div className="menu-mapa"><p className="leve">O mesmo menu do Alumma: toca e tu já tá lá, com a tela aberta.</p>
            {MENU.map((g, gi) => { const itens = g.itens.filter((it) => it.id === 'balcao' || livres.some((s) => s.id === it.id)); return itens.length ? <div key={g.titulo ?? gi}>{g.titulo && <h4>{g.titulo}</h4>}<ul className="lugares">{itens.map((it) => <li key={it.id}><button onClick={() => aoIr(it.id)} style={{ ['--c' as string]: it.cor }}><it.Icone className="ic" aria-hidden="true" /><span>{it.rotulo}</span></button></li>)}</ul></div> : null; })}</div>
        </div>
      </section>
    </div>
  );
}
