/**
 * A ponte entre uma aba do CRM aberta na janela da Sede e o jogo.
 * A aba (embutida: dashboard/layout.tsx) conta o que a pessoa acabou de fazer, e o jogo responde na cidade:
 * o cliente agradece no balcão, a moeda cai. Vai só o id e o tipo, nunca dado do cliente.
 * Fora da Sede (aba solta ou moldura de outro site) não faz nada.
 */
export type SinalDaAba =
  /** registrou alguma coisa: `contato` = tentou ou falou com o cliente; `marcou` = marcou visita ou meet */
  | { sede: 'acao'; id?: string; contato?: boolean; marcou?: boolean }
  /** terminou o atendimento do cliente (o fluxo de "Falei / Não atendeu / Remarcar" chegou ao fim) */
  | { sede: 'atendido'; id: string };

export function avisarSede(s: SinalDaAba) {
  if (typeof window === 'undefined') return;
  try {
    if (window.self === window.top || window.top!.location.origin !== window.location.origin) return;
    window.parent.postMessage(s, window.location.origin);
  } catch { /* moldura de outro site: não avisa ninguém */ }
}

/** O sinal que veio da janela, conferido (mesma origem, formato certo). Qualquer outra mensagem vira null. */
export function sinalDaAba(ev: MessageEvent): SinalDaAba | null {
  if (typeof window === 'undefined' || ev.origin !== window.location.origin) return null;
  const d = ev.data as Record<string, unknown> | null; if (!d || typeof d !== 'object') return null;
  const id = typeof d.id === 'string' && d.id.length <= 80 ? d.id : undefined;
  if (d.sede === 'atendido' && id) return { sede: 'atendido', id };
  if (d.sede === 'acao') return { sede: 'acao', id, contato: d.contato === true, marcou: d.marcou === true };
  return null;
}
