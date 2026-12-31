# -*- coding: utf-8 -*-
import re,json,html
from pathlib import Path
here=Path(__file__).parent
src=(here/'../../../../app/src/cards.ts').read_text()
texts=re.findall(r"\['([^']+)', '[\w-]+'\]",src); assert len(texts)==50
HEX=dict(yellow='warm yellow #FFD56B',mint='mint green #A8E0BD',sky='sky blue #A2D2F4',rose='soft pink #F8C5D6')
COL=['yellow','mint','sky','yellow','rose','mint','sky','rose']
STYLE="""Flat vector-style editorial illustration in the spirit of a modern affirmation card. Playful, warm, a little absurd, made for adults.
FIGURES: each person is one simple geometric shape, head and torso in one, with very long thin arms and legs, big expressive hands and small pointed shoes. Skin is a flat, unnatural color. Faces: large white oval eyes with small black pupils, short thick black eyebrows, a thin-line nose and a thin-line smile.
DRAWING: solid flat color areas, crisp edges, no outlines around the shapes. A few small solid black shapes where limbs overlap. Thin loose black ink lines only for fingers, folds, tufts of grass and short motion marks.
BEHIND THE SCENE: one large plain white, slightly uneven circle, and a few small white dots or stars.
COLORS: only black #1F1C1A, white, red #DC3F4A, blue #2C62C9, dark teal #12675E, coral pink #E86A92, lilac #A68BE0, rust brown #8D422B."""
def rules(col): return f"""BACKGROUND: one perfectly flat {HEX[col]} from edge to edge. No gradient, no texture, no floor, no shadow on it.
FORMAT: square 1:1. One clear action, easy to read at thumbnail size. The whole scene stays inside the middle 85 percent; nothing touches the edges.
DO NOT ADD: text, letters, numbers, logos, frame, border, card shape, 3D, photo look."""
CAST={
'Mila':'MILA: tall bean-shaped body, coral pink skin, black hair in one high round bun, blue coat with two black buttons, long red scarf, red shoes',
'Jonas':'JONAS: big round ball-shaped body, blue skin, short black beard, small red beanie, white T-shirt with one red stripe, black trousers, red shoes',
'Ama':'AMA: wide triangular body, dark teal skin, huge round cloud of black curls, white sweater with red stripes, black trousers, blue shoes',
'Kim':'KIM: small rectangular body, lilac skin, straight black bob with a fringe, round black glasses, red overalls, blue shoes',
'the Dackel':'THE DACKEL: a dachshund with an absurdly long, low body, rust brown, long dark drooping ears, tiny legs, round white eye, red collar'}
core=[('walk',1,['Mila','the Dackel'],'Mila strides forward to the right, leaning back a little, while the Dackel pulls hard on a black leash in front of her. Her scarf flies behind her.'),
('listen',2,['Kim'],'Kim holds a giant blue ear trumpet to the ear and leans towards it with closed eyes and a happy smile. Short black sound marks on the right.'),
('ask',3,['Ama'],'Ama stretches one very long arm straight up with a raised finger, mouth open, on tiptoe, about to ask a question. Small ink marks around the finger.'),
('think',4,['Jonas'],'Jonas from the waist up, large, seen from the front. One hand on his chin, eyes looking up to the side, one eyebrow raised. '),
('read',5,['Jonas'],'Jonas sits on the ground with his long knees up on both sides, reading a huge open red book, eyes wide with curiosity.'),
('speak',6,['Mila'],'Mila speaks with one arm stretched out. A big empty white speech bubble comes out of her mouth, with only two black wavy lines in it.'),
('rest',7,['Kim','the Dackel'],'Kim lies asleep on the back of the extremely long Dackel, as if he were a sofa, one leg over the other. The Dackel stands still and looks pleased.'),
('lift',8,['Ama','the Dackel'],'Ama holds the very long Dackel high above her head with both arms, like a trophy, mouth open with joy. The Dackel looks surprised.')]
W=[(['Mila'],'Mila steps out of a tall open door into the wind, one leg far ahead'),(['Jonas'],'Jonas stands on a small white box and speaks with one hand on his heart'),(['Kim'],'Kim jumps up with a big glowing white light bulb held overhead'),
(['Ama'],'Ama hugs a huge round clock without numbers like a pillow, eyes closed'),(['Jonas','the Dackel'],'Jonas and the Dackel peek over a high wall with huge eyes'),(['Kim'],'Kim wobbles on one roller skate, arms wide, laughing'),
(['Mila','the Dackel'],'Mila holds a paper map upside down while the Dackel confidently points the way with his nose'),(['Ama'],'Ama tells a story with big arm movements, a white ribbon of ink squiggles curling from her mouth'),(['Kim'],'Kim looks through a giant magnifying glass, one eye enormous behind it'),
(['Jonas'],'Jonas pushes a huge white ball up a steep hill, sweating but smiling'),(['Mila'],'Mila has slipped on a banana peel, sits on the ground and laughs'),(['Ama'],'Ama ties a knot in her own very long arm, looks at it and understands how to undo it'),
(['Kim'],'Kim waves with an arm that is far too long, standing behind a crowd of simple black shapes'),(['Jonas','the Dackel'],'Jonas and the Dackel wait at a window, noses pressed flat on the glass'),(['Mila'],'Mila lies in a hammock between two teal trees, one foot hanging down'),
(['Ama'],'Ama holds an old red telephone receiver, its curly cord wound around her whole body'),(['the Dackel','Kim'],'Kim measures the endless Dackel with a tape and has reached exactly the middle'),(['Mila','Jonas'],'Mila and Jonas sit face to face on the ground, leaning towards each other, one warm glance'),
(['Kim'],'Kim balances calmly on a unicycle while carrying five parcels'),(['Jonas'],'Jonas snaps his fingers, a small white cloud with a key in it above his head'),(['Ama'],'Ama leans over a café counter and orders, a waiter shaped like a tall black rectangle listens'),
(['Kim'],'Kim stands on a ladder of stacked books and pulls out the one from the very top'),(['Mila','Jonas'],'Mila gives Jonas a hand and pulls him up onto a high white block'),(['the Dackel','Ama'],'Ama and the Dackel drink tea on a bench, his body fills the whole bench'),
(['Mila'],'Mila rides a red bicycle at speed, the scarf in the wind'),(['Kim'],'Kim stands firmly with a flat hand raised, facing a much bigger black figure who leans back'),(['Jonas'],'Jonas ties a red ribbon around his own finger and nods'),
(['the Dackel'],'the Dackel lifts one long ear straight up like an antenna, eyes closed'),(['Ama','Kim','Jonas'],'Ama, Kim and Jonas carry one very long white plank together'),(['Kim','the Dackel'],'Kim and the Dackel follow a line of paw prints as detectives, Kim in a black hat'),
(['Jonas'],'Jonas looks proudly at a small, slightly crooked chair he has built'),(['Mila'],'Mila has fallen into a hedge, climbs out with leaves in her hair and walks on'),(['Ama'],'Ama speaks into a microphone on a stage, a cone of white light on her'),
(['Kim'],'Kim sits cross-legged and calm while papers fly around'),(['Jonas','Mila'],'Jonas shakes Mila’s hand, their arms making one long loop'),(['Ama'],'Ama stands between two open doors, one red and one blue, and steps through the blue one'),
(['Jonas','the Dackel'],'Jonas waters a tiny plant while the Dackel holds the hose in his mouth'),(['Mila'],'Mila sleeps in bed under a red blanket, a white dream cloud with a small castle above her'),(['Kim'],'Kim carries a huge stack of cups on one finger, fully concentrated'),
(['Ama','the Dackel'],'Ama draws a simple plan on a white board and the Dackel follows it with attention'),(['Mila','the Dackel'],'Mila and the Dackel see a white flag on a hilltop only a few steps ahead'),(['Mila','Jonas','Ama','Kim','the Dackel'],'Mila, Jonas, Ama and Kim ride together on the endless Dackel, arms in the air')]
assert len(W)==42
def prompt(who,scene,col): return STYLE+"\n\nCHARACTERS (keep them exactly as in the attached character sheet):\n"+"\n".join(CAST[w]+'.' for w in who)+"\n\nSCENE: "+scene.rstrip('.')+".\n\n"+(rules(col).replace('nothing touches the edges','only his body runs out of the bottom edge') if 'waist up' in scene else rules(col))
items=[dict(id='cast',t='Character sheet',s='Do this one first',p=STYLE.replace("BEHIND THE SCENE: one large plain white, slightly uneven circle, and a few small white dots or stars.\n","")+"\n\nCreate a character sheet: these five characters side by side, full body, standing, facing the viewer, same scale, clearly separate from each other.\n"+"\n".join(v+'.' for v in CAST.values())+"\n\nBACKGROUND: one perfectly flat white.\nFORMAT: wide 16:9.\nDO NOT ADD: text, letters, numbers, names, frame, 3D, photo look.")]
USE=dict(walk='Home: words are waiting',listen='Listening and writing questions',ask='“Wie heißt das auf Deutsch?”',think='“Was bedeutet das Wort?”',read='Home: nothing due',speak='New word',rest='Home: done for today',lift='Result: the day counts')
for n,w,who,sc in core: items.append(dict(id=n,t=n+'.png',s=f'{USE[n]}. Also week {w}: {texts[w-1]}',p=prompt(who,sc,COL[w-1]),core=1))
for i,(who,sc) in enumerate(W): 
    n=i+9; items.append(dict(id=f'week-{n:02}',t=f'week-{n:02}.png',s=texts[n-1],p=prompt(who,sc,COL[(n-1)%8])))
