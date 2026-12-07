'use client';

/** /dashboard/crm-rede/andamento — a "Minha rede" foi apagada: leva pro quadro do CRM. */
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function CrmRedeAndamentoRedirect() {
  const router = useRouter();
  useEffect(() => { router.replace('/dashboard/crm/andamento'); }, [router]);
  return null;
}
