/**
 * O MODO PADRÃO — o CRM de sempre é o padrão de todo mundo. A Sede (o modo jogo) é opcional:
 * quem quiser marca "abrir direto na Sede" e, ao entrar no CRM, cai na cidade. Uma vez por sessão:
 * depois disso, clicar em Início leva pro Início, como sempre.
 *
 * Onde fica guardado: no cadastro da pessoa (`usuarios/{uid}.sedeAbrirDireto`, vale em qualquer
 * computador) e, de reserva, neste navegador (modo demonstração e enquanto o cadastro não respondeu).
 */
const CHAVE = 'sede_direto';
const FEITO = 'sede_direto_feito';

/** A pessoa escolheu abrir direto na Sede? O que está no cadastro manda; sem nada lá, vale o deste navegador. */
export function querAbrirDireto(noCadastro: unknown): boolean {
  if (typeof noCadastro === 'boolean') return noCadastro;
  try { return localStorage.getItem(CHAVE) === '1'; } catch { return false; }
}

/** Guarda a escolha neste navegador (o cadastro é gravado por quem chama) */
export function lembrarNoNavegador(v: boolean): void {
  try { localStorage.setItem(CHAVE, v ? '1' : '0'); } catch { /* sem espaço: segue */ }
}

/** Já levou pra Sede nesta sessão? Na primeira vez marca e responde que não. */
export function jaLevouNestaSessao(): boolean {
  try { if (sessionStorage.getItem(FEITO)) return true; sessionStorage.setItem(FEITO, '1'); return false; } catch { return true; }
}
