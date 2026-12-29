'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { PipelineStagesProvider } from '@/context/PipelineStagesContext';
import { ConfirmDialogHost } from '@/components/ui/ConfirmDialog';
import { ToastHost, showToast } from '@/components/ui/toast';
import LoadingState from '@/components/ui/LoadingState';
import AdsLeadCard from '@/components/AdsLeadCard';
import ConviteMeetCard from '@/components/ConviteMeetCard';
import AtendimentoWatcher from '@/components/atendimento/AtendimentoWatcher';
import { ativarNotificacoes, initPushSilencioso, pushJaAtivado, pushSupported } from '@/lib/push';
import { podeVerAyra } from '@/lib/ayra';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { podeAbrirSede, type QuemSou } from '@/lib/sede/pendencias';
import { jaLevouNestaSessao, querAbrirDireto } from '@/lib/sede/padrao';

// Ícones
const AlertTriangleIcon = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.46 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>;


const SparklesIcon = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/><path d="M20 3v4"/><path d="M22 5h-4"/><path d="M4 17v2"/><path d="M5 18H3"/></svg>;

const LayoutDashboardIcon = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/></svg>;

const ChatGPTIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg {...props} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142-.0852 4.783-2.7582a.7712.7712 0 0 0 .7806 0l5.8428 3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z" fill="currentColor"/>
  </svg>
);

const BarChartIcon = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" x2="12" y1="20" y2="10"/><line x1="18" x2="18" y1="20" y2="4"/><line x1="6" x2="6" y1="20" y2="16"/></svg>;

const FileTextIcon = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14,2 14,8 20,8"/><line x1="16" x2="8" y1="13" y2="13"/><line x1="16" x2="8" y1="17" y2="17"/><polyline points="10,9 9,9 8,9"/></svg>;

const PresentationIcon = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14,2 14,8 20,8"/><line x1="16" x2="8" y1="13" y2="13"/><line x1="16" x2="8" y1="17" y2="17"/><polyline points="10,9 9,9 8,9"/></svg>;

const HouseIcon = ({ active, ...props }: React.SVGProps<SVGSVGElement> & { active?: boolean }) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9,22 9,12 15,12 15,22"/></svg>;

const CreditCardIcon = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/></svg>;
const UsersIcon = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>;
const FolderIcon = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/></svg>;
const ReceiptIcon = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M8 7h8"/><path d="M8 11h8"/><path d="M8 15h5"/></svg>;

const SettingsIcon = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>;

const KeyIcon = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/></svg>;

const CodeIcon = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="16,18 22,12 16,6"/><polyline points="8,6 2,12 8,18"/></svg>;

const LogOutIcon = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16,17 21,12 16,7"/><line x1="21" x2="9" y1="12" y2="12"/></svg>;

const BellIcon = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>;

/** Ícone Shop — moeda amarela (único do menu com cor); gasto de moedas */
const ShopIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="9" />
    <circle cx="12" cy="12" r="5" />
  </svg>
);

const ChevronLeftIcon = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15,18 9,12 15,6"/></svg>;

const MenuIcon = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="18" y2="18"/></svg>;

const CalendarIcon = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/></svg>;

const XIcon = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>;

const PhoneIcon = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>;

// Ícones novos — mais fiéis à função de cada item do menu
const HomeIcon = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9,22 9,12 15,12 15,22"/></svg>;
const KanbanIcon = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M8 7v7"/><path d="M12 7v4"/><path d="M16 7v9"/></svg>;
const BanknoteIcon = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="12" x="2" y="6" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01"/><path d="M18 12h.01"/></svg>;
const GlobeIcon = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>;
// Binóculo — Captação: procurar imóvel pra captar
const BinocularsIcon = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 10h4"/><path d="M19 7V4a1 1 0 0 0-1-1h-2a1 1 0 0 0-1 1v3"/><path d="M20 21a2 2 0 0 0 2-2v-3.851c0-1.39-2-2.962-2-4.829V8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v11a2 2 0 0 0 2 2z"/><path d="M22 16H2"/><path d="M4 21a2 2 0 0 1-2-2v-3.851c0-1.39 2-2.962 2-4.829V8a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v11a2 2 0 0 1-2 2z"/><path d="M9 7V4a1 1 0 0 0-1-1H6a1 1 0 0 0-1 1v3"/></svg>;
const ShieldIcon = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1 1 0 0 1 1.52 0C14.5 3.8 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/></svg>;

