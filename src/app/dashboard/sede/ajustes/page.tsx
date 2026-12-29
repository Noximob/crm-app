'use client';

/**
 * Ajustes da Sede (administrador): abrir pra equipe, a região e o jeito de cada um.
 * É aqui que o jogo muda de imobiliária pra imobiliária, sem mexer no código.
 */
import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import LoadingState from '@/components/ui/LoadingState';
import { showToast } from '@/components/ui/toast';
import { useJogo } from '@/lib/useJogo';
import { gravarConfig, gravarPerfil, lerConfig, recontarPredios, type ConfigDaSede, type PredioDaSede } from '@/lib/sede/banco';
import { ESTILOS, type Estilo } from '@/lib/sede/bolso';
import { estiloValido, permissoesDe, type QuemSou } from '@/lib/sede/pendencias';
import { MAX_PREDIOS } from '@/lib/sede/regiao';

type Linha = { nome: string; total: string; antes: string; lat: string; lng: string };
const vazia: Linha = { nome: '', total: '', antes: '', lat: '', lng: '' };
const campo = 'w-full h-11 rounded-xl bg-white/[0.04] border border-white/10 px-3 text-[14px] text-white placeholder:text-white/30 focus:border-[#FF1E56] outline-none';
const decimal = (t: string): number | undefined => { const n = Number(t.trim().replace(',', '.')); return t.trim() && Number.isFinite(n) ? n : undefined; };

