export type Lang = 'ro' | 'en';
export type BookGroup = 'aid' | 'water' | 'disaster' | 'outdoor' | 'home';

/**
 * One chapter of the offline survival book. Body format, one item per line:
 * "## " heading, "- " bullet, "! " warning, anything else is a paragraph.
 */
export type Chapter = {
  id: string;
  group: BookGroup;
  icon: string;
  keywords: string[];
  title: Record<Lang, string>;
  body: Record<Lang, string>;
};

export function ch(
  id: string,
  group: BookGroup,
  icon: string,
  keywords: string,
  title: [string, string],
  ro: string,
  en: string,
): Chapter {
  return {
    id,
    group,
    icon,
    keywords: keywords.split(/\s*,\s*/).filter(Boolean),
    title: { ro: title[0], en: title[1] },
    body: { ro: ro.trim(), en: en.trim() },
  };
}
