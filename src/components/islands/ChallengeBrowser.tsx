import { useEffect, useMemo, useState } from 'react';
import RaceChallenge from './RaceChallenge';
import { CHALLENGES, DIFFICULTY_ORDER } from '../../challenges';
import type { Difficulty } from '../../challenges';
import { loadChallenges } from '../../lib/challenge-store';
import { useLang, pick } from '../../lib/use-lang';
import { ui } from '../../i18n/challenge-ui';

// The challenge hub: pick a difficulty, pick a challenge, solve it.
// The registry is imported rather than passed as props — these programs are a
// few KB of Go source each, and serialising all of them into an astro-island
// `props` attribute would put every challenge in the HTML of every visit.

type Filter = Difficulty | 'All';

export default function ChallengeBrowser() {
  const lang = useLang();
  const t = ui(lang);
  const [filter, setFilter] = useState<Filter>('All');
  const [openId, setOpenId] = useState<string | null>(null);
  const [solved, setSolved] = useState<Record<string, unknown>>({});

  useEffect(() => {
    const sync = () => setSolved(loadChallenges());
    sync();
    // RaceChallenge fires dp:chal on solve; storage covers other tabs.
    window.addEventListener('dp:chal', sync);
    window.addEventListener('storage', sync);
    // The hash is the single source of truth for which challenge is open, so
    // this derives state rather than only setting it: no hash (or an unknown
    // one) closes the challenge, which is what makes Back work. popstate is
    // listened to as well as hashchange because pushState-created entries are
    // traversed via popstate.
    const fromHash = () => {
      const raw = location.hash.replace(/^#/, '');
      let id = raw;
      try {
        id = raw ? decodeURIComponent(raw) : '';
      } catch {
        // malformed escape (e.g. "#%") — treat it as no match rather than throw
      }
      setOpenId(CHALLENGES.some((c) => c.id === id) ? id : null);
    };
    fromHash();
    window.addEventListener('hashchange', fromHash);
    window.addEventListener('popstate', fromHash);
    return () => {
      window.removeEventListener('dp:chal', sync);
      window.removeEventListener('storage', sync);
      window.removeEventListener('hashchange', fromHash);
      window.removeEventListener('popstate', fromHash);
    };
  }, []);

  const solvedCount = useMemo(
    () => CHALLENGES.filter((c) => solved[c.id]).length,
    [solved]
  );

  const groups = useMemo(
    () =>
      DIFFICULTY_ORDER.map((d) => ({
        difficulty: d,
        items: CHALLENGES.filter((c) => c.difficulty === d),
      })).filter((g) => g.items.length && (filter === 'All' || filter === g.difficulty)),
    [filter]
  );

  const open = openId ? CHALLENGES.find((c) => c.id === openId) : null;

  function openChallenge(id: string) {
    setOpenId(id);
    // pushState, not replaceState: opening a challenge is a navigation, so Back
    // should return to the list. Keep pathname and query — replaceState('#id')
    // would have dropped any query string.
    history.pushState(null, '', `${location.pathname}${location.search}#${encodeURIComponent(id)}`);
    // Let the challenge paint before scrolling to it.
    requestAnimationFrame(() => {
      document.getElementById('dp-challenge-open')?.scrollIntoView({ block: 'start' });
    });
  }

  function closeChallenge() {
    setOpenId(null);
    history.pushState(null, '', `${location.pathname}${location.search}`);
  }

  if (open) {
    return (
      <div id="dp-challenge-open" className="dp-cbrowse">
        <div className="dp-cbrowse__openbar">
          <button className="dp-btn dp-btn--sm dp-btn--ghost" onClick={closeChallenge}>
            {t.backToAll}
          </button>
          <span className="dp-cbrowse__openmeta">
            <span className={`dp-cbrowse__tier dp-cbrowse__tier--${open.difficulty.toLowerCase()}`}>
              {t[open.difficulty]}
            </span>
            <span className="dp-cbrowse__concept">{pick(lang, open.concept, open.conceptAr)}</span>
          </span>
        </div>
        <h2 className="dp-cbrowse__opentitle">{pick(lang, open.name, open.nameAr)}</h2>
        {/* key resets all per-challenge state when switching */}
        <RaceChallenge key={open.id} {...open} />
        <Nav current={open.id} onPick={openChallenge} lang={lang} t={t} />
      </div>
    );
  }

  return (
    <div className="dp-cbrowse">
      <div className="dp-cbrowse__bar">
        <div className="dp-cbrowse__filters" role="tablist" aria-label={t.filterLabel}>
          {(['All', ...DIFFICULTY_ORDER] as Filter[]).map((f) => {
            const n = f === 'All' ? CHALLENGES.length : CHALLENGES.filter((c) => c.difficulty === f).length;
            return (
              <button
                key={f}
                role="tab"
                aria-selected={filter === f}
                className={`dp-cbrowse__filter${filter === f ? ' is-active' : ''}`}
                onClick={() => setFilter(f)}
              >
                {f === 'All' ? t.all : t[f]} <span>{n}</span>
              </button>
            );
          })}
        </div>
        <span className="dp-cbrowse__progress">
          {t.solvedOf(solvedCount, CHALLENGES.length)}
        </span>
      </div>

      {groups.map((g) => (
        <section key={g.difficulty} className="dp-cbrowse__tiergroup">
          <h2 className="dp-cbrowse__tierhead">
            <span className={`dp-cbrowse__tier dp-cbrowse__tier--${g.difficulty.toLowerCase()}`}>
              {t[g.difficulty]}
            </span>
            <span className="dp-cbrowse__tierblurb">{t.tier[g.difficulty]}</span>
          </h2>
          <ul className="dp-cbrowse__grid">
            {g.items.map((c) => {
              const done = !!solved[c.id];
              return (
                <li key={c.id}>
                  <button
                    className={`dp-cbrowse__card${done ? ' is-solved' : ''}`}
                    onClick={() => openChallenge(c.id)}
                  >
                    <span className="dp-cbrowse__cardtop">
                      <span className="dp-cbrowse__concept">{pick(lang, c.concept, c.conceptAr)}</span>
                      {done && <span className="dp-cbrowse__done">{t.solved}</span>}
                    </span>
                    <strong className="dp-cbrowse__name">{pick(lang, c.name, c.nameAr)}</strong>
                    <span className="dp-cbrowse__blurb">{pick(lang, c.blurb, c.blurbAr)}</span>
                    <span className="dp-cbrowse__go">{done ? t.revisit : t.start} →</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

// Prev/next within the flat registry order, so a reader can work straight through.
function Nav({ current, onPick, lang, t }: { current: string; onPick: (id: string) => void; lang: ReturnType<typeof useLang>; t: ReturnType<typeof ui> }) {
  const i = CHALLENGES.findIndex((c) => c.id === current);
  const prev = i > 0 ? CHALLENGES[i - 1] : null;
  const next = i >= 0 && i < CHALLENGES.length - 1 ? CHALLENGES[i + 1] : null;
  if (!prev && !next) return null;
  return (
    <nav className="dp-cbrowse__pager">
      {prev ? (
        <button className="dp-cbrowse__pagebtn" onClick={() => onPick(prev.id)}>
          <span>{t.prev}</span>
          <strong>{pick(lang, prev.name, prev.nameAr)}</strong>
        </button>
      ) : (
        <span />
      )}
      {next && (
        <button className="dp-cbrowse__pagebtn dp-cbrowse__pagebtn--next" onClick={() => onPick(next.id)}>
          <span>{t.next}</span>
          <strong>{pick(lang, next.name, next.nameAr)}</strong>
        </button>
      )}
    </nav>
  );
}
