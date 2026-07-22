import type { RaceChallengeDef, FixStep } from './types';

const code = `package main

import (
	"fmt"
	"runtime"
	"sync"
	"sync/atomic"
)

// ---- YOUR CODE ----
// Cache computes a value at most once per key. Every single access to
// the map is under the mutex — and compute() still runs more than once.

type Cache struct {
	mu    sync.Mutex
	m     map[string]int
	calls atomic.Int64
}

func NewCache() *Cache {
	return &Cache{m: make(map[string]int)}
}

func (c *Cache) Get(k string) int {
	c.mu.Lock()
	v, ok := c.m[k]
	c.mu.Unlock()

	if ok {
		return v
	}

	v = c.compute()

	c.mu.Lock()
	c.m[k] = v
	c.mu.Unlock()

	return v
}

// compute stands in for expensive work that must happen once per key.
func (c *Cache) compute() int {
	c.calls.Add(1)
	yield()
	return 42
}

func (c *Cache) Calls() int {
	return int(c.calls.Load())
}

// ---- test harness: do not edit below this line ----

func yield() { runtime.Gosched() }

func main() {
	const trials, workers = 50, 20
	bad := 0
	for t := 0; t < trials; t++ {
		c := NewCache()
		var wg sync.WaitGroup
		for i := 0; i < workers; i++ {
			wg.Add(1)
			go func() {
				defer wg.Done()
				c.Get("key")
			}()
		}
		wg.Wait()
		if c.Calls() != 1 {
			bad++
		}
	}
	if bad == 0 {
		fmt.Printf("OK: %d/%d trials computed once\\n", trials, trials)
	} else {
		fmt.Printf("FAIL: %d/%d trials computed more than once\\n", bad, trials)
	}
}
`;

const steps: FixStep[] = [
  {
    title: 'Make the check and the act one critical section',
    why: 'The lock was released between reading the key and writing it, so twenty goroutines all saw "absent" and all computed. Holding the lock from the lookup through the store closes that window: whoever gets there first computes and stores, and everyone behind them finds the value already present. The two separate locks are replaced by one that spans the whole decision.',
    find: `	c.mu.Lock()
	v, ok := c.m[k]
	c.mu.Unlock()

	if ok {
		return v
	}

	v = c.compute()

	c.mu.Lock()
	c.m[k] = v
	c.mu.Unlock()

	return v`,
    replace: `	c.mu.Lock()
	defer c.mu.Unlock()

	if v, ok := c.m[k]; ok {
		return v
	}

	v := c.compute()
	c.m[k] = v

	return v`,
    decisive: true,
  },
];

const solution = steps.reduce((s, st) => s.replace(st.find, st.replace), code);

const challenge: RaceChallengeDef = {
  id: 'check-then-act-cache',
  title: 'cache.go',
  name: 'The cache that computes twenty times',
  difficulty: 'Intermediate',
  blurb: 'Every map access is correctly locked, and the expensive work still runs once per goroutine.',
  concept: 'Check-then-act',
  brief:
    'Cache should call compute() once per key. Every access to the map is already guarded by the mutex — and it still computes twenty times. The lock is not the problem; its span is.',
  expected: 'OK: 50/50 trials computed once',
  observe:
    'There is no data race here at all — every map access is properly locked, and -race would report nothing. The bug is a logic race: the gap between deciding and acting. Locks make access safe, not decisions correct.',
  hotspots: [
    { find: 'c.mu.Unlock()', note: 'The lock is dropped here — the decision "not present" goes stale immediately.' },
    { find: 'v = c.compute()', note: 'Runs outside any lock, so every goroutine that saw "absent" computes.' },
  ],
  steps,
  hint: 'Do not add another lock — widen the one you have. Take it once at the top of Get with defer Unlock, so the lookup, the compute and the store all happen inside one critical section.',
  ruleTitle: 'The rule: an invariant spanning two operations needs one lock across both',
  rule: 'Check-then-act is a race even when both the check and the act are individually synchronized, because the world can change in the gap between them. If a decision depends on shared state, hold the lock from the moment you read that state until the moment you act on it. Locks fix concurrent access; only the right span fixes the logic.',
  checklist: [
    'The shape to distrust: if !exists { create }, if len < max { append }, if balance >= n { withdraw }.',
    'Two correct critical sections in a row are not one correct critical section.',
    'sync.Once is the purpose-built answer for exactly-once initialization.',
    'sync.Map.LoadOrStore does the whole check-and-act atomically for the cache case.',
    'Holding a lock across slow work blocks everyone. If compute() were genuinely expensive, give each key its own sync.Once rather than serializing all keys.',
  ],
  code,
  solution,
};

export default challenge;
