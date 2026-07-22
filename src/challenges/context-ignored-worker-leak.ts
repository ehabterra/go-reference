import type { RaceChallengeDef, FixStep } from './types';

const code = `package main

import (
	"context"
	"fmt"
	"runtime"
	"time"
)

// ---- YOUR CODE ----
// stream starts a producer and returns its channel. The caller takes a
// few values and cancels. The producer is given a ctx and ignores it.

func stream(ctx context.Context) <-chan int {
	out := make(chan int)

	go func() {
		for i := 0; ; i++ {
			out <- i
		}
	}()

	return out
}

// ---- test harness: do not edit below this line ----

func main() {
	start := runtime.NumGoroutine()

	for i := 0; i < 200; i++ {
		ctx, cancel := context.WithCancel(context.Background())

		ch := stream(ctx)
		for j := 0; j < 5; j++ {
			<-ch
		}

		cancel()
	}

	// Cancelled producers need to be scheduled before they can exit, so give
	// them a bounded window to drain. Producers that ignore cancellation never
	// drain, so this waits out the full window and still reports them.
	for k := 0; k < 100 && runtime.NumGoroutine()-start > 20; k++ {
		time.Sleep(time.Millisecond)
	}

	leaked := runtime.NumGoroutine() - start

	if leaked > 20 {
		fmt.Printf("FAIL: %d producer goroutines leaked\\n", leaked)
		return
	}
	fmt.Println("OK: every producer stopped when its context was cancelled")
}
`;

const steps: FixStep[] = [
  {
    title: 'Select on ctx.Done() alongside the send',
    why: 'The producer was committed to `out <- i` — once the caller stopped receiving, that send blocked forever and the goroutine could never reach any exit. A select makes the send one of two things it is willing to do: deliver the value, or notice cancellation and return. Whichever becomes possible first wins, so a cancelled context always releases the goroutine even mid-send.',
    find: `		for i := 0; ; i++ {
			out <- i
		}`,
    replace: `		defer close(out)

		for i := 0; ; i++ {
			select {
			case out <- i:
			case <-ctx.Done():
				return
			}
		}`,
    decisive: true,
  },
];

const solution = steps.reduce((s, st) => s.replace(st.find, st.replace), code);

const challenge: RaceChallengeDef = {
  id: 'context-ignored-worker-leak',
  title: 'stream.go',
  name: 'The producer that ignores cancellation',
  difficulty: 'Advanced',
  blurb: 'The context is passed in, cancel() is called, and 200 producers keep waiting to send forever.',
  concept: 'Context cancellation',
  brief:
    'stream() takes a context and starts a producer. The caller reads five values and cancels. The context is right there in the signature — and the producer never looks at it.',
  expected: 'OK: every producer stopped when its context was cancelled',
  observe:
    'Every cancel() call did exactly nothing. Cancelling a context does not stop a goroutine — it closes a channel and hopes someone is listening. This producer is blocked mid-send on a channel nobody reads, so it never reaches a point where it could check anything.',
  hotspots: [
    { find: 'out <- i', note: 'Blocks forever once the caller stops receiving. There is no way out of this send.' },
    { find: 'for i := 0; ; i++ {', note: 'No exit condition and no cancellation check — this loop can only ever be left by returning.' },
  ],
  steps,
  hint: 'Cancellation only works where the goroutine is willing to notice it. Make the send a select with a second case on <-ctx.Done() that returns.',
  ruleTitle: 'The rule: cancellation is cooperative — a blocked send never notices it',
  rule: 'ctx.Done() is a channel that gets closed; nothing forces a goroutine to stop. A goroutine committed to a bare channel send or receive is unreachable by cancellation, so every blocking operation in a long-lived goroutine belongs in a select with ctx.Done() next to it. Accepting a ctx you never read is worse than not taking one — it advertises a guarantee you do not provide.',
  checklist: [
    'Cancelling a context closes a channel. It cannot interrupt a goroutine that is not watching.',
    'Any blocking send or receive in a long-lived goroutine belongs in a select with <-ctx.Done().',
    'If a function takes a ctx, it must actually honour it — an ignored ctx is a false promise.',
    'Always call cancel(), normally via defer — otherwise the context itself leaks.',
    'Test it: record runtime.NumGoroutine() before and after, or use go.uber.org/goleak.',
  ],
  code,
  solution,
};

export default challenge;
