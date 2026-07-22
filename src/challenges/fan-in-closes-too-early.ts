import type { RaceChallengeDef, FixStep } from './types';

const code = `package main

import (
	"fmt"
	"sync"
)

// ---- YOUR CODE ----
// merge fans several channels into one. The output is closed so the
// caller's range can end — but it is closed far too soon.

func merge(sources ...<-chan int) <-chan int {
	out := make(chan int)
	var wg sync.WaitGroup

	for _, src := range sources {
		wg.Add(1)
		go func(src <-chan int) {
			defer wg.Done()

			for v := range src {
				out <- v
			}
		}(src)
	}

	close(out)

	return out
}

// ---- test harness: do not edit below this line ----

func source(values ...int) <-chan int {
	ch := make(chan int, len(values))
	for _, v := range values {
		ch <- v
	}
	close(ch)
	return ch
}

func main() {
	merged := merge(
		source(1, 2, 3),
		source(4, 5, 6),
		source(7, 8, 9),
	)

	sum, got := 0, 0
	for v := range merged {
		sum += v
		got++
	}

	if got != 9 || sum != 45 {
		fmt.Printf("FAIL: received %d values summing to %d, want 9 and 45\\n", got, sum)
		return
	}
	fmt.Println("OK: merged all 9 values")
}
`;

const steps: FixStep[] = [
  {
    title: 'Wait for the forwarders before closing',
    why: 'close(out) ran immediately, while the forwarding goroutines were still sending — hence "send on closed channel". Closing only after wg.Wait() is the correct condition. But watch what happens when you run it: out is unbuffered and nobody is receiving yet, because merge has not returned the channel to its caller. The forwarders block on their first send, Wait blocks on them, and merge never returns. The condition is right; the place is wrong.',
    find: `	close(out)

	return out`,
    replace: `	wg.Wait()
	close(out)

	return out`,
  },
  {
    title: 'Move the wait-and-close into its own goroutine',
    why: 'merge has to return the channel before anyone can read from it, so it cannot block first. Putting the wait-and-close in its own goroutine lets merge return immediately; that goroutine sits in the background, and the moment the last forwarder finishes it closes out and ends the caller\'s range. This is the standard fan-in shape, and the reason it always looks like this.',
    find: `	wg.Wait()
	close(out)

	return out`,
    replace: `	go func() {
		wg.Wait()
		close(out)
	}()

	return out`,
    decisive: true,
  },
];

const solution = steps.reduce((s, st) => s.replace(st.find, st.replace), code);

const challenge: RaceChallengeDef = {
  id: 'fan-in-closes-too-early',
  title: 'merge.go',
  name: 'The fan-in that closes on itself',
  difficulty: 'Advanced',
  blurb: 'Merging three channels into one. The obvious fix for the panic turns it into a permanent hang.',
  concept: 'Fan-in',
  brief:
    'merge() forwards several channels into one and closes the output so the caller can range over it. It closes while the forwarders are still sending — and the obvious correction deadlocks instead.',
  expected: 'OK: merged all 9 values',
  observe:
    'close(out) ran the instant the goroutines were started, long before any of them had forwarded anything, so the first forward panicked. The fix is not just "close later" — as the next step shows, closing later in the wrong place turns the panic into a hang.',
  hotspots: [
    { find: 'close(out)', note: 'Runs immediately, while the forwarding goroutines are still sending into out.' },
    { find: 'out <- v', note: 'Panics with "send on closed channel" as soon as the close above lands.' },
  ],
  steps,
  hint: 'Two things have to be true: close only after every forwarder is done, and merge must return before anyone can receive. One goroutine can satisfy both.',
  ruleTitle: 'The rule: fan-in closes the output from a goroutine that waits on the forwarders',
  rule: 'A function returning a channel cannot block before it returns — nobody can receive until the caller has the channel. So the close cannot happen inline: put wg.Wait() plus close(out) in their own goroutine, which lets merge return immediately and closes the output exactly when the last forwarder finishes. Closing early panics; closing inline deadlocks; closing in a goroutine is the only shape that works.',
  checklist: [
    'The canonical fan-in: start forwarders, then go func(){ wg.Wait(); close(out) }(), then return out.',
    'A constructor that returns a channel must never block before returning it.',
    'wg.Add must happen before the goroutine starts, not inside it.',
    'For early cancellation, give the forwarders a ctx and select on ctx.Done() beside the send.',
    'If the caller might stop reading early, an unbuffered out will park the forwarders — cancellation is what releases them.',
  ],
  code,
  solution,
};

export default challenge;
