'use client';

/**
 * A BASE DE CADA CIDADE — o arquivo public/captacoes/<cidade>/dados.json,
 * lido uma vez e preparado (lib/captacaoPenha.ts) pra tela.
 *
 * Fica guardada enquanto o sistema está aberto: sair da aba e voltar (ou
 * voltar pra uma cidade já aberta) não baixa nem prepara de novo. Passados 10
 * minutos, a próxima entrada pergunta ao servidor se o arquivo mudou (uma
 * varredura nova foi publicada) — se não mudou, o navegador nem baixa; se
 * mudou, a lista troca sozinha.
 */
import { useEffect, useState } from 'react';
import { dadosDaCidade, preparar, type BaseCaptacao, type Cidade, type DadosCaptacao } from '@/lib/captacaoPenha';

const VALIDADE = 10 * 60 * 1000;
const guardadas: Record<string, { base: BaseCaptacao; etag: string | null; em: number }> = {};
const emCurso: Record<string, Promise<BaseCaptacao> | undefined> = {};

async function buscar(cidade: Cidade): Promise<BaseCaptacao> {
  // no-cache = sempre confere com o servidor; arquivo igual volta do cache do navegador
  const r = await fetch(dadosDaCidade(cidade.id), { cache: 'no-cache' });
  if (!r.ok) throw new Error('captação: HTTP ' + r.status);
  const etag = r.headers.get('etag');
  const g = guardadas[cidade.id];
  if (g && etag && etag === g.etag) {
    g.em = Date.now();
    return g.base;
  }
  const dados = (await r.json()) as DadosCaptacao;
  if (!dados || !dados.meta || !Array.isArray(dados.items)) throw new Error('captação: arquivo fora do formato');
  const base = preparar(dados, cidade.oficial || cidade.nome);
  guardadas[cidade.id] = { base, etag, em: Date.now() };
  return base;
}

/** `daCidade` diz de qual cidade é a base na mão: trocando de cidade, a anterior fica até a nova chegar. */
export function useBase(cidade: Cidade): { base: BaseCaptacao | null; daCidade: string | null; erro: boolean; tentarDeNovo: () => void } {
  const [atual, setAtual] = useState<{ id: string; base: BaseCaptacao } | null>(() => {
    const g = guardadas[cidade.id];
    return g ? { id: cidade.id, base: g.base } : null;
  });
  const [erro, setErro] = useState(false);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    const g = guardadas[cidade.id];
    if (g) setAtual((a) => (a && a.id === cidade.id && a.base === g.base ? a : { id: cidade.id, base: g.base }));
    if (g && tentativa === 0 && Date.now() - g.em < VALIDADE) return;
    let vivo = true;
    setErro(false);
    let pedido = emCurso[cidade.id];
    if (!pedido) {
      pedido = buscar(cidade).finally(() => { delete emCurso[cidade.id]; });
      emCurso[cidade.id] = pedido;
    }
    pedido.then(
      (b) => { if (vivo) setAtual({ id: cidade.id, base: b }); },
      (e) => { console.error(e); if (vivo && !guardadas[cidade.id]) setErro(true); },   // com base antiga na mão, segue com ela
    );
    return () => { vivo = false; };
  }, [cidade, tentativa]);

  return { base: atual ? atual.base : null, daCidade: atual ? atual.id : null, erro, tentarDeNovo: () => setTentativa((t) => t + 1) };
}
