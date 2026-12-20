// Sample data so every screen can be tried without AWS (npm run demo). Nothing here calls a model or leaves the browser.
// It keeps its state in memory, so XP, streaks, quizzes and games respond as you play. Refresh the page to reset it.
type Mcq = { question: string; options: string[]; answerIndex: number; explanation: string };
type Lesson = {
  recallPrompt: string; overview: string; sections: { heading: string; body: string }[]; keyPoints: string[]; example: string; analogy: string;
  commonMistakes: string[]; funFact: string; summary: string; flashcards: { front: string; back: string }[]; question: string; modelAnswer: string; mcqs: Mcq[];
};
type DTopic = { topicId: string; subjectId: string; module: string; title: string; importance: string; priority: number; status: string; nextReviewAt?: string; recallScore?: number };

const day = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
const shuffle = <T,>(a: T[]) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
const publicMcq = (m: Mcq) => ({ question: m.question, options: shuffle(m.options.map((text, id) => ({ id, text }))) });
const mcq = (question: string, options: string[], answerIndex: number, explanation: string): Mcq => ({ question, options, answerIndex, explanation });

const LESSONS: Record<string, Lesson> = {
  '4': {
    recallPrompt: 'Without looking anything up: what is a process, and what does it need to run?',
    overview: 'Many programs are ready to run at once, but a CPU core runs only one at a time. CPU scheduling is how the operating system decides who goes next, and it shapes how fast and fair your computer feels.',
    sections: [
      { heading: 'The problem scheduling solves', body: 'At any moment, dozens of processes may be ready to run. The CPU can only execute one instruction stream per core, so the operating system keeps a ready queue and picks one process from it whenever the CPU becomes free. That choice is made by the scheduler, using a policy.' },
      { heading: 'When the scheduler runs', body: 'A scheduling decision happens when a process finishes, blocks to wait for I/O, or when a timer interrupt fires. Non-preemptive schedulers only switch when the running process gives up the CPU. Preemptive schedulers can take the CPU away, which keeps one greedy process from freezing everything else.' },
      { heading: 'Common policies', body: 'First-Come First-Served is simple but a long job can make everyone wait (the convoy effect). Shortest Job First minimizes average waiting time but needs to know run times. Round Robin gives every process a small time slice in turn, which feels responsive. Priority scheduling favors important work but can starve low-priority processes unless aging is used.' },
      { heading: 'How we judge a scheduler', body: 'Designers balance several goals that pull against each other: CPU utilization, throughput (jobs finished per second), turnaround time, waiting time and response time. Interactive systems care most about response time, while batch systems care about throughput.' },
    ],
    keyPoints: ['The scheduler picks the next process from the ready queue', 'Preemptive schedulers can interrupt a running process', 'Round Robin uses a fixed time slice called a quantum', 'FCFS can cause the convoy effect', 'Priority scheduling needs aging to prevent starvation'],
    example: 'Three jobs arrive together needing 24, 3 and 3 ms. Under FCFS in that order, the short jobs wait 24 and 27 ms, so the average wait is 17 ms. Run the short jobs first and the waits become 0, 3 and 6 ms, an average of just 3 ms.',
    analogy: 'Think of a single checkout counter at a shop. FCFS is a plain queue. Round Robin is a cashier who serves each customer for one minute and then moves on, so nobody waits too long to be noticed.',
    commonMistakes: ['Thinking a bigger time slice is always better; too big and Round Robin behaves like FCFS.', 'Confusing waiting time with response time: response time is until the first run.', 'Assuming priority scheduling is always fair; low priority jobs can starve.'],
    funFact: 'A context switch usually takes only a few microseconds, but doing thousands per second still adds up, which is why quantum size matters.',
    summary: 'CPU scheduling decides which ready process runs next. Policies trade fairness, speed and simplicity. Preemption and time slices keep systems responsive.',
    flashcards: [
      { front: 'Ready queue', back: 'The list of processes waiting for a CPU.' }, { front: 'Preemptive scheduling', back: 'The OS can interrupt a running process and give the CPU to another.' },
      { front: 'Time quantum', back: 'The fixed time slice each process gets in Round Robin.' }, { front: 'Convoy effect', back: 'Short jobs stuck waiting behind one long job, typical of FCFS.' },
      { front: 'Starvation', back: 'A process waits forever because others keep getting priority.' }, { front: 'Aging', back: 'Slowly raising the priority of waiting processes to prevent starvation.' },
    ],
    question: 'Why does an operating system need CPU scheduling, and what trade-off does Round Robin make?',
    modelAnswer: 'Many processes compete for few CPU cores, so the scheduler decides which runs next. Round Robin gives each process a short time slice, improving response time and fairness at the cost of extra context switching.',
    mcqs: [
      mcq('Which scheduling policy gives each process a fixed time slice in turn?', ['Round Robin', 'First-Come First-Served', 'Shortest Job First', 'Priority scheduling'], 0, 'Round Robin cycles through the ready queue, giving each process one quantum at a time.'),
      mcq('What problem does aging solve?', ['Starvation of low-priority processes', 'Too many context switches', 'Memory fragmentation', 'Deadlock between two processes'], 0, 'Aging gradually raises the priority of waiting processes so they eventually run.'),
      mcq('A very long first job delaying many short jobs is called…', ['The convoy effect', 'Thrashing', 'Priority inversion', 'Busy waiting'], 0, 'In FCFS, short jobs queue behind a long one, like cars stuck behind a slow truck.'),
    ],
  },
  '1': {
    recallPrompt: 'Quick warm-up: what is the difference between a program and a process?',
    overview: 'A process is a program in execution, and it moves through several states during its life. Knowing the states explains how an operating system shares one CPU among many programs.',
    sections: [
      { heading: 'The five states', body: 'A process is New when created, Ready when it can run but is waiting for the CPU, Running while executing, Waiting (or Blocked) while waiting for an event such as I/O, and Terminated when finished.' },
      { heading: 'Transitions', body: 'The scheduler moves a process from Ready to Running. A timer interrupt moves it back to Ready. An I/O request moves it from Running to Waiting, and when the I/O completes it goes to Ready, never straight back to Running.' },
      { heading: 'The process control block', body: 'The OS stores each process\'s state, program counter, registers and memory information in a process control block (PCB). Saving and restoring the PCB is what makes a context switch possible.' },
    ],
    keyPoints: ['Five states: New, Ready, Running, Waiting, Terminated', 'Only one process per core is Running', 'I/O completion moves Waiting to Ready', 'The PCB stores what the OS needs to resume a process'],
    example: 'A text editor waits for a keypress (Waiting). You press a key, so it becomes Ready, the scheduler dispatches it (Running), it handles the key and then waits again.',
    analogy: 'Think of people at a bakery: some are waiting in line (Ready), one is being served (Running), and some are waiting for their cake to bake (Waiting).',
    commonMistakes: ['Believing a Waiting process goes straight to Running; it must become Ready first.', 'Mixing up Ready and Waiting: Ready only needs the CPU, Waiting needs an event.'],
    funFact: 'On Linux, you can see a process state in the S column of the ps command: R for running, S for sleeping, Z for zombie.',
    summary: 'Processes cycle between Ready, Running and Waiting. The PCB lets the OS pause and resume them.',
    flashcards: [{ front: 'Ready state', back: 'Can run, waiting for the CPU.' }, { front: 'Waiting state', back: 'Blocked until an event like I/O finishes.' }, { front: 'PCB', back: 'Process control block: the OS record of a process.' }, { front: 'Context switch', back: 'Saving one process state and loading another.' }],
    question: 'What moves a process from Running to Waiting, and where does it go when that finishes?',
    modelAnswer: 'An I/O request or waiting for an event moves it to Waiting. When the event completes, it returns to Ready, not Running.',
    mcqs: [
      mcq('What moves a process from Running to Waiting?', ['It requests I/O', 'The timer interrupt fires', 'The scheduler picks it', 'It is created'], 0, 'Requesting I/O blocks the process until the device responds.'),
      mcq('After I/O completes, a Waiting process goes to…', ['Ready', 'Running', 'Terminated', 'New'], 0, 'It must wait in the ready queue for the scheduler.'),
      mcq('Which structure stores a process\'s registers and state?', ['Process control block', 'Page table', 'File descriptor', 'Ready queue'], 0, 'The PCB holds everything needed to resume the process.'),
    ],
  },
  '2': {
    recallPrompt: 'Warm-up: why can\'t every process simply use real memory addresses directly?',
    overview: 'Paging splits memory into fixed-size blocks so processes can be placed anywhere in physical memory while still seeing one neat, continuous address space.',
    sections: [
      { heading: 'Pages and frames', body: 'Logical memory is divided into pages and physical memory into frames of the same size, often 4 KB. Any page can be placed in any free frame, which removes external fragmentation.' },
      { heading: 'Address translation', body: 'A logical address is split into a page number and an offset. The page table maps the page number to a frame number, and the offset is carried over unchanged.' },
      { heading: 'Speeding it up', body: 'Looking in the page table for every access would double memory traffic, so the CPU keeps recent translations in a small, fast cache called the TLB.' },
    ],
    keyPoints: ['Pages (logical) and frames (physical) are the same size', 'The page table maps pages to frames', 'The offset is unchanged by translation', 'The TLB caches recent translations'],
    example: 'With 4 KB pages, address 8196 is page 2 (8196 / 4096) with offset 4. If the page table maps page 2 to frame 7, the physical address is 7 x 4096 + 4 = 28676.',
    analogy: 'Paging is like a book index: the page table tells you where each chapter really is on the shelf, so chapters can sit anywhere.',
    commonMistakes: ['Thinking paging removes all fragmentation; internal fragmentation in the last page remains.'],
    funFact: 'Early virtual memory systems in the 1960s already used paging, long before personal computers.',
    summary: 'Paging maps fixed-size pages to frames through a page table, with a TLB to keep it fast.',
    flashcards: [{ front: 'Page', back: 'Fixed-size block of logical memory.' }, { front: 'Frame', back: 'Fixed-size block of physical memory.' }, { front: 'TLB', back: 'Small cache of recent page table entries.' }, { front: 'Internal fragmentation', back: 'Wasted space inside the last page of a process.' }],
    question: 'How does a logical address become a physical address under paging?',
    modelAnswer: 'The address is split into page number and offset. The page table maps the page number to a frame, and the offset is added to the frame base.',
    mcqs: [
      mcq('What does the page table map?', ['Page numbers to frame numbers', 'Files to disk blocks', 'Processes to CPUs', 'Frames to pages of another process'], 0, 'It translates logical page numbers into physical frames.'),
      mcq('What is the TLB?', ['A cache of recent translations', 'A type of disk', 'A scheduling queue', 'A kind of lock'], 0, 'The translation lookaside buffer avoids repeated page table lookups.'),
      mcq('Paging eliminates which kind of fragmentation?', ['External fragmentation', 'Internal fragmentation', 'Both', 'Neither'], 0, 'Frames are interchangeable, but the last page of a process can still waste space.'),
    ],
  },
};

