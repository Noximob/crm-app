'use client';
/** O mapa pequeno (canto da tela) e o mapa inteiro, que leva pra qualquer sala. */
import React, { useEffect, useRef } from 'react';
import { BALCAO, CAMPINHO, CASAS, CASINHA_NEGA, ESCRITORIO, KITNET, MUNDO, MURO_Z, PORTAO, PORTA_DA_NOX, PREDIO, RUA_DA_FRENTE, SALAS, TERRENO, type AlvoId, type PontoId, type SalaId } from '@/lib/sede/salas';
import type { Colega, Mundo } from '@/lib/sede/mundo';
import { fichaDe, type Solto } from '@/lib/sede/rua';
import { fracaoVendida, lugarDosPredios, type Regiao } from '@/lib/sede/regiao';
import { MENU, type SeloMenu } from './MenuAlumma';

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
      g.fillStyle = '#0f1016'; g.fillRect(0, 0, lado, lado);
      g.fillStyle = '#1c1e28'; for (const [a, b, w, h] of [[-36.6, -10.2, 73, 5.2], [-36.6, 6.1, 73.4, 6.4], [-36, 22.6, 72.4, 5.4], [-23.6, -9, 46, 21.4], [-36, 39.6, 72.4, 5.8], [-36, 54, 70, 1.8]]) g.fillRect(X(a), Z(b), w * k, h * k);
      g.fillStyle = '#211e1b'; g.fillRect(X(38), Z(-30), 11 * k, 120 * k); g.fillStyle = '#0b3646'; g.fillRect(X(47.5), Z(-30), 40 * k, 120 * k);
      g.fillStyle = '#16171e'; g.fillRect(X(RUA_DA_FRENTE.x0), Z(RUA_DA_FRENTE.z0), (RUA_DA_FRENTE.x1 - RUA_DA_FRENTE.x0) * k, (RUA_DA_FRENTE.z1 - RUA_DA_FRENTE.z0) * k);
      g.fillStyle = '#121c16'; g.fillRect(X(TERRENO.x0), Z(TERRENO.z0), (TERRENO.x1 - TERRENO.x0) * k, (TERRENO.z1 - TERRENO.z0) * k); g.fillStyle = '#2a2d36'; g.fillRect(X(TERRENO.x0), Z(MURO_Z - 0.3), (TERRENO.x1 - TERRENO.x0) * k, 0.6 * k);
      g.fillStyle = '#20222b'; for (const [x, z] of CASAS) g.fillRect(X(x - 4.3), Z(z - 4.5), 8.6 * k, 9 * k); g.fillRect(X(KITNET.x - KITNET.w / 2), Z(KITNET.z - KITNET.d / 2), KITNET.w * k, KITNET.d * k);
      g.fillStyle = '#14161d'; g.fillRect(X(ESCRITORIO.x - ESCRITORIO.w / 2), Z(ESCRITORIO.z - ESCRITORIO.d / 2), ESCRITORIO.w * k, ESCRITORIO.d * k); g.fillStyle = '#ff1e56'; g.fillRect(X(ESCRITORIO.x - ESCRITORIO.w / 2), Z(ESCRITORIO.z + ESCRITORIO.d / 2 - 1), ESCRITORIO.w * k, k);
      for (const q of SALAS) { g.beginPath(); g.roundRect(X(q.x - q.w / 2), Z(q.z - q.d / 2), q.w * k, q.d * k, 3); g.fillStyle = '#191b24'; g.fill(); g.strokeStyle = q.cor; g.lineWidth = 1.6; g.stroke(); g.fillStyle = q.cor; g.globalAlpha = 0.28; g.fill(); g.globalAlpha = 1; }
      g.strokeStyle = '#ff3364'; g.lineWidth = 1.4; g.beginPath(); g.arc(X(0), Z(9.3), 2.3 * k, 0, 7); g.stroke();
      // o alvo de agora pisca; os clientes esperando têm a cor do que precisam; colegas em branco
      const a = m.alvoNoMapa(); if (a) { const ax = Math.max(9, Math.min(lado - 9, X(a.x))); const az = Math.max(9, Math.min(lado - 9, Z(a.z))); g.strokeStyle = '#ff3364'; g.lineWidth = 3; g.beginPath(); g.arc(ax, az, 6 + Math.sin(t0 * 6) * 2, 0, 7); g.stroke(); }
      for (const q of m.clientesNoMapa()) { g.fillStyle = q.cor; g.beginPath(); g.arc(X(q.x), Z(q.z), 3.6, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.4; g.stroke(); }
      for (const n of m.posicoes()) { g.fillStyle = '#f4f5f7'; g.beginPath(); g.arc(X(n.x), Z(n.z), 2.4, 0, 7); g.fill(); g.strokeStyle = '#0f1016'; g.lineWidth = 1; g.stroke(); }
      g.restore();
      // a seta da pessoa no meio
      g.save(); g.translate(lado / 2, lado / 2); g.rotate(-p.rumo + Math.PI); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(0, -9); g.lineTo(7, 7); g.lineTo(0, 3.5); g.lineTo(-7, 7); g.closePath(); g.fill(); g.fillStyle = '#ff1e56'; g.beginPath(); g.moveTo(0, -5.5); g.lineTo(4.3, 4.6); g.lineTo(0, 1.8); g.lineTo(-4.3, 4.6); g.closePath(); g.fill(); g.restore();
    };
    const t = setInterval(desenha, 125); desenha(); return () => clearInterval(t);
  }, [mundo]);
  return <button className="sd-mini sd-gps" aria-label="Abrir o mapa" title="Mapa (M)" onClick={aoAbrir}><canvas ref={tela} /><b aria-hidden="true">N</b></button>;
}

