import type { RaceChallengeDef, FixStep } from './types';

const code = `package main

import (
	"fmt"
	"sync"
)

// ---- YOUR CODE ----
// Several producers share one channel, and each closes it when it has
// finished sending. Only one of them can possibly be right.

func produce(producers, each int) int {
	ch := make(chan int, producers*each)
	var wg sync.WaitGroup

	for p := 0; p < producers; p++ {
		wg.Add(1)
		go func(p int) {
			defer wg.Done()

			for j := 0; j < each; j++ {
				ch <- p*each + j
			}

			close(ch)
		}(p)
	}

	wg.Wait()

	got := 0
	for range ch {
		got++
	}
	return got
}

// ---- test harness: do not edit below this line ----

func main() {
	const producers, each = 8, 25
	got := produce(producers, each)

	if got != producers*each {
		fmt.Printf("FAIL: received %d values, want %d\\n", got, producers*each)
		return
	}
	fmt.Printf("OK: received all %d values\\n", producers*each)
}
`;

const steps: FixStep[] = [
  {
    title: 'Stop the producers closing the channel',
    why: 'Closing is a statement that nothing will ever be sent again — a claim no single producer among eight is entitled to make. The first close makes the other seven panic, either on close (of an already-closed channel) or on their next send. Take the close out of the producers entirely. Expect this to hang now: nobody closes the channel, so the range at the bottom waits forever for a close that never comes.',
    find: `			for j := 0; j < each; j++ {
				ch <- p*each + j
			}

			close(ch)
		}(p)`,
    replace: `			for j := 0; j < each; j++ {
				ch <- p*each + j
			}
		}(p)`,
  },
  {
    title: 'Close once, after every producer has finished',
    why: 'wg.Wait() is the exact moment the claim becomes true: every producer has returned, so no further send can happen. Closing there is safe, happens exactly once, and lets the range loop terminate. This is the general shape — the goroutine that owns the channel closes it, once, after all senders are done.',
    find: `	wg.Wait()

	got := 0`,
    replace: `	wg.Wait()
	close(ch)

	got := 0`,
    decisive: true,
  },
];

const solution = steps.reduce((s, st) => s.replace(st.find, st.replace), code);

const challenge: RaceChallengeDef = {
  id: 'close-of-shared-channel',
  title: 'produce.go',
  name: 'The channel closed eight times',
  difficulty: 'Intermediate',
  blurb: 'Eight producers share a channel and each politely closes it when done. The program panics.',
  concept: 'Channel ownership',
  brief:
    'Eight producers send into one shared channel, and each closes it on the way out. Closing is a claim that nobody will ever send again — and seven of them are lying.',
  expected: 'OK: received all 200 values',
  observe:
    'A panic, not a race. Closing an already-closed channel and sending on a closed channel are both immediate panics, by design — Go would rather crash than let you silently lose values. The question to ask is not "how do I close safely" but "who owns this channel".',
  hotspots: [
    { find: 'close(ch)', note: 'Every producer closes the shared channel. The first one wins; the rest panic.' },
    { find: 'ch <- p*each + j', note: 'Panics with "send on closed channel" if another producer closed first.' },
  ],
  steps,
  hint: 'A producer cannot know whether the others are finished, so no producer should close. Move the close to the one place that does know: after wg.Wait().',
  ruleTitle: 'The rule: the sender closes, and only when it is the only sender',
  rule: 'close() announces that no send will ever happen again, so only code that can guarantee that may call it. With one sender, that is the sender. With many, it is whoever waits for all of them — close after wg.Wait(), never inside a producer. Receivers never close. Closing twice, or sending after close, is an immediate panic and not something you can guard with a flag.',
  checklist: [
    'Closing a closed channel panics. Sending on a closed channel panics. Neither is recoverable in practice.',
    'Many senders → close after wg.Wait(), from the goroutine that owns the channel.',
    'Receivers never close. Only the sending side can know that sending is finished.',
    'You do not have to close at all — close is a signal to receivers, not cleanup. An unclosed channel is garbage collected normally.',
    'Checking "is it closed?" before sending is always a race. Restructure ownership instead.',
  ],
  code,
  solution,
};

export default challenge;