const generic = (title: string): Lesson => ({
  ...LESSONS['1'], recallPrompt: `Warm-up: what do you already know about ${title}?`, overview: `${title} is an important topic. In demo mode this lesson is a sample; with your AWS backend, a full lesson about ${title} is generated from your syllabus.`,
  question: `Explain ${title} in your own words.`, modelAnswer: `A clear answer defines ${title} and gives one example.`,
  mcqs: [mcq(`Demo question 1 about ${title}`, ['The right answer', 'Wrong A', 'Wrong B', 'Wrong C'], 0, 'Demo content.'), mcq(`Demo question 2 about ${title}`, ['The right answer', 'Wrong A', 'Wrong B', 'Wrong C'], 0, 'Demo content.'), mcq(`Demo question 3 about ${title}`, ['The right answer', 'Wrong A', 'Wrong B', 'Wrong C'], 0, 'Demo content.')],
});

const t = (topicId: string, module: string, title: string, importance: string, priority: number, status = 'new', nextReviewAt?: string): DTopic =>
  ({ topicId, subjectId: 'os', module, title, importance, priority, status, nextReviewAt });
const topics: DTopic[] = [
  t('1', 'Processes', 'Process States', 'high', 0.91, 'learned', day(0)), t('2', 'Memory', 'Paging', 'high', 0.86, 'learned', day(2)),
  t('3', 'File Systems', 'File Allocation', 'medium', 0.64), t('4', 'Processes', 'CPU Scheduling', 'high', 0.89),
  t('5', 'Memory', 'Virtual Memory', 'high', 0.82), t('6', 'Concurrency', 'Deadlocks', 'medium', 0.71),
];
const subjects = [{ subjectId: 'os', subjectName: 'Operating Systems', examDate: day(21) }];
const lessonOf = (id: string) => LESSONS[id] ?? generic(topics.find((x) => x.topicId === id)?.title ?? 'This topic');
const stats = { xp: 64, streak: 3, best: 5, sessions: 2, recalls: 4, games: 0, activeToday: false };
const sessions: Record<string, { topicId: string; answered: Record<number, boolean> }> = {};
const games = { spun: false, match: false, blitzXp: 0 };
const usage = { calls: 6, input: 4200, output: 6100 };
const err = (m: string) => { throw new Error(m); };
const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();
const mark = (n: number) => { stats.xp += n; };
const check = (m: Mcq, choice: number) => ({ correct: choice === m.answerIndex, answerIndex: m.answerIndex, explanation: m.explanation });
const strip = (l: Lesson) => ({ ...l, modelAnswer: undefined, mcqs: l.mcqs.map((m, q) => ({ q, ...publicMcq(m) })) });

