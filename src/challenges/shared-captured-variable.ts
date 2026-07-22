import type { RaceChallengeDef, FixStep } from './types';

const code = `package main

import (
	"fmt"
	"runtime"
	"sort"
	"strings"
	"sync"
)

// ---- YOUR CODE ----
// Each goroutine should record its own name. They all share one
// variable instead, so each records whatever it happens to hold.

func collect(names []string) []string {
	var wg sync.WaitGroup
	var mu sync.Mutex
	var got []string

	var current string
	for _, name := range names {
		current = name

		wg.Add(1)
		go func() {
			defer wg.Done()
			yield()

			mu.Lock()
			got = append(got, current)
			mu.Unlock()
		}()
	}

	wg.Wait()
	sort.Strings(got)
	return got
}

// ---- test harness: do not edit below this line ----

func yield() { runtime.Gosched() }

func main() {
	const trials = 100
	names := []string{"alpha", "bravo", "charlie", "delta", "echo"}
	want := "alpha,bravo,charlie,delta,echo"

	bad := 0
	for t := 0; t < trials; t++ {
		if strings.Join(collect(names), ",") != want {
			bad++
		}
	}

	if bad == 0 {
		fmt.Printf("OK: %d/%d trials collected every name\\n", trials, trials)
	} else {
		fmt.Printf("FAIL: %d/%d trials collected the wrong names\\n", bad, trials)
	}
}
`;

const steps: FixStep[] = [
  {
    title: 'Give each goroutine its own copy of the name',
    why: 'There was exactly one `current` variable and five goroutines reading it, so they all saw whatever it held when they finally ran — usually the last name, since the loop finishes long before they start. Passing the name as an argument evaluates it at the call site, at that iteration, so each goroutine gets its own copy. That also removes a genuine data race: the loop wrote `current` while goroutines read it, with nothing ordering the two.',
    find: `	var current string
	for _, name := range names {
		current = name

		wg.Add(1)
		go func() {
			defer wg.Done()
			yield()

			mu.Lock()
			got = append(got, current)
			mu.Unlock()
		}()
	}`,
    replace: `	for _, name := range names {
		wg.Add(1)
		go func(name string) {
			defer wg.Done()
			yield()

			mu.Lock()
			got = append(got, name)
			mu.Unlock()
		}(name)
	}`,
    decisive: true,
  },
  {
    title: 'Drop the parameter — the range variable is already per-iteration',
    why: 'This is the part that changed. Before Go 1.22 a range variable was one variable reused across iterations, so capturing it directly was the classic bug and the parameter was the standard workaround. Since Go 1.22 each iteration gets a fresh variable, so capturing `name` directly is now correct and the parameter is redundant. The bug in this challenge was never the closure — it was the hand-rolled shared variable, which no language change will fix.',
    find: `		go func(name string) {
			defer wg.Done()
			yield()

			mu.Lock()
			got = append(got, name)
			mu.Unlock()
		}(name)`,
    replace: `		go func() {
			defer wg.Done()
			yield()

			mu.Lock()
			got = append(got, name)
			mu.Unlock()
		}()`,
  },
];

const solution = steps.reduce((s, st) => s.replace(st.find, st.replace), code);

const challenge: RaceChallengeDef = {
  id: 'shared-captured-variable',
  title: 'collect.go',
  name: 'The goroutines that all report the same name',
  difficulty: 'Intermediate',
  blurb: 'Five goroutines, five names, one shared variable. They mostly all record the last one.',
  concept: 'Closure capture',
  brief:
    'Each goroutine should record its own name. They share a single variable declared outside the loop, so they record whatever it holds by the time they actually run.',
  expected: 'OK: 100/100 trials collected every name',
  observe:
    'The goroutines nearly all recorded the same name. The loop finished long before they were scheduled, so they read the variable at its final value. Worth noting what this is NOT: the famous pre-Go-1.22 range-variable bug is gone. This is a shared variable someone wrote by hand, and no language change fixes that.',
  hotspots: [
    { find: 'current = name', note: 'One variable, rewritten every iteration, while goroutines are reading it.' },
    { find: 'got = append(got, current)', note: 'Reads the shared variable whenever this goroutine gets scheduled — usually after the loop ended.' },
  ],
  steps,
  hint: 'The goroutine must capture the value at the moment it is started, not read a variable later. Pass the name in as an argument — and then the variable declared outside the loop is no longer needed at all.',
  ruleTitle: 'The rule: a goroutine captures variables, not values — unless you pass them',
  rule: 'A closure sees the variable, not a snapshot of it, so a goroutine reading a variable the loop keeps rewriting gets whatever it holds at scheduling time. Give each goroutine its own copy by passing it as an argument, or by declaring the variable inside the loop body. Since Go 1.22 range variables are already per-iteration, so the remaining trap is the shared variable you declare yourself.',
  checklist: [
    'Go 1.22+ gives each loop iteration its own range variable — the classic "prints 5 5 5 5 5" bug is gone.',
    'A variable declared outside the loop and reassigned inside it is still shared, and still a bug.',
    'Passing as an argument evaluates at the call site, at that iteration. That is the fix.',
    'It is also a data race: the loop writes while goroutines read, with nothing ordering them. -race reports it.',
    'If you see a variable declared just above a loop and written on the first line of it, look hard.',
  ],
  code,
  solution,
};

export default challenge;
