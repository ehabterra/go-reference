import type { RaceChallengeDef, FixStep } from './types';

const code = `package main

import (
	"fmt"
	"sync"
)

// ---- YOUR CODE ----
// handle runs every job in its own goroutine. Job 13 panics. One bad
// job must not take the whole program down with it.

func handle(jobs []int) (done, failed int) {
	var wg sync.WaitGroup
	var mu sync.Mutex

	for _, j := range jobs {
		wg.Add(1)
		go func(j int) {
			defer wg.Done()

			process(j)

			mu.Lock()
			done++
			mu.Unlock()
		}(j)
	}

	wg.Wait()
	return done, failed
}

func process(j int) {
	if j == 13 {
		panic("job 13 is unlucky")
	}
}

// ---- test harness: do not edit below this line ----

func main() {
	done, failed := handle([]int{1, 2, 13, 4, 5})

	if done != 4 {
		fmt.Printf("FAIL: %d jobs completed, want 4\\n", done)
		return
	}
	if failed != 1 {
		fmt.Printf("FAIL: %d jobs reported failed, want 1\\n", failed)
		return
	}
	fmt.Println("OK: 4 done, 1 failed, process survived")
}
`;

const steps: FixStep[] = [
  {
    title: 'Recover inside the goroutine that might panic',
    why: 'A panic unwinds only its own goroutine, and if it reaches the top of that goroutine the whole process dies — there is no outer handler that can catch it. recover() only works in a function deferred by the panicking goroutine itself, so the deferred func has to live inside the go func, not around it. Note it is deferred after wg.Done(): defers run last-registered-first, so the recover runs before Done and the WaitGroup is still released.',
    find: `		go func(j int) {
			defer wg.Done()

			process(j)`,
    replace: `		go func(j int) {
			defer wg.Done()

			defer func() {
				if r := recover(); r != nil {
					_ = r
				}
			}()

			process(j)`,
    decisive: true,
  },
  {
    title: 'Report the failure instead of swallowing it',
    why: 'The process survives now, but a job vanished without trace — the worst kind of recovery. A bare recover turns a loud crash into a silent wrong answer. Record it (count it, log it, send it to an error channel) so the caller can see that one job did not succeed.',
    find: `			defer func() {
				if r := recover(); r != nil {
					_ = r
				}
			}()`,
    replace: `			defer func() {
				if r := recover(); r != nil {
					mu.Lock()
					failed++
					mu.Unlock()
				}
			}()`,
    decisive: true,
  },
];

const solution = steps.reduce((s, st) => s.replace(st.find, st.replace), code);

const challenge: RaceChallengeDef = {
  id: 'goroutine-panic-kills-process',
  title: 'jobs.go',
  name: 'The job that takes down the server',
  difficulty: 'Beginner',
  blurb: 'One job in five panics. There is no recover in sight, and the whole process dies with it.',
  concept: 'Panic & recover',
  brief:
    'Five jobs run concurrently and one of them panics. A single bad job should not kill the other four — but a panic in a goroutine has nowhere to go.',
  expected: 'OK: 4 done, 1 failed, process survived',
  observe:
    'The whole program died, not just the one goroutine. This is the part people get wrong: a panic in a goroutine cannot be caught by the caller, by main, or by any recover further up the stack. If it reaches the top of its own goroutine, the process is over.',
  hotspots: [
    { find: 'process(j)', note: 'Panics on job 13, with nothing deferred in this goroutine to recover it.' },
  ],
  steps,
  hint: 'recover() only works inside a function deferred by the goroutine that panics. Add a deferred func with recover() inside the go func — not around the call to handle().',
  ruleTitle: 'The rule: every goroutine that can panic needs its own recover',
  rule: 'A panic unwinds one goroutine and then kills the process. It cannot cross a goroutine boundary, so there is no such thing as recovering "from the outside" — the deferred recover has to be registered inside the goroutine itself. And recovering is only half the job: report what failed, or you have traded a crash for silent data loss.',
  checklist: [
    'A panic in any goroutine kills the entire process. main cannot catch it.',
    'recover() only works in a function deferred directly by the panicking goroutine.',
    'Wrap the body of any goroutine running untrusted or fallible work in a deferred recover.',
    'Never recover silently — count it, log it, or send it to an error channel.',
    'Register the recover after defer wg.Done(): defers run in reverse, so the WaitGroup is still released.',
  ],
  code,
  solution,
};

export default challenge;
