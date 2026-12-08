'use client';

/**
 * CAPTAÇÕES — todos os imóveis prontos e terrenos à venda em cada cidade
 * (Penha, Navegantes; Barra Velha e Piçarras em breve), juntados dos portais,
 * dos sites das imobiliárias e do DWV, pra equipe achar o que vale captar:
 * anúncio direto de particular, imóvel sem exclusividade, quem baixou o preço,
 * quem está há muito tempo anunciado.
 *
 * Cada cidade é um arquivo (public/captacoes/<cidade>/dados.json) gerado pelo
 * motor em Desktop/Captação Penha — lib/captacaoPenha.ts explica como
 * atualizar. A cidade se escolhe no filtro e fica lembrada no aparelho. A tela
 * só lê; o que cada pessoa exclui ou anota fica na conta dela.
 */
import React, { useCallback, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import LoadingState from '@/components/ui/LoadingState';
import { CIDADES, CIDADE_INICIAL, type Cidade } from '@/lib/captacaoPenha';
import Painel from './_components/Painel';
import { useBase } from './_components/useBase';
import { useMarcas } from './_components/useMarcas';

const GUARDA = 'captacoes:cidade';
function cidadeGuardada(): Cidade {
  let id = CIDADE_INICIAL;
  try { if (typeof window !== 'undefined') id = localStorage.getItem(GUARDA) || id; } catch { /* sem armazenamento */ }
  return CIDADES.find((c) => c.id === id && c.pronta) || CIDADES.find((c) => c.id === CIDADE_INICIAL)!;
}

export default function CaptacoesPage() {
  const { currentUser, isEspelhoDemo } = useAuth();
  const [cidade, setCidade] = useState<Cidade>(cidadeGuardada);
  const { base, daCidade, erro, tentarDeNovo } = useBase(cidade);
  const marcas = useMarcas(currentUser?.uid, isEspelhoDemo);
  const escolherCidade = useCallback((c: Cidade) => {
    if (!c.pronta) return;
    setCidade(c);
    try { localStorage.setItem(GUARDA, c.id); } catch { /* sem armazenamento */ }
  }, []);

  if (erro) {
    return (
      <div className="mx-auto mt-10 w-full max-w-md rounded-2xl border border-dashed border-white/15 bg-white/[0.03] p-8 text-center">
        <p className="text-[14px] text-text-secondary">Não consegui carregar a lista de imóveis. Confira a conexão e tente de novo.</p>
        <button type="button" onClick={tentarDeNovo}
          className="mt-4 rounded-xl bg-gradient-to-r from-[#FF1E56] to-[#A50D38] px-5 py-2.5 text-[13.5px] font-bold text-white hover:brightness-110 active:scale-[0.98]">
          Tentar de novo
        </button>
      </div>
    );
  }
  // espera a base e as marcas da pessoa: assim um anúncio que ela já excluiu não pisca na tela antes de sumir
  if (!base || !marcas.pronto) return <LoadingState label="Carregando os imóveis…" className="min-h-[50vh]" />;
  // trocando de cidade: a lista anterior fica na tela (com o aviso no botão) até a nova chegar
  return <Painel base={base} cidade={cidade} carregando={daCidade !== cidade.id} escolherCidade={escolherCidade} marcas={marcas} />;
}
