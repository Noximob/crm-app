/**
 * O JEITO — o que move cada um (as quatro letras do DISC, em português de gente).
 * O jeito de cada pessoa mora no banco (`usuarios/{uid}.sedeEstilo`), nunca no código.
 */
import type { Estilo } from './bolso';
export const JEITO: Record<Estilo, { nome: string; cor: string; dica: string }> = {
  competir: { nome: 'Competir', cor: '#c0563f', dica: 'Vai direto ao ponto e fala da meta.' },
  aparecer: { nome: 'Aparecer', cor: '#c98f2b', dica: 'Puxa conversa e comemora junto.' },
  ajudar: { nome: 'Ajudar', cor: '#5a8f69', dica: 'Pergunta como tá o dia antes de pedir.' },
  acertar: { nome: 'Acertar', cor: '#4d7da6', dica: 'Manda a informação completa e dá tempo pra pensar.' },
};
