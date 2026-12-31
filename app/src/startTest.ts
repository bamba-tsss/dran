// The texts of the first test. Fixed, so everybody starts from the same place.
import type { Text } from './plan.ts';

export const HEAR: Text = {
  title: 'Der falsche Schlüssel', words: [],
  lines: [{ who: '', text: 'Gestern Abend war ich um halb elf vor meiner Wohnung und bin nicht reingekommen. Der Schlüssel hat einfach nicht gepasst. Ich hab es bestimmt zehnmal probiert, erst ganz ruhig, dann immer nervöser. Irgendwann hab ich bei meiner Nachbarin geklingelt. Sie hat im Schlafanzug aufgemacht und war nicht gerade begeistert. Ich hab ihr alles erklärt und gefragt, ob ich bei ihr auf den Schlüsseldienst warten darf. Sie hat sich meinen Schlüssel angeguckt und plötzlich angefangen zu lachen. „Das ist der Schlüssel vom Büro“, hat sie gesagt. „Und deine Jacke ist das auch nicht.“ Da hab ich es erst gemerkt: Ich hatte nach der Arbeit die Jacke von meinem Kollegen mitgenommen. Der war zur gleichen Zeit in der Bahn und hat sein Handy gesucht. Und dann hat es in meiner Tasche geklingelt.' }],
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
    { who: '', text: 'Am Anfang waren viele dagegen. Der Hausverwalter hat sich Sorgen wegen der Stromkosten gemacht, und einige Nachbarn haben geglaubt, dass bald alles schmutzig ist. Deshalb gibt es klare Regeln: Auf jede Dose kommt ein Zettel mit dem Datum, und jede Woche putzt eine andere Wohnung.' },
    { who: '', text: 'Überraschend war etwas anderes. Die meisten kommen gar nicht, weil sie Hunger haben, sondern weil sie dort jemanden treffen. Früher hat man sich im Treppenhaus nur kurz gegrüßt. Jetzt stehen manchmal drei Leute vor dem Kühlschrank und diskutieren, ob man die Suppe von Herrn Yilmaz noch essen kann.' },
    { who: '', text: 'Der Hausverwalter bezahlt den Strom inzwischen freiwillig. Gestern hat er selbst einen Kuchen hineingestellt. Ohne Zettel, aber das hat ihm niemand übel genommen.' },
  ],
  questions: [
    { ask: 'Warum hatte Frau Keller die Idee?', options: ['Sie wollte Strom sparen.', 'Sie wollte ihre Nachbarn kennenlernen.', 'Sie musste oft Essen wegwerfen.'], right: 2 },
    { ask: 'Warum gehen die meisten zum Kühlschrank?', options: ['Um andere zu treffen.', 'Weil sie Hunger haben.', 'Weil sie ihn putzen müssen.'], right: 0 },
    { ask: 'Was denkt der Hausverwalter heute?', options: ['Der Strom ist ihm zu teuer.', 'Er macht selbst mit.', 'Er will den Kühlschrank wegstellen.'], right: 1 },
  ],
};
/** After the first text comes a second one, easier or harder. Together they find the step. */
export const harderNext = (right = 0) => right > 1;
export const stepAfter = (harder: boolean, right = 0) => (harder ? 4 + right : Math.max(1, right));

