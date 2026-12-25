import { useState, type FormEvent } from 'react';
import { ArrowLeft, CheckCircle2, Eye, EyeOff, Loader2, Lock, Mail, User } from 'lucide-react';
import { NexoraLogo } from './NexoraLogo';
import { apiRequest, setAuthToken } from '../lib/api';
import type { ServiceStatus, UserProfile } from '../types';

export type AuthMode = 'login' | 'register' | 'forgot' | 'reset';

interface AuthViewProps {
  initialMode: AuthMode;
  services: ServiceStatus;
  onBack: () => void;
  onAuthenticated: (user: UserProfile, pendingVerificationCode?: string | null) => void;
}

export function AuthView({ initialMode, services, onBack, onAuthenticated }: AuthViewProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [resetTokenPreview, setResetTokenPreview] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);
    setLoading(true);
    try {
      if (mode === 'register') {
        const res = await apiRequest<{ token: string; user: UserProfile; verificationCode?: string }>(
          '/api/auth/register',
          {
            method: 'POST',
            body: JSON.stringify({ email, password, fullName }),
          },
        );
        setAuthToken(res.token);
        onAuthenticated(res.user, res.verificationCode || null);
      } else if (mode === 'login') {
        const res = await apiRequest<{ token: string; user: UserProfile }>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        setAuthToken(res.token);
        onAuthenticated(res.user, null);
      } else if (mode === 'forgot') {
        const res = await apiRequest<{ message: string; resetTokenPreview?: string }>('/api/auth/forgot-password', {
          method: 'POST',
          body: JSON.stringify({ email }),
        });
        setInfoMsg(res.message);
        if (res.resetTokenPreview) {
          setResetTokenPreview(res.resetTokenPreview);
          setResetCode(res.resetTokenPreview);
        }
        setMode('reset');
      } else if (mode === 'reset') {
        const res = await apiRequest<{ message: string }>('/api/auth/reset-password', {
          method: 'POST',
          body: JSON.stringify({ email, token: resetCode, newPassword }),
        });
        setInfoMsg(res.message);
        setResetTokenPreview(null);
        setMode('login');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Une erreur est survenue.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F5F7FA] flex flex-col">
      <header className="bg-white border-b border-[#E2E8F0] px-4 sm:px-6 h-16 flex items-center justify-between">
        <button type="button" onClick={onBack} className="inline-flex items-center gap-2 text-sm text-[#64748B] hover:text-[#111827]">
          <ArrowLeft className="w-4 h-4" />
          <span>Accueil</span>
        </button>
        <NexoraLogo size="sm" />
        <div className="w-16" />
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-4xl bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden shadow-[0_12px_40px_rgba(15,23,42,0.06)] grid lg:grid-cols-12 items-stretch">
          <div className="hidden lg:flex lg:col-span-5 relative flex-col justify-between bg-[#F1F5F9] overflow-hidden">
            <img
              src="/src/assets/images/studio_banner_script_16x9_1798059547898.jpg"
              alt="Espace créatif NEXORA AI"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/85 via-[#0F172A]/45 to-[#0F172A]/20" />
            <div className="relative z-10 p-7 text-white">
              <p className="text-xs font-medium text-[#7DD3FC]">Studio créatif tout-en-un</p>
              <h2 className="text-xl font-bold leading-snug mt-2">
                Créez, traduisez et sonorisez vos vidéos 9:16 en quelques minutes.
              </h2>
            </div>
            <div className="relative z-10 p-7 pt-0 space-y-2.5 text-xs text-white/90">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#00BFFF] shrink-0" />
                <span>30 crédits offerts dès l’inscription</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#00BFFF] shrink-0" />
                <span>8 langues et 8 voix IA studio (4H / 4F)</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#00BFFF] shrink-0" />
                <span>Crédits remboursés automatiquement si échec</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-center">
            <div className="mb-6 text-center">
              <h1 className="text-2xl font-bold text-[#111827] mb-1.5">
                {mode === 'login' && 'Connexion à NEXORA AI'}
                {mode === 'register' && 'Créer votre compte'}
                {mode === 'forgot' && 'Mot de passe oublié'}
                {mode === 'reset' && 'Réinitialiser le mot de passe'}
              </h1>
              <p className="text-sm text-[#64748B]">
                {mode === 'login' && 'Accédez à vos vidéos, scripts et crédits.'}
                {mode === 'register' && 'Recevez 30 crédits de bienvenue immédiatement.'}
                {mode === 'forgot' && 'Saisissez votre adresse e-mail associée.'}
                {mode === 'reset' && 'Entrez le code de vérification et votre nouveau mot de passe.'}
              </p>
            </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
              {error}
            </div>
          )}

          {infoMsg && (
            <div className="mb-4 p-3 rounded-xl bg-[#ECFAFF] border border-[#00BFFF]/30 text-[#0369A1] text-sm">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
                <div>
                  <p>{infoMsg}</p>
                  {resetTokenPreview && (
                    <p className="mt-1.5 font-mono font-semibold text-[#111827] bg-white px-2 py-1 rounded border border-[#E2E8F0] inline-block">
                      {resetTokenPreview}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-[#111827] mb-1.5">Nom complet</label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ex. Aminata Koné"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#E2E8F0] bg-white text-sm text-[#111827] focus:outline-none focus:border-[#00BFFF] focus:ring-2 focus:ring-[#00BFFF]/20"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1.5">Adresse e-mail</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="vous@exemple.com"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#E2E8F0] bg-white text-sm text-[#111827] focus:outline-none focus:border-[#00BFFF] focus:ring-2 focus:ring-[#00BFFF]/20"
                />
              </div>
            </div>

            {(mode === 'login' || mode === 'register') && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-[#111827]">Mot de passe</label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setInfoMsg(null);
                        setMode('forgot');
                      }}
                      className="text-xs text-[#0091EA] hover:underline"
                    >
                      Mot de passe oublié ?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="8 caractères minimum"
                    className="w-full pl-9 pr-11 py-2.5 rounded-xl border border-[#E2E8F0] bg-white text-sm text-[#111827] focus:outline-none focus:border-[#00BFFF] focus:ring-2 focus:ring-[#00BFFF]/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                    title={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[#64748B] hover:text-[#111827] hover:bg-[#F5F7FA] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00BFFF]/40"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            {mode === 'reset' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-[#111827] mb-1.5">Code de vérification</label>
                  <input
                    type="text"
                    required
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value)}
                    placeholder="Code reçu"
                    className="w-full px-3 py-2.5 rounded-xl border border-[#E2E8F0] bg-white text-sm font-mono text-[#111827] focus:outline-none focus:border-[#00BFFF] focus:ring-2 focus:ring-[#00BFFF]/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#111827] mb-1.5">Nouveau mot de passe</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="8 caractères minimum"
                      className="w-full pl-9 pr-11 py-2.5 rounded-xl border border-[#E2E8F0] bg-white text-sm text-[#111827] focus:outline-none focus:border-[#00BFFF] focus:ring-2 focus:ring-[#00BFFF]/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword((prev) => !prev)}
                      aria-label={showNewPassword ? 'Masquer le nouveau mot de passe' : 'Afficher le nouveau mot de passe'}
                      title={showNewPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[#64748B] hover:text-[#111827] hover:bg-[#F5F7FA] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00BFFF]/40"
                    >
                      {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-cyan w-full py-3 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>
                {mode === 'login' && 'Se connecter'}
                {mode === 'register' && 'Créer mon compte'}
                {mode === 'forgot' && 'Générer un code de réinitialisation'}
                {mode === 'reset' && 'Valider le nouveau mot de passe'}
              </span>
            </button>
          </form>

          {(mode === 'login' || mode === 'register') && (
            <div className="mt-5 pt-5 border-t border-[#E2E8F0]">
              <button
                type="button"
                disabled
                title="Activez OAuth Google / Firebase Auth pour activer la connexion Google"
                className="w-full py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F5F7FA] text-xs font-medium text-[#64748B] cursor-not-allowed"
              >
                {services.googleAuthConfigured
                  ? 'Continuer avec Google'
                  : 'Connexion Google — Service non configuré'}
              </button>
            </div>
          )}

          <div className="mt-6 text-center text-sm text-[#64748B]">
            {mode === 'login' ? (
              <>
                Pas encore de compte ?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setInfoMsg(null);
                    setMode('register');
                  }}
                  className="text-[#0091EA] font-semibold hover:underline"
                >
                  S’inscrire
                </button>
              </>
            ) : (
              <>
                Déjà inscrit ?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setInfoMsg(null);
                    setMode('login');
                  }}
                  className="text-[#0091EA] font-semibold hover:underline"
                >
                  Se connecter
                </button>
              </>
            )}
          </div>
          </div>
        </div>
      </main>
    </div>
  );
}
