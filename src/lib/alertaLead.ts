// Som (e vibração) de lead novo quando o CRM está aberto na tela.
//
// Com o app fechado quem avisa é a notificação do celular, e o som dela é o do
// próprio aparelho (o navegador não deixa escolher). Com o app ABERTO o aviso
// virava só o pop-up/faixa na tela, mudo — daí este alerta.
//
// O navegador só libera som depois que a pessoa tocou na tela uma vez: o
// primeiro toque "destrava" o áudio (prepararSomDeAlerta).

let ctx: AudioContext | null = null;
const tocadoEm = new Map<string, number>();

function contexto(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  if (!ctx) {
    try {
      ctx = new AC();
    } catch {
      return null;
    }
  }
  return ctx;
}

let preparado = false;
/** Destrava o áudio no primeiro toque/tecla (chamar uma vez ao montar o dashboard). */
export function prepararSomDeAlerta(): void {
  if (preparado || typeof window === 'undefined') return;
  preparado = true;
  const destravar = () => {
    const c = contexto();
    if (c && c.state === 'suspended') c.resume().catch(() => undefined);
  };
  window.addEventListener('pointerdown', destravar, { passive: true });
  window.addEventListener('keydown', destravar);
}

/**
 * Toca o alerta de lead: três notas subindo, duas vezes, e vibra (Android).
 * `id` evita tocar duas vezes pro mesmo lead (aviso + pop-up chegam juntos).
 */
export function tocarAlertaLead(id?: string): void {
  const agora = Date.now();
  if (id) {
    if (agora - (tocadoEm.get(id) || 0) < 20000) return;
    tocadoEm.set(id, agora);
  }
  try {
    navigator.vibrate?.([300, 150, 300, 150, 300]);
  } catch {
    /* sem vibração */
  }
  const c = contexto();
  if (!c) return;
  if (c.state === 'suspended') c.resume().catch(() => undefined);
  const inicio = c.currentTime + 0.05;
  const notas: [number, number][] = [[880, 0], [1175, 0.16], [1568, 0.32], [880, 0.9], [1175, 1.06], [1568, 1.22]];
  for (const [freq, atraso] of notas) {
    const osc = c.createOscillator();
    const vol = c.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const t = inicio + atraso;
    vol.gain.setValueAtTime(0.0001, t);
    vol.gain.exponentialRampToValueAtTime(0.7, t + 0.02);
    vol.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    osc.connect(vol).connect(c.destination);
    osc.start(t);
    osc.stop(t + 0.32);
  }
}
