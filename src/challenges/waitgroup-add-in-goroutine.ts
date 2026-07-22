import type { RaceChallengeDef, FixStep } from './types';

const code = `package main

import (
	"fmt"
	"sync"
)

// ---- YOUR CODE ----
// run starts one goroutine per worker and waits for all of them.
// It reports fewer workers than it started, and go vet knows why.

func run(workers int) int {
	var wg sync.WaitGroup
	var mu sync.Mutex
	done := 0

	for i := 0; i < workers; i++ {
		go func() {
			wg.Add(1)
			defer wg.Done()

			mu.Lock()
			done++
			mu.Unlock()
		}()
	}

	wg.Wait()
	return done
}

// ---- test harness: do not edit below this line ----

func main() {
	const trials, workers = 100, 50
	bad := 0
	for t := 0; t < trials; t++ {
		if run(workers) != workers {
			bad++
		}
	}
	if bad == 0 {
		fmt.Printf("OK: %d/%d trials correct\\n", trials, trials)
	} else {
		fmt.Printf("FAIL: %d/%d trials finished early\\n", bad, trials)
	}
}
`;

const steps: FixStep[] = [
  {
    title: 'Move Add out of the goroutine, before it starts',
    why: 'Wait() returns when the counter hits zero. If Add runs inside the goroutine, the loop can finish and Wait can run before any goroutine has started — the counter is still 0, so Wait returns immediately and the work is abandoned. Calling Add on the parent side, before "go", guarantees the counter is raised before anyone can observe it.',
    find: `		go func() {
			wg.Add(1)
			defer wg.Done()`,
    replace: `		wg.Add(1)
		go func() {
			defer wg.Done()`,
    decisive: true,
  },
  {
    title: 'Or let wg.Go do both for you',
    why: 'Go 1.25 added WaitGroup.Go, which increments the counter and starts the goroutine as one call, then decrements when it returns. There is no window to get wrong and no Done to forget, so prefer it for new code. This is a cleanup, not a fix — the previous step already made the program correct.',
    find: `		wg.Add(1)
		go func() {
			defer wg.Done()

			mu.Lock()
			done++
			mu.Unlock()
		}()`,
    replace: `		wg.Go(func() {
			mu.Lock()
			done++
			mu.Unlock()
		})`,
  },
];

const solution = steps.reduce((s, st) => s.replace(st.find, st.replace), code);

const challenge: RaceChallengeDef = {
  id: 'waitgroup-add-in-goroutine',
  title: 'workers.go',
  name: 'The wait that returns too early',
  difficulty: 'Intermediate',
  blurb: 'Every worker calls Add and Done, yet Wait returns before the work is done. go vet flags this one.',
  concept: 'WaitGroup',
  brief:
    'run() starts 50 goroutines and waits for them, but reports fewer. The WaitGroup is used — just one line too late.',
  expected: 'OK: 100/100 trials correct',
  observe:
    'Notice that go vet caught this before the trials even mattered — this is one of the concurrency mistakes the toolchain can find statically. Read its message: it names the exact problem.',
  hotspots: [
    {
      find: 'wg.Add(1)',
      note: 'Add runs inside the goroutine. By the time it executes, Wait may already have returned.',
    },
    { find: 'wg.Wait()', note: 'Can observe a counter of 0 and return before any worker has begun.' },
  ],
  steps,
  hint: 'The counter must be raised by the goroutine that calls Wait, before the worker is started — move wg.Add(1) above the "go" statement.',
  ruleTitle: 'The rule: Add before you go, never inside the goroutine',
  rule: 'A WaitGroup counter must be incremented by the parent, before the goroutine starts. Calling Add inside the goroutine races with Wait: if Wait observes zero before the first Add lands, it returns immediately and the work is silently abandoned. Since Go 1.25, wg.Go(fn) does the whole pairing for you.',
  checklist: [
    'wg.Add(n) belongs on the parent side, before the go statement. wg.Done() belongs in the goroutine, under defer.',
    'go vet catches this exact mistake — run it in CI and treat the report as a build failure.',
    'Prefer wg.Go(fn) (Go 1.25+): no counter to raise, no Done to forget.',
    'Never copy a WaitGroup. Pass it as *sync.WaitGroup, or capture it by closure as here.',
    'For workers that return errors, reach for golang.org/x/sync/errgroup instead.',
  ],
  code,
  solution,
};

export default challenge;
