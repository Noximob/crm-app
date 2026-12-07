'use client';

/**
 * /dashboard/crm-rede — a antiga "Minha rede" foi apagada: os contatos do
 * corretor viraram NETWORKING dentro do CRM. Endereço salvo (favorito, app
 * instalado) cai direto no CRM.
 */
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function CrmRedeRedirect() {
  const router = useRouter();
  useEffect(() => { router.replace('/dashboard/crm'); }, [router]);
  return null;
}