export const HEAR_EASY: Text = {
  title: 'Die neue Lampe', words: [],
  lines: [{ who: '', text: 'Am Samstag habe ich eine Lampe gekauft. Sie ist groß und rot. Ich bin mit dem Bus nach Hause gefahren. Der Bus war sehr voll. Eine alte Frau hat meine Lampe gesehen und gelacht. Sie hat gesagt: „Die ist aber schön! Ich hatte früher auch so eine.“ Wir haben lange geredet. Dann war ich zu Hause und wollte die Lampe anmachen. Aber sie hat nicht funktioniert. Ich habe die Lampe nicht zurückgebracht. Jetzt steht sie neben meinem Bett. Sie macht kein Licht, aber ich mag sie.' }],
  questions: [
    { ask: 'Wo hat er die alte Frau getroffen?', options: ['Im Geschäft.', 'Im Bus.', 'Zu Hause.'], right: 1 },
    { ask: 'Was ist das Problem mit der Lampe?', options: ['Sie geht nicht an.', 'Sie ist zu klein.', 'Sie war zu teuer.'], right: 0 },
    { ask: 'Was macht er am Ende mit der Lampe?', options: ['Er bringt sie zurück.', 'Er schenkt sie der Frau.', 'Er behält sie.'], right: 2 },
  ],
};
export const HEAR_HARD: Text = {
  title: 'Der freie Platz', words: [],
  lines: [{ who: '', text: 'Es gibt ja so eine Regel, über die nie jemand spricht und an die sich trotzdem fast alle halten: Solange irgendwo noch eine Bank frei ist, setzt man sich nicht neben einen Fremden. Neulich hab ich die gebrochen, aus reiner Schusseligkeit. Der halbe Park war leer, und ich hab mich ausgerechnet neben einen Mann gesetzt, der gerade sein Brot ausgepackt hat. Er ist regelrecht erstarrt. Man hat ihm förmlich angesehen, wie er überlegt, was ich wohl von ihm will. Aufzustehen wäre dann allerdings noch peinlicher gewesen, also bin ich sitzen geblieben und hab so getan, als wäre nichts. Nach einer gefühlten Ewigkeit hat er sein Brot in der Mitte durchgebrochen und mir wortlos die Hälfte hingehalten. Ich mag gar keinen Käse. Gegessen hab ich es trotzdem, bis auf den letzten Krümel.' }],
  questions: [
    { ask: 'Warum setzt sich die Person neben den Mann?', options: ['Alle anderen Bänke sind besetzt.', 'Sie möchte ihn kennenlernen.', 'Sie ist in Gedanken und passt nicht auf.'], right: 2 },
    { ask: 'Warum steht sie nicht wieder auf?', options: ['Das wäre ihr noch unangenehmer.', 'Der Mann bittet sie zu bleiben.', 'Sie hat Hunger.'], right: 0 },
    { ask: 'Warum isst sie das Brot?', options: ['Es schmeckt ihr sehr gut.', 'Sie will die Geste nicht zurückweisen.', 'Der Mann besteht darauf.'], right: 1 },
  ],
};
export const READ_EASY: Text = {
  title: 'Ein Hund im Büro', words: [],
  lines: [
    { who: '', text: 'Seit Montag haben wir einen Hund im Büro. Er heißt Otto und gehört meiner Kollegin Sara. Ihr Mann ist krank und kann nicht mit Otto spazieren gehen. Darum kommt Otto jetzt jeden Tag mit.' },
    { who: '', text: 'Am Anfang war unser Chef nicht froh. Er mag keine Hunde. Aber Otto ist sehr ruhig. Er schläft meistens unter dem Tisch. Um zwölf Uhr steht er auf und geht zur Tür. Dann wissen alle: Es ist Zeit für die Pause.' },
    { who: '', text: 'Früher haben wir oft am Computer gegessen. Jetzt gehen wir jeden Mittag zusammen in den Park. Gestern ist auch der Chef mitgekommen. Er hat Otto ein Stück Wurst gegeben. Aber Sara soll es nicht wissen.' },
  ],
  questions: [
    { ask: 'Warum kommt Otto mit ins Büro?', options: ['Saras Mann ist krank.', 'Sara wohnt allein.', 'Der Chef möchte es so.'], right: 0 },
    { ask: 'Was macht Otto um zwölf Uhr?', options: ['Er schläft.', 'Er geht zur Tür.', 'Er isst Wurst.'], right: 1 },
    { ask: 'Was ist jetzt anders?', options: ['Alle essen am Computer.', 'Die Pause ist kürzer.', 'Mittags gehen alle zusammen raus.'], right: 2 },
  ],
};
export const READ_HARD: Text = {
  title: 'Das Lob der Warteschlange', words: [],
  lines: [
    { who: '', text: 'Kaum etwas gilt als so vergeudet wie die Zeit, die man in einer Schlange verbringt. Wir wechseln die Kasse, sobald es nebenan schneller zu gehen scheint, und ärgern uns anschließend doppelt, weil der Schein getrogen hat. Dabei ließe sich über die Warteschlange durchaus Gutes sagen.' },
    { who: '', text: 'Zunächst ist sie erstaunlich gerecht. Wer zuerst kommt, ist zuerst dran, ob er nun drei Häuser besitzt oder keines. Vermutlich reagieren wir gerade deshalb so empfindlich auf Vordrängler: Sie nehmen uns ja selten mehr als eine Minute, aber sie kündigen eine Abmachung auf, auf die sich alle anderen verlassen.' },
    { who: '', text: 'Hinzu kommt, dass die Schlange uns zu etwas zwingt, wofür wir anderswo Geld bezahlen, nämlich zum Nichtstun. Dass wir diese Gelegenheit neuerdings nutzen, um auf das Handy zu starren, spricht nicht gegen sie, sondern gegen uns.' },
    { who: '', text: 'Ich will damit nicht behaupten, dass ich mich auf die Post am Samstagvormittag freue. Aber als neulich eine zweite Kasse aufgemacht wurde und alle losstürzten, bin ich stehen geblieben. Und war, wie sich herausstellte, als Erste dran.' },
  ],
  questions: [
    { ask: 'Warum stören uns Leute, die sich vordrängeln, nach Meinung der Autorin?', options: ['Sie kosten uns viel Zeit.', 'Sie halten sich nicht an das, was für alle gilt.', 'Sie sind meistens unhöflich.'], right: 1 },
    { ask: 'Was hält sie vom Handy in der Schlange?', options: ['Es macht das Warten endlich angenehm.', 'Es zeigt, dass Warten sinnlos ist.', 'Damit verschenken wir eine Pause.'], right: 2 },
    { ask: 'Was ist ihr am Ende passiert?', options: ['Sie war schneller, weil sie nicht gewechselt hat.', 'Sie hat sich an der neuen Kasse angestellt.', 'Sie ist ohne Paket nach Hause gegangen.'], right: 0 },
  ],
};