// Troféu — O Jogo: pontos, missão da semana e ranking da temporada
const TrophyIcon = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>;

// Prédios — A Sede: o CRM como uma cidade
const CidadeIcon = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 21h18"/><path d="M5 21V8l6-4v17"/><path d="M11 9l8 4v8"/><path d="M8 9v.01"/><path d="M8 13v.01"/><path d="M8 17v.01"/><path d="M15 15v.01"/><path d="M15 18v.01"/></svg>;

const NavLink = ({ href, icon: Icon, children, collapsed, isActive }: any) => (
    <Link href={href} className={`flex items-center px-3 py-2.5 text-text-secondary hover:bg-white/[0.06] rounded-lg transition-all duration-200 text-sm font-medium ${
        isActive ? 'bg-primary-500 text-white shadow-md' : 'hover:text-white'
    }`}>
        <Icon className={`h-4 w-4 ${isActive ? 'text-white' : 'text-primary-500'}`} />
        {!collapsed && <span className="ml-3">{children}</span>}
    </Link>
);

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { currentUser: user, userData, loading, isApproved, isEspelhoDemo, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifAtivas, setNotifAtivas] = useState(false);
  const [standalone, setStandalone] = useState(false);
  // Aberta numa janela da Sede (iframe do próprio site): fica só o conteúdo
  const [embutido, setEmbutido] = useState(false);
  const [sedeLigada, setSedeLigada] = useState(false);
  const rota = (pathname || '').replace(/\/+$/, '') || '/';
  const naSede = rota === '/dashboard/sede';

  useEffect(() => {
    try { setEmbutido(window.self !== window.top && window.top!.location.origin === window.location.origin); } catch { /* moldura de outro site: segue normal */ }
  }, []);

  // Dentro da janela, conta pra Sede qual cliente está aberto (é assim que o ponto sobe na hora)
  useEffect(() => {
    const lead = embutido && rota.match(/^\/dashboard\/crm\/(?!andamento$)([^/]+)$/);
    if (lead) window.parent.postMessage({ sede: 'lead', id: lead[1] }, window.location.origin);
  }, [embutido, rota]);

  // A Sede só entra no menu da equipe quando o administrador abre (sede/ajustes)
  const imobDaSede = userData?.imobiliariaId;
  useEffect(() => {
    if (!imobDaSede || isEspelhoDemo || embutido) return;
    getDoc(doc(db, 'sedeConfig', imobDaSede)).then((s) => setSedeLigada(s.data()?.ligada === true)).catch(() => undefined);
  }, [imobDaSede, isEspelhoDemo, embutido]);

  // O modo normal (o CRM de sempre) é o padrão. Quem marcou "abrir direto na Sede" cai nela ao entrar,
  // uma vez por sessão: depois disso, Início é Início.
  useEffect(() => {
    if (embutido || naSede || rota !== '/dashboard' || !userData) return;
    if (!isEspelhoDemo && !podeAbrirSede(sedeLigada, userData as unknown as QuemSou)) return;
    if (!querAbrirDireto((userData as { sedeAbrirDireto?: unknown }).sedeAbrirDireto)) return;
    if (jaLevouNestaSessao()) return;
    router.replace('/dashboard/sede');
  }, [embutido, naSede, rota, userData, isEspelhoDemo, sedeLigada, router]);

  // Sino de notificações só aparece no app instalado (PWA standalone):
  // no navegador o card flutuante de lead já é a notificação natural
  useEffect(() => {
    setStandalone(
      window.matchMedia('(display-mode: standalone)').matches ||
        (navigator as any).standalone === true
    );
  }, []);

  // Push (FCM): renova token silenciosamente se o usuário já ativou antes
  useEffect(() => {
    if (!user || isEspelhoDemo || embutido) return;
    setNotifAtivas(pushJaAtivado());
    initPushSilencioso(user.uid);
  }, [user, isEspelhoDemo, embutido]);

  const handleAtivarNotificacoes = async () => {
    if (!user) return;
    const resultado = await ativarNotificacoes(user.uid);
    if (resultado === 'ok') {
      setNotifAtivas(true);
      showToast('Notificações ativadas!', 'success');
    } else if (resultado === 'negado') {
      showToast('Permissão negada pelo navegador.', 'error');
    } else {
      showToast(pushSupported() ? 'Notificações ainda não configuradas.' : 'Seu navegador não suporta notificações.', 'info');
    }
  };

  // Fecha o drawer mobile ao navegar
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Trava o scroll do body enquanto o drawer mobile está aberto
  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

  useEffect(() => {
    if (!loading && !user) {
      router.push('/');
      return;
    }
    // Usuário autenticado mas não aprovado: manda para /entrar (tela "Aguardando Aprovação")
    if (!loading && user && userData && !isApproved && !isEspelhoDemo) {
      router.replace('/entrar');
    }
  }, [user, userData, loading, isApproved, isEspelhoDemo, router]);

  const handleLogout = async () => {
    await logout();
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-particles"><LoadingState label="Carregando..." /></div>;
  if (!user) return null;
  if (userData && !isApproved && !isEspelhoDemo) return <div className="min-h-screen flex items-center justify-center bg-particles"><LoadingState label="Carregando..." /></div>;

  // Adicionar uma tipagem local para userData que inclua permissoes opcional
  // (isso é só para evitar erro de linter, pois o campo pode existir no Firestore)
  type UserDataWithPerms = typeof userData & { permissoes?: { admin?: boolean; developer?: boolean; locacao?: boolean; ayra?: boolean } };
  const userDataWithPerms = userData as UserDataWithPerms;

  const isAdminUser = userDataWithPerms?.tipoConta === 'imobiliaria' || userDataWithPerms?.permissoes?.admin;
  const isDevUser = userDataWithPerms?.tipoConta === 'imobiliaria' || userDataWithPerms?.permissoes?.developer;
  // Locação NÃO vem de brinde com admin: lá dentro moram CPF, contratos e o
  // dinheiro dos repasses — a tag é ligada por pessoa, na área do desenvolvedor
  const isLocacaoUser = userDataWithPerms?.tipoConta === 'imobiliaria' || userDataWithPerms?.permissoes?.locacao;
  // Ayra (pré-lançamento Nox × Santer): quem tem Desenvolvedor já vê; os
  // demais, com a tag "Ayra" ligada na área do desenvolvedor
  const isAyraUser = podeVerAyra(userDataWithPerms);
  type NavItem = { href: string; icon: React.ComponentType<React.SVGProps<SVGSVGElement>>; label: string; isExternal?: boolean; cor?: string };
  const navGroups: { titulo: string | null; itens: NavItem[] }[] = [
    { titulo: null, itens: [
      { href: '/dashboard', icon: HomeIcon, label: 'Início', cor: 'text-[#FF3364]' },
      { href: '/dashboard/jogo', icon: TrophyIcon, label: 'O Jogo', cor: 'text-[#E8C547]' },
      ...(podeAbrirSede(sedeLigada, userDataWithPerms) ? [{ href: '/dashboard/sede', icon: CidadeIcon, label: 'A Sede', cor: 'text-[#7CC4FF]' }] : []),
    ] },
    { titulo: 'Vendas', itens: [
      // Ayra fica ACIMA do CRM — pedido do gestor
      ...(isAyraUser ? [{ href: '/dashboard/ayra', icon: SparklesIcon, label: 'Ayra', cor: 'text-[#E8CF8A]' }] : []),
      // Um CRM só: a antiga "Minha rede" virou o networking (em violeta), aqui dentro
      { href: '/dashboard/crm', icon: UsersIcon, label: 'CRM', cor: 'text-[#FF7A97]' },
      { href: '/dashboard/ligacao-ativa', icon: PhoneIcon, label: 'Ligação Ativa', cor: 'text-[#E8C547]' },
      // Os imóveis prontos e terrenos à venda em Penha (varredura dos portais), pra achar o que captar
      { href: '/dashboard/captacoes', icon: BinocularsIcon, label: 'Captações', cor: 'text-[#5EEAD4]' },
    ] },
    { titulo: 'Ferramentas', itens: [
      { href: '/dashboard/materiais', icon: FolderIcon, label: 'Materiais de apoio', cor: 'text-[#34D399]' },
      { href: '/dashboard/calculadora', icon: ReceiptIcon, label: 'Calculadora', cor: 'text-[#C4A6FF]' },
      { href: '/dashboard/comissoes', icon: BanknoteIcon, label: 'Comissões', cor: 'text-[#FFD569]' },
    ] },
    { titulo: 'Mais', itens: [
      { href: 'https://chat.openai.com', icon: ChatGPTIcon, label: 'ChatGPT', isExternal: true, cor: 'text-white/75' },
      { href: 'https://noximobiliaria.com.br/', icon: GlobeIcon, label: 'Site', isExternal: true, cor: 'text-[#60A5FA]' },
    ] },
    ...((isAdminUser || isDevUser || isLocacaoUser) ? [{
      titulo: 'Gestão', itens: [
        // O Financeiro NÃO tem atalho aqui de propósito: ele mora dentro da
        // Área do administrador, e é de lá que se entra nele.
        // Locação vem ANTES do administrador — pedido do gestor: é operação
        // do dia a dia, não configuração.
        ...(isLocacaoUser ? [{ href: '/dashboard/locacao', icon: KeyIcon, label: 'Setor de Locação', cor: 'text-[#E8C547]' }] : []),
        ...(isAdminUser ? [{ href: '/dashboard/admin', icon: ShieldIcon, label: 'Área administrador', cor: 'text-[#FF5C7E]' }] : []),
        ...(isDevUser ? [{ href: '/dashboard/developer', icon: CodeIcon, label: 'Desenvolvedor', cor: 'text-[#C4A6FF]' }] : []),
      ] as NavItem[],
    }] : []),
  ];

  const displayName = userData?.nome || user?.email?.split('@')[0] || 'usuário';

  // A Sede ocupa a tela inteira e já avisa de lead novo e de atraso do jeito dela.
  // Dentro da janela, os avisos ficam com quem está por fora, pra não repetir.
  if (naSede || embutido) return (
    <PipelineStagesProvider imobiliariaId={userData?.imobiliariaId}>
      <div className="flex h-screen min-h-screen bg-particles">
        <main className="flex flex-col flex-1 min-w-0 min-h-0 overflow-x-hidden overflow-y-auto p-2 md:p-3">{children}</main>
        {!embutido && <ConviteMeetCard />}
        <ConfirmDialogHost />
        <ToastHost />
      </div>
    </PipelineStagesProvider>
  );

  return (
    <PipelineStagesProvider imobiliariaId={userData?.imobiliariaId}>
    <div className="flex h-screen min-h-screen bg-particles">
      {/* Sidebar — rail GX: fina com ícones, expande no hover (só desktop) */}
      <div className="hidden lg:block group/side fixed left-0 top-0 bottom-0 z-50 w-[60px] hover:w-[196px] transition-[width] duration-200 text-xs">
        <div className="h-full flex flex-col min-h-0 bg-[#0d0d12]/95 backdrop-blur-md border-r border-white/[0.06] overflow-hidden">
          <div className="h-14 flex items-center gap-2.5 px-[16px] shrink-0">
            <button
              onClick={() => router.push('/dashboard')}
              className="flex items-center gap-2.5 hover:opacity-90 transition-opacity cursor-pointer group/logo"
              title="Voltar ao Início"
            >
              {/* Marca Nox — círculo neon vazado com N, sem fundo */}
              <span className="relative grid place-items-center w-9 h-9 rounded-full border-2 border-[#FF3364] shadow-[0_0_14px_rgba(255,30,86,0.55),inset_0_0_10px_rgba(255,30,86,0.22)] shrink-0 group-hover/logo:shadow-[0_0_22px_rgba(255,30,86,0.8),inset_0_0_12px_rgba(255,30,86,0.35)] transition-shadow">
                <span className="al-display text-[16px] font-bold text-[#FF3364] leading-none [text-shadow:0_0_10px_rgba(255,30,86,0.85)]">N</span>
              </span>
              <span className="al-display text-[15px] font-bold text-white uppercase tracking-[0.18em] opacity-0 group-hover/side:opacity-100 transition-opacity whitespace-nowrap">Nox Imóveis</span>
            </button>
          </div>
          <div className="mx-4 gx-line opacity-30 shrink-0" />

          <nav className="flex-1 px-2.5 pt-2 pb-3 overflow-y-auto overflow-x-hidden scrollbar-thin min-h-0">
            {navGroups.map((grupo, gi) => (
              <div key={grupo.titulo ?? gi} className={gi > 0 ? 'mt-3' : ''}>
                {grupo.titulo && (
                  <p className="pl-[10px] h-3.5 mb-1 text-[9px] font-extrabold uppercase tracking-[0.2em] text-white/25 opacity-0 group-hover/side:opacity-100 transition-opacity whitespace-nowrap">{grupo.titulo}</p>
                )}
                <ul className="space-y-0.5">
                  {grupo.itens.map((item) => {
                    const path = (pathname || '').replace(/\/+$/, '') || '/';
                    const ativo = item.href === '/dashboard' ? path === item.href : (path === item.href || path.startsWith(item.href + '/'));
                    const cls = `group relative flex items-center gap-3 pl-[10px] pr-2 py-2 rounded-lg text-[12.5px] font-semibold transition-all ${
                      ativo ? 'bg-white/[0.05] text-white' : 'text-text-secondary hover:bg-white/[0.04] hover:text-white'
                    }`;
                    const icone = <item.icon className={`h-[19px] w-[19px] shrink-0 transition-all ${item.cor || 'text-current'} ${ativo ? '[filter:drop-shadow(0_0_7px_currentColor)] brightness-125' : 'opacity-70 group-hover:opacity-100 group-hover:[filter:drop-shadow(0_0_6px_currentColor)]'}`} />;
                    const indicador = ativo && <span className="absolute left-[-10px] top-1/2 -translate-y-1/2 h-6 w-[3px] rounded-r bg-[#FF1E56] shadow-[0_0_12px_#FF1E56]" />;
                    return (
                      <li key={item.href}>
                        {item.isExternal ? (
                          <a href={item.href} target="_blank" rel="noopener noreferrer" className={cls} title={`Abrir ${item.label} em nova aba`}>
                            {indicador}
                            {icone}
                            <span className="truncate flex-1 opacity-0 group-hover/side:opacity-100 transition-opacity whitespace-nowrap">{item.label}</span>
                            <svg className="w-3 h-3 opacity-0 group-hover/side:opacity-40 transition-opacity shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3" /></svg>
                          </a>
                        ) : (
                          <Link href={item.href} className={cls} title={item.label}>
                            {indicador}
                            {icone}
                            <span className="truncate opacity-0 group-hover/side:opacity-100 transition-opacity whitespace-nowrap">{item.label}</span>
                          </Link>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>

          {/* Rodapé fixo: perfil + sair */}
          <div className="shrink-0 p-2.5 border-t border-white/[0.06] space-y-0.5">
            <div className="flex items-center gap-2.5 pl-[6px] pr-2 py-1.5" title={displayName}>
              <div className="relative w-8 h-8 p-[2px] rounded-full bg-gradient-to-br from-[#FF6B93] via-[#FF1E56] to-[#8B0F31] shadow-[0_0_14px_rgba(255,30,86,0.35)] shrink-0">
                <div className="w-full h-full rounded-full bg-[#16090e] flex items-center justify-center text-[#FF9EB5] font-bold text-[12px] al-display">
                  {(displayName || 'U').charAt(0).toUpperCase()}
                </div>
                <span className="absolute bottom-0 right-0 w-2 h-2 bg-emerald-500 rounded-full border-2 border-[#0d0d12]" title="Online" />
              </div>
              <div className="min-w-0 opacity-0 group-hover/side:opacity-100 transition-opacity">
                <p className="text-[11.5px] font-bold text-white truncate leading-tight">{displayName}</p>
                <p className="text-[8.5px] text-emerald-400 font-extrabold uppercase tracking-[0.16em] leading-tight">online</p>
              </div>
            </div>
            {standalone && !notifAtivas && (
              <button
                onClick={handleAtivarNotificacoes}
                className="flex items-center gap-3 pl-[10px] pr-2 w-full py-2 rounded-lg text-[12.5px] font-semibold text-text-secondary hover:bg-white/[0.06] hover:text-[#E8C547] transition-all"
                title="Ativar notificações"
              >
                <BellIcon className="h-[19px] w-[19px] shrink-0" />
                <span className="opacity-0 group-hover/side:opacity-100 transition-opacity whitespace-nowrap">Ativar notificações</span>
              </button>
            )}
            <button
              onClick={handleLogout}
              className="flex items-center gap-3 pl-[10px] pr-2 w-full py-2 rounded-lg text-[12.5px] font-semibold text-text-secondary hover:bg-[#FF1E56]/10 hover:text-[#FF6B93] transition-all"
              title="Desconectar"
            >
              <LogOutIcon className="h-[19px] w-[19px] shrink-0" />
              <span className="opacity-0 group-hover/side:opacity-100 transition-opacity whitespace-nowrap">Desconectar</span>
            </button>
          </div>
        </div>
      </div>

      {/* Top bar mobile (<lg) */}
      <header className="lg:hidden fixed top-0 inset-x-0 z-50 h-14 flex items-center gap-2 pl-1 pr-3 bg-[#12101a]/95 backdrop-blur border-b border-white/[0.08]">
        <button
          onClick={() => setMobileOpen(true)}
          className="grid place-items-center w-11 h-11 rounded-lg text-text-secondary hover:text-white hover:bg-white/[0.06] active:scale-[0.96] transition-all shrink-0"
          aria-label="Abrir menu"
        >
          <MenuIcon className="w-6 h-6" />
        </button>
        <button
          onClick={() => router.push('/dashboard')}
          className="flex items-center gap-2.5 min-w-0 hover:opacity-90 transition-opacity"
          title="Voltar ao Início"
        >
          <span className="relative grid place-items-center w-8 h-8 rounded-full border-2 border-[#FF3364] shadow-[0_0_14px_rgba(255,30,86,0.55),inset_0_0_10px_rgba(255,30,86,0.22)] shrink-0">
            <span className="al-display text-[14px] font-bold text-[#FF3364] leading-none [text-shadow:0_0_10px_rgba(255,30,86,0.85)]">N</span>
          </span>
          <span className="al-display text-[14px] font-bold text-white uppercase tracking-[0.18em] whitespace-nowrap truncate">Nox Imóveis</span>
        </button>
        <div className="flex-1" />
        <div className="relative w-9 h-9 p-[2px] rounded-full bg-gradient-to-br from-[#FF6B93] via-[#FF1E56] to-[#8B0F31] shadow-[0_0_14px_rgba(255,30,86,0.35)] shrink-0" title={displayName}>
          <div className="w-full h-full rounded-full bg-[#16090e] flex items-center justify-center text-[#FF9EB5] font-bold text-[13px] al-display">
            {(displayName || 'U').charAt(0).toUpperCase()}
          </div>
          <span className="absolute bottom-0 right-0 w-2 h-2 bg-emerald-500 rounded-full border-2 border-[#12101a]" title="Online" />
        </div>
      </header>

      {/* Drawer mobile (<lg) */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-[60]">
          {/* Overlay */}
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          {/* Painel */}
          <div className="absolute left-0 top-0 bottom-0 w-[280px] bg-[#12101a] flex flex-col min-h-0 shadow-[0_24px_80px_-24px_rgba(0,0,0,0.9)]">
            <div className="absolute right-0 top-0 bottom-0 w-[2px] bg-gradient-to-b from-[#FF1E56] to-transparent pointer-events-none" />
            <div className="h-14 flex items-center gap-2.5 pl-4 pr-2 shrink-0">
              <span className="relative grid place-items-center w-8 h-8 rounded-full border-2 border-[#FF3364] shadow-[0_0_14px_rgba(255,30,86,0.55),inset_0_0_10px_rgba(255,30,86,0.22)] shrink-0">
                <span className="al-display text-[14px] font-bold text-[#FF3364] leading-none [text-shadow:0_0_10px_rgba(255,30,86,0.85)]">N</span>
              </span>
              <span className="al-display text-[14px] font-bold text-white uppercase tracking-[0.18em] whitespace-nowrap flex-1">Nox Imóveis</span>
              <button
                onClick={() => setMobileOpen(false)}
                className="grid place-items-center w-11 h-11 rounded-lg text-text-secondary hover:text-[#FF5C7E] hover:bg-white/[0.06] active:scale-[0.96] transition-all shrink-0"
                aria-label="Fechar menu"
              >
                <XIcon className="w-5 h-5" />
              </button>
            </div>
            <div className="mx-4 gx-line opacity-30 shrink-0" />

            <nav className="flex-1 px-3 pt-3 pb-3 overflow-y-auto scrollbar-thin min-h-0">
              {navGroups.map((grupo, gi) => (
                <div key={grupo.titulo ?? gi} className={gi > 0 ? 'mt-4' : ''}>
                  {grupo.titulo && (
                    <p className="pl-3 mb-1.5 text-[9px] font-extrabold uppercase tracking-[0.2em] text-white/25">{grupo.titulo}</p>
                  )}
                  <ul className="space-y-0.5">
                    {grupo.itens.map((item) => {
                      const path = (pathname || '').replace(/\/+$/, '') || '/';
                      const ativo = item.href === '/dashboard' ? path === item.href : (path === item.href || path.startsWith(item.href + '/'));
                      const cls = `group relative flex items-center gap-3 px-3 py-3 rounded-lg text-[13.5px] font-semibold transition-all ${
                        ativo ? 'bg-white/[0.05] text-white' : 'text-text-secondary hover:bg-white/[0.04] hover:text-white'
                      }`;
                      const icone = <item.icon className={`h-[20px] w-[20px] shrink-0 transition-all ${item.cor || 'text-current'} ${ativo ? '[filter:drop-shadow(0_0_7px_currentColor)] brightness-125' : 'opacity-70'}`} />;
                      const indicador = ativo && <span className="absolute left-[-12px] top-1/2 -translate-y-1/2 h-6 w-[3px] rounded-r bg-[#FF1E56] shadow-[0_0_12px_#FF1E56]" />;
                      return (
                        <li key={item.href}>
                          {item.isExternal ? (
                            <a href={item.href} target="_blank" rel="noopener noreferrer" className={cls} onClick={() => setMobileOpen(false)} title={`Abrir ${item.label} em nova aba`}>
                              {indicador}
                              {icone}
                              <span className="truncate flex-1">{item.label}</span>
                              <svg className="w-3 h-3 opacity-40 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3" /></svg>
                            </a>
                          ) : (
                            <Link href={item.href} className={cls} onClick={() => setMobileOpen(false)} title={item.label}>
                              {indicador}
                              {icone}
                              <span className="truncate">{item.label}</span>
                            </Link>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </nav>

            {/* Rodapé: perfil + sair */}
            <div className="shrink-0 p-3 border-t border-white/[0.06] space-y-1">
              <div className="flex items-center gap-2.5 px-2 py-1.5" title={displayName}>
                <div className="relative w-8 h-8 p-[2px] rounded-full bg-gradient-to-br from-[#FF6B93] via-[#FF1E56] to-[#8B0F31] shadow-[0_0_14px_rgba(255,30,86,0.35)] shrink-0">
                  <div className="w-full h-full rounded-full bg-[#16090e] flex items-center justify-center text-[#FF9EB5] font-bold text-[12px] al-display">
                    {(displayName || 'U').charAt(0).toUpperCase()}
                  </div>
                  <span className="absolute bottom-0 right-0 w-2 h-2 bg-emerald-500 rounded-full border-2 border-[#12101a]" title="Online" />
                </div>
                <div className="min-w-0">
                  <p className="text-[12px] font-bold text-white truncate leading-tight">{displayName}</p>
                  <p className="text-[8.5px] text-emerald-400 font-extrabold uppercase tracking-[0.16em] leading-tight">online</p>
                </div>
              </div>
              {standalone && !notifAtivas && (
                <button
                  onClick={handleAtivarNotificacoes}
                  className="flex items-center gap-3 px-3 w-full py-3 rounded-lg text-[13.5px] font-semibold text-text-secondary hover:bg-white/[0.06] hover:text-[#E8C547] transition-all"
                  title="Ativar notificações"
                >
                  <BellIcon className="h-[20px] w-[20px] shrink-0" />
                  <span>Ativar notificações</span>
                </button>
              )}
              <button
                onClick={handleLogout}
                className="flex items-center gap-3 px-3 w-full py-3 rounded-lg text-[13.5px] font-semibold text-text-secondary hover:bg-[#FF1E56]/10 hover:text-[#FF6B93] transition-all"
                title="Desconectar"
              >
                <LogOutIcon className="h-[20px] w-[20px] shrink-0" />
                <span>Desconectar</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden ml-0 lg:ml-[60px] pt-14 lg:pt-0 pb-[calc(64px+env(safe-area-inset-bottom))] lg:pb-0">
        <main className="flex flex-col flex-1 min-h-0 overflow-x-hidden overflow-y-auto p-2 md:p-3">
          {children}
        </main>
      </div>

      {/* Bottom tab bar mobile (<lg) — navegação estilo app */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-50 bg-[#12101a]/95 backdrop-blur-md border-t border-white/[0.08] pb-[env(safe-area-inset-bottom)]"
        aria-label="Navegação principal"
      >
        <div className="flex h-16">
          {([
            { href: '/dashboard', icon: HomeIcon, label: 'Início', exact: true },
            { href: '/dashboard/crm', icon: UsersIcon, label: 'CRM' },
            { href: '/dashboard/agenda', icon: CalendarIcon, label: 'Agenda' },
            { href: '/dashboard/ligacao-ativa', icon: PhoneIcon, label: 'Ligação' },
          ] as { href: string; icon: React.ComponentType<React.SVGProps<SVGSVGElement>>; label: string; exact?: boolean }[]).map((tab) => {
            // Normaliza a barra final (trailingSlash) p/ o match de rota ativa
            const path = (pathname || '').replace(/\/+$/, '') || '/';
            const ativo = tab.exact ? path === tab.href : (path === tab.href || path.startsWith(tab.href + '/'));
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`relative flex-1 flex flex-col items-center justify-center gap-1 transition-colors ${
                  ativo ? 'text-[#FF1E56]' : 'text-text-secondary'
                }`}
                aria-current={ativo ? 'page' : undefined}
              >
                {ativo && <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-[2px] rounded-b bg-[#FF1E56] shadow-[0_0_10px_#FF1E56]" />}
                <tab.icon className={`h-[22px] w-[22px] ${ativo ? '[filter:drop-shadow(0_0_7px_rgba(255,30,86,0.8))]' : ''}`} />
                <span className={`text-[10px] font-bold leading-none ${ativo ? '[text-shadow:0_0_8px_rgba(255,30,86,0.6)]' : ''}`}>{tab.label}</span>
              </Link>
            );
          })}
          <button
            onClick={() => setMobileOpen(true)}
            className="relative flex-1 flex flex-col items-center justify-center gap-1 text-text-secondary transition-colors active:text-white"
            aria-label="Abrir menu completo"
          >
            <MenuIcon className="h-[22px] w-[22px]" />
            <span className="text-[10px] font-bold leading-none">Menu</span>
          </button>
        </div>
      </nav>

      <AdsLeadCard />
      <ConviteMeetCard />
      <AtendimentoWatcher />
      <ConfirmDialogHost />
      <ToastHost />
    </div>
    </PipelineStagesProvider>
  );
} 