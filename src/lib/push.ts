// Push (FCM) — registro do service worker + token do dispositivo.
// A permissão do navegador SÓ é pedida em ação explícita do usuário
// (botão "Ativar notificações"); o resto é silencioso.

import { app, db } from '@/lib/firebase';
import { arrayUnion, doc, setDoc } from 'firebase/firestore';
import { showToast } from '@/components/ui/toast';
import { tocarAlertaLead } from '@/lib/alertaLead';

const SW_PATH = '/firebase-messaging-sw.js';
const LS_FLAG = 'nox-push-ativado';

export type AtivarNotificacoesResultado = 'ok' | 'negado' | 'sem-suporte';

/** Navegador tem tudo que precisa pra web push? */
export function pushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'Notification' in window &&
    'serviceWorker' in navigator &&
    window.isSecureContext !== false
  );
}

/** Já ativou neste dispositivo (permissão dada + flag local)? */
export function pushJaAtivado(): boolean {
  return (
    pushSupported() &&
    Notification.permission === 'granted' &&
    localStorage.getItem(LS_FLAG) === '1'
  );
}

let onMessageAttached = false;

// Chave PÚBLICA de push da web (VAPID) do projeto saas-nox — segura pra ficar no código.
const VAPID_KEY = process.env.NEXT_PUBLIC_FCM_VAPID_KEY
  || 'BGKrfIBj8_ZU_PkNugcVFerhvHGw68Snw8zFF8T7oqzBz2ie1nxOilcCrkwHOWTaKhx4bu2E6AOnE8ECFr65o6Y';

async function registrarEObterToken(uid: string): Promise<boolean> {
  const vapidKey = VAPID_KEY;
  if (!vapidKey) return false; // chave VAPID ainda não configurada

  const registration = await navigator.serviceWorker.register(SW_PATH);

  const messagingMod = await import('firebase/messaging');
  const suportado = await messagingMod.isSupported().catch(() => false);
  if (!suportado) return false;

  const messaging = messagingMod.getMessaging(app);
  const token = await messagingMod.getToken(messaging, {
    vapidKey,
    serviceWorkerRegistration: registration,
  });
  if (!token) return false;

  // Grava o token no doc do usuário (merge: não sobrescreve nada)
  await setDoc(
    doc(db, 'usuarios', uid),
    { fcmTokens: arrayUnion(token) },
    { merge: true }
  );

  // Mensagens em primeiro plano viram toast (o SW só cobre background).
  // O backend envia payload DATA-ONLY: título/corpo vêm em payload.data.
  // Em foreground mostramos APENAS o toast — nunca new Notification().
  if (!onMessageAttached) {
    onMessageAttached = true;
    messagingMod.onMessage(messaging, (payload) => {
      const titulo = payload.data?.title || 'Nova notificação';
      const corpo = payload.data?.body || '';
      showToast(corpo ? `${titulo} — ${corpo}` : titulo, 'info');
      // Lead com o app aberto: toca o alerta (a notificação do celular só toca com o app fechado)
      if (payload.data?.tipo === 'adsLead') tocarAlertaLead(payload.data.adsLeadId);
    });
  }

  return true;
}

/**
 * Fluxo do botão "Ativar notificações" (ação explícita do usuário):
 * pede permissão, registra o SW, pega o token e salva em usuarios/{uid}.fcmTokens.
 */
export async function ativarNotificacoes(uid: string): Promise<AtivarNotificacoesResultado> {
  if (!pushSupported()) return 'sem-suporte';
  if (!VAPID_KEY) return 'sem-suporte'; // chave VAPID ausente

  try {
    const permissao = await Notification.requestPermission();
    if (permissao !== 'granted') return 'negado';

    const ok = await registrarEObterToken(uid);
    if (!ok) return 'sem-suporte';

    localStorage.setItem(LS_FLAG, '1');
    return 'ok';
  } catch (err) {
    console.error('[push] Falha ao ativar notificações:', err);
    return 'sem-suporte';
  }
}

/**
 * Chamado no mount do dashboard: se o usuário JÁ deu permissão e já ativou antes
 * neste dispositivo, renova o token silenciosamente. Nunca pede permissão.
 */
export async function initPushSilencioso(uid: string): Promise<void> {
  try {
    if (!pushJaAtivado()) return;
    await registrarEObterToken(uid);
  } catch (err) {
    // Silencioso por definição — só loga.
    console.warn('[push] Renovação silenciosa de token falhou:', err);
  }
}
