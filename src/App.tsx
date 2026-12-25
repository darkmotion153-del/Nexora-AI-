import { useEffect, useState } from 'react';
import { LandingPage } from './components/LandingPage';
import { AuthView, type AuthMode } from './components/AuthView';
import { DashboardLayout } from './components/DashboardLayout';
import { apiRequest, setAuthToken } from './lib/api';
import type { CreditBalance, CreditCosts, Plan, ServiceStatus, UserProfile } from './types';

const DEFAULT_SERVICES: ServiceStatus = {
  geminiConfigured: false,
  ffmpegConfigured: false,
  elevenLabsConfigured: false,
  inpaintingConfigured: false,
  stripeConfigured: false,
  paymentGenericConfigured: false,
  orangeMoneyConfigured: false,
  mobileMoneyConfigured: false,
  googleAuthConfigured: false,
  supabaseConfigured: false,
};

const DEFAULT_COSTS: CreditCosts = {
  videoCreate: 10,
  voiceGenerate: 3,
  subtitleGenerate: 2,
  translateRemix: 5,
  scriptGenerate: 1,
  autoMontage: 6,
  inpainting: 8,
  ffprobeAnalyze: 1,
};

export default function App() {
  const [view, setView] = useState<'landing' | 'auth' | 'dashboard'>('landing');
  const [authMode, setAuthMode] = useState<AuthMode>('register');
  const [plans, setPlans] = useState<Plan[]>([]);
  const [costs, setCosts] = useState<CreditCosts>(DEFAULT_COSTS);
  const [services, setServices] = useState<ServiceStatus>(DEFAULT_SERVICES);

  const [user, setUser] = useState<UserProfile | null>(null);
  const [pendingVerificationCode, setPendingVerificationCode] = useState<string | null>(null);
  const [balance, setBalance] = useState<CreditBalance>({
    userId: '',
    balance: 0,
    giftedCredits: 0,
    expiresAt: null,
    updatedAt: new Date().toISOString(),
  });

  useEffect(() => {
    apiRequest<{ plans: Plan[]; creditCosts: CreditCosts; services: ServiceStatus }>('/api/public/config')
      .then((res) => {
        setPlans(res.plans);
        setCosts(res.creditCosts);
        setServices(res.services);
      })
      .catch(() => {
        /* Keep safe defaults on initial load */
      });
  }, []);

  async function handleAuthenticated(loggedInUser: UserProfile, verificationCode?: string | null) {
    setUser(loggedInUser);
    setPendingVerificationCode(verificationCode ?? null);
    setView('dashboard');
    try {
      const me = await apiRequest<{
        user: UserProfile;
        pendingVerificationCode: string | null;
        balance: CreditBalance;
        plans: Plan[];
        creditCosts: CreditCosts;
        services: ServiceStatus;
      }>('/api/auth/me');
      setUser(me.user);
      setPendingVerificationCode(me.pendingVerificationCode);
      setBalance(me.balance);
      setPlans(me.plans);
      setCosts(me.creditCosts);
      setServices(me.services);
    } catch {
      /* dashboard stays navigable */
    }
  }

  function handleLogout() {
    setAuthToken(null);
    setUser(null);
    setPendingVerificationCode(null);
    setView('landing');
  }

  if (view === 'auth') {
    return (
      <AuthView
        initialMode={authMode}
        services={services}
        onBack={() => setView('landing')}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  if (view === 'dashboard' && user) {
    return (
      <DashboardLayout
        user={user}
        pendingVerificationCode={pendingVerificationCode}
        balance={balance}
        plans={plans}
        costs={costs}
        services={services}
        onUserUpdated={setUser}
        onBalanceChange={(val) => setBalance((prev) => ({ ...prev, balance: val }))}
        onLogout={handleLogout}
      />
    );
  }

  return (
    <LandingPage
      plans={plans}
      onOpenAuth={(mode) => {
        setAuthMode(mode);
        setView('auth');
      }}
    />
  );
}
