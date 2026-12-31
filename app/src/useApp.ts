import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { current, LONG_SCHEMA, LONG_SYSTEM, longRequest, OWN_SCHEMA, OWN_SYSTEM, ownRequest, ownText, readLong, readOwn, stepOf, type Kept } from './library';
import { makeBackup, type Backup } from './backup';
import { AppState as Phone } from 'react-native';
import { ask, buildBody, ClaudeError, cost, parse, say, speakIn, type Lang, type Message, type Model, type Reply } from './claude';
import { readWords, wordsRequest, WORDS_SCHEMA, wordsSystem } from './complete';
import { levels, paceAt, START, type Feel, type Fit } from './level';
import { applyGrade, todayQueue, type Grade, type Info, type Step, type Word } from './memory';
import { addFact, addJob, dropFact, dropTalk, editFact, freshJobs, known, meetSystem, motherOf, NOBODY, NOTES_SCHEMA, NOTES_SYSTEM, notesRequest, takeNotes, talked, transcript, wipe, type About, type Job, type Me } from './me';
import { pickFolder, removeBackup, writeBackup } from './files';
import { newWords, spokenEntry, placeOf, UNITS, unitsOn, usedIn, type Entry, type Pack, type Text, withPlace } from './plan';
import type { Remind } from './remind';
import { addReview, dropItem, loadItems, loadKey, loadReviews, putItem, replaceAll } from './store';
import { heardIn, lacking, otherEars, speechRequest, type Gap, type Said } from './ears';
import { BETTER_SCHEMA, betterSystem, freeSystem, LOOKUP_SCHEMA, lookupSystem, PACK_SCHEMA, PACK_SYSTEM, packRequest, readBetter, readMeaning, readPack, readRewrite, readTopics, recent, REWRITE_SCHEMA, REWRITE_SYSTEM, rewriteRequest, STEP_SCHEMA, STEP_SYSTEM, talkSystem, TOPICS_SCHEMA, TOPICS_SYSTEM, topicsRequest } from './teach';
import { paceAs } from './voice';
import { compareWith, focus } from './weak';
import { addAnswer, closeDay, closeWords, dayKey, firstMonday, NO_DAYS, startYear, wordsOver, type Days, type Pace } from './week';

export type Settings = { lang: Lang; cap: number; month: string; spent: number; topics?: string[]; boring?: string[]; later?: string; reportSeen?: number; folder?: string; backups?: string[]; backupAt?: string; backupFailed?: boolean; laterBackup?: string; laterMeet?: string; places?: Record<string, unknown>; talk?: OpenTalk; free?: OpenTalk;
  /** The Monday of week 1. Missing only until the welcome is over. */ start?: string; /** The card of the welcome that is open. */ welcome?: number;
  /** Parts in a week. Missing means 5. */ pace?: Pace; /** When to remind of the day's part. Missing: never. */ remind?: Remind };
/** The text Claude is working on outside the week, or the last one that failed. */
export type TextJob = { what: 'own' | 'long'; id: string; topic: string; minutes: number; state: 'busy' | 'failed' | 'ready'; problem: string };
/** A talk that was left halfway. The week's talk and the open one each keep their own. */
export type OpenTalk = { unit: string; log: Message[]; line: string; said: Said[] };
const MODEL = 'claude-opus-5-6';
const FAST = 'claude-haiku-5-5';
const monthOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

/** The language of the phone, or English when the app does not speak it. */
const phoneLang = (): Lang => { const x = Intl.DateTimeFormat().resolvedOptions().locale.slice(0, 2); return x === 'de' || x === 'pt' ? x : 'en'; };

