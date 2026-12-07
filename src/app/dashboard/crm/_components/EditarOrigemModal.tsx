'use client';

/**
 * ORIGEM DO LEAD — corrigir depois de cadastrado.
 *
 * Um CRM só: as opções são as mesmas do "Novo Lead" (as da casa e o
 * NETWORKING). Marcar Networking grava a carteira 'rede' — o lead fica em
 * violeta e não pode ser transferido nem redistribuído; tirar o Networking
 * volta pra carteira da casa. A linha do tempo registra quem mudou e de onde
 * pra onde.
 *
 * Mesma regra de gravação do cadastro (NewLeadModal): a origem vai em
 * `origem` (o texto que aparece), `origemTipo` (a opção, pra filtro e
 * relatório) e o detalhe em `origemPropaganda` / `origemOutros`.
 */
import React, { useEffect, useState } from 'react';
import { collection, deleteField, doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/context/AuthContext';
import { Lead } from '@/types';
import {
    ORIGENS_LEAD, ORIGEM_NETWORKING, ehNetworking, carteiraDaOrigem, rotuloOrigem,
} from '@/lib/funilVendas';
import { showToast } from '@/components/ui/toast';

interface EditarOrigemModalProps {
    isOpen: boolean;
    onClose: () => void;
    lead: Lead;
}

/** O detalhe que o cadastro guardou junto da origem (qual propaganda, quem indicou…). */
function detalheAtual(lead: Lead): string {
    const l = lead as Lead & { origemPropaganda?: string; origemOutros?: string };
    if (l.origemPropaganda) return l.origemPropaganda;
    if (l.origemOutros) return l.origemOutros;
    const origem = String(lead.origem || '');
    const sep = origem.indexOf(' · ');
    if (sep >= 0) return origem.slice(sep + 3).trim();
    // "Outros" grava o detalhe direto em `origem`
    return lead.origemTipo === 'Outros' ? origem : '';
}

/** A opção que o lead tem hoje (a antiga rede — indicação, plantão… — conta como Networking). */
function origemAtual(lead: Lead): string {
    if (ehNetworking(lead)) return ORIGEM_NETWORKING;
    const tipo = String(lead.origemTipo || '');
    return (ORIGENS_LEAD as readonly string[]).includes(tipo) ? tipo : ORIGENS_LEAD[0];
}

export default function EditarOrigemModal({ isOpen, onClose, lead }: EditarOrigemModalProps) {
    const { currentUser, userData, isEspelhoDemo } = useAuth();
    const eraNetworking = ehNetworking(lead);
    const [origem, setOrigem] = useState<string>(origemAtual(lead));
    const [detalhe, setDetalhe] = useState('');
    const [erro, setErro] = useState('');
    const [salvando, setSalvando] = useState(false);

    // Abriu: parte do que o lead tem hoje
    useEffect(() => {
        if (!isOpen) return;
        setOrigem(origemAtual(lead));
        setDetalhe(detalheAtual(lead));
        setErro('');
    }, [isOpen, lead]);

    const pedeDetalhe = origem === 'Outros' || origem === 'Propaganda';
    const viraNetworking = origem === ORIGEM_NETWORKING;
    const mudouNetworking = viraNetworking !== eraNetworking;

    const salvar = async () => {
        if (!currentUser) return;
        if (isEspelhoDemo) { showToast('Modo demonstração — nada é salvo.', 'info'); return; }
        const det = detalhe.trim();
        if (origem === 'Outros' && !det) { setErro('Informe a origem em "Outros".'); return; }
        if (origem === 'Propaganda' && !det) { setErro('Informe de qual propaganda o lead veio.'); return; }

        // Mesma composição do cadastro
        const origemFinal = origem === 'Outros'
            ? det
            : origem === 'Propaganda'
                ? `Propaganda · ${det}`
                : det ? `${origem} · ${det}` : origem;
        const mudouOrigem = origemFinal !== String(lead.origem || '') || origem !== String(lead.origemTipo || '');
        if (!mudouNetworking && !mudouOrigem) { onClose(); return; }

        setSalvando(true);
        try {
            const batch = writeBatch(db);
            batch.update(doc(db, 'leads', lead.id), {
                carteira: carteiraDaOrigem(origem),
                origem: origemFinal,
                origemTipo: origem,
                origemPropaganda: origem === 'Propaganda' ? det : deleteField(),
                origemOutros: origem === 'Outros' ? det : deleteField(),
            });
            const partes: string[] = [`✏️ Origem: ${lead.origem || '—'} → ${origemFinal}`];
            if (mudouNetworking) partes.push(viraNetworking ? '🤝 virou networking' : 'deixou de ser networking');
            batch.set(doc(collection(db, 'leads', lead.id, 'interactions')), {
                type: 'Etapa',
                notes: partes.join(' · '),
                timestamp: serverTimestamp(),
                por: userData?.nome || '',
            });
            await batch.commit();
            showToast(mudouNetworking
                ? (viraNetworking ? `${lead.nome.split(' ')[0]} agora é networking.` : `${lead.nome.split(' ')[0]} deixou de ser networking.`)
                : 'Origem corrigida.', 'success');
            onClose();
        } catch (e) {
            console.error('origem:', e);
            showToast('Não foi possível salvar — tente de novo.', 'error');
        } finally {
            setSalvando(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex justify-center items-center p-4" onClick={onClose}>
            <div
                className="relative w-full max-w-lg rounded-2xl bg-[#12101a] border border-white/10 shadow-[0_24px_80px_-24px_rgba(0,0,0,0.9)] overflow-hidden"
                onClick={e => e.stopPropagation()}
                role="dialog"
                aria-modal="true"
                aria-labelledby="titulo-origem"
            >
                <div className="absolute inset-x-0 top-0 gx-line" />
                <div className="p-6 space-y-5">
                    <div>
                        <h2 id="titulo-origem" className="al-display text-[17px] font-bold text-white uppercase tracking-[0.12em]">Origem</h2>
                        <p className="text-[12.5px] text-text-secondary mt-1">
                            {lead.nome}{lead.origem ? <> — origem hoje: <b className="text-white">{lead.origem}</b></> : null}.
                        </p>
                    </div>

                    {/* De onde veio — as mesmas opções do cadastro */}
                    <div>
                        <span className="block text-[10px] font-extrabold uppercase tracking-[0.18em] text-text-secondary mb-2">De onde veio</span>
                        <div className="flex flex-wrap gap-2">
                            {ORIGENS_LEAD.map(op => (
                                <button
                                    key={op}
                                    type="button"
                                    onClick={() => { setOrigem(op); setErro(''); }}
                                    aria-pressed={origem === op}
                                    className={op === ORIGEM_NETWORKING
                                        ? `px-3 py-1.5 rounded-lg text-sm font-extrabold uppercase tracking-wide border transition-colors ${origem === op
                                            ? 'bg-[#A78BFA]/20 text-[#DDD6FE] border-[#A78BFA] shadow-[0_0_12px_-2px_rgba(167,139,250,0.55)]'
                                            : 'bg-[#A78BFA]/[0.07] border-[#A78BFA]/40 text-[#C4B5FD] hover:bg-[#A78BFA]/15'}`
                                        : `px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${origem === op
                                            ? 'bg-[#FF1E56]/15 text-[#FF9EB5] border-[#FF3364]/60 font-semibold shadow-[0_0_12px_-2px_rgba(255,30,86,0.4)]'
                                            : 'bg-white/[0.04] border-white/10 text-text-secondary hover:bg-white/[0.08] hover:border-white/20'}`}
                                >
                                    {op === ORIGEM_NETWORKING ? '🤝 Networking' : rotuloOrigem(op)}
                                </button>
                            ))}
                        </div>
                        {mudouNetworking && (
                            <p className={`mt-2 text-[12px] rounded-lg px-3 py-2 border ${viraNetworking
                                ? 'text-[#DDD6FE] bg-[#A78BFA]/10 border-[#A78BFA]/35'
                                : 'text-amber-200 bg-amber-500/10 border-amber-500/30'}`}>
                                {viraNetworking
                                    ? 'Vira networking: contato seu, em violeta no CRM — não pode ser transferido nem redistribuído, só apagado.'
                                    : 'Deixa de ser networking: volta a ser lead da casa e pode ser transferido pela imobiliária.'}
                            </p>
                        )}
                        {pedeDetalhe && (
                            <div className="mt-3 p-3 rounded-xl border border-white/[0.08] bg-white/[0.03]">
                                <label htmlFor="origem-detalhe" className="block text-[10px] font-extrabold uppercase tracking-[0.18em] text-text-secondary mb-1">
                                    {origem === 'Propaganda' ? 'De qual propaganda veio?' : 'Especifique a origem'}
                                </label>
                                <input
                                    id="origem-detalhe"
                                    type="text"
                                    value={detalhe}
                                    onChange={e => { setDetalhe(e.target.value); setErro(''); }}
                                    placeholder={origem === 'Propaganda' ? 'Ex: Campanha Barra Velha — Instagram' : 'Ex: parceiro, evento...'}
                                    className="w-full px-3 py-2 bg-white/[0.04] border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF1E56]/50 focus:border-[#FF1E56]/50 text-white placeholder-white/30"
                                />
                            </div>
                        )}
                    </div>

                    {erro && <p className="text-sm text-red-400">{erro}</p>}

                    <div className="flex justify-end gap-3 pt-1">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={salvando}
                            className="px-4 py-2 text-sm font-semibold text-white bg-white/[0.04] border border-white/10 hover:bg-white/[0.08] rounded-xl transition-colors disabled:opacity-50"
                        >
                            Cancelar
                        </button>
                        <button
                            type="button"
                            onClick={salvar}
                            disabled={salvando}
                            className="px-4 py-2 text-sm font-bold text-white bg-gradient-to-r from-[#FF1E56] to-[#A50D38] hover:brightness-110 rounded-xl shadow-[0_8px_24px_-8px_rgba(255,30,86,0.5)] active:scale-[0.98] transition-all disabled:opacity-50"
                        >
                            {salvando ? 'Salvando…' : 'Salvar'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
