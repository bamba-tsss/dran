// The texts of the first test. Fixed, so everybody starts from the same place.
import type { Text } from './plan.ts';

export const HEAR: Text = {
  title: 'Der falsche Schlüssel', words: [],
  lines: [{ who: '', text: 'Gestern Abend stand ich um halb elf vor meiner Wohnung und kam nicht hinein. Der Schlüssel passte einfach nicht. Ich probierte es bestimmt zehnmal, erst ruhig, dann immer nervöser. Schließlich klingelte ich bei meiner Nachbarin. Sie machte im Schlafanzug auf und war nicht gerade begeistert. Ich erklärte ihr alles und fragte, ob ich bei ihr auf den Schlüsseldienst warten darf. Sie sah sich meinen Schlüssel an und fing plötzlich an zu lachen. „Das ist der Schlüssel vom Büro“, sagte sie. „Und deine Jacke ist das auch nicht.“ Da merkte ich es erst: Ich hatte nach der Arbeit die Jacke von meinem Kollegen mitgenommen. Der saß zur gleichen Zeit in der Bahn und suchte sein Handy. Es klingelte in meiner Tasche.' }],
  questions: [
    { ask: 'Warum kommt der Mann nicht in seine Wohnung?', options: ['Das Schloss ist kaputt.', 'Er hat den falschen Schlüssel.', 'Er hat keinen Schlüssel dabei.'], right: 1 },
    { ask: 'Wie reagiert die Nachbarin am Anfang?', options: ['Sie freut sich über den Besuch.', 'Sie macht die Tür nicht auf.', 'Sie ist etwas genervt.'], right: 2 },
    { ask: 'Was klingelt am Ende in der Tasche?', options: ['Das Handy vom Kollegen.', 'Sein eigenes Handy.', 'Das Telefon der Nachbarin.'], right: 0 },
  ],
};
export const READ: Text = {
  title: 'Der Kühlschrank im Treppenhaus', words: [],
  lines: [
    { who: '', text: 'In unserem Haus steht seit einem Jahr ein alter Kühlschrank im Erdgeschoss. Jeder darf etwas hineinstellen, und jeder darf sich etwas nehmen. Die Idee hatte Frau Keller aus dem zweiten Stock, weil sie nach jedem Urlaub Lebensmittel wegwerfen musste.' },
    { who: '', text: 'Am Anfang waren viele dagegen. Der Hausverwalter machte sich Sorgen wegen der Stromkosten, und einige Nachbarn glaubten, dass bald alles schmutzig sein würde. Deshalb gibt es klare Regeln: Auf jede Dose kommt ein Zettel mit dem Datum, und jede Woche putzt eine andere Wohnung.' },
    { who: '', text: 'Überraschend war etwas anderes. Die meisten kommen gar nicht, weil sie Hunger haben, sondern weil sie dort jemanden treffen. Früher hat man sich im Treppenhaus nur kurz gegrüßt. Jetzt stehen manchmal drei Leute vor dem Kühlschrank und diskutieren, ob man die Suppe von Herrn Yilmaz noch essen kann.' },
    { who: '', text: 'Der Hausverwalter bezahlt den Strom inzwischen freiwillig. Gestern hat er selbst einen Kuchen hineingestellt. Ohne Zettel, aber das hat ihm niemand übel genommen.' },
  ],
  questions: [
    { ask: 'Warum hatte Frau Keller die Idee?', options: ['Sie wollte Strom sparen.', 'Sie wollte ihre Nachbarn kennenlernen.', 'Sie musste oft Essen wegwerfen.'], right: 2 },
    { ask: 'Warum gehen die meisten zum Kühlschrank?', options: ['Um andere zu treffen.', 'Weil sie Hunger haben.', 'Weil sie ihn putzen müssen.'], right: 0 },
    { ask: 'Was denkt der Hausverwalter heute?', options: ['Der Strom ist ihm zu teuer.', 'Er macht selbst mit.', 'Er will den Kühlschrank wegstellen.'], right: 1 },
  ],
};
