import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Coins,
  CreditCard,
  Eraser,
  FileText,
  Film,
  FolderOpen,
  Globe2,
  History,
  Languages,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  Mic,
  PlusCircle,
  Scissors,
  Settings,
  Shield,
  Sliders,
  Subtitles,
  X,
} from 'lucide-react';
import { NexoraLogo } from './NexoraLogo';
import { VideoCreatorStudio } from './studios/VideoCreatorStudio';
import { VideoEditorStudio } from './studios/VideoEditorStudio';
import {
  ScriptStudio,
  SubtitleRemovalStudio,
  SubtitlesStudio,
  ViralRemixStudio,
} from './studios/AiToolsStudios';
import { VideoTranslatorStudio } from './studios/VideoTranslatorStudio';
import { VoiceGeneratorStudio } from './studios/VoiceGeneratorStudio';
import {
  CreditsView,
  HistoryView,
  LibraryView,
  SettingsView,
  SubscriptionView,
  SupportView,
} from './WorkspaceViews';
import { AdminConsole } from './AdminConsole';
import { ErrorBoundary } from './ErrorBoundary';
import { ShowcaseVideos9x16 } from './ShowcaseVideos9x16';
import { apiRequest, formatDateFr } from '../lib/api';
import type {
  CreditBalance,
  CreditCosts,
  DashboardSection,
  NotificationItem,
  Plan,
  ServiceStatus,
  UserProfile,
  VideoJob,
  VideoRecord,
} from '../types';

interface DashboardLayoutProps {
  user: UserProfile;
  pendingVerificationCode: string | null;
  balance: CreditBalance;
  plans: Plan[];
  costs: CreditCosts;
  services: ServiceStatus;
  onUserUpdated: (u: UserProfile) => void;
  onBalanceChange: (newVal: number) => void;
  onLogout: () => void;
}

const MENU_ITEMS: Array<{ id: DashboardSection; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
  { id: 'create', label: 'Créer une vidéo', icon: PlusCircle },
  { id: 'remix', label: 'Viral Remix', icon: Globe2 },
  { id: 'autocut', label: 'Montage automatique', icon: Scissors },
  { id: 'editor', label: 'Éditeur vidéo', icon: Sliders },
  { id: 'scripts', label: 'Générateur de scripts', icon: FileText },
  { id: 'voice', label: 'Générateur de voix IA', icon: Mic },
  { id: 'subtitles', label: 'Sous-titres IA', icon: Subtitles },
  { id: 'translate', label: 'Traduction vidéo', icon: Languages },
  { id: 'inpaint', label: 'Suppression sous-titres', icon: Eraser },
  { id: 'library', label: 'Bibliothèque', icon: FolderOpen },
  { id: 'history', label: 'Historique', icon: History },
  { id: 'credits', label: 'Mes crédits', icon: Coins },
  { id: 'subscription', label: 'Abonnement', icon: CreditCard },
  { id: 'settings', label: 'Paramètres', icon: Settings },
  { id: 'support', label: 'Assistance', icon: LifeBuoy },
];

