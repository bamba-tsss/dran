// The files the app writes: the backup, where the person wants it, and the recordings of the tests.
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { Directory, File, Paths } from 'expo-file-system';

/** Asks for a folder once. Android then lets the app write there from now on. Null when the person closed the picker. */
export async function pickFolder(): Promise<string | null> {
  const folder = await Directory.pickDirectoryAsync().catch((e) => { if (/cancel/i.test(String(e))) return null; throw e; });
  return folder?.uri ?? null;
}
/** Always a new file, checked after writing, so a failed backup never harms the one before. */
export function writeBackup(folder: string, name: string, text: string): string {
  const file = new Directory(folder).createFile(name, 'application/json');
  // write() would only finish later, and the check below would read an empty file.
  file.writeSync(text);
  if (file.textSync() !== text) throw new Error('not written completely');
  return file.uri;
}
export function removeBackup(uri: string) {
  // The person may have moved or deleted it already.
  try { new File(uri).delete(); } catch {}
}
/** The content of a file the person picks, or null when they closed the picker. */
export async function openText(): Promise<string | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json', 'application/octet-stream', 'text/plain'] });
  return picked.canceled ? null : picked.result.text();
}
/** Recordings start in a folder Android may empty, so they are moved. */
export async function keepRecording(uri: string, name: string): Promise<string | undefined> {
  try {
    const to = new File(Paths.document, name);
    if (to.exists) to.delete();
    await new File(uri).copy(to);
    return to.uri;
  } catch { return undefined; }
}
let player: AudioPlayer | null = null;
export function stopRecording() { player?.remove(); player = null; }
export async function playRecording(uri: string) {
  stopRecording();
  if (!new File(uri).exists) throw new Error('gone');
  await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
  player = createAudioPlayer({ uri });
  player.play();
}
