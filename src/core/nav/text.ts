import type { Lang } from '@/i18n/strings';

import type { ManeuverType, Step } from './instructions';

const VERB: Record<Lang, Record<ManeuverType, string>> = {
  ro: {
    depart: 'Pornește',
    straight: 'Mergi înainte',
    'slight-left': 'Ține stânga',
    'slight-right': 'Ține dreapta',
    left: 'Virează la stânga',
    right: 'Virează la dreapta',
    'sharp-left': 'Virează strâns la stânga',
    'sharp-right': 'Virează strâns la dreapta',
    uturn: 'Întoarce',
    arrive: 'Ai ajuns la destinație',
  },
  en: {
    depart: 'Start',
    straight: 'Continue straight',
    'slight-left': 'Keep left',
    'slight-right': 'Keep right',
    left: 'Turn left',
    right: 'Turn right',
    'sharp-left': 'Turn sharp left',
    'sharp-right': 'Turn sharp right',
    uturn: 'Make a U-turn',
    arrive: 'You have arrived',
  },
};

export function formatDistance(m: number, lang: Lang): string {
  if (m >= 1000) return `${(m / 1000).toFixed(m >= 10_000 ? 0 : 1).replace('.', lang === 'ro' ? ',' : '.')} km`;
  return `${Math.round(m / 10) * 10} m`;
}

export function stepText(step: Step, lang: Lang): string {
  const verb = VERB[lang][step.type];
  if (step.type === 'arrive' || !step.street) return verb;
  const onto = lang === 'ro' ? 'pe' : step.type === 'depart' ? 'on' : 'onto';
  return `${verb} ${onto} ${step.street}`;
}

/** Spoken form: "În 150 m, virează la dreapta pe Strada X". */
export function spokenText(step: Step, distanceM: number, lang: Lang): string {
  const base = stepText(step, lang);
  if (distanceM < 40) return base;
  const pre = lang === 'ro' ? `În ${formatDistance(distanceM, lang)}, ` : `In ${formatDistance(distanceM, lang)}, `;
  return pre + base.charAt(0).toLowerCase() + base.slice(1);
}
