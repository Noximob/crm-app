'use client';

/**
 * /dashboard/captacao-penha — a aba virou "Captações" (/dashboard/captacoes),
 * com a escolha de cidade no filtro. Endereço salvo cai direto nela.
 */
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function CaptacaoPenhaRedirect() {
  const router = useRouter();
  useEffect(() => { router.replace('/dashboard/captacoes'); }, [router]);
  return null;
}
