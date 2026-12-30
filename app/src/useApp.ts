import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { makeBackup, type Backup } from './backup';
import { AppState as Phone } from 'react-native';
import { ask, buildBody, ClaudeError, cost, parse, say, speakIn, type Message, type Model, type Reply } from './claude';
import { readWords, wordsRequest, WORDS_SCHEMA, WORDS_SYSTEM } from './complete';
import { applyGrade, todayQueue, type Grade, type Info, type Step, type Word } from './memory';
import { pickFolder, removeBackup, writeBackup } from './files';
import { newWords, UNITS, usedIn, type Entry, type Pack, withPlace } from './plan';
import { addReview, dropItem, loadItems, loadKey, loadReviews, putItem, replaceAll } from './store';
import { BETTER_SCHEMA, BETTER_SYSTEM, LOOKUP_SCHEMA, LOOKUP_SYSTEM, PACK_SCHEMA, PACK_SYSTEM, packRequest, readBetter, readPack, readTopics, talkSystem, TOPICS_SCHEMA, TOPICS_SYSTEM, topicsRequest, type Meaning } from './teach';
import { addAnswer, closeDay, dayKey, NO_DAYS, weekOf, type Days } from './week';

export type Settings = { lang: 'de' | 'pt'; cap: number; month: string; spent: number; topics?: string[]; boring?: string[]; later?: string; reportSeen?: number; folder?: string; backups?: string[]; backupAt?: string; backupFailed?: boolean; laterBackup?: string; places?: Record<string, unknown>; talk?: { unit: string; log: Message[]; line: string; said: { text: string; secs: number }[] } };
const MODEL = 'claude-opus-5-6';
const FAST = 'claude-haiku-5-5';
const monthOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

function load() {
  const settings: Settings = { lang: 'de', cap: 5, month: monthOf(new Date()), spent: 0 };
  const words: Word[] = [];
  let days: Days = NO_DAYS;
  let pack: Pack | null = null;
  const log: Entry[] = [];
  for (const { key, json } of loadItems()) {
    if (key === 'settings') Object.assign(settings, JSON.parse(json));
    else if (key === 'days') days = JSON.parse(json);
    else if (key === 'pack') pack = JSON.parse(json);
    else if (key.startsWith('log:')) log.push(JSON.parse(json));
    else if (key.startsWith('word:')) words.push(JSON.parse(json));
  }
  log.sort((a, b) => a.at.localeCompare(b.at));
  return { settings, words, days, pack, log };
}

