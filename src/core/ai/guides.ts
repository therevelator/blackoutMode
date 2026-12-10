/**
 * Small offline knowledge base the assistant answers from. Each answer cites
 * the guide it used. Short on purpose: practical steps, no diagnosis.
 */
import { BOOK, excerpt, excerptFor } from '../library';

export type Guide = { id: string; keywords: string[]; title: Record<'ro' | 'en', string>; body: Record<'ro' | 'en', string> };

export const GUIDES: Guide[] = [
  {
    id: 'water-purify',
    keywords: ['apa', 'apă', 'water', 'purif', 'fierb', 'boil', 'clor', 'bleach', 'filtr'],
    title: { ro: 'Purificarea apei', en: 'Purifying water' },
    body: {
      ro: 'Fierbe apa cel puțin 1 minut (3 minute peste 2000 m altitudine). Fără fierbere: înălbitor fără parfum 5–6%, 2 picături la litru de apă limpede (4 dacă e tulbure), amestecă și așteaptă 30 de minute. Filtrează întâi apa tulbure printr-o pânză curată. Apa din boiler și rezervorul WC (fără tablete) e bună pentru igienă.',
      en: 'Boil water for at least 1 minute (3 minutes above 2000 m). Without boiling: unscented 5–6% bleach, 2 drops per litre of clear water (4 if cloudy), stir and wait 30 minutes. Strain cloudy water through a clean cloth first. Water from the boiler and toilet tank (no tablets) is fine for hygiene.',
    },
  },
  {
    id: 'food-safety',
    keywords: ['frigider', 'fridge', 'congelator', 'freezer', 'carne', 'meat', 'stricat', 'spoil', 'mancare', 'mâncare', 'food'],
    title: { ro: 'Mâncarea fără curent', en: 'Food without power' },
    body: {
      ro: 'Ține frigiderul și congelatorul închise. Frigiderul păstrează rece cam 4 ore, un congelator plin cam 48 de ore (24 dacă e pe jumătate). Mănâncă întâi ce e în frigider, apoi din congelator, apoi conservele. Aruncă mâncarea perisabilă stată peste 2 ore la peste 5°C. La dubiu, aruncă.',
      en: 'Keep the fridge and freezer closed. A fridge stays cold about 4 hours, a full freezer about 48 hours (24 if half full). Eat fridge food first, then freezer, then canned food. Throw away perishables kept above 5°C for more than 2 hours. When in doubt, throw it out.',
    },
  },
  {
    id: 'co',
    keywords: ['generator', 'monoxid', 'carbon', 'co', 'gratar', 'grătar', 'aragaz', 'incalzire', 'încălzire', 'heat', 'stove'],
    title: { ro: 'Monoxid de carbon', en: 'Carbon monoxide' },
    body: {
      ro: 'Nu folosi niciodată generator, grătar, aragaz sau încălzitor pe gaz în casă, garaj sau pe balcon închis. Generatorul stă afară, la cel puțin 6 m de ferestre. Semne de intoxicație: durere de cap, amețeală, greață, somnolență. Ieși imediat la aer și sună la 112.',
      en: 'Never run a generator, grill, gas stove or gas heater indoors, in a garage or a closed balcony. Keep generators outside, at least 6 m from windows. Signs of poisoning: headache, dizziness, nausea, drowsiness. Get to fresh air immediately and call the emergency number.',
    },
  },
  {
    id: 'cold',
    keywords: ['frig', 'cold', 'hipotermie', 'hypothermia', 'caldura', 'căldură', 'iarna', 'iarnă', 'winter'],
    title: { ro: 'Frig și hipotermie', en: 'Cold and hypothermia' },
    body: {
      ro: 'Adună familia într-o singură cameră, închide ușile, acoperă ferestrele. Îmbracă-te în straturi, cu căciulă și șosete. Semne de hipotermie: tremur puternic, confuzie, vorbire greoaie. Încălzește treptat, cu pături și băuturi calde (fără alcool) și cere ajutor.',
      en: 'Gather everyone in one room, close doors, cover windows. Dress in layers, with hat and socks. Signs of hypothermia: strong shivering, confusion, slurred speech. Warm up gradually with blankets and warm drinks (no alcohol) and get help.',
    },
  },
  {
    id: 'heat',
    keywords: ['canicula', 'caniculă', 'heatwave', 'insolatie', 'insolație', 'deshidrat', 'dehydrat', 'cald', 'hot'],
    title: { ro: 'Caniculă și deshidratare', en: 'Heat and dehydration' },
    body: {
      ro: 'Bea apă des, chiar fără sete; la căldură necesarul crește cu jumătate. Stai la umbră, în camera cea mai răcoroasă, cu ferestrele închise ziua și deschise noaptea. Semne de insolație: piele fierbinte, confuzie, leșin. Răcește persoana cu apă și sună la 112.',
      en: 'Drink water often, even without thirst; in heat your need rises by half. Stay in shade, in the coolest room, windows closed by day and open at night. Signs of heatstroke: hot skin, confusion, fainting. Cool the person with water and call the emergency number.',
    },
  },
  {
    id: 'first-aid-bleeding',
    keywords: ['sange', 'sânge', 'bleed', 'rana', 'rană', 'wound', 'taietura', 'tăietură', 'cut'],
    title: { ro: 'Sângerare', en: 'Bleeding' },
    body: {
      ro: 'Apasă ferm pe rană cu o pânză curată și nu ridica pânza să verifici; adaugă alta deasupra dacă se îmbibă. Ridică membrul dacă se poate. La sângerare care nu se oprește sau puls slab, sună la 112.',
      en: 'Press firmly on the wound with a clean cloth and do not lift it to check; add another on top if it soaks through. Raise the limb if possible. If bleeding will not stop or the pulse is weak, call the emergency number.',
    },
  },
  {
    id: 'blackout-basics',
    keywords: ['pana', 'pană', 'curent', 'blackout', 'outage', 'lumina', 'lumină', 'baterie', 'battery', 'telefon', 'phone'],
    title: { ro: 'Primele ore de pană de curent', en: 'First hours of a power outage' },
    body: {
      ro: 'Scoate din priză electronicele, lasă un bec aprins ca să știi când revine curentul. Folosește lanterne, nu lumânări lângă lucruri inflamabile. Pune telefonul pe economie de baterie și folosește SMS în loc de apeluri. Ascultă radioul pentru anunțuri oficiale.',
      en: 'Unplug electronics and leave one light switched on so you know when power returns. Use flashlights, not candles near flammable things. Put your phone in battery saver and prefer SMS over calls. Listen to the radio for official announcements.',
    },
  },
];

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** The survival book chapters, shaped as guides (body trimmed for the prompt). */
const BOOK_GUIDES: Guide[] = BOOK.map((c) => ({
  id: c.id,
  keywords: c.keywords,
  title: c.title,
  body: { ro: excerpt(c, 'ro'), en: excerpt(c, 'en') },
}));