interface PropsMapa { mundo: React.RefObject<Mundo | null>; pode: SalaId[]; colegas: Colega[]; clientes: Solto[]; regiao: Regiao; objetivo: AlvoId | null; aoIr: (id: PontoId) => void; aoCliente: (id: string) => void; aoPasseio: () => void; aoFechar: () => void; /** vai num pulo pra um ponto (a porta da Nox) */ aoPonto?: (x: number, z: number) => void; /** os números do CRM em cima de cada lugar (os mesmos do menu) */ selos?: Partial<Record<PontoId, SeloMenu>> }
/** O mar do mapa é encolhido: os prédios ficam na ordem e na distância relativa de verdade, sem esmagar a cidade */
const MAR = 26; const noMar = (x: number) => 55.5 + (Math.min(92, x) - 64) * 0.56;
const ITEM = new Map(MENU.flatMap((g) => g.itens).map((it) => [it.id, it]));
/**
 * O mapa inteiro, no jeito do Alumma: a planta escura com a grade do CRM, cada lugar com o ícone, a cor e o nome
 * do item no menu, os números do CRM em cima (atraso em vermelho), quem espera no atendimento, a turma e tu.
 * Toca num lugar e tu já tá lá, com a tela aberta. Embaixo, o mesmo menu, em blocos.
 */
