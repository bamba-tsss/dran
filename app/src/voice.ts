import * as Speech from 'expo-speech';
import { ExpoSpeechRecognitionModule as Rec, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { useEffect, useRef, useState } from 'react';

const FAVOURITE = 'de-de-x-deb-local';
let voice: Promise<string | undefined> | undefined;
const SECOND = 'de-de-x-nfh-local';
let other: Promise<string | undefined> | undefined;
const secondVoice = () => (other ??= Speech.getAvailableVoicesAsync().then((all) => all.find((v) => v.identifier === SECOND)?.identifier, () => undefined));
const pickVoice = () => (voice ??= Speech.getAvailableVoicesAsync().then((all) => all.find((v) => v.identifier === FAVOURITE)?.identifier, () => undefined));

let rate = 0.95;
/** How fast everything is read aloud. Follows how well the person understands by ear. */
export const paceAs = (r: number) => { rate = r; };

let run = 0;
export function hush() { run++; Speech.stop(); }
export async function say(text: string, failed?: () => void) {
  const mine = ++run;
  Speech.stop();
  const id = await pickVoice();
  if (mine === run) Speech.speak(text, { language: 'de', voice: id, rate, onError: failed });
}

/** One spoken word or phrase, recognised on the phone. Gives up to 3 guesses. */
export function useSpokenWord(onGuesses: (g: string[]) => void, onProblem: (p: 'noMic' | 'heardNothing') => void) {
  const [on, setOn] = useState(false);
  const guesses = useRef<string[] | null>(null);
  useEffect(() => () => { guesses.current = null; Rec.abort(); }, []);
  useSpeechRecognitionEvent('result', (e) => {
    if (guesses.current) guesses.current = [...new Set(e.results.map((r) => r.transcript.trim()).filter(Boolean))].slice(0, 3);
  });
  useSpeechRecognitionEvent('end', () => {
    const g = guesses.current;
    guesses.current = null;
    setOn(false);
    if (g) (g.length ? onGuesses(g) : onProblem('heardNothing'));
  });
  async function start() {
    hush();
    const ok = await Rec.requestPermissionsAsync().catch(() => null);
    if (!ok?.granted) return onProblem('noMic');
    guesses.current = [];
    setOn(true);
    try {
      Rec.start({ lang: 'de-DE', interimResults: false, maxAlternatives: 3, requiresOnDeviceRecognition: true });
    } catch {
      guesses.current = null;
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
  return { at, heard, failed, play, where: () => ({ line: place.current, heard }), pause: () => { hush(); setAt(null); } };
}

export type Spoken = { text: string; secs: number; uri?: string };
/** Free speech of any length, recognised on the phone. Goes on after pauses until stop() or the time is up. */
export function useSpeech(onDone: (s: Spoken) => void, onProblem: (p: 'noMic' | 'heardNothing') => void) {
  const [on, setOn] = useState(false);
  const [secs, setSecs] = useState(0);
  const [live, setLive] = useState('');
  const take = useRef<{ finals: string[]; last: string; began: number; wanted: boolean; keep: boolean; quick: number; uri?: string } | null>(null);
  const clock = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const textOf = (t: { finals: string[]; last: string }) => [...t.finals, t.last].join(' ').trim();
  useEffect(() => () => { take.current = null; clearInterval(clock.current); Rec.abort(); }, []);
  const listen = (keep: boolean) => Rec.start({ lang: 'de-DE', interimResults: true, continuous: true, requiresOnDeviceRecognition: true, ...(keep ? { recordingOptions: { persist: Rec.supportsRecording() } } : {}) });
  const finish = () => {
    const t = take.current;
    take.current = null;
    clearInterval(clock.current);
    setOn(false);
    if (!t) return;
    const text = textOf(t);
    if (text) onDone({ text, secs: Math.max(1, Math.round((Date.now() - t.began) / 1000)), uri: t.uri });
    else onProblem('heardNothing');
  };
  useSpeechRecognitionEvent('result', (e) => {
    const t = take.current;
    const text = e.results[0]?.transcript?.trim();
    if (!t || !text) return;
    if (e.isFinal) { t.finals.push(text); t.last = ''; } else t.last = text;
    setLive(textOf(t));
  });
  useSpeechRecognitionEvent('audioend', (e) => { if (take.current && e.uri) take.current.uri ??= e.uri; });
  useSpeechRecognitionEvent('end', () => {
    const t = take.current;
    if (!t) return;
    if (t.last) { t.finals.push(t.last); t.last = ''; }
    // A long pause ends the recognition, not the talk. A recording must stay in one piece, so there it ends.
    if (!t.wanted || t.keep || ++t.quick > 20) return finish();
    setTimeout(() => {
      if (take.current !== t) return;
      if (!t.wanted) return finish();
      try { listen(false); } catch { finish(); }
    }, 150);
  });
  async function start(limit = 0, keep = false) {
    hush();
    const ok = await Rec.requestPermissionsAsync().catch(() => null);
    if (!ok?.granted) return onProblem('noMic');
    take.current = { finals: [], last: '', began: Date.now(), wanted: true, keep, quick: 0 };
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
    try { listen(keep); } catch { finish(); }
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