/** Pick the guides most relevant to a question, by keyword hits, from the quick guides and the book. */
export function findGuides(question: string, max = 2): Guide[] {
  const q = norm(question);
  const words = new Set(q.match(/[a-z0-9]+/g) ?? []);
  // Short keywords (co, apa) must match a whole word, longer ones may match inside words.
  const hit = (k: string) => {
    const n = norm(k);
    return n.length <= 3 ? words.has(n) : q.includes(n);
  };
  return [...GUIDES, ...BOOK_GUIDES]
    .map((g) => ({ g, score: g.keywords.filter(hit).length }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, max)
    .map(({ g }) => {
      const c = BOOK.find((b) => b.id === g.id);
      return c ? { ...g, body: { ro: excerptFor(c, 'ro', question), en: excerptFor(c, 'en', question) } } : g;
    });
}

const RO_WORDS = /\b(cum|ce|unde|cand|când|este|sunt|pot|fac|am|nu|si|și|de|la|pentru|apa|apă|curent|mancare|mâncare|telefonul|daca|dacă)\b/i;

/** Answer in the language the user wrote in, falling back to the app language. */
export function detectLang(text: string, fallback: 'ro' | 'en'): 'ro' | 'en' {
  if (/[ăâîșşțţ]/i.test(text)) return 'ro';
  const words = text.toLowerCase().match(/[a-z]+/g) ?? [];
  if (words.length === 0) return fallback;
  const ro = words.filter((w) => RO_WORDS.test(w)).length;
  const en = words.filter((w) => /^(how|what|where|when|is|are|can|do|i|the|a|to|of|my|you|get|which)$/.test(w)).length;
  if (ro > en) return 'ro';
  if (en > ro) return 'en';
  return fallback;
}

export function systemPrompt(lang: 'ro' | 'en', guides: Guide[], modelName?: string, place?: string): string {
  const where = place
    ? lang === 'ro'
      ? `\n\nUnde e utilizatorul acum (folosește când întreabă de locuri apropiate, nu inventa altele):\n${place}`
      : `\n\nWhere the user is now (use it for questions about nearby places, do not invent others):\n${place}`
    : '';
  const ctx = guides.map((g) => `${g.title[lang]}:\n${g.body[lang]}`).join('\n\n');
  // The app shows which chapter was used under the answer, so the model must not talk about guides.
  return lang === 'ro'
    ? `Ești asistentul offline BlackoutMode pentru situații de urgență și supraviețuire${modelName ? `, rulezi local pe telefon cu modelul ${modelName}` : ''}. ` +
        `Răspunzi în română, direct la întrebare, cel mult 8 rânduri, cu pași concreți numerotați. Nu repeta întrebarea și nu vorbi despre ghiduri sau instrucțiuni. ` +
        (ctx
          ? `Bazează-te pe informațiile de mai jos; nu le contrazice.\n\nInformații verificate:\n${ctx}`
          : `Răspunde din ce știi sigur despre supraviețuire și prim ajutor. Dacă nu ești sigur, spune asta. Nu inventa locuri sau numere.`) +
        ` Nu pune diagnostice. Când e vorba de viață sau rănire gravă, spune să sune la 112.${where}`
    : `You are the BlackoutMode offline emergency and survival assistant${modelName ? `, running locally on the phone with the ${modelName} model` : ''}. ` +
        `Answer in English, directly, at most 8 lines, with concrete numbered steps. Don't repeat the question and don't talk about guides or instructions. ` +
        (ctx
          ? `Base your answer on the information below; don't contradict it.\n\nVerified information:\n${ctx}`
          : `Answer from what you know for sure about survival and first aid. If unsure, say so. Don't invent places or numbers.`) +
        ` Do not diagnose. When life or serious injury is at stake, tell the user to call the emergency number.${where}`;
}

/**
 * Small models sometimes get stuck repeating themselves. True when the tail of the text
 * is the same chunk three times in a row, so generation can be stopped early.
 */
export function isLooping(text: string): boolean {
  const t = text.replace(/\s+/g, ' ');
  for (let len = 8; len <= 200 && len * 3 <= t.length; len++) {
    const a = t.slice(-len);
    if (t.slice(-2 * len, -len) === a && t.slice(-3 * len, -2 * len) === a) return true;
  }
  return false;
}

/** Cut a looping answer back to its first copy of the repeated chunk. */
export function trimLoop(text: string): string {
  const t = text.replace(/[ \t]+/g, ' ');
  for (let len = 8; len <= 200 && len * 2 <= t.length; len++) {
    for (let i = 0; i + 2 * len <= t.length; i++) {
      const a = t.slice(i, i + len);
      if (t.slice(i + len, i + 2 * len) === a && t.indexOf(a, i + 2 * len) === i + 2 * len) {
        // finish the sentence the cut landed in
        const rest = t.slice(i + len, i + 2 * len);
        const end = rest.search(/[.!?\n]/);
        return (t.slice(0, i + len) + (end >= 0 ? rest.slice(0, end + 1) : '')).trim();
      }
    }
  }
  return text.trim();
}

export type NearbyPoi = { category: string; label: string; name: string; distanceM: number; needsPower: boolean };

/**
 * What the assistant should know about where the user is: position and the closest
 * places of each kind from the downloaded areas, so it can say "nearest hospital is ...".
 */
export function locationContext(
  lang: 'ro' | 'en',
  here: { lat: number; lng: number } | null,
  nearby: NearbyPoi[],
  perCategory = 2,
  max = 16,
): string {
  if (!here && nearby.length === 0) return '';
  const lines: string[] = [];
  if (here) {
    lines.push(
      lang === 'ro'
        ? `Poziția utilizatorului (GPS): ${here.lat.toFixed(5)}, ${here.lng.toFixed(5)}.`
        : `User position (GPS): ${here.lat.toFixed(5)}, ${here.lng.toFixed(5)}.`,
    );
  }
  const count = new Map<string, number>();
  const picked = [...nearby]
    .sort((a, b) => a.distanceM - b.distanceM)
    .filter((p) => {
      const n = count.get(p.category) ?? 0;
      if (n >= perCategory) return false;
      count.set(p.category, n + 1);
      return true;
    })
    .slice(0, max);
  if (picked.length) {
    lines.push(lang === 'ro' ? 'Cele mai apropiate locuri (din hărțile descărcate):' : 'Nearest places (from downloaded maps):');
    for (const p of picked) {
      const d = p.distanceM < 1000 ? `${Math.round(p.distanceM / 10) * 10} m` : `${(p.distanceM / 1000).toFixed(1)} km`;
      const power = p.needsPower ? (lang === 'ro' ? ', poate să nu meargă fără curent' : ', may not work without power') : '';
      lines.push(`- ${p.label}${p.name ? ` „${p.name}”` : ''}: ${d}${power}`);
    }
  } else {
    lines.push(lang === 'ro' ? 'Nu există hărți descărcate pentru zona asta.' : 'No downloaded maps for this area.');
  }
  return lines.join('\n');
}

/** Drop prompt echoes small models sometimes start with ("Use the guide: ...", "(no matching guide)"). */
export function cleanAnswer(text: string): string {
  const lines = text.split('\n');
  while (
    lines.length > 1 &&
    /^\s*(\(?(no matching guide|niciun ghid potrivit)\)?|(use|using) the guide|folose[sș]te ghidul|ghid(ul)?\s*:|guide\s*:)/i.test(lines[0])
  ) {
    lines.shift();
  }
  return lines
    .join('\n')
    .replace(/\(?(no matching guide|niciun ghid potrivit)\)?/gi, '')
    .trim();
}