export function DashboardLayout({
  user,
  pendingVerificationCode,
  balance,
  plans,
  costs,
  services,
  onUserUpdated,
  onBalanceChange,
  onLogout,
}: DashboardLayoutProps) {
  const [section, setSection] = useState<DashboardSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const [voiceDraftText, setVoiceDraftText] = useState('');
  const [overview, setOverview] = useState<{
    stats: { totalVideos: number; availableCredits: number; processingJobs: number; completedVideos: number };
    recentVideos: VideoRecord[];
    recentJobs: VideoJob[];
    notifications: NotificationItem[];
  } | null>(null);

  const unreadCount = overview?.notifications.filter((n) => !n.isRead).length ?? 0;

  async function markAllRead() {
    try {
      await apiRequest('/api/notifications/read-all', { method: 'POST' });
      setOverview((prev) =>
        prev ? { ...prev, notifications: prev.notifications.map((n) => ({ ...n, isRead: true })) } : prev,
      );
    } catch {
      /* ignore */
    }
  }

  async function refreshOverview() {
    try {
      const res = await apiRequest<typeof overview>('/api/dashboard/overview');
      setOverview(res);
      if (res) onBalanceChange(res.stats.availableCredits);
    } catch {
      /* ignore transient */
    }
  }

  useEffect(() => {
    if (section === 'dashboard') {
      refreshOverview();
    }
  }, [section]);

  useEffect(() => {
    if (!notifOpen) return;
    function handleOutside(event: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setNotifOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [notifOpen]);

  function navigate(next: DashboardSection) {
    setSection(next);
    setMobileMenuOpen(false);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }

  const SidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-[#E2E8F0]">
      <div className="h-16 px-5 flex items-center justify-between border-b border-[#E2E8F0]">
        <NexoraLogo size="sm" />
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-[#64748B] hover:bg-[#F5F7FA]"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {MENU_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                active
                  ? 'bg-[#ECFAFF] text-[#0091EA]'
                  : 'text-[#64748B] hover:bg-[#F5F7FA] hover:text-[#111827]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}

        <div className="pt-3 mt-3 border-t border-[#E2E8F0]">
          <button
            type="button"
            onClick={() => navigate('admin')}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
              section === 'admin'
                ? 'bg-[#ECFAFF] text-[#0091EA]'
                : 'text-[#64748B] hover:bg-[#F5F7FA] hover:text-[#111827]'
            }`}
          >
            <Shield className="w-4 h-4 shrink-0" />
            <span className="truncate">Administration</span>
          </button>
        </div>
      </nav>

      <div className="p-4 border-t border-[#E2E8F0] space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="text-[#64748B]">Crédits disponibles</span>
          <span className="font-mono font-bold text-[#111827] tabular-nums">{balance.balance}</span>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="w-full py-2 px-3 rounded-xl border border-[#E2E8F0] bg-[#F5F7FA] text-xs font-semibold text-[#111827] hover:bg-[#E2E8F0]/70 inline-flex items-center justify-center gap-2"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Déconnexion</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F5F7FA] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#0F172A]/40" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative w-72 max-w-[85vw] h-full z-10">{SidebarContent}</div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-[#E2E8F0] px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#111827] hover:bg-[#F5F7FA]"
              aria-label="Ouvrir le menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <p className="text-sm font-semibold text-[#111827] truncate">
              {section === 'admin'
                ? 'Administration'
                : MENU_ITEMS.find((m) => m.id === section)?.label || 'Tableau de bord'}
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                className="p-2 rounded-lg bg-[#F5F7FA] border border-[#E2E8F0] text-[#111827] hover:bg-[#E2E8F0]/60 relative"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#0091EA] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[90vw] bg-white border border-[#E2E8F0] rounded-2xl shadow-xl z-40 overflow-hidden">
                  <div className="px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between">
                    <span className="text-xs font-bold text-[#111827]">Notifications</span>
                    {unreadCount > 0 && (
                      <button type="button" onClick={markAllRead} className="text-[11px] font-semibold text-[#0091EA] hover:underline">
                        Tout marquer lu
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-[#E2E8F0]">
                    {!overview || overview.notifications.length === 0 ? (
                      <p className="p-4 text-xs text-[#64748B] text-center">Aucune notification.</p>
                    ) : (
                      overview.notifications.map((n) => (
                        <div key={n.id} className={`p-3.5 text-xs ${n.isRead ? 'bg-white' : 'bg-[#ECFAFF]/60'}`}>
                          <p className="font-semibold text-[#111827]">{n.title}</p>
                          <p className="text-[#64748B] mt-0.5 leading-relaxed">{n.message}</p>
                          <p className="text-[10px] text-[#94A3B8] mt-1 tabular-nums">{formatDateFr(n.createdAt)}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => navigate('credits')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F5F7FA] border border-[#E2E8F0] text-xs font-semibold text-[#111827] tabular-nums"
            >
              <Coins className="w-3.5 h-3.5 text-[#0091EA]" />
              <span>{balance.balance} crédits</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('create')}
              className="btn-cyan px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0"
            >
              Créer une vidéo
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {!user.emailVerified && section !== 'settings' && (
            <div className="mb-5 p-3.5 rounded-xl bg-[#ECFAFF] border border-[#00BFFF]/30 flex flex-wrap items-center justify-between gap-3 text-xs text-[#0369A1]">
              <span>Votre adresse e-mail n’est pas encore vérifiée. Confirmez-la pour sécuriser votre compte.</span>
              <button
                type="button"
                onClick={() => navigate('settings')}
                className="font-semibold text-[#0091EA] hover:underline whitespace-nowrap shrink-0"
              >
                Vérifier maintenant
              </button>
            </div>
          )}
          <ErrorBoundary
            key={section}
            compact
            onReset={() => navigate('dashboard')}
            resetLabel="Retour au tableau de bord"
          >
          {section === 'dashboard' && (
            <div className="space-y-6">
              <div className="card-light overflow-hidden grid lg:grid-cols-12 items-stretch">
                <div className="lg:col-span-7 p-6 flex flex-col justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-[#0091EA] mb-1">
                      NEXORA AI · Espace de production
                    </p>
                    <h1 className="text-2xl font-bold text-[#111827] tracking-tight">
                      Bonjour, {user.fullName}
                    </h1>
                    <p className="text-sm text-[#64748B] mt-1 max-w-xl">
                      Créez, montez, traduisez en 8 langues et générez vos voix off studio depuis un seul espace unifié.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => navigate('create')}
                      className="btn-cyan px-4 py-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <PlusCircle className="w-4 h-4" />
                      <span>Créer une vidéo</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('voice')}
                      className="px-4 py-2.5 rounded-xl bg-[#F5F7FA] border border-[#E2E8F0] text-xs font-semibold text-[#111827] hover:bg-[#E2E8F0]/70 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <Mic className="w-3.5 h-3.5 text-[#0091EA]" />
                      <span>Voix IA (8 profils)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('translate')}
                      className="px-4 py-2.5 rounded-xl bg-white border border-[#E2E8F0] text-xs font-semibold text-[#111827] hover:bg-[#F5F7FA] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <Languages className="w-3.5 h-3.5 text-[#0091EA]" />
                      <span>Traducteur vidéo</span>
                    </button>
                  </div>
                </div>
                <div className="lg:col-span-5 relative min-h-[160px] bg-[#F1F5F9]">
                  <img
                    src="/src/assets/images/studio_banner_creator_16x9_1798059546199.jpg"
                    alt="Studio de production vidéo NEXORA AI"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="card-light p-5">
                  <p className="text-xs text-[#64748B]">Vidéos créées</p>
                  <p className="text-3xl font-bold text-[#111827] mt-1 tabular-nums">
                    {overview?.stats.totalVideos ?? 0}
                  </p>
                </div>
                <div className="card-light p-5">
                  <p className="text-xs text-[#64748B]">Crédits disponibles</p>
                  <p className="text-3xl font-bold text-[#0091EA] mt-1 tabular-nums">
                    {balance.balance}
                  </p>
                </div>
                <div className="card-light p-5">
                  <p className="text-xs text-[#64748B]">En traitement</p>
                  <p className="text-3xl font-bold text-[#111827] mt-1 tabular-nums">
                    {overview?.stats.processingJobs ?? 0}
                  </p>
                </div>
                <div className="card-light p-5">
                  <p className="text-xs text-[#64748B]">Terminées / Générations</p>
                  <p className="text-3xl font-bold text-[#111827] mt-1 tabular-nums">
                    {overview?.stats.completedVideos ?? 0}
                  </p>
                </div>
              </div>

              <div className="grid lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 card-light p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-base font-bold text-[#111827]">Dernières créations</h2>
                    <button type="button" onClick={() => navigate('library')} className="text-xs font-semibold text-[#0091EA] hover:underline">
                      Tout voir
                    </button>
                  </div>
                  {!overview || overview.recentVideos.length === 0 ? (
                    <div className="py-10 text-center space-y-3">
                      <Film className="w-8 h-8 text-[#CBD5E1] mx-auto" />
                      <p className="text-sm text-[#64748B]">Aucune vidéo pour l’instant. Lancez votre premier montage IA.</p>
                      <button type="button" onClick={() => navigate('create')} className="btn-cyan px-4 py-2 rounded-lg text-xs font-semibold">
                        Créer ma première vidéo
                      </button>
                    </div>
                  ) : (
                    <div className="divide-y divide-[#E2E8F0]">
                      {overview.recentVideos.map((v) => (
                        <div key={v.id} className="py-3 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#111827] truncate">{v.title}</p>
                            <p className="text-xs text-[#64748B]">{v.aspectRatio} · {v.durationSeconds}s · {formatDateFr(v.createdAt)}</p>
                          </div>
                          <span className="text-xs font-semibold text-[#0091EA] shrink-0">
                            {v.status === 'completed' ? 'Terminée' : v.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="lg:col-span-5 card-light p-6">
                  <h2 className="text-base font-bold text-[#111827] mb-4">Activité récente</h2>
                  {!overview || overview.recentJobs.length === 0 ? (
                    <p className="text-sm text-[#64748B] py-8 text-center">Aucune activité enregistrée.</p>
                  ) : (
                    <div className="space-y-3">
                      {overview.recentJobs.slice(0, 6).map((j) => (
                        <div key={j.id} className="flex items-start justify-between gap-3 text-xs border-b border-[#E2E8F0] pb-2.5 last:border-0">
                          <div className="min-w-0">
                            <p className="font-semibold text-[#111827] truncate">{j.title}</p>
                            <p className="text-[#64748B]">{formatDateFr(j.createdAt)}</p>
                          </div>
                          <span className={`font-semibold shrink-0 ${j.status === 'completed' ? 'text-emerald-700' : j.status === 'unconfigured' ? 'text-amber-700' : 'text-red-600'}`}>
                            {j.status === 'completed' ? 'Terminé' : j.status === 'unconfigured' ? 'Non configuré' : 'Échec'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <section className="space-y-4">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-[#111827]">
                      Exemples de vidéos 9:16 avec voix IA
                    </h2>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      Écoutez ces 3 formats verticaux prêts à inspirer vos prochaines créations et ouvrez l’outil correspondant en un clic.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('translate')}
                    className="text-xs font-semibold text-[#0091EA] hover:underline whitespace-nowrap shrink-0"
                  >
                    Ouvrir le Traducteur vidéo
                  </button>
                </div>
                <ShowcaseVideos9x16 compact onAction={(target) => navigate(target)} />
              </section>
            </div>
          )}

          {(section === 'create' || section === 'autocut') && (
            <VideoCreatorStudio
              mode={section === 'create' ? 'create' : 'autocut'}
              services={services}
              costs={costs}
              onBalanceChange={onBalanceChange}
              onCreatedVideo={() => refreshOverview()}
              onOpenEditor={() => navigate('editor')}
            />
          )}

          {section === 'editor' && <VideoEditorStudio />}

          {section === 'scripts' && (
            <ScriptStudio
              services={services}
              costs={costs}
              onBalanceChange={onBalanceChange}
              onSendToVoice={(text) => {
                setVoiceDraftText(text);
                navigate('voice');
              }}
            />
          )}

          {section === 'voice' && (
            <VoiceGeneratorStudio
              services={services}
              costs={costs}
              onBalanceChange={onBalanceChange}
              initialText={voiceDraftText}
            />
          )}

          {section === 'subtitles' && (
            <SubtitlesStudio services={services} costs={costs} onBalanceChange={onBalanceChange} />
          )}

          {section === 'remix' && (
            <ViralRemixStudio
              mode="remix"
              services={services}
              costs={costs}
              onBalanceChange={onBalanceChange}
            />
          )}

          {section === 'translate' && (
            <VideoTranslatorStudio
              services={services}
              costs={costs}
              onBalanceChange={onBalanceChange}
            />
          )}

          {section === 'inpaint' && <SubtitleRemovalStudio services={services} />}
          {section === 'library' && <LibraryView onCreateNew={() => navigate('create')} />}
          {section === 'history' && <HistoryView />}
          {section === 'credits' && <CreditsView onGoPricing={() => navigate('subscription')} />}
          {section === 'subscription' && <SubscriptionView plans={plans} services={services} />}
          {section === 'settings' && (
            <SettingsView
              user={user}
              pendingVerificationCode={pendingVerificationCode}
              services={services}
              onUserUpdated={onUserUpdated}
              onAccountDeleted={onLogout}
            />
          )}
          {section === 'support' && <SupportView />}
          {section === 'admin' && <AdminConsole user={user} onRoleClaimed={onUserUpdated} />}
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}
