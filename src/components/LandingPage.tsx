import { useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Film,
  Globe2,
  Layers,
  Mic,
  SlidersHorizontal,
  Subtitles,
  X,
} from 'lucide-react';
import { NexoraLogo } from './NexoraLogo';
import { ShowcaseVideos9x16 } from './ShowcaseVideos9x16';
import { TrustProofNotification } from './TrustProofNotification';
import type { Plan } from '../types';

interface LandingPageProps {
  plans: Plan[];
  onOpenAuth: (mode: 'login' | 'register') => void;
}

const HERO_IMG = '/src/assets/images/hero_nexora_studio_1797951394870.jpg';
const BEFORE_IMG = '/src/assets/images/demo_before_frame_1797951396453.jpg';
const AFTER_IMG = '/src/assets/images/demo_after_frame_1797951395229.jpg';
const AVATAR_IMG = '/src/assets/images/avatar_creator_pro_1797951395227.jpg';

const FAQ_ITEMS = [
  {
    q: 'Comment fonctionne la transformation de plusieurs vidéos courtes ?',
    a: 'Importez vos clips MP4, MOV ou WebM (ou collez un lien vidéo compatible). Notre IA analyse les séquences, propose la suppression des silences, structure l’enchaînement et génère les sous-titres synchronisés avant l’exportation.',
  },
  {
    q: 'Les paiements Orange Money, Mobile Money et Stripe sont-ils actifs ?',
    a: 'L’architecture prend en charge Stripe ainsi que les prestataires Mobile Money / Orange Money pour l’Afrique de l’Ouest. Les paiements réels ne sont déclenchés qu’une fois les clés API du prestataire configurées côté serveur ; aucune transaction n’est simulée.',
  },
  {
    q: 'Puis-je traduire une vidéo française dans d’autres langues ?',
    a: 'Oui. Le Traducteur vidéo et Viral Remix adaptent vos scripts et sous-titres en 8 langues : français, anglais, espagnol, allemand, portugais, italien, arabe et japonais. Vous pouvez aussi générer une narration avec 8 voix IA studio (4 homme et 4 femme).',
  },
  {
    q: 'Comment fonctionne le système de crédits ?',
    a: 'Chaque opération consomme un nombre de crédits défini de façon transparente (par exemple 10 crédits pour une création vidéo ou 1 crédit pour un script). Si un traitement échoue ou n’est pas configuré, vos crédits sont automatiquement remboursés.',
  },
  {
    q: 'La suppression des sous-titres incrustés est-elle garantie sur toutes les vidéos ?',
    a: 'Non. La suppression de texte incrusté repose sur un service externe d’inpainting vidéo. Lorsqu’il n’est pas connecté, la plateforme l’indique clairement sans prétendre supprimer parfaitement tous les textes.',
  },
];