logos=[]  # the logo is done: ../logo/dog
def pic(x): return f'<img src="{x["img"]}" alt="">' if x.get("img") else ""
def box(x): return f'<article><header>{pic(x)}<div><h3>{html.escape(x["t"])}</h3><p>{html.escape(x["s"])}</p></div><button>Copy</button></header><details><summary>Read the brief</summary><pre>{html.escape(x["p"])}</pre></details></article>'
page=f'''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Dran: image briefs</title><style>
body{{font:17px/1.5 system-ui,sans-serif;background:#fffdf8;color:#1f1c1a;max-width:760px;margin:0 auto;padding:40px 20px 80px}}h1{{font-size:34px;line-height:1.15;margin:0 0 16px}}h2{{font-size:24px;margin:44px 0 10px}}h3,article p{{margin:0}}article{{background:#a2d2f4;border-radius:20px;padding:16px 20px;margin:10px 0}}article:nth-of-type(4n+1){{background:#ffd56b}}article:nth-of-type(4n+2){{background:#a8e0bd}}article:nth-of-type(4n){{background:#f8c5d6}}header img{{width:88px;height:88px;border-radius:16px;flex:none}}header div{{flex:1}}header{{display:flex;justify-content:space-between;align-items:center;gap:16px}}button{{font:600 16px system-ui;background:#1f1c1a;color:#fff;border:0;border-radius:24px;min-height:48px;min-width:96px;cursor:pointer;flex:none}}pre{{white-space:pre-wrap;font:15px/1.5 system-ui;background:#fff;border-radius:12px;padding:16px;margin:10px 0 0}}summary{{cursor:pointer;margin-top:8px;min-height:24px}}li{{margin:6px 0}}</style>
<h1>Dran: image briefs for Nano Banana</h1><h2>Pictures for the app</h2><ol><li>Paste the character sheet brief and attach your two reference pictures. Add: “Use the attached pictures only for the drawing style. Do not copy their characters or scenes.”</li><li>Repeat until you like the five characters. Save that picture as cast.png.</li><li>For every other brief, attach only cast.png, so the characters stay the same.</li><li>Make the eight app pictures first. The app uses them every day, and they are also the cards for weeks 1 to 8.</li><li>Save each picture under the name shown, in the folder “bilder” next to this page. Then tell me, and I put them into the app.</li></ol>
<p>If a picture is almost right, ask for one change only, for example: “Same picture, but make the background one flat color.”</p>
<h2>First: the characters</h2>{box(items[0])}<h2>The eight app pictures</h2>{"".join(map(box,items[1:9]))}<h2>Week cards 9 to 50</h2><p>No hurry: each one is needed only when its week comes.</p>{"".join(map(box,items[9:]))}
<script>document.querySelectorAll('button').forEach(b=>b.onclick=async()=>{{const p=b.closest('article').querySelector('pre');try{{await navigator.clipboard.writeText(p.textContent);b.textContent='Copied'}}catch{{b.closest('article').querySelector('details').open=true;getSelection().selectAllChildren(p);b.textContent='Selected'}}setTimeout(()=>b.textContent='Copy',1800)}})</script></html>'''
(here/'briefs.html').write_text(page)
(here/'briefs.md').write_text("# Dran: image briefs\n\n"+"\n".join(f"## {x['t']}\n\n{x['s']}\n\n```text\n{x['p']}\n```\n" for x in items[:1]+logos+items[1:]))
print(len(items)); print(items[1]['p'])
for x in items[9:]: print(x['id'],x['s'])
