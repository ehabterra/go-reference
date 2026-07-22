import type { RaceChallengeDef, FixStep } from './types';

const code = `package main

import (
	"fmt"
	"runtime"
)

// ---- YOUR CODE ----
// find fans out one goroutine per candidate and returns as soon as an
// answer arrives. It reports the wrong answer, and the goroutines it
// abandoned never exit.

func find(candidates []int, target int) bool {
	ch := make(chan bool)

	for _, n := range candidates {
		go func(n int) {
			ch <- n == target
		}(n)
	}

	return <-ch
}

// ---- test harness: do not edit below this line ----

func main() {
	candidates := []int{1, 2, 3, 4, 5, 6, 7, 8}
	start := runtime.NumGoroutine()

	for i := 0; i < 200; i++ {
		find(candidates, 1)
		find(candidates, 99)
	}

	runtime.Gosched()
	if leaked := runtime.NumGoroutine() - start; leaked > 20 {
		fmt.Printf("FAIL: %d goroutines leaked\\n", leaked)
		return
	}

	for i := 0; i < 50; i++ {
		if !find(candidates, 1) {
			fmt.Println("FAIL: missed a value that is present")
			return
		}
		if find(candidates, 99) {
			fmt.Println("FAIL: reported a value that is absent")
			return
		}
	}

	fmt.Println("OK: correct answers, no goroutines leaked")
}
`;

const steps: FixStep[] = [
  {
    title: 'Give the channel room for every sender',
    why: 'An unbuffered send blocks until someone receives. find() receives exactly once and returns, so the other seven goroutines block on their send forever — holding their stack and everything they captured. Buffering the channel to len(candidates) means every send completes whether anyone is listening or not, so every goroutine finishes and exits.',
    find: `	ch := make(chan bool)`,
    replace: `	ch := make(chan bool, len(candidates))`,
    decisive: true,
  },
  {
    title: 'Read every result, not just the first to arrive',
    why: 'The original returns the first value that lands, which is whichever goroutine happened to be scheduled first — almost always a false. "First to arrive" is not "found". Collecting all the results and reporting whether any of them matched makes the answer independent of scheduling.',
    find: `	return <-ch`,
    replace: `	found := false
	for range candidates {
		if <-ch {
			found = true
		}
	}

	return found`,
    decisive: true,
  },
];

const solution = steps.reduce((s, st) => s.replace(st.find, st.replace), code);

const challenge: RaceChallengeDef = {
  id: 'goroutine-leak-search',
  title: 'search.go',
  name: 'The search that abandons its workers',
  difficulty: 'Advanced',
  blurb: 'Fan out, take the first answer, return. The answer is wrong and the other goroutines never exit.',
  concept: 'Goroutine leaks',
  brief:
    'find() starts one goroutine per candidate and returns the first result. Two bugs hide in four lines: the answer depends on scheduling, and every call leaks goroutines that can never finish.',
  expected: 'OK: correct answers, no goroutines leaked',
  observe:
    'After 400 calls, thousands of goroutines are still parked on a send nobody will ever receive. Nothing crashed and no error was reported — the process just grows until it dies. There is a second bug behind this one; the harness will show it once the leak is gone.',
  hotspots: [
    {
      find: 'ch := make(chan bool)',
      note: 'Unbuffered: each send blocks until a receive happens, and only one receive ever happens.',
    },
    {
      find: 'return <-ch',
      note: 'Takes one value and abandons the rest — both the wrong answer and the leak start here.',
    },
  ],
  steps,
  hint: 'Two independent fixes. Give the channel capacity for every sender so no goroutine can block forever, then receive one result per candidate instead of just one overall.',
  ruleTitle: 'The rule: every goroutine you start must have a guaranteed way to finish',
  rule: 'A goroutine blocked on a channel operation nobody will complete is leaked: it holds its stack and everything it captured until the process dies, and no error is ever reported. Before starting one, answer "what guarantees this exits?" — a buffer big enough for every send, a receiver that consumes every value, or a context/done channel it selects on.',
  checklist: [
    'A send on an unbuffered channel blocks until a receiver arrives. No receiver, no exit.',
    'Fan out to N goroutines, receive N results — or buffer the channel to N so senders never block.',
    'For genuine early return, select on ctx.Done() alongside the send so the goroutine can give up.',
    'Leaks are invisible: no panic, no error, just memory and scheduler pressure that grows forever.',
    'Test for them — record runtime.NumGoroutine() before and after, or use go.uber.org/goleak in CI.',
  ],
  code,
  solution,
};

export default challenge;
