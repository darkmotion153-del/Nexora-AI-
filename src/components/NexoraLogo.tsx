interface NexoraLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function NexoraLogo({ size = 'md', className = '' }: NexoraLogoProps) {
  const iconSize = size === 'sm' ? 24 : size === 'lg' ? 36 : 28;
  const textClass =
    size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg';

  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none ${className}`}>
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="nexoraCyanGrad" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#00BFFF" />
            <stop offset="100%" stopColor="#0077E6" />
          </linearGradient>
        </defs>
        <rect width="36" height="36" rx="10" fill="url(#nexoraCyanGrad)" />
        <path
          d="M11 25V11L21.5 23.2V11"
          stroke="#FFFFFF"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M25.5 14.5L29 18L25.5 21.5"
          stroke="#FFFFFF"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span
        className={`${textClass} font-bold tracking-tight text-[#111827]`}
        style={{ fontFamily: 'var(--font-display)' }}
      >
        NEXORA <span className="text-[#0091EA]">AI</span>
      </span>
    </span>
  );
}
