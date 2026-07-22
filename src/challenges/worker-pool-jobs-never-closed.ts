import type { RaceChallengeDef, FixStep } from './types';

const code = `package main

import (
	"fmt"
	"sync"
)

// ---- YOUR CODE ----
// A worker pool: four workers ranging over a jobs channel. Every job
// is sent and every worker is waited for, and it still hangs.

func process(items []int, workers int) int {
	jobs := make(chan int)
	var wg sync.WaitGroup
	var mu sync.Mutex
	sum := 0

	for w := 0; w < workers; w++ {
		wg.Add(1)
		go func() {
			defer wg.Done()

			for j := range jobs {
				mu.Lock()
				sum += j
				mu.Unlock()
			}
		}()
	}

	for _, it := range items {
		jobs <- it
	}

	wg.Wait()
	return sum
}

// ---- test harness: do not edit below this line ----

func main() {
	items := make([]int, 100)
	want := 0
	for i := range items {
		items[i] = i
		want += i
	}

	got := process(items, 4)
	if got != want {
		fmt.Printf("FAIL: sum is %d, want %d\\n", got, want)
		return
	}
	fmt.Printf("OK: summed all %d jobs\\n", len(items))
}
`;

const steps: FixStep[] = [
  {
    title: 'Close the jobs channel once every job has been sent',
    why: '`for j := range jobs` ends when the channel is closed, and never otherwise. All 100 jobs were sent and processed, then the four workers went back to the range and waited for a 101st that was never coming — so Wait() waited on four goroutines that would never return. Closing after the send loop is what tells them the work is over. Note the pairing: the sender closes, immediately after its last send.',
    find: `	for _, it := range items {
		jobs <- it
	}

	wg.Wait()`,
    replace: `	for _, it := range items {
		jobs <- it
	}
	close(jobs)

	wg.Wait()`,
    decisive: true,
  },
];

const solution = steps.reduce((s, st) => s.replace(st.find, st.replace), code);

const challenge: RaceChallengeDef = {
  id: 'worker-pool-jobs-never-closed',
  title: 'pool.go',
  name: 'The worker pool that never finishes',
  difficulty: 'Intermediate',
  blurb: 'Every job is sent, every job is processed, and the program still hangs at the end.',
  concept: 'Worker pools',
  brief:
    'A standard worker pool: four workers ranging over a jobs channel, one send per item, a WaitGroup at the end. Every job actually gets processed — and the program still never exits.',
  expected: 'OK: summed all 100 jobs',
  observe:
    'All the work finished. The hang is at the very end, after the last job was handled: the workers went back to the range and blocked waiting for more, so Wait() waited on four goroutines that had no way to return. A range over a channel ends on close, and nothing else.',
  hotspots: [
    { find: 'for j := range jobs {', note: 'This loop only ends when jobs is closed. Nothing ever closes it.' },
    { find: 'wg.Wait()', note: 'Waits on four workers that are parked in the range above, forever.' },
  ],
  steps,
  hint: 'The workers are waiting for the channel to close. Close jobs immediately after the loop that sends the last item — before wg.Wait().',
  ruleTitle: 'The rule: whoever sends the last value closes the channel',
  rule: 'Ranging over a channel blocks until that channel is closed. A worker pool therefore has a fixed shape: send every job, close the jobs channel, then wait for the workers. Miss the close and the workers park forever and Wait never returns — which looks like a hang with no error, since the jobs themselves all completed.',
  checklist: [
    'for range ch ends only when ch is closed. There is no other exit.',
    'The send-side closes, right after the last send, before waiting on the workers.',
    'The pool shape: start workers → send all jobs → close(jobs) → wg.Wait().',
    'An unbuffered jobs channel gives you backpressure for free: senders block until a worker is ready.',
    'If workers must stop early, give them a ctx and select on ctx.Done() as well as the jobs channel.',
  ],
  code,
  solution,
};

export default challenge;