function load() {
  const items = loadItems();
  const settings: Settings = { lang: items.length ? 'de' : phoneLang(), cap: 5, month: monthOf(new Date()), spent: 0 };
  const words: Word[] = [];
  let days: Days = NO_DAYS;
  let pack: Pack | null = null;
  let me: Me = NOBODY;
  const texts: Kept[] = [];
  const log: Entry[] = [];
  for (const { key, json } of items) {
    if (key === 'settings') Object.assign(settings, JSON.parse(json));
    else if (key === 'days') days = JSON.parse(json);
    else if (key === 'pack') pack = JSON.parse(json);
    else if (key === 'me') me = { ...NOBODY, ...JSON.parse(json) };
    else if (key.startsWith('text:')) texts.push(JSON.parse(json));
    else if (key.startsWith('log:')) log.push(JSON.parse(json));
    else if (key.startsWith('word:')) words.push(JSON.parse(json));
  }
  log.sort((a, b) => a.at.localeCompare(b.at));
  // Also for whoever used the app before it had a welcome.
  if (settings.start || (settings.welcome === undefined && items.length)) settings.start = firstMonday([...log.slice(0, 1).map((e) => e.at), ...days.done], settings.start, new Date());
  return { settings, words, days, pack, log, me, texts };
}

export function useApp() {
  const [first] = useState(load);
  const [words, showWords] = useState(first.words);
  const [settings, showSettings] = useState(first.settings);
  const [days, showDays] = useState(first.days);
  const [pack, showPack] = useState(first.pack);
  const [log, showLog] = useState(first.log);
  const [texts, showTexts] = useState(first.texts);
  const [job, setJob] = useState<TextJob | null>(null);
  const [me, showMe] = useState(first.me);
  const [writing, setWriting] = useState(false);
  const [packProblem, setPackProblem] = useState('');
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [filling, setFilling] = useState(false);
  const [problem, setProblem] = useState('');
  speakIn(settings.lang);
  startYear(settings.start);
  const level = useMemo(() => levels(log), [log]);
  paceAs(paceAt(level.listen));
  const now = useRef(first);
  const busy = useRef(false);

  useEffect(() => { loadKey().then(setApiKey, () => {}); }, []);

  const putWord = useCallback((w: Word) => {
    const list = now.current.words;
    now.current.words = list.some((x) => x.id === w.id) ? list.map((x) => (x.id === w.id ? w : x)) : [...list, w];
    putItem(`word:${w.id}`, w);
    showWords(now.current.words);
  }, []);
  const putSettings = useCallback((patch: Partial<Settings>) => {
    now.current.settings = { ...now.current.settings, ...patch };
    putItem('settings', now.current.settings);
    showSettings(now.current.settings);
  }, []);

  const keepPlace = useCallback((id: string, data: unknown) => {
    const places = withPlace(now.current.settings.places ?? {}, id, data);
    if (places) putSettings({ places });
  }, [putSettings]);

  const spentNow = () => (now.current.settings.month === monthOf(new Date()) ? now.current.settings.spent : 0);

  /** Every request to Claude goes through here, so none passes the monthly limit and all are counted. */
  const call = useCallback(async (model: Model, r: Parameters<typeof buildBody>[1]): Promise<Reply> => {
    if (!apiKey) throw new ClaudeError(say('Falta a chave do Claude. Você a coloca na sua página: toque no rosto lá em cima.', 'Der Claude-Schlüssel fehlt. Du trägst ihn auf deiner Seite ein: Tippe oben auf das Gesicht.', 'The Claude key is missing. You enter it on your own page: tap the face at the top.'));
    if (spentNow() >= now.current.settings.cap) throw new ClaudeError(say(`Teto do mês atingido (US$ ${now.current.settings.cap}). Mude na sua página: toque no rosto lá em cima.`, `Monatslimit erreicht (US$ ${now.current.settings.cap}). Ändern kannst du es auf deiner Seite: Tippe oben auf das Gesicht.`, `Monthly limit reached (US$ ${now.current.settings.cap}). You can change it on your own page: tap the face at the top.`));
    return ask(apiKey, buildBody(model, r), (u) => putSettings({ month: monthOf(new Date()), spent: spentNow() + cost(model, u) }));
  }, [apiKey, putSettings]);
  const user = (content: string): Message[] => [{ role: 'user', content }];

  const putPack = (p: Pack | null) => {
    now.current.pack = p;
    if (p) putItem('pack', p); else dropItem('pack');
    showPack(p);
  };
  const packNow = () => now.current.pack;
  /** Is there a unit to do, or a topic to choose? Without Claude there is neither. */
  const taskNow = (): 'none' | 'open' => {
    const p = packNow();
    return apiKey && ((p && p.done.length < UNITS.length) || spentNow() < now.current.settings.cap) ? 'open' : 'none';
  };
  const close = (d: Days, at: Date, left: number, free: boolean) => putDays(closeDay(d, at, left, free, unitsOn(packNow(), dayKey(at)), taskNow() === 'none'));
  const putText = (k: Kept) => {
    const all = now.current.texts;
    now.current.texts = all.some((x) => x.id === k.id) ? all.map((x) => (x.id === k.id ? k : x)) : [...all, k];
    putItem(`text:${k.id}`, k);
    showTexts(now.current.texts);
  };
  const dropText = (id: string) => {
    now.current.texts = now.current.texts.filter((x) => x.id !== id);
    dropItem(`text:${id}`);
    showTexts(now.current.texts);
  };
  const textNow = (id: string) => now.current.texts.find((x) => x.id === id);
  /** Words from a text join the queue. */
  const queueWords = (found: string[], place: string) => {
    const time = Date.now();
    newWords(now.current.words, found).forEach((typed, i) => putWord({ id: `${time + i}`, typed, place, addedAt: new Date(time + i).toISOString(), info: null, forgot: 0, fromApp: true }));
  };
  const putMe = (m: Me) => { now.current.me = m; putItem('me', m); showMe(m); };
  const about = () => known(now.current.me, new Date());
  const mother = () => motherOf(now.current.me);
  const putDays = (d: Days) => { now.current.days = d; putItem('days', d); showDays(d); };
  const leftToday = () => { const { reviews, fresh } = todayQueue(now.current.words, new Date(), wordsOver(now.current.days, new Date())); return reviews.length + fresh.length; };
  const addLog = (e: Omit<Entry, 'at'>) => {
    const last = now.current.log.at(-1)?.at;
    // Two entries in the same moment must not overwrite each other.
    const at = new Date(Math.max(Date.now(), last ? +new Date(last) + 1 : 0)).toISOString();
    const entry = { ...e, at };
    now.current.log = [...now.current.log, entry];
    putItem(`log:${at}`, entry);
    showLog(now.current.log);
    if (e.text) for (const w of usedIn(now.current.words, e.text)) putWord({ ...w, used: at });
    return at;
  };

  const patchLog = (at: string, patch: Partial<Entry>) => {
    now.current.log = now.current.log.map((e) => (e.at === at ? { ...e, ...patch } : e));
    putItem(`log:${at}`, now.current.log.find((e) => e.at === at));
    showLog(now.current.log);
  };
  const rewrite = async (x: Text, step: number, whole = false, own = false) => readRewrite((await call(MODEL, { system: REWRITE_SYSTEM, messages: user(rewriteRequest(x, step, whole, own)), maxTokens: whole ? 24000 : 10000, schema: REWRITE_SCHEMA })).text, x, step);

  // Both run by themselves and stay silent when they fail: the exercises work without them.
  const inUnit = useRef(false);
  const tuning = useRef(false);
  /** The next text was written days ago. If the person's step has moved since, it moves too, as long as nobody has opened it. So does one from before the app wrote as people talk. */
  const tune = async () => {
    const p = packNow();
    const i = p ? p.done.length + (p.half ? 1 : 0) : 0;
    const x = p?.texts[i];
    if (!p || !x || !apiKey || tuning.current || inUnit.current || x.easier) return;
    const step = levels(now.current.log)[UNITS[i].mode];
    const opened = () => placeOf('text', x.title) in (now.current.settings.places ?? {});
    if (((x.step ?? START) === step && x.written !== undefined) || opened()) return;
    tuning.current = true;
    try {
      const y = await rewrite(x, step);
      const q = packNow();
      if (q?.texts[i] === x && !opened() && !(inUnit.current && !q.half && q.done.length === i)) putPack({ ...q, texts: q.texts.map((o) => (o === x ? y : o)) });
    } catch { /* The text stays as it is. */ } finally { tuning.current = false; }
  };
  const measuring_ = useRef<Promise<void> | null>(null);
  const [measuring, setMeasuring] = useState(false);
  /** Finds the step in the spoken and the written test. */
  const measure = () => (measuring_.current ??= (async () => {
    if (!apiKey) return;
    setMeasuring(true);
    try {
      for (const kind of ['speak', 'write'] as const) {
        const e = now.current.log.filter((x) => x.test && x.kind === kind && x.text).at(-1);
        if (!e || e.step) continue;
        const { step } = parse<{ step: number }>((await call(MODEL, { system: STEP_SYSTEM, messages: user(JSON.stringify({ [kind === 'speak' ? 'said' : 'wrote']: e.text })), maxTokens: 4000, schema: STEP_SCHEMA })).text);
        patchLog(e.at, { step });
      }
    } catch { /* Tried again the next time the app opens. */ } finally { setMeasuring(false); }
  })().finally(() => { measuring_.current = null; }));
  const studying = useRef<Promise<string> | null>(null);
  /** Reads what the person said for notes. Gives the problem, or nothing. What fails stays in line for the next start. */
  const study = () => (studying.current ??= (async () => {
    if (!apiKey) return '';
    try {
      const fresh = freshJobs(now.current.me, new Date());
      if (fresh.length < now.current.me.todo.length) putMe({ ...now.current.me, todo: fresh });
      for (let job = now.current.me.todo[0]; job && !now.current.me.off; job = now.current.me.todo[0]) {
        const reply = await call(MODEL, { system: NOTES_SYSTEM, messages: user(notesRequest(now.current.me, job)), maxTokens: 6000, schema: NOTES_SCHEMA });
        const m = now.current.me;
        // Emptied, switched off or replaced by a backup while Claude was reading: then nothing is noted.
        if (m.off || !m.todo.includes(job)) continue;
        putMe({ ...takeNotes(m, reply.text, new Date(), job.at), todo: m.todo.filter((j) => j !== job) });
      }
      return '';
    } catch (e) { return e instanceof Error ? e.message : String(e); }
  })().finally(() => { studying.current = null; }));
  const making = useRef(false);
  /** One text at a time. `work` gives the id of the finished text. False when Claude is still at another one. */
  const make = (about: Pick<TextJob, 'what' | 'id' | 'topic' | 'minutes'>, work: () => Promise<string>): boolean => {
    if (making.current) return false;
    making.current = true;
    setJob({ ...about, state: 'busy', problem: '' });
    work().then((id) => setJob({ ...about, id, state: 'ready', problem: '' }), (e) => setJob({ ...about, state: 'failed', problem: e instanceof Error ? e.message : String(e) })).finally(() => { making.current = false; });
    return true;
  };
  /** Title, questions and words for a pasted text. Without them it can still be read and heard. */
  const prepare = (id: string) => !!apiKey && make({ what: 'own', id, topic: '', minutes: 0 }, async () => {
      const k = textNow(id);
      if (!k) return id;
      const reply = await call(MODEL, { system: OWN_SYSTEM, messages: user(ownRequest(k.text, levels(now.current.log).read)), maxTokens: 6000, schema: OWN_SCHEMA });
      const text = readOwn(reply.text, k.text);
      // Claude may be wrong about the language, so the text stays.
      if (!text) throw new ClaudeError(say('Este texto não parece estar em alemão.', 'Das sieht nicht nach Deutsch aus.', 'This does not look like German.'));
      const still = textNow(id);
      if (still) putText({ ...still, text });
      return id;
    });
  /** What was wrong and what was right this time, next to the mistakes of before. */
  const check = async (request: string, source: string, skill: 'speak' | 'write') => {
    const before = compareWith(now.current.log);
    return readBetter((await call(MODEL, { system: betterSystem(levels(now.current.log)[skill], before, mother()), messages: user(request), maxTokens: 6000, schema: BETTER_SCHEMA })).text, source, before, heardIn(request));
  };
  const learn = (from: Job['from'], text: string) => {
    const m = now.current.me;
    if (m.off || !text.trim() || (!m.met && from !== 'first')) return Promise.resolve('');
    const at = new Date().toISOString();
    putMe({ ...addJob(m, { at, from, text }), ...(from === 'first' ? { met: at } : {}) });
    return study();
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { study(); }, [apiKey]);
  const tests = log.filter((e) => e.test).length;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { measure().then(tune); }, [apiKey, tests]);

  /** Writes a new backup file, then removes all but the last three. False when it failed. */
  const saveNow = () => {
    const { folder, backups = [] } = now.current.settings;
    if (!folder) return false;
    try {
      const at = new Date();
      const uri = writeBackup(folder, `dran-${dayKey(at)}-${String(at.getHours()).padStart(2, '0')}${String(at.getMinutes()).padStart(2, '0')}.json`, makeBackup(loadItems(), loadReviews(), at));
      const all = [...backups, uri];
      all.slice(0, -3).forEach(removeBackup);
      putSettings({ backups: all.slice(-3), backupAt: at.toISOString(), backupFailed: false });
      saved.current = marks();
      return true;
    } catch {
      putSettings({ backupFailed: true });
      return false;
    }
  };
  // Leaving the app saves everything new since the last file.
  const marks = () => { const { words: w, days: d, pack: p, log: l, me: m, texts: x } = now.current; return [w, d, p, l, m, x] as const; };
  const saved = useRef<ReturnType<typeof marks> | null>(null);
  const auto = useRef(saveNow);
  auto.current = saveNow;
  useEffect(() => {
    saved.current ??= marks();
    const sub = Phone.addEventListener('change', (state) => {
      if (state === 'background' && now.current.settings.folder && marks().some((x, i) => x !== saved.current![i])) auto.current();
    });
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fill = useCallback(async () => {
    const waiting = now.current.words.filter((w) => !w.info && !w.unclear).slice(0, 20);
    if (busy.current || !apiKey || !waiting.length) return;
    busy.current = true;
    setFilling(true);
    setProblem('');
    try {
      const reply = await call(MODEL, { system: wordsSystem(levels(now.current.log).read, mother(), about()), messages: user(wordsRequest(waiting)), maxTokens: 16000, schema: WORDS_SCHEMA });
      const answers = readWords(reply.text);
      for (const sent of waiting) {
        const w = now.current.words.find((x) => x.id === sent.id);
        // Deleted, corrected or filled in by hand while Claude was answering: leave it.
        if (!w || w.info || w.typed !== sent.typed) continue;
        const info = answers.get(w.id);
        // No usable answer counts as unclear, so the app never pays for the same word in a loop.
        putWord(info ? { ...w, info } : { ...w, unclear: true });
      }
    } catch (e) {
      setProblem(e instanceof Error ? e.message : String(e));
    } finally {
      busy.current = false;
      setFilling(false);
    }
  }, [apiKey, call, putWord]);

  // Wait a little after a capture, so several words go in one request.
  const pending = useMemo(() => words.filter((w) => !w.info && !w.unclear).map((w) => w.id + w.typed).join(), [words]);
  useEffect(() => {
    if (!pending || !apiKey) return;
    const t = setTimeout(fill, 8000);
    return () => clearTimeout(t);
    // A failed request is not repeated by itself: only a new word, or the button, tries again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending, apiKey]);

  return {
    words, days, settings, putSettings, keepPlace, apiKey, setApiKey, filling, problem, fill,
    waiting: words.filter((w) => !w.info && !w.unclear).length,
    spent: spentNow(),
    texts, dropText, job, prepare,
    /** The person has seen how it went. */
    clearJob: () => { if (!making.current) setJob(null); },
    /** Keeps a pasted text at once, so nothing is lost, and then asks Claude for questions. `waiting`: Claude is at it. */
    addOwn: (raw: string): { id: string; waiting: boolean; problem: string } => {
      try {
        const k: Kept = { id: `o${Date.now()}`, at: new Date().toISOString(), from: 'own', text: ownText(raw) };
        putText(k);
        return { id: k.id, waiting: prepare(k.id), problem: '' };
      } catch (e) { return { id: '', waiting: false, problem: e instanceof Error ? e.message : String(e) }; }
    },
    /** Writes something long to listen to. Goes on while the person does something else in the app. */
    makeLong: (topic: string, minutes: number) => make({ what: 'long', id: '', topic, minutes }, async () => {
      const step = levels(now.current.log).listen;
      const before = now.current.texts.filter((k) => k.from === 'long').slice(-8).map((k) => k.text.title);
      const reply = await call(MODEL, { system: LONG_SYSTEM, messages: user(longRequest(topic, minutes, step, about(), before)), maxTokens: 24000, schema: LONG_SCHEMA });
      const id = `l${Date.now()}`;
      putText({ id, at: new Date().toISOString(), from: 'long', text: readLong(reply.text, step) });
      return id;
    }),
    /** The whole text on the person's level. The real one stays behind it. */
    easierText: async (id: string): Promise<Text> => {
      const k = textNow(id)!;
      const easy = { ...await rewrite(k.text, Math.max(1, stepOf(k, levels(now.current.log).read) - 2), true, k.from === 'own'), easier: true };
      const still = textNow(id);
      if (still) putText({ ...still, easy });
      return easy;
    },
    finishText: (id: string, entry: Omit<Entry, 'at'>) => {
      const at = addLog(entry);
      const k = textNow(id);
      if (k) { queueWords(current(k).words, k.text.title); putText({ ...k, done: at }); }
      return at;
    },
    heardAgain: (id: string) => { const k = textNow(id); if (k) putText({ ...k, heard: new Date().toISOString() }); },
    me, study, learn,
    /** The first talk: the next question, after what was said so far. */
    meet: async (messages: Message[]) => (await call(FAST, { system: meetSystem(levels(now.current.log).speak, mother()), messages, maxTokens: 3000 })).text,
    setMother: (x: string) => putMe({ ...now.current.me, mother: x.trim() }),
    /** Switching off also forgets what is still waiting to be read. */
    remember: (yes: boolean) => putMe({ ...now.current.me, off: !yes, ...(yes ? {} : { todo: [] }) }),
    addNote: (x: About, text: string) => putMe(addFact(now.current.me, x, text, new Date())),
    editNote: (id: string, text: string) => putMe(editFact(now.current.me, id, text)),
    dropTalk: (at: string) => putMe(dropTalk(now.current.me, at)),
    dropNote: (id: string) => putMe(dropFact(now.current.me, id)),
    wipeNotes: () => putMe(wipe(now.current.me)),
    log, level, addLog, measuring, pack: packNow(), task: taskNow(), writing, packProblem,
    /** `from`: the sentence it stood in, when it comes from a text or a correction. */
    add: (typed: string, place: string, from?: string) => putWord({ id: `${Date.now()}`, typed: typed.trim(), place: place.trim(), ...(from ? { from } : {}), addedAt: new Date().toISOString(), info: null, forgot: 0 }),
    /** Words marked in a text, all at once. Words already on the cards are left out. */
    addMarked: (list: { text: string; from: string }[], place: string) => {
      const time = Date.now();
      const known = new Set(now.current.words.flatMap((w) => w.info?.sentences.map((x) => x.hit.toLowerCase()) ?? []));
      newWords(now.current.words, list.map((x) => x.text)).filter((x) => !known.has(x.toLowerCase())).forEach((typed, i) =>
        putWord({ id: `${time + i}`, typed, place, from: list.find((x) => x.text === typed)!.from, addedAt: new Date(time + i).toISOString(), info: null, forgot: 0 }));
    },
    edit: (w: Word, typed: string) => putWord({ ...w, typed: typed.trim(), from: typed.trim() === w.typed ? w.from : undefined, info: null, unclear: false }),
    setInfo: (w: Word, info: Info) => putWord({ ...w, info, unclear: false }),
    remove: (id: string) => {
      now.current.words = now.current.words.filter((w) => w.id !== id);
      dropItem(`word:${id}`);
      showWords(now.current.words);
    },
    grade: (s: Step, grade: Grade, free: boolean) => {
      const w = now.current.words.find((x) => x.id === s.id);
      if (!w) return;
      addReview({ word: s.id, side: s.side, kind: s.kind, grade, free, retry: !!s.retry, at: new Date().toISOString() });
      if (s.retry) return;
      const at = new Date();
      putWord(applyGrade(w, s.side, grade, at));
      const { reviews, fresh } = todayQueue(now.current.words, at, wordsOver(now.current.days, at));
      close(addAnswer(now.current.days, at), at, reviews.length + fresh.length, free);
    },
    topics: async () => readTopics((await call(MODEL, { system: TOPICS_SYSTEM, messages: user(topicsRequest(now.current.settings.topics ?? [], now.current.settings.boring ?? [], about())), maxTokens: 4000, schema: TOPICS_SCHEMA })).text),
    /** Writes the texts for a topic. Goes on in the background while the person does something else in the app. */
    makePack: async (topic: string) => {
      if (writing) return;
      setWriting(true);
      setPackProblem('');
      try {
        const own = [...now.current.words].filter((w) => w.info && !w.used).sort((a, b) => b.forgot - a.forgot || b.addedAt.localeCompare(a.addedAt)).slice(0, 12).map((w) => w.info!.word);
        await measure();
        const at = levels(now.current.log);
        const reply = await call(MODEL, { system: PACK_SYSTEM, messages: user(packRequest(topic, [...new Set([...own, ...lacking(now.current.log)])], now.current.pack?.soFar ?? '', at, focus(now.current.log), about())), maxTokens: 24000, schema: PACK_SCHEMA });
        const old = now.current.pack;
        const today = dayKey(new Date());
        putPack({ ...readPack(reply.text, topic, (old?.week ?? 0) + 1, at), early: Array<string>(unitsOn(old, today)).fill(today) });
        putSettings({ topics: [...(now.current.settings.topics ?? []), topic].slice(-20) });
      } catch (e) {
        setPackProblem(e instanceof Error ? e.message : String(e));
      } finally {
        setWriting(false);
      }
    },
    /** The text of today's unit is understood: its words join the queue. */
    halfDone: (entry: Omit<Entry, 'at'>) => {
      const p = packNow();
      if (!p) return '';
      const at = addLog(entry);
      const x = p.texts[p.done.length];
      queueWords(x.words, p.topic);
      // Kept beyond the week, to be heard again.
      putText({ id: `w${Date.now()}`, at, from: 'week', text: x, done: at });
      putPack({ ...p, half: true });
      return at;
    },
    finishUnit: () => {
      const p = packNow();
      if (!p || !p.half) return;
      const at = new Date();
      putPack({ ...p, half: false, done: [...p.done, dayKey(at)] });
      close(now.current.days, at, leftToday(), false);
    },
    /** While a text is open it is not exchanged. Afterwards the next one may be. */
    inUnit: (yes: boolean) => {
      inUnit.current = yes;
      if (!yes) { tune(); return; }
      const d = closeWords(now.current.days, leftToday(), new Date());
      if (d !== now.current.days) putDays(d);
    },
    leftToday,
    felt: (at: string, feel: Feel) => patchLog(at, { feel }),
    /** The same text, two steps easier, for somebody who is lost in it. */
    easier: (x: Text) => rewrite(x, Math.max(1, (x.step ?? START) - 2)),
    putEasier: (x: Text, y: Text) => { const p = packNow(); if (p) putPack({ ...p, texts: p.texts.map((o) => (o.title === x.title ? y : o)) }); },
    bored: () => { const p = packNow(); if (p) putSettings({ boring: [...new Set([...(now.current.settings.boring ?? []), p.topic])].slice(-20) }); },
    lookup: async (word: string, sentence: string) => readMeaning((await call(FAST, { system: lookupSystem(levels(now.current.log).read, mother()), messages: user(JSON.stringify({ word, sentence })), maxTokens: 2000, schema: LOOKUP_SCHEMA })).text),
    talk: async (task: 'talk' | 'debate' | 'free', messages: Message[]) => {
      if (task === 'free') return call(FAST, { system: freeSystem(levels(now.current.log).speak, String(messages[0]?.content).includes('<practise>') ? [] : focus(now.current.log), about(), talked(now.current.me), dayKey(new Date()), mother(), lacking(now.current.log)), messages: recent(messages), maxTokens: 3000 });
      const p = packNow();
      return call(FAST, { system: talkSystem(task, p?.topic ?? '', p ? p.texts.slice(0, p.done.length + 1) : [], levels(now.current.log).speak, focus(now.current.log), [...about(), ...talked(now.current.me, 3).map((x) => `Talked on ${x}`)], mother(), lacking(now.current.log)), messages, maxTokens: 3000 });
    },
    /** An open talk that was left halfway and is not continued still counts and is remembered. */
    closeFree: () => {
      const old = now.current.settings.free;
      if (!old) return;
      putSettings({ free: undefined });
      if (!old.said.length) return;
      const entry = spokenEntry(old.said);
      const at = addLog(entry);
      // Nobody waits for this one, but its mistakes count too.
      check(speechRequest(old.said), entry.text!, 'speak').then((r) => patchLog(at, { better: r.pairs, fit: r.fit, good: r.good, ...(r.gaps.length ? { gaps: r.gaps } : {}) }), () => {});
      learn('free', transcript(old.log));
    },
    /** The languages somebody falls back on when a German word is missing. */
    ears: otherEars(motherOf(me)),
    better: check,
    /** Adds what came back from Claude to an entry that was saved before asking. */
    addBetter: (at: string, better: Entry['better'], fit: Fit, good: string[], gaps: Gap[]) => patchLog(at, { better, fit, good, ...(gaps.length ? { gaps } : {}) }),
    /** The welcome is over. */
    begin: () => putSettings({ start: firstMonday([], now.current.settings.start, new Date()), welcome: undefined }),
    backup: () => makeBackup(loadItems(), loadReviews(), new Date()),
    saveNow, chooseFolder: async () => {
      const folder = await pickFolder();
      if (!folder) return false;
      // Files in the old folder stay where they are.
      putSettings({ folder, backups: [] });
      return saveNow();
    },
    restore: (b: Backup) => {
      replaceAll(b.items, b.reviews);
      const all = load();
      // The folder and the reminder belong to this phone, not to the backup.
      const { folder, backups, backupAt, backupFailed, remind } = now.current.settings;
      all.settings = { ...all.settings, folder, backups, backupAt, backupFailed, remind };
      putItem('settings', all.settings);
      now.current = all;
      showWords(all.words); showSettings(all.settings); showDays(all.days); showPack(all.pack); showLog(all.log); showMe(all.me); showTexts(all.texts);
    },
  };
}
export type AppState = ReturnType<typeof useApp>;