export function MapaInteiro({ mundo, pode, colegas, clientes, regiao, objetivo, aoIr, aoCliente, aoPasseio, aoFechar, aoPonto, selos = {} }: PropsMapa) {
  const p = mundo.current?.posicao() || { x: 0, z: 0, rumo: 0 }; const livres = SALAS.filter((q) => pode.includes(q.id)); const onde = lugarDosPredios(regiao); const L = W + MAR - 5; const Zt = Z0 - 11;
  const tecla = (fn: () => void) => (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } };
  const [sobre, setSobre] = React.useState<string | null>(null);
  const selo = (id: PontoId, x: number, y: number) => { const q = selos[id]; if (!q) return null; return <g transform={`translate(${x} ${y})`} pointerEvents="none"><circle r="1.55" fill={q.alerta ? '#ff1e56' : '#2f313b'} stroke="#0d0e14" strokeWidth=".4" /><text y=".62" textAnchor="middle" fontSize="1.6" fontWeight="800" fill="#fff" fontFamily="Inter, sans-serif">{q.n}</text></g>; };
  const fila = clientes.length; const turma = colegas.filter((c) => !c.fora);
  return (
    <div className="sd-mapa" onClick={(e) => { if (e.target === e.currentTarget) aoFechar(); }}>
      <section className="sd-papel sd-mapa2" role="dialog" aria-modal="true" aria-label="Mapa da Sede">
        <header><div className="tit"><h2>Mapa da Sede</h2><span>{regiao.cidade}{regiao.placas.length ? ` · ${regiao.placas.join(' · ')}` : ''}</span></div><button className="sd-bt sec peq" onClick={aoPasseio}>Fazer o passeio</button><button className="sd-fecha" aria-label="Fechar o mapa" autoFocus onClick={aoFechar}>✕</button></header>
        <div className="dentro">
          <div className="planta-caixa" style={{ aspectRatio: `${L} / ${H + 11}` }}>
            <svg className="planta" viewBox={`${X0} ${Zt} ${L} ${H + 11}`} role="group" aria-label="Planta da cidade com os lugares do Alumma">
              <defs>
                <pattern id="sdGrade" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M4 0H0V4" fill="none" stroke="rgba(255,255,255,.05)" strokeWidth=".14" /></pattern>
                <linearGradient id="sdMar" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor="#0b2a35" /><stop offset="1" stopColor="#0a3d50" /></linearGradient>
                <radialGradient id="sdBrilho" cx=".3" cy="0" r="1"><stop offset="0" stopColor="rgba(255,30,86,.14)" /><stop offset=".6" stopColor="rgba(255,30,86,0)" /></radialGradient>
                <filter id="sdNeon" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation=".55" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
              </defs>
              <rect x={X0} y={Zt} width={L} height={H + 11} fill="#0d0e14" /><rect x={X0} y={Zt} width={L} height={H + 11} fill="url(#sdGrade)" /><rect x={X0} y={Zt} width={L} height={H + 11} fill="url(#sdBrilho)" />
              {/* as ruas e a praça */}
              <g fill="#181a23"><rect x="-36" y="-10" width="72" height="4" rx="1.5" /><rect x="-36" y="6.2" width="72" height="6.2" rx="1.5" /><rect x="-36" y="22.6" width="72" height="5" rx="1.5" /><rect x="-36" y="40" width="72" height="5" rx="1.5" /><rect x="-23.6" y="-10" width="46" height="23" rx="1" /><rect x="4.4" y="26" width="6.6" height="16" /><rect x="-11.6" y="26" width="2.8" height="16" /></g>
              <rect x={RUA_DA_FRENTE.x0} y={RUA_DA_FRENTE.z0} width={RUA_DA_FRENTE.x1 - RUA_DA_FRENTE.x0} height={RUA_DA_FRENTE.z1 - RUA_DA_FRENTE.z0} fill="#14151c" />
              {/* o centro da praça: o N da Nox */}
              <circle cx="0" cy="9.3" r="2.3" fill="none" stroke="#ff3364" strokeWidth=".35" filter="url(#sdNeon)" /><text x="0" y="10.2" textAnchor="middle" fontFamily="Rajdhani, Arial Narrow, sans-serif" fontWeight="700" fontSize="2.6" fill="#ff3364">N</text>
              {/* a praia, o mar e os prédios da casa, com a ponte que cresce a cada venda */}
              <path d={`M38 ${Zt}V${MUNDO.z1 + 1}H90V${Zt}z`} fill="#1d1b19" /><path d={`M48 ${Zt}V${MUNDO.z1 + 1}H90V${Zt}z`} fill="url(#sdMar)" />
              {regiao.predios.slice(0, onde.length).map((q, k) => { const [x0, z] = onde[k]; const x = noMar(x0); const fr = fracaoVendida(q); return (
                <g key={q.nome}><path d={`M47.4 ${z + 1}H${x - 2.2}`} stroke="rgba(255,255,255,.25)" strokeWidth=".5" strokeDasharray="1 .9" /><path d={`M47.4 ${z + 1}H${47.4 + (x - 49.6) * fr}`} stroke="#e8c547" strokeWidth="1.1" />
                  <rect x={x - 1.8} y={z - 4.4} width="3.6" height="6" rx=".4" fill="#14161d" stroke="#e8cf8a" strokeWidth=".3" />{[0, 1, 2, 3].map((n) => <rect key={n} x={x - 1.25} y={z - 3.8 + n * 1.3} width="2.5" height=".55" fill="#e8cf8a" opacity=".55" />)}
                  <text x={x} y={z + 4.6} textAnchor="middle" fontFamily="Rajdhani, Arial Narrow, sans-serif" fontWeight="700" fontSize="2.1" fill="#f4f5f7" letterSpacing=".08">{q.nome.toUpperCase()}</text>{q.progresso === undefined && <text x={x} y={z + 6.7} textAnchor="middle" fontFamily="Inter, sans-serif" fontWeight="600" fontSize="1.5" fill="#9ca3b0">{q.vendidas} de {q.total}</text>}</g>); })}
              {/* o terreno da Nox: a imobiliária (toca e vai pra porta), o gramado da Nega, o muro com o portão, as casas e a kitnet */}
              <rect x={TERRENO.x0} y={TERRENO.z0} width={TERRENO.x1 - TERRENO.x0} height={TERRENO.z1 - TERRENO.z0} rx="1" fill="#101a14" stroke="rgba(255,255,255,.08)" strokeWidth=".3" />
              <rect x={TERRENO.x0} y={MURO_Z - 0.25} width={PORTAO.x - PORTAO.w / 2 - TERRENO.x0} height=".5" fill="#2a2d36" /><rect x={PORTAO.x + PORTAO.w / 2} y={MURO_Z - 0.25} width={TERRENO.x1 - PORTAO.x - PORTAO.w / 2} height=".5" fill="#2a2d36" />
              {CASAS.map(([x, z]) => <rect key={x} x={x - 4.3} y={z - 4.5} width="8.6" height="9" rx=".5" fill="#15161d" stroke="rgba(255,255,255,.12)" strokeWidth=".25" />)}
              <rect x={KITNET.x - KITNET.w / 2} y={KITNET.z - KITNET.d / 2} width={KITNET.w} height={KITNET.d} rx=".4" fill="#15161d" stroke="rgba(255,255,255,.12)" strokeWidth=".25" /><text x={KITNET.x} y={KITNET.z + 0.6} textAnchor="middle" fontFamily="Inter, sans-serif" fontWeight="700" fontSize="1.4" fill="#9ca3b0">kitnet</text>
              <text x={CASINHA_NEGA.x} y={CASINHA_NEGA.z + 0.5} textAnchor="middle" fontFamily="Inter, sans-serif" fontWeight="800" fontSize="1.6" fill="#f2c14e">🐾 Nega</text>
              <g role="button" tabIndex={0} aria-label="Ir pra porta da Nox" className="lugar" onClick={() => aoPonto?.(...PORTA_DA_NOX)} onKeyDown={tecla(() => aoPonto?.(...PORTA_DA_NOX))}>
                <rect x={ESCRITORIO.x - ESCRITORIO.w / 2} y={ESCRITORIO.z - ESCRITORIO.d / 2} width={ESCRITORIO.w} height={ESCRITORIO.d} rx="1" fill="#14161d" stroke="#ff1e56" strokeWidth=".45" filter="url(#sdNeon)" />
                <text x={ESCRITORIO.x} y={ESCRITORIO.z + 0.4} textAnchor="middle" fontFamily="Rajdhani, Arial Narrow, sans-serif" fontWeight="700" fontSize="3.4" fill="#fff" letterSpacing=".3">NOX</text><text x={ESCRITORIO.x} y={ESCRITORIO.z + 2.8} textAnchor="middle" fontFamily="Inter, sans-serif" fontWeight="600" fontSize="1.45" fill="#ff8aa6">a imobiliária</text>
              </g>
              <g transform={`translate(${PREDIO.x} ${PREDIO.z + 1})`}><rect x="-4.5" y="-4.5" width="9" height="6.5" rx=".6" fill="#14161d" stroke="#e8c547" strokeWidth=".3" /><text y="-.3" textAnchor="middle" fontFamily="Rajdhani, Arial Narrow, sans-serif" fontWeight="700" fontSize="1.6" fill="#e8c547">PRÉDIO</text></g>
              {/* os lugares: o mesmo ícone, a mesma cor e o mesmo nome do menu do Alumma */}
              {SALAS.map((q) => { const pd = pode.includes(q.id); const it = ITEM.get(q.id); const cor = it?.cor || q.cor; const nome = (it?.rotulo.length || 99) <= 12 ? it!.rotulo : q.curto || q.nome; const alvo = objetivo === q.id; const aqui = sobre === q.id; const lado = Math.min(3.1, q.w * 0.34, q.d * 0.42); const fs = Math.min(1.95, (q.w * 1.55) / Math.max(5, nome.length)); const gente = turma.filter((c) => c.sala === q.id).length; return (
                <g key={q.id} className="lugar" role={pd ? 'button' : undefined} tabIndex={pd ? 0 : undefined} aria-label={pd ? `Ir pra ${q.nome}` : undefined} opacity={pd ? 1 : 0.32} onClick={() => pd && aoIr(q.id)} onKeyDown={tecla(() => { if (pd) aoIr(q.id); })} onMouseEnter={() => setSobre(q.id)} onMouseLeave={() => setSobre(null)}>
                  <rect x={q.x - q.w / 2} y={q.z - q.d / 2} width={q.w} height={q.d} rx="1.2" fill={aqui ? '#1d1f29' : '#14161d'} stroke={cor} strokeWidth={alvo || aqui ? 0.6 : 0.3} filter={alvo || aqui ? 'url(#sdNeon)' : undefined} />
                  <rect x={q.x - q.w / 2 + 0.9} y={q.z + q.d / 2 - 0.9} width={q.w - 1.8} height=".22" fill={cor} opacity=".7" />
                  {it && <g transform={`translate(${q.x - lado / 2} ${q.z - lado / 2 - fs * 0.55}) scale(${lado / 24})`} style={{ color: cor }}><it.Icone strokeWidth={1.8} /></g>}
                  <text x={q.x} y={q.z + lado / 2 + fs * 0.45} textAnchor="middle" fontFamily="Rajdhani, Arial Narrow, sans-serif" fontWeight="700" fontSize={fs} fill="#f4f5f7" letterSpacing=".06">{nome.toUpperCase()}</text>
                  {gente > 0 && <g transform={`translate(${q.x - q.w / 2 + 1.5} ${q.z - q.d / 2 + 1.5})`}><circle r="1.25" fill="#f4f5f7" /><text y=".55" textAnchor="middle" fontSize="1.45" fontWeight="800" fill="#101117" fontFamily="Inter, sans-serif">{gente}</text></g>}
                  {selo(q.id, q.x + q.w / 2 - 1.4, q.z - q.d / 2 + 1.4)}
                  {alvo && <circle cx={q.x} cy={q.z} r={Math.max(q.w, q.d) * 0.62} fill="none" stroke="#ff3364" strokeWidth=".3" className="pulso" />}
                </g>); })}
              {/* a praça do placar da casa: o telão com a meta da temporada, as visitas e o top da semana */}
              <g pointerEvents="none"><rect x={CAMPINHO.x - CAMPINHO.w / 2} y={CAMPINHO.z - CAMPINHO.d / 2} width={CAMPINHO.w} height={CAMPINHO.d} rx="1.2" fill="#121319" stroke="rgba(255,30,86,.45)" strokeWidth=".3" strokeDasharray="1 .7" />
                <g transform={`translate(${CAMPINHO.x - 1.5} ${CAMPINHO.z - 2.6}) scale(${3 / 24})`} fill="none" stroke="#ff3364" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="15" x="2" y="7" rx="2" /><polyline points="17 2 12 7 7 2" /></g>
                <text x={CAMPINHO.x} y={CAMPINHO.z + 2.6} textAnchor="middle" fontFamily="Rajdhani, Arial Narrow, sans-serif" fontWeight="700" fontSize="1.8" fill="#f4f5f7" letterSpacing=".08">PLACAR DA CASA</text></g>
              {/* o balcão de atendimento: quem espera, de uma vez */}
              <g className="lugar" role="button" tabIndex={0} aria-label={`Atendimento: ${fila} na fila`} onClick={() => aoIr('balcao')} onKeyDown={tecla(() => aoIr('balcao'))}>
                <circle cx={BALCAO.x + 4.6} cy={BALCAO.z} r="2.6" fill="#14161d" stroke="#ff1e56" strokeWidth=".45" filter="url(#sdNeon)" />{ITEM.get('balcao') && <g transform={`translate(${BALCAO.x + 3.2} ${BALCAO.z - 1.4}) scale(${2.8 / 24})`} style={{ color: '#ff3364' }}>{React.createElement(ITEM.get('balcao')!.Icone, { strokeWidth: 1.9 })}</g>}
                {fila > 0 && <g transform={`translate(${BALCAO.x + 6.6} ${BALCAO.z - 2})`}><circle r="1.55" fill="#ff1e56" stroke="#0d0e14" strokeWidth=".4" /><text y=".62" textAnchor="middle" fontSize="1.6" fontWeight="800" fill="#fff" fontFamily="Inter, sans-serif">{fila}</text></g>}
                <text x={BALCAO.x + 4.6} y={BALCAO.z + 4.4} textAnchor="middle" fontFamily="Rajdhani, Arial Narrow, sans-serif" fontWeight="700" fontSize="1.7" fill="#f4f5f7" letterSpacing=".06">ATENDIMENTO</text>
              </g>
              {/* tu */}
              <g transform={`translate(${p.x} ${p.z}) rotate(${180 - (p.rumo * 180) / Math.PI})`} pointerEvents="none"><circle r="2.6" fill="rgba(255,30,86,.18)" className="pulso" /><circle r="1.35" fill="#ff1e56" stroke="#fff" strokeWidth=".35" /><path d="M0 -2.6 1 -1.3H-1z" fill="#fff" /></g>
            </svg>
          </div>
          <div className="menu-mapa">
            {MENU.map((g, gi) => { const itens = g.itens.filter((it) => it.id === 'balcao' || livres.some((q) => q.id === it.id)); return itens.length ? <div key={g.titulo ?? gi} className="grupo">{g.titulo && <h4>{g.titulo}</h4>}<ul>{itens.map((it) => { const q = selos[it.id]; return <li key={it.id}><button onClick={() => aoIr(it.id)} style={{ ['--c' as string]: it.cor }} onMouseEnter={() => setSobre(it.id)} onMouseLeave={() => setSobre(null)}><it.Icone className="ic" aria-hidden="true" /><span>{it.rotulo}</span>{q ? <em className={q.alerta ? 'alerta' : ''}>{q.n}</em> : null}</button></li>; })}</ul></div> : null; })}
          </div>
        </div>
      </section>
    </div>
  );
}
