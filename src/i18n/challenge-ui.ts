import type { Lang } from '../lib/use-lang';

// UI chrome for the challenge islands. Go identifiers, types, keywords and
// tool names (goroutine, mutex, WaitGroup, channel, go vet, Go Playground…)
// stay in Latin script inside the Arabic prose, matching the house style used
// by the translated topic pages.
export const UI = {
  en: {
    titleSuffix: 'find and fix the race',
    solved: 'Solved ✓',
    hint: 'Hint',
    hideHint: 'Hide hint',
    reset: 'Reset',
    runTrials: 'Run 100 trials ▸',
    runCheck: 'Run & check ▸',
    running: 'Running…',
    checking: 'Checking…',
    passingVerdict: 'Passing verdict',
    compiling: 'Compiling and running 100 trials on the Go Playground…',
    harnessEdited:
      'The test harness below the marker was edited. Weakening the test is not a fix — restore it with Reset and change only the code above.',
    vetFlagged: 'go vet flagged this:',
    unreachable: 'Could not reach the runner. Check your connection and try again.',
    timedOut: 'The runner took too long and the request was cancelled. Try running it again.',
    noOutput: '(program produced no output)',
    moreToDo: 'Still failing — there is more to do.',
    showFix: 'Show me the fix, step by step ▸',
    guidedFix: 'Guided fix',
    guidedFixNote: 'Apply one step at a time — each one explains itself, and you can Run after any of them.',
    decisiveTag: 'this one fixes it',
    apply: 'Apply',
    applied: 'Applied',
    alreadyApplied: 'Already applied',
    applyThis: 'Apply this change',
    doesNotMatch: "Doesn't match your current code — Reset to apply it",
    allApplied: 'All steps applied — hit Run & check to confirm.',
    passed: '✓ Every trial passed — the bug is gone.',
    line: 'line',
    editOnly: 'Edit the code above the marker. The harness is checked for tampering, and go vet must be clean.',
    // browser
    all: 'All',
    Beginner: 'Beginner',
    Intermediate: 'Intermediate',
    Advanced: 'Advanced',
    solvedOf: (n: number, m: number) => `${n} / ${m} solved`,
    filterLabel: 'Filter by difficulty',
    backToAll: '← All challenges',
    start: 'Start',
    revisit: 'Revisit',
    prev: '← Previous',
    next: 'Next →',
    tier: {
      Beginner:
        'One shared variable, or one misplaced call. These fail loudly and every single run — the place to build the reflex.',
      Intermediate:
        'The bugs that survive code review: correct-looking locks, correct-looking closures, correct-looking channel code.',
      Advanced:
        'Failures that arrive without an error message — deadlock, ignored cancellation, and goroutines that quietly never exit.',
    },
  },

  ar: {
    titleSuffix: 'اعثر على الخلل وأصلحه',
    solved: 'تم الحل ✓',
    hint: 'تلميح',
    hideHint: 'إخفاء التلميح',
    reset: 'إعادة تعيين',
    runTrials: 'شغّل 100 محاولة ▸',
    runCheck: 'شغّل وتحقّق ▸',
    running: 'جارٍ التشغيل…',
    checking: 'جارٍ التحقّق…',
    passingVerdict: 'الناتج المطلوب للنجاح',
    compiling: 'جارٍ التصريف وتشغيل 100 محاولة على Go Playground…',
    harnessEdited:
      'لقد عُدِّلت منظومة الاختبار أسفل العلامة. إضعاف الاختبار ليس إصلاحاً — أعِدها عبر «إعادة تعيين» وغيّر الكود أعلاها فقط.',
    vetFlagged: 'رصد go vet ما يلي:',
    unreachable: 'تعذّر الوصول إلى المشغّل. تحقّق من اتصالك ثم أعد المحاولة.',
    timedOut: 'استغرق المشغّل وقتاً طويلاً فأُلغي الطلب. حاول تشغيله من جديد.',
    noOutput: '(لم يُنتج البرنامج أي مخرجات)',
    moreToDo: 'ما زال يفشل — بقي شيء لم يُعالَج بعد.',
    showFix: 'أرِني الحل خطوة بخطوة ▸',
    guidedFix: 'حل موجَّه',
    guidedFixNote: 'طبّق خطوة واحدة في كل مرة — كل خطوة تشرح نفسها، ويمكنك التشغيل بعد أي منها.',
    decisiveTag: 'هذه هي التي تُصلح الخلل',
    apply: 'طبّق',
    applied: 'طُبِّقت',
    alreadyApplied: 'طُبِّقت بالفعل',
    applyThis: 'طبّق هذا التغيير',
    doesNotMatch: 'لا تطابق الكود الحالي — أعِد التعيين لتطبيقها',
    allApplied: 'طُبِّقت كل الخطوات — اضغط «شغّل وتحقّق» للتأكيد.',
    passed: '✓ نجحت كل المحاولات — اختفى الخلل.',
    line: 'سطر',
    editOnly:
      'عدّل الكود الواقع أعلى العلامة. تُفحَص منظومة الاختبار للتأكد من عدم العبث بها، ويجب أن يكون go vet نظيفاً.',
    // browser
    all: 'الكل',
    Beginner: 'مبتدئ',
    Intermediate: 'متوسط',
    Advanced: 'متقدّم',
    solvedOf: (n: number, m: number) => `حُلّ ${n} من ${m}`,
    filterLabel: 'تصفية حسب المستوى',
    backToAll: '→ كل التحدّيات',
    start: 'ابدأ',
    revisit: 'راجِع',
    prev: '→ السابق',
    next: 'التالي ←',
    tier: {
      Beginner:
        'متغيّر مشترك واحد، أو استدعاء في غير موضعه. هذه تفشل بوضوح وفي كل تشغيل — وهي الموضع المناسب لبناء الحدس.',
      Intermediate:
        'الأخطاء التي تنجو من مراجعة الكود: أقفال تبدو سليمة، وclosures تبدو سليمة، وكود channels يبدو سليماً.',
      Advanced:
        'إخفاقات تأتي بلا رسالة خطأ — deadlock، وإلغاء يُتجاهَل، وgoroutines تنتهي بصمت إلى لا شيء.',
    },
  },
} as const;

export function ui(lang: Lang) {
  return UI[lang] ?? UI.en;
}
