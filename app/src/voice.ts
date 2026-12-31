import { requireOptionalNativeModule } from 'expo';
import * as Speech from 'expo-speech';
import { ExpoSpeechRecognitionModule as Rec, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { File } from 'expo-file-system';
import { useEffect, useRef, useState } from 'react';
import type { Ear, Heard } from './ears';

const FAVOURITE = 'de-de-x-deb-local';
let voice: Promise<string | undefined> | undefined;
const SECOND = 'de-de-x-nfh-local';
let other: Promise<string | undefined> | undefined;
const secondVoice = () => (other ??= Speech.getAvailableVoicesAsync().then((all) => all.find((v) => v.identifier === SECOND)?.identifier, () => undefined));
const pickVoice = () => (voice ??= Speech.getAvailableVoicesAsync().then((all) => all.find((v) => v.identifier === FAVOURITE)?.identifier, () => undefined));

let rate = 0.95;
/** How fast everything is read aloud. Follows how well the person understands by ear. */
export const paceAs = (r: number) => { rate = r; };

/** The screen stays on while something long is read aloud: with the screen off, Android may stop the app between two sentences. */
const awake = requireOptionalNativeModule<{ activate(tag: string): Promise<void>; deactivate(tag: string): Promise<void> }>('ExpoKeepAwake');

export type MicProblem = 'noMic' | 'heardNothing' | 'noGerman';
/** Speech is recognised on the phone only, so the phone needs German for it. */
const lacksGerman = (error: string) => error === 'language-not-supported' || error === 'service-not-allowed';
export const getGerman = () => Rec.androidTriggerOfflineModelDownload({ locale: 'de-DE' });

// The phone has one pair of ears. A recording is heard again in other languages only while nobody is speaking.
type Job = { uris: string[]; ears: Ear[]; at: number; tries: number; got: Heard[]; done: (h: Heard[]) => void };
const jobs: Job[] = [];
let mic = false;
let busy = false;
let leave: (() => void) | null = null;
const micOn = () => { mic = true; leave?.(); };
// A moment later, so that the last events of the microphone are over.
const micOff = () => { mic = false; setTimeout(work, 300); };
const missing = new Set<string>();
/** Languages the phone turned out to have no speech package for. */
export const missingEars = () => [...missing];
export async function getEars() { for (const locale of [...missing]) { await Rec.androidTriggerOfflineModelDownload({ locale }); missing.delete(locale); } }

const drop = (uris: string[] = []) => { for (const uri of uris) try { new File(uri).delete(); } catch {} };
/** One recording in one language. Null when somebody began to speak, or the phone broke off. */
function hearOnce(uri: string, locale: string): Promise<string | null> {
  return new Promise((resolve) => {
    const parts: string[] = [];
    let gone = false;
    const end = (x: string | null) => { if (gone) return; gone = true; leave = null; clearTimeout(timer); subs.forEach((s) => s.remove()); resolve(x); };
    const subs = [
      Rec.addListener('result', (e) => { const x = e.results[0]?.transcript?.trim(); if (x && e.isFinal) parts.push(x); }),
      Rec.addListener('error', (e) => { if (lacksGerman(e.error)) { missing.add(locale); end(''); } else if (e.error === 'aborted') end(null); }),
      Rec.addListener('end', () => end(parts.join(' '))),
    ];
    const timer = setTimeout(() => { end(parts.join(' ')); Rec.abort(); }, 20000);
    // The microphone replaces this session by itself. Stopping it here would send an end that the microphone takes for its own.
    leave = () => end(null);
    try { Rec.start({ lang: locale, interimResults: false, requiresOnDeviceRecognition: true, audioSource: { uri } }); } catch { end(''); }
  });
}
async function work() {
  if (busy || mic) return;
  busy = true;
  try {
    while (jobs.length && !mic) {
      const job = jobs[0];
      const ear = job.ears[Math.floor(job.at / job.uris.length)];
      if (!ear || job.tries > 3) {
        jobs.shift();
        // One line for each language, also when the talk had pauses.
        job.done(job.ears.map((x) => ({ lang: x.name, text: job.got.filter((h) => h.lang === x.name).map((h) => h.text).join(' ') })).filter((h) => h.text));
        drop(job.uris);
        continue;
      }
      const text = missing.has(ear.locale) ? '' : await hearOnce(job.uris[job.at % job.uris.length], ear.locale);
      if (text === null) { job.tries += mic ? 0 : 1; if (!mic) await new Promise((r) => setTimeout(r, 300)); continue; }
      if (text) job.got.push({ lang: ear.name, text });
      job.at++;
    }
  } finally { busy = false; }
}
/** Hears a recording again in other languages, in the background, and deletes it afterwards. Without a language it is only deleted. */
export const hearAgain = (uris: string[] | undefined, ears: Ear[]) => new Promise<Heard[]>((done) => {
  if (!uris?.length || !ears.length) { drop(uris); return done([]); }
  jobs.push({ uris, ears, at: 0, tries: 0, got: [], done });
  setTimeout(work, 300);
});

let run = 0;
export function hush() { run++; Speech.stop(); }
export async function say(text: string, failed?: () => void) {
  const mine = ++run;
  Speech.stop();
  const id = await pickVoice();
  if (mine === run) Speech.speak(text, { language: 'de', voice: id, rate, onError: failed });
}

/** One spoken word or phrase, recognised on the phone. Gives up to 3 guesses. */
export function useSpokenWord(onGuesses: (g: string[]) => void, onProblem: (p: MicProblem) => void) {
  const [on, setOn] = useState(false);
  const guesses = useRef<string[] | null>(null);
  const why = useRef<MicProblem>('heardNothing');
  useSpeechRecognitionEvent('error', (e) => { if (lacksGerman(e.error)) why.current = 'noGerman'; });
  useEffect(() => () => { guesses.current = null; micOff(); Rec.abort(); }, []);
  useSpeechRecognitionEvent('result', (e) => {
    if (guesses.current) guesses.current = [...new Set(e.results.map((r) => r.transcript.trim()).filter(Boolean))].slice(0, 3);
  });
  useSpeechRecognitionEvent('end', () => {
    const g = guesses.current;
    guesses.current = null;
    setOn(false);
    if (g) micOff();
    if (g) (g.length ? onGuesses(g) : onProblem(why.current));
  });
  async function start() {
    hush();
    const ok = await Rec.requestPermissionsAsync().catch(() => null);
    if (!ok?.granted) return onProblem('noMic');
    micOn();
    guesses.current = [];
    why.current = 'heardNothing';
    setOn(true);
    try {
      Rec.start({ lang: 'de-DE', interimResults: false, maxAlternatives: 3, requiresOnDeviceRecognition: true });
    } catch {
      guesses.current = null;
      micOff();
      setOn(false);
      onProblem('heardNothing');
    }
  }
  return { on, start, stop: () => Rec.stop() };
}

/** Reads sentences one after the other. The second voice is for the second person in an interview. */
export function useReader(lines: { text: string; second?: boolean }[], start?: { line: number; heard: boolean }) {
  const [at, setAt] = useState<number | null>(null);
  const [heard, setHeard] = useState(start?.heard ?? false);
  const [failed, setFailed] = useState(false);
  const place = useRef(start?.line ?? 0);
  const on = at !== null;
  useEffect(() => {
    if (!on) return;
    awake?.activate('dran').catch(() => {});
    return () => { awake?.deactivate('dran').catch(() => {}); };
  }, [on]);
  useEffect(() => hush, []);
  async function play(from = place.current) {
    const mine = ++run;
    Speech.stop();
    setFailed(false);
    const [one, two] = [await pickVoice(), await secondVoice()];
    const next = (i: number) => {
      if (mine !== run) return;
      if (i >= lines.length) { place.current = 0; setAt(null); setHeard(true); return; }
      place.current = i;
      setAt(i);
      Speech.speak(lines[i].text, {
        language: 'de', voice: lines[i].second ? two : one, rate, pitch: lines[i].second && !two ? 0.8 : 1,
        onDone: () => next(i + 1), onError: () => { if (mine === run) { setAt(null); setFailed(true); } },
      });
    };
    next(from);
  }
  /** A few sentences back, for a thought that was missed. */
  const back = () => { play(Math.max(0, place.current - 3)); };
  return { at, heard, failed, play, back, where: () => ({ line: place.current, heard }), pause: () => { hush(); setAt(null); } };
}

export type Spoken = { text: string; secs: number; uri?: string; /** Every part of the recording, when it is to be heard again. */ uris?: string[] };
/** Free speech of any length, recognised on the phone. Goes on after pauses until stop() or the time is up. `again`: record all of it. */
export function useSpeech(onDone: (s: Spoken) => void, onProblem: (p: MicProblem) => void, again = false) {
  const [on, setOn] = useState(false);
  const [secs, setSecs] = useState(0);
  const [live, setLive] = useState('');
  const take = useRef<{ finals: string[]; last: string; began: number; wanted: boolean; quick: number; uris: string[] } | null>(null);
  const clock = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const why = useRef<MicProblem>('heardNothing');
  useSpeechRecognitionEvent('error', (e) => { if (lacksGerman(e.error)) { why.current = 'noGerman'; if (take.current) take.current.wanted = false; } });
  const textOf = (t: { finals: string[]; last: string }) => [...t.finals, t.last].join(' ').trim();
  useEffect(() => () => { take.current = null; clearInterval(clock.current); micOff(); Rec.abort(); }, []);
  const listen = (keep: boolean) => Rec.start({ lang: 'de-DE', interimResults: true, continuous: true, requiresOnDeviceRecognition: true, ...(keep ? { recordingOptions: { persist: Rec.supportsRecording() } } : {}) });
  const finish = () => {
    const t = take.current;
    take.current = null;
    clearInterval(clock.current);
    setOn(false);
    if (!t) return;
    micOff();
    const text = textOf(t);
    if (text) onDone({ text, secs: Math.max(1, Math.round((Date.now() - t.began) / 1000)), uri: t.uris[0], uris: again ? t.uris : undefined });
    else onProblem(why.current);
  };
  useSpeechRecognitionEvent('result', (e) => {
    const t = take.current;
    const text = e.results[0]?.transcript?.trim();
    if (!t || !text) return;
    if (e.isFinal) { t.finals.push(text); t.last = ''; } else t.last = text;
    setLive(textOf(t));
  });
  useSpeechRecognitionEvent('audioend', (e) => { if (take.current && e.uri) take.current.uris.push(e.uri); });
  useSpeechRecognitionEvent('end', () => {
    const t = take.current;
    if (!t) return;
    if (t.last) { t.finals.push(t.last); t.last = ''; }
    // A long pause ends the recognition, not the talk. In a test only the part before it is in the recording.
    if (!t.wanted || ++t.quick > 20) return finish();
    setTimeout(() => {
      if (take.current !== t) return;
      if (!t.wanted) return finish();
      try { listen(again); } catch { finish(); }
    }, 150);
  });
  async function start(limit = 0, keep = false) {
    hush();
    const ok = await Rec.requestPermissionsAsync().catch(() => null);
    if (!ok?.granted) return onProblem('noMic');
    micOn();
    take.current = { finals: [], last: '', began: Date.now(), wanted: true, quick: 0, uris: [] };
    why.current = 'heardNothing';
    setLive('');
    setSecs(0);
    setOn(true);
    clearInterval(clock.current);
    clock.current = setInterval(() => {
      if (!take.current) return;
      const s = Math.round((Date.now() - take.current.began) / 1000);
      setSecs(s);
      if (limit && s >= limit) stop();
    }, 500);
    try { listen(keep || again); } catch { finish(); }
  }
  function stop() {
    const t = take.current;
    if (!t || !t.wanted) return;
    t.wanted = false;
    Rec.stop();
    // Some phones never report the end.
    setTimeout(() => { if (take.current === t) finish(); }, 2500);
  }
  return { on, secs, live, start, stop };
}
