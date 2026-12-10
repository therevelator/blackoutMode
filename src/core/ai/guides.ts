/**
 * Small offline knowledge base the assistant answers from. Each answer cites
 * the guide it used. Short on purpose: practical steps, no diagnosis.
 */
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

/** Pick the guides most relevant to a question, by keyword hits. */
export function findGuides(question: string, max = 2): Guide[] {
  const q = norm(question);
  return GUIDES.map((g) => ({ g, score: g.keywords.filter((k) => q.includes(norm(k))).length }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, max)
    .map((x) => x.g);
}

export function systemPrompt(lang: 'ro' | 'en', guides: Guide[]): string {
  const ctx = guides.map((g) => `[${g.title[lang]}]\n${g.body[lang]}`).join('\n\n');
  return lang === 'ro'
    ? `Ești asistentul offline BlackoutMode pentru situații de urgență. Răspunzi scurt, în română, cu pași practici. ` +
        `Pentru sfaturi de siguranță sau medicale folosește doar ghidurile de mai jos și spune din ce ghid ai luat informația. ` +
        `Nu pune diagnostice. Când e vorba de viață sau rănire gravă, spune să sune la 112.\n\nGhiduri:\n${ctx || '(niciun ghid potrivit)'}`
    : `You are the BlackoutMode offline emergency assistant. Answer briefly in English with practical steps. ` +
        `For safety or medical advice use only the guides below and say which guide you used. ` +
        `Do not diagnose. When life or serious injury is at stake, tell the user to call the emergency number.\n\nGuides:\n${ctx || '(no matching guide)'}`;
}