export function demo(_method: string, path: string, body?: any): unknown {
  if (path === '/subjects' && _method === 'POST') {
    if (subjects.some((s) => norm(s.subjectName) === norm(body.subjectName))) err(`You already have a subject called "${body.subjectName.trim()}"`);
    const s = { subjectId: `s${subjects.length}`, subjectName: body.subjectName.trim(), examDate: body.examDate || undefined };
    subjects.push(s); return s;
  }
  if (path === '/subjects') return { subjects };
  if (path.endsWith('/topics')) return { topics: topics.filter((x) => x.subjectId === path.split('/')[2]) };
  if (path === '/daily-plan') {
    const due = topics.filter((x) => x.nextReviewAt && x.nextReviewAt <= day(0)).length;
    return { date: day(0), recallDue: due, plans: [{ subjectId: 'os', subjectName: 'Operating Systems', topics: [topics[3]], bonus: topics[2] }] };
  }
  if (path === '/sessions/start') {
    const topic = topics.find((x) => x.topicId === body.topicId) ?? err('Topic not found');
    const sessionId = `d${Object.keys(sessions).length}`; sessions[sessionId] = { topicId: topic.topicId, answered: {} }; usage.calls += topic.topicId in LESSONS ? 0 : 2;
    return { sessionId, title: topic.title, module: topic.module, firstTime: topic.status === 'new', lesson: strip(lessonOf(topic.topicId)) };
  }
  if (path === '/sessions/mcq') {
    const s = sessions[body.sessionId]; const m = lessonOf(s.topicId).mcqs[body.q]; const r = check(m, body.choice);
    if (s.answered[body.q] === undefined) s.answered[body.q] = r.correct; return r;
  }
  if (path === '/sessions/complete') {
    const s = sessions[body.sessionId]; if ([0, 1, 2].some((q) => s.answered[q] === undefined)) err('Answer the 3 quiz questions first');
    const topic = topics.find((x) => x.topicId === s.topicId)!; const first = topic.status === 'new';
    const correct = [0, 1, 2].filter((q) => s.answered[q]).length; const xp = first ? 10 + 3 * correct : 3;
    if (first) { topic.status = 'learned'; topic.nextReviewAt = day(1); }
    mark(xp); stats.sessions++; if (!stats.activeToday) { stats.activeToday = true; stats.streak++; stats.best = Math.max(stats.best, stats.streak); }
    return { xp, correct, firstTime: first };
  }
  if (path === '/recall/submit') return { score: 80, xp: 0, feedback: 'Sample feedback. Demo mode does not grade written answers; your AWS backend does.', modelAnswer: lessonOf(body.topicId).modelAnswer };
  if (path === '/recall/lessons') {
    return { lessons: topics.filter((x) => x.status !== 'new').map((x) => ({ ...x, subjectName: 'Operating Systems', due: !!x.nextReviewAt && x.nextReviewAt <= day(0) })) };
  }
  if (path === '/recall/quiz/start') return { title: topics.find((x) => x.topicId === body.topicId)!.title, questions: lessonOf(body.topicId).mcqs.map((m, q) => ({ q, ...publicMcq(m) })) };
  if (path === '/recall/quiz/submit') {
    const topic = topics.find((x) => x.topicId === body.topicId)!; const mcqs = lessonOf(topic.topicId).mcqs;
    const results = mcqs.map((m, q) => check(m, body.answers[q])); const correct = results.filter((r) => r.correct).length; const score = Math.round((100 * correct) / mcqs.length);
    const due = !!topic.nextReviewAt && topic.nextReviewAt <= day(0); let xp = 0;
    if (due) { xp = 5 + Math.round(score / 20); mark(xp); stats.recalls++; topic.nextReviewAt = day(score >= 70 ? 3 : 1); topic.recallScore = score; }
    return { score, correct, total: mcqs.length, results, xp, counted: due, nextReviewAt: topic.nextReviewAt };
  }
  if (path === '/recall/blitz/start') {
    const pool = topics.filter((x) => x.status !== 'new').flatMap((x) => lessonOf(x.topicId).mcqs.map((m, q) => ({ ref: `os:${x.topicId}:${q}`, ...publicMcq(m) })));
    return { seconds: 30, questions: shuffle(pool).slice(0, 10) };
  }
  if (path === '/recall/blitz/submit') {
    const results = (body.answers as { ref: string; choice: number }[]).map((a) => { const [, id, q] = a.ref.split(':'); return { ref: a.ref, ...check(lessonOf(id).mcqs[Number(q)], a.choice) }; });
    const correct = results.filter((r) => r.correct).length; const want = Math.min(20, correct * 2); const xp = Math.max(0, Math.min(want, 30 - games.blitzXp));
    games.blitzXp += xp; mark(xp); if (xp) stats.games++; return { correct, total: results.length, xp, capped: xp < want, results };
  }
  if (path === '/progress') return { subjects: [{ subjectId: 'os', subjectName: 'Operating Systems', total: topics.length, covered: topics.filter((x) => x.status !== 'new').length,
    modules: ['Processes', 'Memory', 'File Systems', 'Concurrency'].map((module) => { const m = topics.filter((x) => x.module === module); return { module, coverage: Math.round((100 * m.filter((x) => x.status !== 'new').length) / m.length) }; }),
    upcoming: topics.filter((x) => x.nextReviewAt).map((x) => ({ title: x.title, date: x.nextReviewAt! })) }] };
  if (path === '/usage') return { day: day(0), documents: { used: 1, limit: 5, left: 4 }, ai: { callsToday: usage.calls, inputTokensToday: usage.input, outputTokensToday: usage.output }, lessonsGenerated: topics.filter((x) => x.status !== 'new').length, topics: topics.length };
  if (path === '/games/status') return { spunToday: games.spun, matchRewarded: games.match };
  if (path === '/games/pairs') return { pairs: shuffle(topics.filter((x) => x.status !== 'new').flatMap((x) => lessonOf(x.topicId).flashcards.map((f) => ({ topic: x.title, term: f.front, def: f.back })))).slice(0, 6) };
  if (path === '/games/match/reward') {
    if (games.match) return { xp: 0, already: true };
    games.match = true; const xp = Math.round(Math.max(3, Math.min(15, body.pairs * 2 - Math.max(0, body.moves - body.pairs * 2) / 2))); mark(xp); stats.games++; return { xp, already: false };
  }
  if (path === '/games/spin') {
    if (games.spun) err('You already spun today. Come back tomorrow!');
    games.spun = true; const xp = [5, 10, 15, 20, 25][Math.floor(Math.random() * 5)]; mark(xp); stats.games++; return { xp };
  }
  return { xp: stats.xp, currentStreak: stats.streak, longestStreak: stats.best, activeToday: stats.activeToday, sessions: stats.sessions, recalls: stats.recalls, games: stats.games, badges: [
    { id: 'a', name: 'First Minuto', how: 'Finish one session', unlocked: stats.sessions >= 1 }, { id: 'b', name: 'Warming Up', how: '3-day streak', unlocked: stats.best >= 3 },
    { id: 'c', name: 'Full Week', how: '7-day streak', unlocked: stats.best >= 7 }, { id: 'd', name: 'Sharp Memory', how: '10 recall reviews', unlocked: stats.recalls >= 10 },
    { id: 'g', name: 'Player One', how: 'Win a game in the Arcade', unlocked: stats.games >= 1 }, { id: 'e', name: 'Deep Learner', how: 'Earn 500 XP', unlocked: stats.xp >= 500 }] };
}
