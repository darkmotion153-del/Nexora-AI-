import { useEffect, useState } from 'react';
import { ChevronRight, Globe2, Lock, RefreshCw, ShieldCheck, X } from 'lucide-react';

interface ProofMessage {
  id: string;
  title: string;
  detail: string;
  meta: string;
  icon: typeof ShieldCheck;
}

const PROOF_MESSAGES: ProofMessage[] = [
  {
    id: 'credits',
    title: '30 crédits offerts à l’inscription',
    detail: 'Testez la création vidéo, les scripts et les voix IA sans carte bancaire.',
    meta: 'Garantie d’essai · NEXORA AI',
    icon: ShieldCheck,
  },
  {
    id: 'refund',
    title: 'Crédits protégés en cas d’erreur',
    detail: 'Si un traitement IA échoue, le montant est automatiquement recrédité sur votre solde.',
    meta: 'Protection transparente',
    icon: RefreshCw,
  },
  {
    id: 'languages',
    title: '8 langues avec voix studio et SRT',
    detail: 'Traduisez vos vidéos verticales 9:16 en français, anglais, espagnol, arabe et plus.',
    meta: 'Export MP4 & WAV',
    icon: Globe2,
  },
  {
    id: 'privacy',
    title: 'Espace personnel strictement isolé',
    detail: 'Vos vidéos, scripts et réglages restent privés et supprimables en un clic.',
    meta: 'Confidentialité intégrée',
    icon: Lock,
  },
];

interface TrustProofNotificationProps {
  onTryNow?: () => void;
}

export function TrustProofNotification({ onTryNow }: TrustProofNotificationProps) {
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const showTimer = window.setTimeout(() => {
      setVisible(true);
    }, 900);
    return () => window.clearTimeout(showTimer);
  }, []);

  useEffect(() => {
    if (!visible || dismissed || paused) return;
    const rotateTimer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % PROOF_MESSAGES.length);
    }, 6500);
    return () => window.clearInterval(rotateTimer);
  }, [visible, dismissed, paused]);

  if (dismissed || !visible) return null;

  const item = PROOF_MESSAGES[index];
  const Icon = item.icon;

  return (
    <aside
      role="status"
      aria-live="polite"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="fixed bottom-4 left-4 z-30 hidden sm:flex w-[320px] max-w-[calc(100vw-2rem)] bg-white border border-[#E2E8F0] rounded-2xl p-4 shadow-[0_12px_32px_rgba(15,23,42,0.08)] flex-col gap-2.5 transition-all duration-200"
    >
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-[#ECFAFF] text-[#0091EA] flex items-center justify-center shrink-0">
          <Icon className="w-4 h-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold text-[#111827] leading-snug">{item.title}</p>
          <p className="text-xs text-[#64748B] mt-0.5 leading-relaxed">{item.detail}</p>
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Fermer la notification"
          className="p-1 rounded-lg text-[#94A3B8] hover:text-[#111827] hover:bg-[#F5F7FA] transition-colors shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="pt-2 border-t border-[#E2E8F0] flex items-center justify-between gap-2 text-[11px]">
        <span className="text-[#64748B] tabular-nums">
          {item.meta} · {index + 1}/{PROOF_MESSAGES.length}
        </span>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIndex((prev) => (prev + 1) % PROOF_MESSAGES.length)}
            className="text-[#64748B] hover:text-[#111827] font-medium whitespace-nowrap"
          >
            Suivant
          </button>
          {onTryNow && (
            <button
              type="button"
              onClick={onTryNow}
              className="text-[#0091EA] font-semibold hover:underline inline-flex items-center gap-0.5 whitespace-nowrap"
            >
              <span>Essayer</span>
              <ChevronRight className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
