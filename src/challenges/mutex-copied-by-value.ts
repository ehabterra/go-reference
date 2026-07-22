import type { RaceChallengeDef, FixStep } from './types';

const code = `package main

import (
	"fmt"
	"sync"
)

// ---- YOUR CODE ----
// Counter has a mutex and uses it correctly. The increments still
// never stick, and go vet says why.

type Counter struct {
	mu sync.Mutex
	n  int
}

func (c Counter) Inc() {
	c.mu.Lock()
	defer c.mu.Unlock()
	c.n++
}

func (c Counter) Value() int {
	c.mu.Lock()
	defer c.mu.Unlock()
	return c.n
}

// ---- test harness: do not edit below this line ----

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
		fmt.Printf("FAIL: %d/%d trials lost every increment\\n", bad, trials)
	}
}
`;

const steps: FixStep[] = [
  {
    title: 'Give Inc a pointer receiver',
    why: 'A value receiver copies the whole struct on every call, so Inc was incrementing a throwaway copy and discarding it — which is why the count was zero rather than merely short. It also copies the sync.Mutex, so each call locked its own private mutex and no goroutine ever excluded another. A pointer receiver operates on the original, and locks the one shared mutex.',
    find: `func (c Counter) Inc() {`,
    replace: `func (c *Counter) Inc() {`,
    decisive: true,
  },
  {
    title: 'And Value too — copying a mutex is never OK',
    why: 'The trials pass already, because Value is only called after wg.Wait(). It is still wrong: copying a struct that contains a sync.Mutex copies the lock along with whatever state it was in, which vet reports as "passes lock by value". Once one method takes a pointer receiver, all of them should, so nobody can accidentally copy the type.',
    find: `func (c Counter) Value() int {`,
    replace: `func (c *Counter) Value() int {`,
    decisive: true,
  },
];

const solution = steps.reduce((s, st) => s.replace(st.find, st.replace), code);

const challenge: RaceChallengeDef = {
  id: 'mutex-copied-by-value',
  title: 'counter-value.go',
  name: 'The mutex that guards nothing',
  difficulty: 'Intermediate',
  blurb: 'Lock, increment, unlock — textbook. The counter still reads zero every single time.',
  concept: 'Value vs pointer receivers',
  brief:
    'Counter locks its mutex around every access, exactly as it should. The count still comes out at zero — not short, zero — and go vet has already spotted the reason.',
  expected: 'OK: 100/100 trials correct',
  observe:
    'Zero, not "a bit less than 50" — that is the tell. A race loses some increments; this lost all of them, which means the increments were never applied to the counter you are reading at all. Read the vet message: it names the exact problem.',
  hotspots: [
    { find: 'func (c Counter) Inc() {', note: 'Value receiver — copies the struct AND the mutex on every call.' },
    { find: 'func (c Counter) Value() int {', note: 'Same copy on the read side, which is what vet flags as passing a lock by value.' },
  ],
  steps,
  hint: 'Look at the receivers, not the locking. `func (c Counter)` takes a copy of the whole struct — including the mutex — so each call mutates and locks its own private copy.',
  ruleTitle: 'The rule: anything holding a mutex must be used by pointer, always',
  rule: 'A value receiver copies the receiver, so mutations go to a copy that is immediately discarded, and the mutex copied along with it locks nothing anyone else can see. A type containing a sync.Mutex (or WaitGroup, or any sync type) must never be copied: use pointer receivers on every method, and pass it as *T. go vet catches this statically.',
  checklist: [
    'A type with a sync.Mutex field must never be copied — pointer receivers on all methods, no exceptions.',
    'All-or-nothing loss usually means a copy; partial loss usually means a race.',
    'go vet copylocks catches this at build time. Run vet in CI.',
    'The same applies to sync.WaitGroup, sync.Once, sync.Cond and atomic types.',
    'Embed a noCopy struct, or take the pointer receiver habit, so the compiler and vet catch it for you.',
  ],
  code,
  solution,
};

export default challenge;