export default function AjustesDaSedePage() {
  const { userData, isEspelhoDemo } = useAuth();
  const imob = userData?.imobiliariaId || '';
  const { pessoas, nomes } = useJogo();
  const [config, setConfig] = useState<ConfigDaSede | null>(null); const [abriu, setAbriu] = useState(false); const [gravando, setGravando] = useState(false);
  const [pote, setPote] = useState(''); const [cidade, setCidade] = useState(''); const [placas, setPlacas] = useState(''); const [sede, setSede] = useState({ lat: '', lng: '' }); const [predios, setPredios] = useState<Linha[]>([{ ...vazia }]);

  useEffect(() => {
    if (!imob || isEspelhoDemo) { setAbriu(true); return; }
    lerConfig(imob).then((c) => {
      setConfig(c); setPote(c?.potePorVenda ? String(c.potePorVenda) : ''); setCidade(c?.cidade || ''); setPlacas((c?.placas || []).join(', ')); setSede({ lat: String(c?.sede?.lat ?? ''), lng: String(c?.sede?.lng ?? '') });
      if (c?.predios?.length) setPredios(c.predios.map((p) => ({ nome: p.nome, total: String(p.total), antes: String(p.antes ?? p.vendidas ?? 0), lat: String(p.lat ?? ''), lng: String(p.lng ?? '') })));
    }).catch(() => showToast('Não consegui abrir os ajustes.', 'error')).finally(() => setAbriu(true));
  }, [imob, isEspelhoDemo]);

  const gente = useMemo(() => Object.keys(nomes).sort((a, b) => nomes[a].localeCompare(nomes[b], 'pt-BR')), [nomes]);
  if (!permissoesDe(userData as QuemSou).admin) return <p className="p-6 text-text-secondary">Só o administrador mexe aqui.</p>;
  if (!abriu) return <LoadingState label="Abrindo..." className="py-16" />;

  const ligada = config?.ligada === true;
  const trava = config?.energiaTrava === true;
  const virar = async (c: ConfigDaSede, feito: string) => { try { await gravarConfig(imob, c); setConfig({ ...config, ...c }); showToast(feito, 'success'); } catch { showToast('Não gravou. Tenta de novo.', 'error'); } };
  const salvar = async () => {
    if (!cidade.trim()) { showToast('Diz o nome da cidade.', 'error'); return; }
    setGravando(true);
    try {
      const lista: PredioDaSede[] = predios.filter((p) => p.nome.trim()).slice(0, MAX_PREDIOS).map((p) => ({ nome: p.nome.trim(), total: Math.max(1, Math.floor(Number(p.total)) || 1), antes: Math.max(0, Math.floor(Number(p.antes)) || 0), vendidas: 0, lat: decimal(p.lat), lng: decimal(p.lng) }));
      const contados = await recontarPredios(imob, lista); const lat = decimal(sede.lat); const lng = decimal(sede.lng);
      const novo: ConfigDaSede = { cidade: cidade.trim(), placas: placas.split(',').map((p) => p.trim()).filter(Boolean).slice(0, 3), predios: contados, ...(lat !== undefined && lng !== undefined ? { sede: { lat, lng } } : {}) };
      await gravarConfig(imob, novo); setConfig({ ...config, ...novo }); showToast('Região guardada. Quem abrir a Sede agora já vê.', 'success');
    } catch (e) { console.error(e); showToast('Não gravou. Tenta de novo.', 'error'); } finally { setGravando(false); }
  };
  const trocar = (i: number, k: keyof Linha, v: string) => setPredios((l) => l.map((p, n) => (n === i ? { ...p, [k]: v } : p)));

  return (
    <div className="max-w-4xl mx-auto w-full px-3 sm:px-4 pb-16 pt-5 space-y-3">
      <div className="flex items-end justify-between gap-3">
        <h1 className="al-display text-[28px] font-bold text-white uppercase tracking-[0.06em] leading-none">Ajustes da Sede</h1>
        <Link href="/dashboard/sede" className="text-[13px] font-bold text-[#FF7A97]">Entrar na Sede</Link>
      </div>

      <section className="al-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div><p className="text-[15px] font-bold text-white">{ligada ? 'Aberta pra equipe' : 'Fechada: só administrador vê'}</p><p className="text-[13px] text-text-secondary mt-1">Aberta, ela aparece no menu de todo mundo.</p></div>
        <button disabled={isEspelhoDemo} onClick={() => virar({ ligada: !ligada }, ligada ? 'A Sede fechou pra equipe.' : 'A Sede está aberta pra equipe.')} className={`h-11 px-5 rounded-xl font-bold text-[14px] text-white ${ligada ? 'bg-white/10 hover:bg-white/15' : 'bg-gradient-to-r from-[#FF1E56] to-[#A50D38] hover:brightness-110'}`}>{ligada ? 'Fechar pra equipe' : 'Abrir pra equipe'}</button>
      </section>

      <section className="al-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="max-w-xl"><p className="text-[15px] font-bold text-white">{trava ? 'Energia trava lead' : 'Energia só aparece'}</p><p className="text-[13px] text-text-secondary mt-1">Ligada, quem está sem energia precisa fazer contato antes de pegar lead dentro da Sede. Avisa a equipe antes: muda quem recebe lead.</p></div>
        <button disabled={isEspelhoDemo} onClick={() => virar({ energiaTrava: !trava }, trava ? 'A energia voltou a só aparecer.' : 'A energia agora trava lead na Sede.')} className="h-11 px-5 rounded-xl font-bold text-[14px] text-white bg-white/10 hover:bg-white/15">{trava ? 'Deixar só aparecendo' : 'Ligar a trava'}</button>
      </section>

      <section className="al-card p-5 flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-xl"><p className="text-[15px] font-bold text-white">Pote de prêmios</p><p className="text-[13px] text-text-secondary mt-1">Quanto cada venda assinada põe no pote, em reais. Vazio, o pote não aparece.</p></div>
        <div className="flex gap-2"><input className={`${campo} w-32`} aria-label="Reais por venda no pote" inputMode="numeric" placeholder="R$" value={pote} maxLength={6} onChange={(e) => setPote(e.target.value.replace(/\D/g, ''))} />
          <button disabled={isEspelhoDemo} onClick={() => virar({ potePorVenda: Number(pote) || 0 }, 'Pote guardado.')} className="h-11 px-5 rounded-xl font-bold text-[14px] text-white bg-white/10 hover:bg-white/15">Guardar</button></div>
      </section>

      <section className="al-card p-5 space-y-4">
        <h2 className="al-display text-[15px] font-bold text-white uppercase tracking-[0.14em]">A região</h2>
        <div className="grid sm:grid-cols-2 gap-3">
          <label className="text-[13px] text-white/80 space-y-1.5"><span>Cidade</span><input className={campo} value={cidade} maxLength={24} onChange={(e) => setCidade(e.target.value)} /></label>
          <label className="text-[13px] text-white/80 space-y-1.5"><span>Cidades vizinhas nas placas (até 3, com vírgula)</span><input className={campo} value={placas} onChange={(e) => setPlacas(e.target.value)} /></label>
          <label className="text-[13px] text-white/80 space-y-1.5"><span>Latitude da imobiliária</span><input className={campo} inputMode="decimal" value={sede.lat} onChange={(e) => setSede({ ...sede, lat: e.target.value })} /></label>
          <label className="text-[13px] text-white/80 space-y-1.5"><span>Longitude da imobiliária</span><input className={campo} inputMode="decimal" value={sede.lng} onChange={(e) => setSede({ ...sede, lng: e.target.value })} /></label>
        </div>
        <div>
          <p className="text-[14px] font-bold text-white">Prédios</p>
          <p className="text-[13px] text-text-secondary mt-1">Cada unidade vendida põe uma tábua na ponte. As vendas assinadas com o mesmo nome de empreendimento entram sozinhas. Em &quot;vendidas antes&quot;, põe só as que não estão no CRM.</p>
          <div className="mt-3 space-y-2">
            {predios.map((p, i) => (
              <div key={i} className="grid grid-cols-2 sm:grid-cols-[2fr_1fr_1fr_1.2fr_1.2fr] gap-2">
                <input className={`${campo} col-span-2 sm:col-span-1`} aria-label={`Nome do prédio ${i + 1}`} placeholder="Nome" maxLength={24} value={p.nome} onChange={(e) => trocar(i, 'nome', e.target.value)} />
                <input className={campo} aria-label={`Unidades do prédio ${i + 1}`} placeholder="Unidades" inputMode="numeric" value={p.total} onChange={(e) => trocar(i, 'total', e.target.value)} />
                <input className={campo} aria-label={`Vendidas antes no prédio ${i + 1}`} placeholder="Vendidas antes" inputMode="numeric" value={p.antes} onChange={(e) => trocar(i, 'antes', e.target.value)} />
                <input className={campo} aria-label={`Latitude do prédio ${i + 1}`} placeholder="Latitude" inputMode="decimal" value={p.lat} onChange={(e) => trocar(i, 'lat', e.target.value)} />
                <input className={campo} aria-label={`Longitude do prédio ${i + 1}`} placeholder="Longitude" inputMode="decimal" value={p.lng} onChange={(e) => trocar(i, 'lng', e.target.value)} />
              </div>
            ))}
          </div>
          {predios.length < MAX_PREDIOS && <button onClick={() => setPredios([...predios, { ...vazia }])} className="mt-3 text-[13px] font-bold text-[#FF7A97]">Pôr mais um prédio</button>}
        </div>
        <button onClick={salvar} disabled={gravando || isEspelhoDemo} className="h-11 px-5 rounded-xl font-bold text-[14px] text-white bg-gradient-to-r from-[#FF1E56] to-[#A50D38] hover:brightness-110 disabled:opacity-60">{gravando ? 'Guardando...' : 'Guardar a região'}</button>
      </section>

      <section className="al-card p-5">
        <h2 className="al-display text-[15px] font-bold text-white uppercase tracking-[0.14em]">O jeito de cada um</h2>
        <p className="text-[13px] text-text-secondary mt-1.5">Muda as missões do dia da pessoa e aparece pros colegas. Cada um pode trocar o seu na entrada da Sede.</p>
        <ul className="mt-3 divide-y divide-white/[0.06]">
          {gente.map((id) => (
            <li key={id} className="flex items-center justify-between gap-3 py-2.5">
              <span className="text-[14px] text-white truncate">{nomes[id]}</span>
              <select aria-label={`Jeito de ${nomes[id]}`} className="h-10 rounded-xl bg-[#16141d] border border-white/10 px-3 text-[14px] text-white" value={estiloValido(pessoas[id]?.sedeEstilo) || ''} disabled={isEspelhoDemo}
                onChange={async (e) => { if (!(await gravarPerfil(id, { sedeEstilo: e.target.value as Estilo }))) showToast('Não gravou. Tenta de novo.', 'error'); }}>
                <option value="" disabled>Não escolheu</option>{ESTILOS.map((s) => <option key={s.id} value={s.id}>{s.nome}</option>)}
              </select>
            </li>
          ))}
          {gente.length === 0 && <li className="py-4 text-[13px] text-text-secondary">Ninguém aprovado ainda.</li>}
        </ul>
      </section>
    </div>
  );
}