export function LandingPage({ plans, onOpenAuth }: LandingPageProps) {
  const [sliderPos, setSliderPos] = useState(52);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [currency, setCurrency] = useState<'EUR' | 'XOF'>('EUR');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [legalModal, setLegalModal] = useState<'mentions' | 'privacy' | null>(null);

  return (
    <div className="min-h-screen bg-white text-[#111827]">
      {/* Top Bar Contract: 3 zones (Wordmark | Nav links | 1 Primary CTA) */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a href="#top" className="shrink-0">
            <NexoraLogo size="md" />
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#64748B]">
            <a href="#fonctionnalites" className="hover:text-[#111827] transition-colors whitespace-nowrap shrink-0">
              Fonctionnalités
            </a>
            <a href="#demo" className="hover:text-[#111827] transition-colors whitespace-nowrap shrink-0">
              Avant / Après
            </a>
            <a href="#galerie" className="hover:text-[#111827] transition-colors whitespace-nowrap shrink-0">
              Galerie
            </a>
            <a href="#tarifs" className="hover:text-[#111827] transition-colors whitespace-nowrap shrink-0">
              Tarifs
            </a>
            <a href="#faq" className="hover:text-[#111827] transition-colors whitespace-nowrap shrink-0">
              FAQ
            </a>
          </nav>

          <button
            type="button"
            onClick={() => onOpenAuth('register')}
            className="btn-cyan px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0"
          >
            Commencer gratuitement
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section id="top" className="relative bg-white overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-16 lg:pt-20 lg:pb-24">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-medium text-[#0091EA] mb-4">
                NEXORA AI · Transforme tes vidéos. Multiplie tes possibilités.
              </p>
              <h1
                className="text-[#111827] font-bold tracking-tight leading-[1.08] mb-6"
                style={{ fontSize: 'clamp(2.25rem, 4.2vw, 3.6rem)' }}
              >
                Transforme tes vidéos en contenus viraux grâce à l’intelligence artificielle.
              </h1>
              <p className="text-base sm:text-lg text-[#64748B] leading-relaxed max-w-xl mb-8">
                Importe tes vidéos, laisse notre IA les transformer et crée des contenus optimisés pour toutes les plateformes sociales.
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onOpenAuth('register')}
                  className="btn-cyan px-6 py-3 rounded-xl text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <span>Commencer gratuitement</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('login')}
                  className="px-6 py-3 rounded-xl text-sm font-semibold text-[#111827] bg-[#F5F7FA] border border-[#E2E8F0] hover:bg-[#E2E8F0]/60 transition-colors whitespace-nowrap shrink-0"
                >
                  Se connecter
                </button>
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#64748B]">
                <span>30 crédits offerts à l’inscription</span>
                <span aria-hidden="true">·</span>
                <span>MP4, MOV et WebM</span>
                <span aria-hidden="true">·</span>
                <span>Formats 9:16, 16:9 et 1:1</span>
              </div>
            </div>

            <div className="lg:col-span-6 flex">
              <div className="relative w-full rounded-2xl overflow-hidden border border-[#E2E8F0] bg-[#F5F7FA] shadow-[0_12px_40px_rgba(15,23,42,0.06)]">
                <img
                  src={HERO_IMG}
                  alt="Poste de montage vidéo moderne NEXORA AI en thème clair"
                  referrerPolicy="no-referrer"
                  className="w-full h-full min-h-[280px] object-cover"
                />
              </div>
            </div>
          </div>

          {/* Quiet Value Strip */}
          <div className="mt-14 pt-8 border-t border-[#E2E8F0] grid grid-cols-2 lg:grid-cols-4 gap-8">
            <div>
              <p className="text-2xl font-bold text-[#111827] tabular-nums">5 étapes</p>
              <p className="text-sm text-[#64748B] mt-1">De l’import à l’export guidé</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-[#111827] tabular-nums">8 langues</p>
              <p className="text-sm text-[#64748B] mt-1">FR, EN, ES, DE, PT, IT, AR et JA</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-[#111827] tabular-nums">8 voix IA</p>
              <p className="text-sm text-[#64748B] mt-1">4 voix homme & 4 voix femme studio</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-[#111827] tabular-nums">100 % clair</p>
              <p className="text-sm text-[#64748B] mt-1">Crédits suivis et remboursés si échec</p>
            </div>
          </div>
        </div>
      </section>

      {/* Avant / Après Interactive Demo */}
      <section id="demo" className="bg-[#F5F7FA] border-y border-[#E2E8F0] py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#111827] mb-3">
              Démonstration avant et après montage
            </h2>
            <p className="text-[#64748B] text-base leading-relaxed">
              Déplacez le curseur pour comparer une prise brute issue d’un smartphone avec un rendu calibré pour la diffusion sociale (exemple illustratif).
            </p>
          </div>

          <div className="card-light p-4 sm:p-6">
            <div className="relative w-full aspect-[16/9] sm:aspect-[16/8] rounded-xl overflow-hidden bg-[#E2E8F0] select-none">
              <img
                src={AFTER_IMG}
                alt="Rendu vidéo après optimisation NEXORA AI"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div
                className="absolute inset-0 overflow-hidden"
                style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
              >
                <img
                  src={BEFORE_IMG}
                  alt="Prise de vue brute avant montage"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Labels */}
              <span className="absolute top-4 left-4 bg-white/95 text-[#111827] text-xs font-semibold px-3 py-1.5 rounded-lg border border-[#E2E8F0]">
                Avant · Rush brut
              </span>
              <span className="absolute top-4 right-4 bg-white/95 text-[#0091EA] text-xs font-semibold px-3 py-1.5 rounded-lg border border-[#00BFFF]/40">
                Après · Montage NEXORA
              </span>

              {/* Handle line */}
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-[#00BFFF] pointer-events-none"
                style={{ left: `${sliderPos}%` }}
              >
                <div className="w-10 h-10 -ml-5 absolute top-1/2 -translate-y-1/2 rounded-full bg-white border-2 border-[#00BFFF] shadow-md flex items-center justify-center text-[#0091EA]">
                  <SlidersHorizontal className="w-4 h-4" />
                </div>
              </div>

              <input
                type="range"
                min={5}
                max={95}
                value={sliderPos}
                onChange={(e) => setSliderPos(Number(e.target.value))}
                aria-label="Comparer avant et après montage"
                className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
              />
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-4 text-sm text-[#64748B]">
              <span>Découpage des silences · Sous-titres synchronisés · Recadrage 9:16, 16:9 ou 1:1</span>
              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="text-[#0091EA] font-semibold hover:underline whitespace-nowrap shrink-0"
              >
                Tester sur mes vidéos
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities Asymmetric Bento */}
      <section id="fonctionnalites" className="py-16 lg:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#111827] mb-3">
              Une suite complète pour produire plus vite
            </h2>
            <p className="text-[#64748B] text-base leading-relaxed">
              Chaque module communique directement avec votre bibliothèque et votre solde de crédits.
            </p>
          </div>

          <div className="grid md:grid-cols-12 gap-6">
            <article className="md:col-span-7 card-light p-8 flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 rounded-xl bg-[#E0F7FF] text-[#0091EA] flex items-center justify-center mb-5">
                  <Film className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-bold text-[#111827] mb-2">
                  01. Création vidéo et montage automatique IA
                </h3>
                <p className="text-[#64748B] leading-relaxed">
                  Importez un ou plusieurs clips depuis votre téléphone ou votre ordinateur. L’IA propose la structure des scènes, les coupes de silences, le rythme des transitions et un aperçu prêt à exporter en MP4 ou WebM.
                </p>
              </div>
              <div className="mt-6 pt-5 border-t border-[#E2E8F0] flex flex-wrap gap-x-4 gap-y-2 text-xs text-[#64748B]">
                <span>Import multi-clips</span>
                <span aria-hidden="true">·</span>
                <span>Analyse FFmpeg API</span>
                <span aria-hidden="true">·</span>
                <span>Barre de progression réelle</span>
              </div>
            </article>

            <article className="md:col-span-5 card-soft p-8 flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 rounded-xl bg-white border border-[#E2E8F0] text-[#0091EA] flex items-center justify-center mb-5">
                  <Globe2 className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-bold text-[#111827] mb-2">
                  02. Viral Remix multilingue
                </h3>
                <p className="text-[#64748B] leading-relaxed">
                  Déclinez un script ou une vidéo dans 8 langues (FR, EN, ES, DE, PT, IT, AR, JA) avec sous-titres synchronisés et 4 types de voix off dédiées.
                </p>
              </div>
              <p className="mt-6 text-xs text-[#64748B]">Export individuel ou groupé</p>
            </article>

            <article className="md:col-span-4 card-soft p-8">
              <div className="w-10 h-10 rounded-xl bg-white border border-[#E2E8F0] text-[#0091EA] flex items-center justify-center mb-5">
                <Subtitles className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-[#111827] mb-2">
                03. Sous-titres IA dynamiques
              </h3>
              <p className="text-sm text-[#64748B] leading-relaxed">
                Transcription audio automatique, mise en évidence des mots-clés, polices et couleurs personnalisables, puis export SRT direct.
              </p>
            </article>

            <article className="md:col-span-4 card-light p-8">
              <div className="w-10 h-10 rounded-xl bg-[#E0F7FF] text-[#0091EA] flex items-center justify-center mb-5">
                <Mic className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-[#111827] mb-2">
                04. Voix IA et scripts intégrés
              </h3>
              <p className="text-sm text-[#64748B] leading-relaxed">
                Générez un script complet puis convertissez-le en narration audio WAV téléchargeable. Prise en charge ElevenLabs prête côté serveur.
              </p>
            </article>

            <article className="md:col-span-4 card-soft p-8">
              <div className="w-10 h-10 rounded-xl bg-white border border-[#E2E8F0] text-[#0091EA] flex items-center justify-center mb-5">
                <Layers className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-[#111827] mb-2">
                05. Éditeur timeline multipiste
              </h3>
              <p className="text-sm text-[#64748B] leading-relaxed">
                Découpez, déplacez, zoomez, ajoutez vos textes, ajustez vitesse et volume avec annulation et rétablissement sur ordinateur et mobile.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* Gallery */}
      <section id="galerie" className="py-16 lg:py-24 bg-[#F5F7FA] border-y border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
            <div className="max-w-xl">
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#111827] mb-2">
                3 exemples de vidéos 9:16 avec voix IA
              </h2>
              <p className="text-[#64748B]">
                Lancez chaque vidéo verticale directement ci-dessous pour écouter la voix IA et observer les sous-titres synchronisés.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenAuth('register')}
              className="btn-cyan px-5 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0"
            >
              Créer ma première vidéo
            </button>
          </div>

          <ShowcaseVideos9x16 onAction={() => onOpenAuth('register')} />
        </div>
      </section>

      {/* Pricing */}
      <section id="tarifs" className="py-16 lg:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="max-w-xl">
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#111827] mb-3">
                Tarifs et abonnements transparents
              </h2>
              <p className="text-[#64748B]">
                Choisissez votre cadence et votre devise. Paiements réels activables via Stripe, Orange Money et Mobile Money.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center p-1 bg-[#F5F7FA] border border-[#E2E8F0] rounded-lg">
                <button
                  type="button"
                  onClick={() => setBillingCycle('monthly')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    billingCycle === 'monthly' ? 'bg-white text-[#111827] shadow-sm' : 'text-[#64748B]'
                  }`}
                >
                  Mensuel
                </button>
                <button
                  type="button"
                  onClick={() => setBillingCycle('yearly')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    billingCycle === 'yearly' ? 'bg-white text-[#111827] shadow-sm' : 'text-[#64748B]'
                  }`}
                >
                  Annuel (-20 %)
                </button>
              </div>
              <div className="inline-flex items-center p-1 bg-[#F5F7FA] border border-[#E2E8F0] rounded-lg">
                <button
                  type="button"
                  onClick={() => setCurrency('EUR')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    currency === 'EUR' ? 'bg-white text-[#111827] shadow-sm' : 'text-[#64748B]'
                  }`}
                >
                  EUR
                </button>
                <button
                  type="button"
                  onClick={() => setCurrency('XOF')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    currency === 'XOF' ? 'bg-white text-[#111827] shadow-sm' : 'text-[#64748B]'
                  }`}
                >
                  FCFA
                </button>
              </div>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {plans.map((plan) => {
              const isPro = plan.id === 'pro';
              const price =
                currency === 'EUR'
                  ? `${billingCycle === 'monthly' ? plan.priceMonthlyEur : plan.priceYearlyEur} €`
                  : `${(billingCycle === 'monthly' ? plan.priceMonthlyXof : plan.priceYearlyXof).toLocaleString('fr-FR')} FCFA`;
              return (
                <div
                  key={plan.id}
                  className={`rounded-2xl p-8 flex flex-col justify-between bg-white border ${
                    isPro
                      ? 'border-[#00BFFF] shadow-[0_8px_30px_rgba(0,191,255,0.12)]'
                      : 'border-[#E2E8F0] shadow-[0_1px_3px_rgba(15,23,42,0.04)]'
                  }`}
                >
                  <div>
                    <p className="text-xs font-semibold text-[#0091EA] mb-1">{plan.targetAudience}</p>
                    <h3 className="text-2xl font-bold text-[#111827] mb-4">{plan.name}</h3>
                    <div className="flex items-baseline gap-2 mb-6">
                      <span className="text-4xl font-bold text-[#111827] tabular-nums">{price}</span>
                      <span className="text-sm text-[#64748B]">/ mois</span>
                    </div>
                    <p className="text-xs text-[#64748B] pb-5 mb-5 border-b border-[#E2E8F0] tabular-nums">
                      {plan.monthlyCredits.toLocaleString('fr-FR')} crédits mensuels · Export max {plan.maxResolution}
                    </p>
                    <ul className="space-y-3 mb-8">
                      {plan.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2.5 text-sm text-[#111827]">
                          <Check className="w-4 h-4 text-[#0091EA] mt-0.5 shrink-0" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenAuth('register')}
                    className={`w-full py-3 rounded-xl text-sm font-semibold transition-colors ${
                      isPro
                        ? 'btn-cyan'
                        : 'bg-[#F5F7FA] text-[#111827] border border-[#E2E8F0] hover:bg-[#E2E8F0]/70'
                    }`}
                  >
                    Choisir {plan.name}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Testimonials (explicitly labeled as fictional examples) */}
      <section className="py-16 bg-[#F5F7FA] border-y border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] mb-2">
              Exemples de retours utilisateurs
            </h2>
            <p className="text-xs text-[#64748B]">
              Mention de transparence : les témoignages ci-dessous sont présentés à titre d’exemples fictifs d’usage.
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            <div className="card-light p-6">
              <p className="text-sm text-[#111827] leading-relaxed mb-5">
                « En réunissant mes rushes smartphone dans le créateur de vidéo et les sous-titres synchronisés, je prépare une semaine de contenus courts en une matinée. »
              </p>
              <div className="flex items-center gap-3">
                <img
                  src={AVATAR_IMG}
                  alt="Portrait exemple utilisateur"
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-full object-cover border border-[#E2E8F0]"
                />
                <div>
                  <p className="text-sm font-semibold text-[#111827]">Ibrahim Traoré (Exemple fictif)</p>
                  <p className="text-xs text-[#64748B]">Créateur e-commerce · Abidjan</p>
                </div>
              </div>
            </div>

            <div className="card-light p-6">
              <p className="text-sm text-[#111827] leading-relaxed mb-5">
                « Viral Remix nous permet d’adapter rapidement nos scripts français en anglais et en espagnol tout en gardant un ton naturel pour nos clients. »
              </p>
              <div>
                <p className="text-sm font-semibold text-[#111827]">Clara Benali (Exemple fictif)</p>
                <p className="text-xs text-[#64748B]">Responsable contenu · Lyon</p>
              </div>
            </div>

            <div className="card-light p-6">
              <p className="text-sm text-[#111827] leading-relaxed mb-5">
                « Le système de crédits clair et le remboursement automatique en cas d’erreur rassurent toute notre équipe avant de lancer nos productions. »
              </p>
              <div>
                <p className="text-sm font-semibold text-[#111827]">Moussa Diallo (Exemple fictif)</p>
                <p className="text-xs text-[#64748B]">Fondateur d’agence · Dakar</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-16 lg:py-24 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold tracking-tight text-[#111827] mb-8 text-center">
            Questions fréquentes
          </h2>
          <div className="divide-y divide-[#E2E8F0] border-y border-[#E2E8F0]">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full py-5 flex items-center justify-between gap-4 text-left"
                  >
                    <span className="font-semibold text-[#111827] text-sm sm:text-base">{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#64748B] shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="pb-5 text-sm text-[#64748B] leading-relaxed">{item.a}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-16 bg-[#F5F7FA] border-t border-[#E2E8F0]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold tracking-tight text-[#111827] mb-4">
            Prêt à transformer vos vidéos avec NEXORA AI ?
          </h2>
          <p className="text-[#64748B] mb-8">
            Créez votre espace personnel en quelques secondes et accédez immédiatement aux outils IA.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => onOpenAuth('register')}
              className="btn-cyan px-7 py-3.5 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0"
            >
              Commencer gratuitement
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="px-7 py-3.5 rounded-xl text-sm font-semibold bg-white text-[#111827] border border-[#E2E8F0] hover:bg-[#E2E8F0]/60 whitespace-nowrap shrink-0"
            >
              Se connecter
            </button>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="bg-white border-t border-[#E2E8F0] py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <NexoraLogo size="sm" />
          <div className="flex flex-wrap items-center gap-6 text-xs text-[#64748B]">
            <button type="button" onClick={() => setLegalModal('mentions')} className="hover:text-[#111827]">
              Mentions légales
            </button>
            <button type="button" onClick={() => setLegalModal('privacy')} className="hover:text-[#111827]">
              Politique de confidentialité
            </button>
            <span>© {new Date().getFullYear()} NEXORA AI</span>
          </div>
        </div>
      </footer>

      {legalModal && (
        <div className="fixed inset-0 z-50 bg-[#0F172A]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#E2E8F0] max-w-lg w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-[#111827]">
                {legalModal === 'mentions' ? 'Mentions légales' : 'Politique de confidentialité'}
              </h3>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="p-1.5 rounded-lg text-[#64748B] hover:bg-[#F5F7FA]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {legalModal === 'mentions' ? (
              <div className="space-y-3 text-sm text-[#64748B] leading-relaxed">
                <p>
                  <strong className="text-[#111827]">Éditeur :</strong> Plateforme SaaS NEXORA AI. Tous les contenus, designs et marques affichés sont originaux et indépendants.
                </p>
                <p>
                  <strong className="text-[#111827]">Droits sur les médias :</strong> L’utilisateur déclare détenir les droits nécessaires sur les vidéos, pistes audio et voix importées ou clonées avec consentement explicite.
                </p>
              </div>
            ) : (
              <div className="space-y-3 text-sm text-[#64748B] leading-relaxed">
                <p>
                  Chaque compte utilisateur dispose d’un espace strictement isolé. Vos clés API externes restent exclusivement stockées côté serveur et ne sont jamais transmises au navigateur.
                </p>
                <p>
                  Vous pouvez modifier vos informations personnelles ou supprimer définitivement votre compte et vos données depuis l’onglet Paramètres de votre tableau de bord.
                </p>
              </div>
            )}
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="btn-cyan px-4 py-2 rounded-lg text-sm font-semibold"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
      <TrustProofNotification onTryNow={() => onOpenAuth('register')} />
    </div>
  );
}
