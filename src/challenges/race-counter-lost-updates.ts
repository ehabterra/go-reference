import type { RaceChallengeDef, FixStep } from './types';

// Challenge source lives in .ts, never inline in MDX — see ./types.ts for why.
//
// The harness below the marker is graded as untouchable: RaceChallenge refuses
// to pass a submission that edits it, so "make the test smaller" is not a fix.

const code = `package main

import (
	"fmt"
	"runtime"
	"sync"
)

// ---- YOUR CODE ----
// Counter must count every Inc() exactly once, no matter how many
// goroutines call it at the same time. Right now it loses updates.

type Counter struct {
	n int
}

func (c *Counter) Inc() {
	tmp := c.n
	yield()
	c.n = tmp + 1
}

func (c *Counter) Value() int { return c.n }

// ---- test harness: do not edit below this line ----

// yield widens the race window so the bug shows on every run instead of
// hiding in one run out of three. A correctly synchronized Counter is immune.
func yield() { runtime.Gosched() }

func main() {
	const trials, workers = 100, 50
	bad := 0
	for t := 0; t < trials; t++ {
		var c Counter
		var wg sync.WaitGroup
		for i := 0; i < workers; i++ {
			wg.Add(1)
			go func() {
				defer wg.Done()
				c.Inc()
			}()
		}
		wg.Wait()
		if c.Value() != workers {
			bad++
		}
	}
	if bad == 0 {
		fmt.Printf("OK: %d/%d trials correct\\n", trials, trials)
	} else {
		fmt.Printf("FAIL: %d/%d trials lost updates\\n", bad, trials)
	}
}
`;

// Each step leaves the program compiling on its own, so the reader can Run
// after any one of them and see what it did (or didn't) change.
const steps: FixStep[] = [
  {
    title: 'Give Counter a mutex to guard its own state',
    why: 'A mutex belongs next to the data it protects, as a field of the struct — not as a package-level variable. Any goroutine holding c.mu is the only one allowed to touch c.n. On its own this changes nothing yet: an unused lock protects nothing.',
    find: `type Counter struct {
	n int
}`,
    replace: `type Counter struct {
	mu sync.Mutex
	n  int
}`,
  },
  {
    title: 'Hold the lock across the whole read-modify-write',
    why: 'This is the fix. Lock before the read and unlock after the write, so all three lines run as one indivisible step and no second goroutine can slip between the read and the write. Note what is NOT done here: locking the read and the write separately would leave the same gap open. The span matters, not the count of locks.',
    find: `func (c *Counter) Inc() {
	tmp := c.n`,
    replace: `func (c *Counter) Inc() {
	c.mu.Lock()
	defer c.mu.Unlock()
	tmp := c.n`,
    decisive: true,
  },
  {
    title: 'Guard the read in Value() too',
    why: 'Here Value() is only called after wg.Wait(), which already orders it — so the trials pass without this step. It is still correct to add: the moment anyone calls Value() while another goroutine is incrementing, an unguarded read is a data race. A getter that reads shared state takes the lock too.',
    find: `func (c *Counter) Value() int { return c.n }`,
    replace: `func (c *Counter) Value() int {
	c.mu.Lock()
	defer c.mu.Unlock()
	return c.n
}`,
  },
];

// Derive the solution by applying every step, so "Show solution" and the
// guided fix can never drift apart.
const solution = steps.reduce((s, st) => s.replace(st.find, st.replace), code);

const challenge: RaceChallengeDef = {
  id: 'race-counter-lost-updates',
  title: 'counter.go',
  name: 'The counter that loses updates',
  difficulty: 'Beginner',
  blurb: '50 goroutines each increment a shared counter once. The total comes out short, every single time.',
  concept: 'Read-modify-write',
  brief:
    'A Counter is shared by 50 goroutines. Every Inc() should be counted, but some vanish. The marked lines are where it goes wrong.',
  expected: 'OK: 100/100 trials correct',
  observe:
    'Every single trial came out wrong. That is not bad luck — it is what "nothing enforces an order" means. The result depends on whoever writes last, and nothing decides who that is.',
  hotspots: [
    {
      find: 'tmp := c.n',
      note: 'Reads c.n. Another goroutine can read the same value before this one writes back.',
    },
    {
      find: 'c.n = tmp + 1',
      note: 'Writes c.n. Two goroutines that both read 7 both store 8 — two calls, one increment.',
    },
  ],
  steps,
  hint: 'Give Counter a sync.Mutex field, then hold it across all three lines of Inc() — not around each line separately.',
  ruleTitle: 'The rule: a read-modify-write on shared state must be one indivisible step',
  rule: 'Anything shaped like read → compute → write is three operations, not one. If two goroutines can be inside that sequence at the same time, updates are lost. Make the whole sequence indivisible — hold a single lock across all of it, or use one atomic operation that does it in hardware. Changing the timing is never a fix.',
  checklist: [
    'i++, x = x + 1, m[k]++ and s[i] += n are all read-modify-write. None of them are atomic.',
    'The lock has to span the whole sequence. Locking the read and the write separately leaves the same gap open — that is the check-then-act bug.',
    'time.Sleep adds no ordering. Try it in the editor: the trials still fail, 100 out of 100.',
    'One word-sized value → sync/atomic. Two or more values that must stay consistent → sync.Mutex.',
    'Run concurrent tests under go test -race in CI. It has no false positives: every report is a real bug.',
  ],
  code,
  solution,
};

export default challenge;
