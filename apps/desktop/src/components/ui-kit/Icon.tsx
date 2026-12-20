import type { ReactNode } from 'react';

/**
 * P04-04 – zentrale Icon-Auswahl aus dem Design-Master.
 * Die Pfade stammen aus den UI_ICONS des unveränderten Masters. Icons sind
 * dekorativ (aria-hidden) und übernehmen die Textfarbe (currentColor).
 */
const ICONS = {
  star: { viewBox: '0 -0.2 24 24', body: <path d="M12 2.8 15 9 21.8 9.9 16.9 14.6 18 21.2 12 18 6 21.2 7.1 14.6 2.2 9.9 9 9Z" /> },
  starFilled: { viewBox: '0 -0.2 24 24', body: <path d="M12 2.8 15 9 21.8 9.9 16.9 14.6 18 21.2 12 18 6 21.2 7.1 14.6 2.2 9.9 9 9Z" fill="currentColor" /> },
  sparkle: { viewBox: '0 0 24 24', body: <path d="M12 4 14.5 9.5 20 12 14.5 14.5 12 20 9.5 14.5 4 12 9.5 9.5Z" /> },
  sparkleFilled: { viewBox: '0 0 24 24', body: <path d="M12 4 14.5 9.5 20 12 14.5 14.5 12 20 9.5 14.5 4 12 9.5 9.5Z" fill="currentColor" /> },
  diamond: { viewBox: '0 0 24 24', body: <path d="M12 3 21 12 12 21 3 12Z" /> },
  diamondDouble: { viewBox: '0 0 24 24', body: <path d="M12 2.5 21.5 12 12 21.5 2.5 12Z M12 7 17 12 12 17 7 12Z" /> },
  circle: { viewBox: '-0.05 -0.05 24 24', body: <><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="3.8" fill="currentColor" /></> },
  target: { viewBox: '-0.05 -0.05 24 24', body: <><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.7" /></> },
  check: { viewBox: '0 0.3 24 24', body: <path d="M4 12 9.5 17.5 20 6.5" /> },
  close: { viewBox: '0 0 24 24', body: <path d="M5.5 5.5 18.5 18.5 M18.5 5.5 5.5 18.5" /> },
  search: { viewBox: '-0.05 -0.05 24 24', body: <><circle cx="10" cy="10" r="5.8" /><path d="m14.2 14.2 5.8 5.8" /></> },
  chevronDown: { viewBox: '0 0.8 24 24', body: <path d="m5 9 7 7 7-7" /> },
  chevronRight: { viewBox: '0.8 0 24 24', body: <path d="m9 5 7 7-7 7" /> },
  arrowRight: { viewBox: '0.35 0 24 24', body: <path d="M3.5 12H20 M14 6 20 12 14 18" /> },
  arrowLeft: { viewBox: '-0.35 0 24 24', body: <path d="M20.5 12H4 M10 6 4 12 10 18" /> },
  plus: { viewBox: '0 0 24 24', body: <path d="M4 12H20 M12 4V20" /> },
  gear: { viewBox: '0 -0.05 24 24', body: <><path d="M9.6 3H14.4L15 5.4 17.2 6.6 19.6 5.9 22 10 20.2 11.6V12.4L22 14 19.6 18.1 17.2 17.4 15 18.6 14.4 21H9.6L9 18.6 6.8 17.4 4.4 18.1 2 14 3.8 12.4V11.6L2 10 4.4 5.9 6.8 6.6 9 5.4Z" /><circle cx="12" cy="12" r="3.2" /></> },
  grid: { viewBox: '0 0 24 24', body: <path d="M4 4H10V10H4Z M14 4H20V10H14Z M4 14H10V20H4Z M14 14H20V20H14Z" /> },
  list: { viewBox: '0 0 24 24', body: <path d="M4 6H20 M4 12H20 M4 18H20" /> },
  flag: { viewBox: '0.45 0 24 24', body: <path d="M5 21V3 M5 4H12L14 7H20V15H12L10 12H5" /> },
} as const;

export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 24, className }: { name: IconName; size?: number; className?: string }) {
  const def = ICONS[name];
  const body: ReactNode = def.body;
  return (
    <svg
      className={className ?? 'ui-icon'}
      xmlns="http://www.w3.org/2000/svg"
      viewBox={def.viewBox}
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
    >
      <g stroke="currentColor" fill="none" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{body}</g>
    </svg>
  );
}
