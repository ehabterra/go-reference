// The game layer: XP, levels and ranks, derived entirely from state the site
// already keeps (and already syncs across devices):
//   dp-progress  — pages marked learned        → 10 XP each
//   dp-chal      — "fix the bug" puzzles solved → 25 XP each
//   dp-streak    — the daily learning streak     (shown, not scored)
// Nothing new is stored except the highest level already celebrated, so a
// level-up banner fires once, not on every visit.
import { t } from '../lib/i18n-client.js';
import { loadChallenges } from '../lib/challenge-store.js';
import { currentStreak } from '../lib/streak-store';

export const XP_PAGE = 10;
export const XP_BUG = 25;
const SEEN_KEY = 'dp-lvl-seen';

// Level L starts at 25·L·(L−1) XP: 0, 50, 150, 300, 500, 750, … — early
// levels come quickly, later ones need a real dig.
export function levelFor(xp) {
  return Math.max(1, Math.floor((1 + Math.sqrt(1 + xp / 6.25)) / 2));
}
export function levelStart(level) {
  return 25 * level * (level - 1);
}

const RANKS = [
  ['rank.1', 'Hatchling'],
  ['rank.2', 'Sprout Digger'],
  ['rank.3', 'Burrower'],
  ['rank.4', 'Tunneler'],
  ['rank.5', 'Channel Runner'],
  ['rank.6', 'Goroutine Wrangler'],
  ['rank.7', 'Heap Spelunker'],
  ['rank.8', 'Scheduler Whisperer'],
  ['rank.9', 'Deep Delver'],
  ['rank.10', 'Gopher Sage'],
  ['rank.11', 'Master Gopher'],
];
export function rankFor(level) {
  const [key, name] = RANKS[Math.min(level, RANKS.length) - 1];
  return t(key, name);
}

function learnedSet() {
  try { return new Set(JSON.parse(localStorage.getItem('dp-progress') || '[]')); } catch { return new Set(); }
}

export function stats() {
  const learned = learnedSet();
  const bugs = Object.keys(loadChallenges()).length;
  const xp = learned.size * XP_PAGE + bugs * XP_BUG;
  const level = levelFor(xp);
  const from = levelStart(level);
  const to = levelStart(level + 1);
  return {
    learned, pages: learned.size, bugs, xp, level,
    into: xp - from, span: to - from, pct: Math.round(((xp - from) / (to - from)) * 100),
    streak: currentStreak().c,
  };
}

function setText(sel, text) {
  document.querySelectorAll(sel).forEach((el) => { el.textContent = text; });
}

function render() {
  const s = stats();
  const rank = rankFor(s.level);

  document.querySelectorAll('[data-dp-xp-chip]').forEach((chip) => {
    chip.style.setProperty('--p', s.pct + '%');
    chip.title = `${rank} · ${s.xp} XP`;
    chip.setAttribute('aria-label', `${t('game.level', 'Level')} ${s.level}, ${rank}, ${s.xp} XP`);
  });
  setText('[data-dp-lvl]', String(s.level));
  setText('[data-dp-rank]', rank);
  setText('[data-dp-xp]', `${s.xp} XP`);
  setText('[data-dp-xp-next]', `${s.span - s.into} XP ${t('game.toNext', 'to next level')}`);
  setText('[data-dp-stat-pages]', String(s.pages));
  setText('[data-dp-stat-bugs]', String(s.bugs));
  setText('[data-dp-stat-streak]', String(s.streak));
  document.querySelectorAll('[data-dp-xpbar]').forEach((el) => el.style.setProperty('--p', s.pct + '%'));

  // strata: each track's ring fills with its share of learned pages
  document.querySelectorAll('[data-world-slugs]').forEach((el) => {
    const slugs = el.getAttribute('data-world-slugs').split(',').filter(Boolean);
    const done = slugs.filter((x) => s.learned.has(x)).length;
    const p = slugs.length ? Math.round((done / slugs.length) * 100) : 0;
    el.style.setProperty('--p', String(p));
    el.classList.toggle('is-done', slugs.length > 0 && done === slugs.length);
    const count = el.querySelector('[data-world-count]');
    if (count) count.textContent = `${done} / ${slugs.length}`;
  });
  return s;
}

function popXP(amount, anchor) {
  const el = document.createElement('div');
  el.className = 'dp-xp-pop';
  el.setAttribute('aria-hidden', 'true');
  el.textContent = `+${amount} XP`;
  const r = anchor?.getBoundingClientRect?.();
  el.style.left = (r ? r.left + r.width / 2 : window.innerWidth / 2) + 'px';
  el.style.top = (r ? r.top - 8 : window.innerHeight / 3) + 'px';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1500);
}

function celebrateLevel(s) {
  let seen = 0;
  try { seen = Number(localStorage.getItem(SEEN_KEY) || 0); } catch {}
  if (s.level <= seen) return;
  try { localStorage.setItem(SEEN_KEY, String(s.level)); } catch {}
  if (seen === 0 && s.level === 1) return; // first visit: nothing earned yet
  const el = document.createElement('div');
  el.className = 'dp-levelup';
  el.setAttribute('role', 'status');
  el.innerHTML = '<span aria-hidden="true" style="font-size:1.6rem">⛏️</span><div><b class="dp-levelup__title"></b><br><span class="dp-levelup__rank"></span></div>';
  el.querySelector('.dp-levelup__title').textContent = `${t('game.levelUp', 'Level up!')} ${t('game.level', 'Level')} ${s.level}`;
  el.querySelector('.dp-levelup__rank').textContent = rankFor(s.level);
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 4400);
}

// Mark a level as already seen without a banner: for the first visit and for
// XP that arrived from somewhere other than this tab's own action (a sync
// merge from another device), so the next local action doesn't celebrate it.
function markSeen(level) {
  try {
    if (Number(localStorage.getItem(SEEN_KEY) || 0) < level) localStorage.setItem(SEEN_KEY, String(level));
  } catch {}
}

function boot() {
  markSeen(render().level);

  // Only events that carry what changed are the user's own action here;
  // `detail: {}` is a sync merge or a reset — re-render quietly.
  window.addEventListener('dp:progress', (e) => {
    const s = render();
    if (e.detail?.slug && e.detail.on) {
      popXP(XP_PAGE, document.querySelector('[data-dp-learn]'));
      celebrateLevel(s);
    } else markSeen(s.level);
  });
  window.addEventListener('dp:chal', (e) => {
    const s = render();
    if (e.detail?.id) {
      popXP(XP_BUG, document.activeElement);
      celebrateLevel(s);
    } else markSeen(s.level);
  });
  window.addEventListener('dp:streak', render);
  window.addEventListener('dp:lang', render);
  window.addEventListener('storage', (e) => {
    if (e.key === 'dp-progress' || e.key === 'dp-chal') markSeen(render().level);
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
