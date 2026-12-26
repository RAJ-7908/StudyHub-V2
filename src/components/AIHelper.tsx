import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUp, Check, ChevronDown, Layers, RotateCcw, Sparkles, X } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import { buildReply, type AiReply, type Flashcard, type PlanItem, type QuizQuestion } from '../lib/ai';
import { useStudyHub } from '../lib/context';
import { cn } from '../lib/utils';
import { RichText } from './ui';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  reply?: AiReply;
  done: boolean;
}

function uid(): string {
  return `m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function balanceBold(text: string): string {
  const count = (text.match(/\*\*/g) ?? []).length;
  return count % 2 === 1 ? text.replace(/\*\*(?!.*\*\*)/, '') : text;
}

function StreamingText({ text, onDone }: { text: string; onDone: () => void }) {
  const words = useMemo(() => text.split(' '), [text]);
  const [count, setCount] = useState(0);
  const doneRef = useRef(onDone);

  useEffect(() => {
    doneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    let index = 0;
    const timer = window.setInterval(() => {
      index += 1;
      setCount(index);
      if (index >= words.length) {
        window.clearInterval(timer);
        doneRef.current();
      }
    }, 24);
    return () => window.clearInterval(timer);
  }, [words.length]);

  return (
    <p className="text-[13px] leading-relaxed text-ink-2">
      <RichText text={balanceBold(words.slice(0, count).join(' '))} />
      <span className="caret" />
    </p>
  );
}

function FlashcardDeck({ cards }: { cards: Flashcard[] }) {
  const [flipped, setFlipped] = useState<Record<number, boolean>>({});
  const [known, setKnown] = useState<Record<number, boolean>>({});
  const knownCount = Object.values(known).filter(Boolean).length;

  const toggleFlip = (index: number) => setFlipped((prev) => ({ ...prev, [index]: !prev[index] }));

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-[11.5px] text-muted">
        <span>{cards.length} flashcards · tap to flip</span>
        <span className="font-medium text-ink-2">
          {knownCount} / {cards.length} known
        </span>
      </div>
      {cards.map((card, index) => {
        const isFlipped = Boolean(flipped[index]);
        const isKnown = Boolean(known[index]);
        return (
          <div
            key={card.term}
            role="button"
            tabIndex={0}
            onClick={() => toggleFlip(index)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                toggleFlip(index);
              }
            }}
            className={cn(
              'cursor-pointer rounded-2xl border p-3.5 transition',
              isKnown
                ? 'border-emerald-500/40 bg-emerald-500/[0.06]'
                : isFlipped
                  ? 'border-accent/45 bg-accent/[0.07]'
                  : 'border-line bg-surface hover:border-accent/40',
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-[12.5px] font-semibold text-ink">{card.term}</p>
              <span className="chip shrink-0 bg-surface-2 text-[10px] text-muted">
                {isFlipped ? 'Definition' : 'Tap to flip'}
              </span>
            </div>
            {isFlipped ? (
              <p className="mt-2 text-[12.5px] leading-relaxed text-ink-2">{card.def}</p>
            ) : (
              <p className="mt-2 text-[12px] italic text-muted">What does this mean? Try to recall it before flipping.</p>
            )}
            <div className="mt-3 flex items-center justify-between">
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  setKnown((prev) => ({ ...prev, [index]: !prev[index] }));
                }}
                className={cn(
                  'inline-flex h-7 items-center gap-1 rounded-lg px-2 text-[11.5px] font-semibold transition',
                  isKnown
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                    : 'bg-surface-2 text-muted hover:text-ink',
                )}
              >
                <Check size={13} /> {isKnown ? 'Known' : 'Mark as known'}
              </button>
              <span className="text-[10.5px] text-muted">
                Card {index + 1} of {cards.length}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function QuizBlock({ questions }: { questions: QuizQuestion[] }) {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const answered = Object.keys(answers).length;
  const correct = questions.filter((question) => answers[question.id] === question.answer).length;

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between text-[11.5px] text-muted">
        <span>Practice quiz</span>
        <span className="font-medium text-ink-2">
          {answered > 0 ? `${correct} / ${answered} correct` : `${questions.length} questions`}
        </span>
      </div>
      {questions.map((question, questionIndex) => {
        const picked = answers[question.id];
        const revealed = picked !== undefined;
        return (
          <div key={question.id} className="rounded-2xl border border-line bg-surface p-3.5">
            <p className="text-[12.5px] font-semibold leading-snug text-ink">
              <span className="mr-1.5 text-accent">Q{questionIndex + 1}.</span>
              {question.question}
            </p>
            <div className="mt-2.5 space-y-1.5">
              {question.options.map((option, optionIndex) => {
                const isCorrect = optionIndex === question.answer;
                const isPicked = picked === optionIndex;
                return (
                  <button
                    key={optionIndex}
                    type="button"
                    disabled={revealed}
                    onClick={() => setAnswers((prev) => ({ ...prev, [question.id]: optionIndex }))}
                    className={cn(
                      'flex w-full items-start gap-2 rounded-xl border px-2.5 py-2 text-left text-[12px] leading-relaxed transition',
                      !revealed && 'border-line bg-surface-2/50 text-ink-2 hover:border-accent/50 hover:bg-accent/5',
                      revealed && isCorrect && 'border-emerald-500/50 bg-emerald-500/10 text-ink',
                      revealed && isPicked && !isCorrect && 'border-rose-500/50 bg-rose-500/10 text-ink',
                      revealed && !isCorrect && !isPicked && 'border-line bg-surface-2/30 text-muted opacity-70',
                    )}
                  >
                    <span
                      className={cn(
                        'mt-[1px] grid h-4 w-4 shrink-0 place-items-center rounded-full border text-[9px] font-bold',
                        revealed && isCorrect
                          ? 'border-emerald-500 bg-emerald-500 text-white'
                          : revealed && isPicked
                            ? 'border-rose-500 bg-rose-500 text-white'
                            : 'border-line-strong text-muted',
                      )}
                    >
                      {String.fromCharCode(65 + optionIndex)}
                    </span>
                    <span>{option}</span>
                  </button>
                );
              })}
            </div>
            {revealed && (
              <p className="mt-2.5 rounded-xl bg-surface-2 px-3 py-2 text-[11.5px] leading-relaxed text-ink-2">
                <RichText text={question.explanation} />
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}

function PlanBlock({ items }: { items: PlanItem[] }) {
  const [done, setDone] = useState<Record<number, boolean>>({});
  const total = items.reduce((sum, item) => sum + item.minutes, 0);

  return (
    <div className="rounded-2xl border border-line bg-surface p-3.5">
      <div className="flex items-center justify-between text-[11.5px] text-muted">
        <span>Revision plan</span>
        <span className="font-medium text-ink-2">{total} min total</span>
      </div>
      <div className="mt-2.5 space-y-2">
        {items.map((item, index) => {
          const isDone = Boolean(done[index]);
          return (
            <button
              key={index}
              type="button"
              onClick={() => setDone((prev) => ({ ...prev, [index]: !prev[index] }))}
              className="flex w-full items-start gap-2.5 rounded-xl border border-line bg-surface-2/50 p-2.5 text-left transition hover:border-accent/40"
            >
              <span
                className={cn(
                  'mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-md border transition',
                  isDone ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-line-strong bg-surface',
                )}
              >
                {isDone && <Check size={11} />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-x-2">
                  <span className="text-[10.5px] font-semibold uppercase tracking-wider text-accent">{item.slot}</span>
                  <span className="text-[10.5px] text-muted">{item.minutes} min</span>
                </span>
                <span className={cn('mt-1 block text-[12px] leading-relaxed', isDone ? 'text-muted line-through' : 'text-ink-2')}>
                  {item.task}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ReplyBlocks({ reply, onFollowUp }: { reply: AiReply; onFollowUp: (text: string) => void }) {
  return (
    <div className="space-y-3">
      {reply.bullets && reply.bullets.length > 0 && (
        <ul className="space-y-2 rounded-2xl border border-line bg-surface p-3.5">
          {reply.bullets.map((bullet, index) => (
            <li key={index} className="flex gap-2.5 text-[12.5px] leading-relaxed text-ink-2">
              <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
              <span>
                <RichText text={bullet} />
              </span>
            </li>
          ))}
        </ul>
      )}
      {reply.flashcards && <FlashcardDeck cards={reply.flashcards} />}
      {reply.quiz && <QuizBlock questions={reply.quiz} />}
      {reply.plan && <PlanBlock items={reply.plan} />}
      {reply.followUps.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {reply.followUps.map((followUp) => (
            <button
              key={followUp}
              type="button"
              onClick={() => onFollowUp(followUp)}
              className="rounded-full border border-line bg-surface px-2.5 py-1.5 text-[11.5px] font-medium text-ink-2 transition hover:border-accent/50 hover:bg-accent/5 hover:text-accent"
            >
              {followUp}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function TypingBubble() {
  return (
    <div className="flex gap-2.5">
      <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[linear-gradient(135deg,#6366f1,#38bdf8)] text-white shadow">
        <Sparkles size={14} />
      </span>
      <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-md border border-line bg-surface-2/70 px-4 py-3.5">
        {[0, 1, 2].map((dot) => (
          <span
            key={dot}
            className="dot-bounce h-1.5 w-1.5 rounded-full bg-accent"
            style={{ animationDelay: `${dot * 0.15}s` }}
          />
        ))}
        <span className="ml-1 text-[11.5px] text-muted">Thinking…</span>
      </div>
    </div>
  );
}

export function AIHelper() {
  const { aiOpen, closeAI, aiContext, setAiContext, aiSeed, files, subjects, bookmarks } = useStudyHub();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const handledSeed = useRef(0);

  const contextFile = aiContext.fileId ? files.find((file) => file.id === aiContext.fileId) : undefined;
  const contextSubject = aiContext.subjectId ? subjects.find((subject) => subject.id === aiContext.subjectId) : undefined;

  const contextValue = aiContext.fileId
    ? `file:${aiContext.fileId}`
    : aiContext.subjectId
      ? `subject:${aiContext.subjectId}`
      : 'library';

  const send = useCallback(
    (raw: string) => {
      const text = raw.trim();
      if (!text || thinking) return;
      setMessages((prev) => [...prev, { id: uid(), role: 'user', text, done: true }]);
      setInput('');
      if (textareaRef.current) textareaRef.current.style.height = 'auto';
      setThinking(true);
      window.setTimeout(() => {
        const reply = buildReply({ prompt: text, context: aiContext, files, subjects, bookmarks });
        setThinking(false);
        setMessages((prev) => [...prev, { id: uid(), role: 'assistant', text: reply.text, reply, done: false }]);
      }, 760);
    },
    [aiContext, bookmarks, files, subjects, thinking],
  );

  // Send a seeded prompt when opened from a card, subject or promo chip
  useEffect(() => {
    if (!aiOpen || !aiSeed) return;
    if (handledSeed.current === aiSeed.nonce) return;
    handledSeed.current = aiSeed.nonce;
    send(aiSeed.prompt);
  }, [aiOpen, aiSeed, send]);

  // Focus composer when the panel opens
  useEffect(() => {
    if (!aiOpen) return;
    const timer = window.setTimeout(() => textareaRef.current?.focus(), 260);
    return () => window.clearTimeout(timer);
  }, [aiOpen]);

  // Keep the latest message in view
  useEffect(() => {
    const element = scrollRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [messages, thinking, aiOpen]);

  useEffect(() => {
    if (!aiOpen) return;
    const handler = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') closeAI();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [aiOpen, closeAI]);

  const markDone = useCallback((id: string) => {
    setMessages((prev) => prev.map((message) => (message.id === id ? { ...message, done: true } : message)));
  }, []);

  const resetChat = () => {
    setMessages([]);
    setThinking(false);
    setInput('');
  };

  const handleContextChange = (value: string) => {
    if (value === 'library') setAiContext({});
    else if (value.startsWith('file:')) setAiContext({ fileId: value.slice(5) });
    else if (value.startsWith('subject:')) setAiContext({ subjectId: value.slice(8) });
  };

  const onComposerKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      send(input);
    }
  };

  const suggestions = contextFile
    ? ['Summarize this file', 'Make flashcards', 'Quiz me on this', 'Build a 3-day revision plan']
    : contextSubject
      ? ['Summarize this subject', 'Quiz me on this subject', 'Make flashcards', 'Build a 3-day revision plan']
      : ['What should I study today?', 'Summarize my bookmarks', 'Quiz me on my bookmarks', 'Explain my bookmarks simply'];

  const placeholder = contextFile
    ? 'Ask about this file…'
    : contextSubject
      ? `Ask about ${contextSubject.code}…`
      : 'Ask anything about your study library…';

  return (
    <AnimatePresence>
      {aiOpen && (
        <div className="fixed inset-0 z-[70]">
          <motion.div
            className="absolute inset-0 bg-slate-950/45 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeAI}
          />
          <motion.aside
            initial={{ x: 480, opacity: 0.6 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 480, opacity: 0.6 }}
            transition={{ type: 'spring', stiffness: 340, damping: 34 }}
            className="absolute inset-y-0 right-0 flex w-full max-w-[460px] flex-col border-l border-line bg-surface shadow-[-30px_0_60px_-30px_rgba(2,6,23,0.6)]"
            aria-label="AI Study Helper"
          >
            {/* Header */}
            <div className="shrink-0 border-b border-line px-4 pb-3 pt-4">
              <div className="flex items-center gap-2.5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[linear-gradient(135deg,#6366f1,#38bdf8)] text-white shadow-lg shadow-indigo-500/25">
                  <Sparkles size={17} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-[15px] font-bold leading-none tracking-tight text-ink">Study Helper</p>
                  <p className="mt-1 truncate text-[11px] text-muted">
                    Grounded in your library · {files.length} files indexed
                  </p>
                </div>
                <button type="button" onClick={resetChat} className="icon-btn" title="New chat" aria-label="Start a new chat">
                  <RotateCcw size={16} />
                </button>
                <button type="button" onClick={closeAI} className="icon-btn" title="Close" aria-label="Close Study Helper">
                  <X size={18} />
                </button>
              </div>
              <div className="relative mt-3">
                <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-accent">
                  <Layers size={13} />
                </span>
                <select
                  value={contextValue}
                  onChange={(event) => handleContextChange(event.target.value)}
                  aria-label="Choose what the Study Helper should focus on"
                  className="h-9 w-full appearance-none truncate rounded-xl border border-line bg-surface-2 pl-8 pr-8 text-[12px] font-medium text-ink-2 outline-none transition focus:border-accent/60"
                >
                  <option value="library">Whole library · no file pinned</option>
                  <optgroup label="Subjects">
                    {subjects.map((subject) => (
                      <option key={subject.id} value={`subject:${subject.id}`}>
                        {subject.code} · {subject.name}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Files">
                    {files.map((file) => (
                      <option key={file.id} value={`file:${file.id}`}>
                        {file.title}
                      </option>
                    ))}
                  </optgroup>
                </select>
                <ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted" />
              </div>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 py-4">
              {messages.length === 0 && !thinking ? (
                <div className="flex flex-1 flex-col items-center justify-center py-6 text-center">
                  <div className="relative w-full max-w-[280px] overflow-hidden rounded-2xl border border-line shadow-lg">
                    <img
                      src="/images/study-notes.jpg"
                      alt="Study notes, flashcards and a laptop on a desk"
                      className="h-36 w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0b1426]/85 via-transparent to-transparent" />
                    <span className="chip absolute bottom-2.5 left-3 bg-white/15 text-white backdrop-blur">
                      <Sparkles size={11} /> Study Helper
                    </span>
                  </div>
                  <h3 className="mt-4 font-display text-[19px] font-bold tracking-tight text-ink">What are we studying?</h3>
                  <p className="mt-1.5 max-w-xs text-[12.5px] leading-relaxed text-muted">
                    Ask about a file, a subject, or your whole library.
                  </p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    {suggestions.map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        onClick={() => send(suggestion)}
                        className="rounded-full border border-line bg-surface px-3 py-1.5 text-[12px] font-medium text-ink-2 transition hover:border-accent/50 hover:bg-accent/5 hover:text-accent"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((message) =>
                  message.role === 'user' ? (
                    <div key={message.id} className="flex justify-end">
                      <div className="max-w-[85%] rounded-2xl rounded-br-md bg-[linear-gradient(135deg,#6366f1,#4f46e5)] px-3.5 py-2.5 text-[13px] leading-relaxed text-white shadow-md shadow-indigo-500/20">
                        {message.text}
                      </div>
                    </div>
                  ) : (
                    <div key={message.id} className="flex gap-2.5">
                      <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[linear-gradient(135deg,#6366f1,#38bdf8)] text-white shadow">
                        <Sparkles size={14} />
                      </span>
                      <div className="min-w-0 flex-1 space-y-3">
                        <div className="rounded-2xl rounded-tl-md border border-line bg-surface-2/70 px-3.5 py-3">
                          {message.done ? (
                            <p className="text-[13px] leading-relaxed text-ink-2">
                              <RichText text={message.text} />
                            </p>
                          ) : (
                            <StreamingText text={message.text} onDone={() => markDone(message.id)} />
                          )}
                        </div>
                        {message.done && message.reply && <ReplyBlocks reply={message.reply} onFollowUp={send} />}
                      </div>
                    </div>
                  ),
                )
              )}
              {thinking && <TypingBubble />}
            </div>

            {/* Composer */}
            <div className="shrink-0 border-t border-line bg-surface p-3">
              <div className="flex items-end gap-2 rounded-2xl border border-line bg-surface-2/70 p-2 transition focus-within:border-accent/60 focus-within:bg-surface">
                <textarea
                  ref={textareaRef}
                  value={input}
                  onChange={(event) => {
                    setInput(event.target.value);
                    event.currentTarget.style.height = 'auto';
                    event.currentTarget.style.height = `${Math.min(event.currentTarget.scrollHeight, 112)}px`;
                  }}
                  onKeyDown={onComposerKeyDown}
                  rows={1}
                  placeholder={placeholder}
                  aria-label="Message the Study Helper"
                  className="max-h-28 min-h-[36px] flex-1 resize-none bg-transparent px-1.5 py-1.5 text-[13px] leading-relaxed text-ink outline-none placeholder:text-muted"
                />
                <button
                  type="button"
                  onClick={() => send(input)}
                  disabled={!input.trim() || thinking}
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[linear-gradient(135deg,#6366f1,#38bdf8)] text-white shadow-lg shadow-indigo-500/25 transition hover:brightness-110 active:scale-95 disabled:opacity-40 disabled:shadow-none"
                  aria-label="Send message"
                >
                  <ArrowUp size={17} />
                </button>
              </div>
              <p className="mt-2 px-1 text-[10.5px] leading-relaxed text-muted">
                Enter to send · Shift + Enter for a new line · Answers come from your library files
              </p>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
