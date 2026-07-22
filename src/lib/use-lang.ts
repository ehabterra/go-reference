import { useEffect, useState } from 'react';

export type Lang = 'en' | 'ar';

// React islands are not covered by the [data-i18n] sweep in ui.js: that sweep
// runs once on load and once per toggle, so anything React re-renders afterwards
// reverts to English. Islands therefore read the language themselves and
// re-render on the dp:lang event ui.js dispatches.
//
// Starts as 'en' on purpose — the server renders English, so the first client
// render must match it. The effect switches to Arabic after hydration.
export function useLang(): Lang {
  const [lang, setLang] = useState<Lang>('en');

  useEffect(() => {
    const read = () => setLang(document.documentElement.dataset.lang === 'ar' ? 'ar' : 'en');
    read();
    window.addEventListener('dp:lang', read);
    return () => window.removeEventListener('dp:lang', read);
  }, []);

  return lang;
}

/** Pick the Arabic string when it exists and Arabic is active, else the English. */
export function pick(lang: Lang, en: string, ar?: string): string {
  return lang === 'ar' && ar ? ar : en;
}

/** Same, for parallel string lists (checklists). Falls back whole-list. */
export function pickList(lang: Lang, en: string[], ar?: string[]): string[] {
  return lang === 'ar' && ar && ar.length === en.length ? ar : en;
}