export function useApp() {
  const [first] = useState(load);
  const [words, showWords] = useState(first.words);
  const [settings, showSettings] = useState(first.settings);
  const [days, showDays] = useState(first.days);
  const [pack, showPack] = useState(first.pack);
  const [log, showLog] = useState(first.log);
  const [writing, setWriting] = useState(false);
  const [packProblem, setPackProblem] = useState('');
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [filling, setFilling] = useState(false);
  const [problem, setProblem] = useState('');
  speakIn(settings.lang);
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
    if (!apiKey) throw new ClaudeError(say('Falta a chave do Claude. Ela entra em Ajustes.', 'Der Claude-Schlüssel fehlt. Er gehört unter „Mehr“.'));
    if (spentNow() >= now.current.settings.cap) throw new ClaudeError(say(`Teto do mês atingido (US$ ${now.current.settings.cap}). Mude em Ajustes.`, `Monatslimit erreicht (US$ ${now.current.settings.cap}). Ändern kannst du es unter „Mehr“.`));
    return ask(apiKey, buildBody(model, r), (u) => putSettings({ month: monthOf(new Date()), spent: spentNow() + cost(model, u) }));
  }, [apiKey, putSettings]);
  const user = (content: string): Message[] => [{ role: 'user', content }];

  const putPack = (p: Pack | null) => {
    now.current.pack = p;
    if (p) putItem('pack', p); else dropItem('pack');
    showPack(p);
  };
  /** This week's topic, if there is one already. */
  const packNow = () => (now.current.pack?.week === weekOf(new Date()) ? now.current.pack : null);
  const taskNow = (): 'none' | 'open' | 'done' => {
    const p = packNow();
    if (p?.done.includes(dayKey(new Date()))) return 'done';
    if (!apiKey || (p && p.done.length >= UNITS.length) || (!p && spentNow() >= now.current.settings.cap)) return 'none';
    return 'open';
  };
  const putDays = (d: Days) => { now.current.days = d; putItem('days', d); showDays(d); };
  const leftToday = () => { const { reviews, fresh } = todayQueue(now.current.words, new Date()); return reviews.length + fresh.length; };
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
  const marks = () => { const { words: w, days: d, pack: p, log: l } = now.current; return [w, d, p, l] as const; };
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
      const reply = await call(MODEL, { system: WORDS_SYSTEM, messages: user(wordsRequest(waiting)), maxTokens: 16000, schema: WORDS_SCHEMA });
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
    log, addLog, pack: packNow(), task: taskNow(), writing, packProblem,
    add: (typed: string, place: string) => putWord({ id: `${Date.now()}`, typed: typed.trim(), place: place.trim(), addedAt: new Date().toISOString(), info: null, forgot: 0 }),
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
      const { reviews, fresh } = todayQueue(now.current.words, at);
      putDays(closeDay(addAnswer(now.current.days, at), at, reviews.length + fresh.length, free, taskNow()));
    },
    topics: async () => readTopics((await call(MODEL, { system: TOPICS_SYSTEM, messages: user(topicsRequest(now.current.settings.topics ?? [], now.current.settings.boring ?? [])), maxTokens: 4000, schema: TOPICS_SCHEMA })).text),
    /** Writes the week. Goes on in the background while the person does something else in the app. */
    makePack: async (topic: string) => {
      if (writing) return;
      setWriting(true);
      setPackProblem('');
      try {
        const own = [...now.current.words].filter((w) => w.info && !w.used).sort((a, b) => b.forgot - a.forgot || b.addedAt.localeCompare(a.addedAt)).slice(0, 12).map((w) => w.info!.word);
        const week = weekOf(new Date());
        const reply = await call(MODEL, { system: PACK_SYSTEM, messages: user(packRequest(topic, own, now.current.pack?.soFar ?? '')), maxTokens: 24000, schema: PACK_SCHEMA });
        putPack(readPack(reply.text, topic, week));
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
      if (!p) return;
      addLog(entry);
      const time = Date.now();
      newWords(now.current.words, p.texts[p.done.length].words).forEach((typed, i) => putWord({ id: `${time + i}`, typed, place: p.topic, addedAt: new Date(time + i).toISOString(), info: null, forgot: 0, fromApp: true }));
      putPack({ ...p, half: true });
    },
    finishUnit: () => {
      const p = packNow();
      if (!p || !p.half) return;
      const at = new Date();
      putPack({ ...p, half: false, done: [...p.done, dayKey(at)] });
      putDays(closeDay(now.current.days, at, leftToday(), false, 'done'));
    },
    bored: () => { const p = packNow(); if (p) putSettings({ boring: [...new Set([...(now.current.settings.boring ?? []), p.topic])].slice(-20) }); },
    lookup: async (word: string, sentence: string) => parse<Meaning>((await call(FAST, { system: LOOKUP_SYSTEM, messages: user(JSON.stringify({ word, sentence })), maxTokens: 2000, schema: LOOKUP_SCHEMA })).text),
    talk: async (task: 'talk' | 'debate', messages: Message[]) => {
      const p = packNow();
      return call(FAST, { system: talkSystem(task, p?.topic ?? '', p ? p.texts.slice(0, p.done.length + 1) : []), messages, maxTokens: 3000 });
    },
    better: async (request: string, source: string) => readBetter((await call(MODEL, { system: BETTER_SYSTEM, messages: user(request), maxTokens: 6000, schema: BETTER_SCHEMA })).text, source),
    /** Adds what came back from Claude to an entry that was saved before asking. */
    addBetter: (at: string, better: Entry['better']) => {
      now.current.log = now.current.log.map((e) => (e.at === at ? { ...e, better } : e));
      putItem(`log:${at}`, now.current.log.find((e) => e.at === at));
      showLog(now.current.log);
    },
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
      // The folder belongs to this phone, not to the backup.
      const { folder, backups, backupAt, backupFailed } = now.current.settings;
      all.settings = { ...all.settings, folder, backups, backupAt, backupFailed };
      putItem('settings', all.settings);
      now.current = all;
      showWords(all.words); showSettings(all.settings); showDays(all.days); showPack(all.pack); showLog(all.log);
    },
  };
}
export type AppState = ReturnType<typeof useApp>;
