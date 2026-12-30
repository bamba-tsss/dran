// The 50 week cards: a sentence to use, a scene and a color. Weeks without their own picture yet borrow one of the first eight. A card is won with five word days in its week.
export type Scene = 'walk' | 'lift' | 'think' | 'listen' | 'ask' | 'read' | 'speak' | 'rest' 
  | 'week-09' | 'week-10' | 'week-11' | 'week-12' | 'week-13' | 'week-14' | 'week-15' | 'week-16' | 'week-17' | 'week-18' | 'week-19' | 'week-20' | 'week-21' | 'week-22' | 'week-23' | 'week-24' | 'week-25' | 'week-26' | 'week-27' | 'week-28' | 'week-29' | 'week-30' | 'week-31' | 'week-32' | 'week-33' | 'week-34' | 'week-35' | 'week-36' | 'week-37' | 'week-38' | 'week-39' | 'week-40' | 'week-41' | 'week-42' | 'week-43' | 'week-44' | 'week-45' | 'week-46' | 'week-47' | 'week-48' | 'week-49';
export type Color = 'yellow' | 'mint' | 'sky' | 'rose';
const list: [string, Scene][] = [
  ['Ich bleibe dran', 'walk'], ['Ich höre zu', 'listen'], ['Ich frage nach', 'ask'], ['Ich denke kurz nach', 'think'], ['Ich lese weiter', 'read'],
  ['Ich trau mich', 'speak'], ['Ich mache Pause', 'rest'], ['Ich schaffe das', 'lift'], ['Ich gehe raus', 'week-09'], ['Ich sage meine Meinung', 'week-10'],
  ['Ich hab eine Idee', 'week-11'], ['Ich nehme mir Zeit', 'week-12'], ['Ich bin gespannt', 'week-13'], ['Ich probiere es aus', 'week-14'], ['Ich kenne den Weg', 'week-15'],
  ['Ich erzähle dir was', 'week-16'], ['Ich bin neugierig', 'week-17'], ['Ich gebe nicht auf', 'week-18'], ['Ich lache darüber', 'week-19'], ['Ich lerne aus Fehlern', 'week-20'],
  ['Ich melde mich', 'week-21'], ['Ich freue mich darauf', 'week-22'], ['Ich ruhe mich aus', 'week-23'], ['Ich rufe einfach an', 'week-24'], ['Ich bin halb durch', 'week-25'],
  ['Ich verstehe dich', 'week-26'], ['Ich komme klar', 'week-27'], ['Ich erinnere mich', 'week-28'], ['Ich bestelle auf Deutsch', 'week-29'], ['Ich schlage es nach', 'week-30'],
  ['Ich helfe dir', 'week-31'], ['Ich lasse mir Zeit', 'week-32'], ['Ich bin unterwegs', 'week-33'], ['Ich widerspreche', 'week-34'], ['Ich merke es mir', 'week-35'],
  ['Ich höre genau hin', 'week-36'], ['Ich mache mit', 'week-37'], ['Ich finde es heraus', 'week-38'], ['Ich bin stolz darauf', 'week-39'], ['Ich fange noch mal an', 'week-40'],
  ['Ich rede einfach los', 'week-41'], ['Ich bleibe ruhig', 'week-42'], ['Ich stelle mich vor', 'week-43'], ['Ich entscheide mich', 'week-44'], ['Ich kümmere mich darum', 'week-45'],
  ['Ich träume auf Deutsch', 'week-46'], ['Ich kriege das hin', 'week-47'], ['Ich erkläre es dir', 'week-48'], ['Ich bin fast da', 'week-49'], ['Ich bin angekommen', 'lift'],
];
const COLORS: Color[] = ['yellow', 'mint', 'sky', 'yellow', 'rose', 'mint', 'sky', 'rose'];
export const CARDS = list.map(([text, scene], i) => ({ text, scene, color: COLORS[i % COLORS.length] }));
