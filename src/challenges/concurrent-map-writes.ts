import type { RaceChallengeDef, FixStep } from './types';

const code = `package main

import (
	"fmt"
	"strconv"
	"sync"
)

// ---- YOUR CODE ----
// Store is a small string -> int map written and read from many
// goroutines at once. Go's built-in map is not safe for that.

type Store struct {
	m map[string]int
}

func NewStore() *Store {
	return &Store{m: make(map[string]int)}
}

func (s *Store) Set(k string, v int) {
	s.m[k] = v
}

func (s *Store) Len() int {
	return len(s.m)
}

// ---- test harness: do not edit below this line ----

func main() {
	const trials, workers = 50, 40
	for t := 0; t < trials; t++ {
		s := NewStore()
		var wg sync.WaitGroup
		for i := 0; i < workers; i++ {
			wg.Add(1)
			go func(i int) {
				defer wg.Done()
				s.Set(strconv.Itoa(i), i)
			}(i)
			wg.Add(1)
			go func() {
				defer wg.Done()
				_ = s.Len()
			}()
		}
		wg.Wait()
		if s.Len() != workers {
			fmt.Printf("FAIL: trial %d stored %d of %d keys\\n", t, s.Len(), workers)
			return
		}
	}
	fmt.Printf("OK: %d/%d trials correct\\n", trials, trials)
}
`;

const steps: FixStep[] = [
  {
    title: 'Give Store a mutex',
    why: 'The lock lives next to the map it protects. Nothing changes yet — a mutex nobody takes protects nothing — but every method below is about to use it.',
    find: `type Store struct {
	m map[string]int
}`,
    replace: `type Store struct {
	mu sync.Mutex
	m  map[string]int
}`,
  },
  {
    title: 'Lock the write in Set',
    why: 'Two goroutines writing a map at the same time is not a subtle data race — the Go runtime detects it and kills the process with "fatal error: concurrent map writes". It does this without -race, because a torn map is unrecoverable. One writer at a time fixes it.',
    find: `func (s *Store) Set(k string, v int) {
	s.m[k] = v
}`,
    replace: `func (s *Store) Set(k string, v int) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.m[k] = v
}`,
    decisive: true,
  },
  {
    title: 'Lock the read in Len too',
    why: 'Reads need the lock as well. A read concurrent with a write is "fatal error: concurrent map read and map write" — equally fatal. Concurrent reads alone would be fine, but the moment one writer exists every reader must take the lock too.',
    find: `func (s *Store) Len() int {
	return len(s.m)
}`,
    replace: `func (s *Store) Len() int {
	s.mu.Lock()
	defer s.mu.Unlock()
	return len(s.m)
}`,
    decisive: true,
  },
];

const solution = steps.reduce((s, st) => s.replace(st.find, st.replace), code);

const challenge: RaceChallengeDef = {
  id: 'concurrent-map-writes',
  title: 'store.go',
  name: 'The map that kills the process',
  difficulty: 'Beginner',
  blurb: "Goroutines write and read one map. Go doesn't corrupt it quietly — it crashes the whole program.",
  concept: 'Map safety',
  brief:
    'A Store wraps a plain map, written and read by many goroutines. This one does not lose data quietly — the runtime detects it and kills the program outright.',
  expected: 'OK: 50/50 trials correct',
  observe:
    'This is not a wrong answer, it is a crash. Go actively detects concurrent map access and aborts, because a half-updated map cannot be recovered from. Note that it happens without -race: this check is always on.',
  hotspots: [
    { find: 's.m[k] = v', note: 'Unsynchronized map write. Two of these at once aborts the process.' },
    { find: 'return len(s.m)', note: 'Unsynchronized map read. Fatal too, if it overlaps a write.' },
  ],
  steps,
  hint: 'Add a sync.Mutex field to Store, then take it in Set and in Len. Both — a read racing a write is just as fatal as two writes.',
  ruleTitle: 'The rule: a shared map needs a lock on every access, reads included',
  rule: "Go's built-in map is not safe for concurrent use, and unlike a racy int it fails loudly: the runtime aborts on concurrent writes, or on a read overlapping a write. Guard every access with the same mutex — or use sync.Map, which is built for the read-mostly case.",
  checklist: [
    'Concurrent map access is checked by the runtime always, not only under -race.',
    'Readers need the lock too. Only a map with no writers at all is safe to read unguarded.',
    'sync.RWMutex lets readers share, which pays off when reads greatly outnumber writes.',
    'sync.Map suits read-mostly and disjoint-key workloads; a plain map plus a mutex is usually faster otherwise.',
    'Slices have no such runtime check — a racy slice write corrupts silently. Only maps get the loud failure.',
  ],
  code,
  solution,
};

export default challenge;
