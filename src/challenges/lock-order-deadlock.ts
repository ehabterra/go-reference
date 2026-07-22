import type { RaceChallengeDef, FixStep } from './types';

const code = `package main

import (
	"fmt"
	"runtime"
	"sync"
)

// ---- YOUR CODE ----
// Transfer moves money between two accounts, locking both so the pair
// of updates is atomic. Run transfers in both directions at once and
// the whole program stops dead.

type Account struct {
	id  int
	mu  sync.Mutex
	bal int
}

func Transfer(from, to *Account, amount int) {
	from.mu.Lock()
	yield()
	to.mu.Lock()

	from.bal -= amount
	to.bal += amount

	to.mu.Unlock()
	from.mu.Unlock()
}

// ---- test harness: do not edit below this line ----

func yield() { runtime.Gosched() }

func main() {
	const trials, rounds = 20, 25
	a := &Account{id: 1, bal: 1000}
	b := &Account{id: 2, bal: 1000}

	for t := 0; t < trials; t++ {
		var wg sync.WaitGroup
		for i := 0; i < rounds; i++ {
			wg.Add(1)
			go func() {
				defer wg.Done()
				Transfer(a, b, 1)
			}()
			wg.Add(1)
			go func() {
				defer wg.Done()
				Transfer(b, a, 1)
			}()
		}
		wg.Wait()
	}

	if a.bal+b.bal != 2000 {
		fmt.Printf("FAIL: money changed: %d\\n", a.bal+b.bal)
		return
	}
	fmt.Printf("OK: %d/%d trials completed\\n", trials, trials)
}
`;

const steps: FixStep[] = [
  {
    title: 'Always take the two locks in the same global order',
    why: 'A deadlock needs a cycle: one goroutine holds A and wants B while another holds B and wants A. Remove the cycle and deadlock becomes impossible. Sorting the two accounts by id before locking means every goroutine in the program acquires lock 1 before lock 2, so no cycle can form — whoever gets the lower id first wins, and the other simply waits.',
    find: `	from.mu.Lock()
	yield()
	to.mu.Lock()`,
    replace: `	first, second := from, to
	if first.id > second.id {
		first, second = second, first
	}

	first.mu.Lock()
	yield()
	second.mu.Lock()`,
    decisive: true,
  },
  {
    title: 'Unlock through the same names, in reverse',
    why: 'Unlock order does not affect correctness — both mutexes are released either way — but naming the release to mirror the acquisition makes the ordering rule visible to the next reader, so nobody reintroduces the cycle later. Lock first then second, unlock second then first.',
    find: `	to.mu.Unlock()
	from.mu.Unlock()`,
    replace: `	second.mu.Unlock()
	first.mu.Unlock()`,
  },
];

const solution = steps.reduce((s, st) => s.replace(st.find, st.replace), code);

const challenge: RaceChallengeDef = {
  id: 'lock-order-deadlock',
  title: 'transfer.go',
  name: 'The transfer that freezes the program',
  difficulty: 'Advanced',
  blurb: 'Both accounts are properly locked. Run transfers in both directions and everything stops forever.',
  concept: 'Lock ordering',
  brief:
    'Transfer locks both accounts so the debit and credit happen together — which is correct. Run it in both directions at once and every goroutine blocks forever.',
  expected: 'OK: 20/20 trials completed',
  observe:
    'The Go runtime noticed that every goroutine was blocked and aborted with "all goroutines are asleep - deadlock!". You only get that message when literally nothing can proceed; a deadlock among a few goroutines in a live server just hangs those requests silently, forever.',
  hotspots: [
    { find: 'from.mu.Lock()', note: 'Locks whichever account is the source — so the order depends on the caller.' },
    { find: 'to.mu.Lock()', note: 'Transfer(a,b) locks a then b, while Transfer(b,a) locks b then a. That is the cycle.' },
  ],
  steps,
  hint: 'The direction of the transfer must not decide the order the locks are taken in. Sort the two accounts by their id, then always lock the lower one first.',
  ruleTitle: 'The rule: when you hold two locks, every goroutine takes them in the same order',
  rule: 'Deadlock needs a cycle in the "holds A, wants B" graph. Impose one global order on your locks — by id, by address, by name, anything consistent — and acquire them in that order everywhere. With no cycle possible, no amount of concurrency can deadlock.',
  checklist: [
    'The classic shape: two goroutines locking the same pair in opposite orders.',
    'Order by any stable key both sides agree on — an id, or uintptr(unsafe.Pointer(x)) when there is no id.',
    'Best of all, hold one lock at a time. Two locks held at once is the precondition for the whole problem.',
    '"all goroutines are asleep" only appears when the entire program is stuck; a partial deadlock in production just hangs quietly.',
    'sync.Mutex is not reentrant. Locking a mutex you already hold deadlocks instantly, on one goroutine.',
  ],
  code,
  solution,
};

export default challenge;
