/**
 * Anotações do lead: o que é do CORRETOR e o que o sistema escreveu sozinho.
 *
 * Lead distribuído pela propaganda já nasce com a 1ª linha
 * "📣 Veio da propaganda: <campanha> (<anúncio>)" — quem abre o lead sabe de
 * onde ele veio antes de ler o resto. Essa linha NÃO é anotação do corretor:
 * relatório e auditoria que medem "anotou?" olham as anotações sem ela.
 */
export const PREFIXO_LINHA_PROPAGANDA = '📣 Veio da propaganda:';

/** A linha que abre as anotações do lead distribuído. */
export const linhaDaPropaganda = (propaganda: string) => `${PREFIXO_LINHA_PROPAGANDA} ${propaganda}`;

/** As anotações sem a linha automática da propaganda (vazio = o corretor não anotou nada). */
export function anotacaoDoCorretor(texto: unknown): string {
  return String(texto || '')
    .split('\n')
    .filter((linha) => !linha.trimStart().startsWith(PREFIXO_LINHA_PROPAGANDA))
    .join('\n')
    .trim();
}
