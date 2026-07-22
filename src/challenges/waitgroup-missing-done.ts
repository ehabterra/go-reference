import type { RaceChallengeDef, FixStep } from './types';

const code = `package main

import (
	"errors"
	"fmt"
	"sync"
)

// ---- YOUR CODE ----
// Every worker must call Done exactly once, on every path out of the
// goroutine. One early return forgets, and Wait never returns.

func runAll(inputs []int) (int, error) {
	var wg sync.WaitGroup
	var mu sync.Mutex

	sum := 0
	var firstErr error

	for _, n := range inputs {
		wg.Add(1)
		go func(n int) {
			if n < 0 {
				mu.Lock()
				if firstErr == nil {
					firstErr = errors.New("negative input")
				}
				mu.Unlock()
				return
			}

			mu.Lock()
			sum += n
			mu.Unlock()

			wg.Done()
		}(n)
	}

	wg.Wait()
	return sum, firstErr
}

// ---- test harness: do not edit below this line ----

func main() {
	sum, err := runAll([]int{1, 2, -3, 4})

	if sum != 7 {
		fmt.Printf("FAIL: sum is %d, want 7\\n", sum)
		return
	}
	if err == nil {
		fmt.Println("FAIL: the negative input was not reported")
		return
	}
	fmt.Println("OK: summed 7 and reported the bad input")
}
`;

const steps: FixStep[] = [
  {
    title: 'Stop hand-placing Done at the end of the happy path',
    why: 'A Done that sits at the bottom of the function only runs on the paths that reach the bottom. Every early return, every panic, every new branch someone adds later silently skips it. Remove it — the next step puts it somewhere that cannot be skipped. Expect this to still hang: right now no path calls Done at all.',
    find: `			mu.Lock()
			sum += n
			mu.Unlock()

			wg.Done()
		}(n)`,
    replace: `			mu.Lock()
			sum += n
			mu.Unlock()
		}(n)`,
  },
  {
    title: 'Defer it on the first line instead',
    why: 'defer runs when the function returns, whichever return it was — the early one, the normal one, or an unwinding panic. Putting defer wg.Done() as the very first statement makes it structurally impossible to leave the goroutine without decrementing the counter, no matter how many branches the function grows later.',
    find: `		go func(n int) {
			if n < 0 {`,
    replace: `		go func(n int) {
			defer wg.Done()

			if n < 0 {`,
    decisive: true,
  },
];

const solution = steps.reduce((s, st) => s.replace(st.find, st.replace), code);

const challenge: RaceChallengeDef = {
  id: 'waitgroup-missing-done',
  title: 'runall.go',
  name: 'The Wait that never returns',
  difficulty: 'Beginner',
  blurb: 'Each worker calls Done at the end. One input takes an early return, and the program hangs forever.',
  concept: 'WaitGroup',
  brief:
    'Each goroutine calls wg.Done() when it finishes — except on the error path, which returns early. One negative number in the input is enough to hang the program permanently.',
  expected: 'OK: summed 7 and reported the bad input',
  observe:
    'The counter never reached zero, so Wait blocked forever and the runtime aborted. Count the paths out of that goroutine: the normal one calls Done, the early return does not. One input takes the early path, and one missing Done is enough.',
  hotspots: [
    { find: '\t\t\t\treturn', note: 'Early return on the error path — leaves without ever calling Done.' },
    { find: 'wg.Done()', note: 'Only reached by the happy path, so it cannot cover the return above.' },
  ],
  steps,
  hint: 'Do not add a second wg.Done() to the error branch — the next early return someone adds would break it again. Defer it once, as the first statement in the goroutine.',
  ruleTitle: 'The rule: defer wg.Done() on the first line, never at the last',
  rule: 'A hand-placed Done only covers the paths that reach it. Defer it as the goroutine\'s first statement and it runs on every exit — early returns, error branches, and panics alike. The same reasoning applies to mu.Unlock() and to closing anything: pair the release with the acquisition using defer, so no future branch can skip it.',
  checklist: [
    'defer wg.Done() as the first statement, always. Never at the bottom of the function.',
    'One missed Done hangs Wait forever — the counter can never reach zero on its own.',
    'One extra Done panics with "sync: negative WaitGroup counter". Exactly once, per Add.',
    'Same pattern for mu.Lock/defer mu.Unlock and f.Close — acquire, then immediately defer the release.',
    'wg.Go(fn) (Go 1.25+) removes the whole class of mistake: no Done to place or forget.',
  ],
  code,
  solution,
};

export default challenge;
