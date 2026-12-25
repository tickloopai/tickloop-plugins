# The look

One series, whoever makes it. All of it comes out of the stage; this file says what to choose and why. The values themselves: `node <skill>/scripts/values.mjs people`, `houses`, `light`.

## Figures

![Everybody in the register](../pictures/people.webp)

A round head as wide as the shoulders and more than a third of the height, small hands without fingers, short legs, no neck but a scarf. Grown people are 1.75 to 2.15 units tall, children 1.15 to 1.5. The same body for everybody: what tells people apart is hair, build, coat and scarf, in that order ([cast.md](cast.md)).

**The face does the acting.** A mood moves brows, eyes, cheeks and mouth together:

![Moods](../pictures/moods.webp)

| Mood | For | Mind |
| --- | --- | --- |
| `calm` | listening, a dry line | not for a whole act |
| `worried` | the trouble | the usual first face |
| `firm` | a decision, often the wrong one | |
| `tired` | after trying alone | the eyes close by half |
| `surprised` | the turn, one beat only | twice in an act is once too often |
| `holding` | the breath before and after the turn | cannot be spoken in |
| `biting` | thinking, a bad conscience | cannot be spoken in |
| `soft` | they have understood | cannot be spoken in |
| `glad` | at the end, and for the wrong idea at the start | |

A bubble takes one of the six moods with a voice (`values.mjs sound`); the face may have any. A strong pair is a mood that does not fit the words: `glad` with the wrong idea, `soft` with a short line.

**Hands** say what a bubble need not:

![What the arms do](../pictures/hands.webp)

`read` and `call` hold a `phone`, `write` a `notebook`, `film` a `camera`, `hold` a `cup`, `wipe` a `cloth`. Set both `arms` and `holds`.

## Houses

**One building for a shop (`look` in `shop.json`), the same from the first act to the last** (only the act of a guest may have its own, [stage.md](stage.md)): place, front, colour and neighbours, also before it opens. What was hung up or set down, a sign, a string of flags, stays in every later act until somebody is seen taking it away; put it into the `props` of each act that shows its place, for the stage brings over only what stands before another act's own house, and nothing from one act of a `shop` to the next. `wall` and `trim` are paints. Take a light wall and a trim that is not the lead's coat, else the figure sinks into the house. Dark walls (`cafe`) belong to 慢半拍.

| Building | Good for |
| --- | --- |
| `shop` | a place with guests; it has a story of its own, from to let to busy |
| `office` | a desk with two screens (s 1.5), a clock, shelves: offices, flats, anybody who works at night |
| `classroom` | a long desk to the right (s 1.35, y -.35) and much free floor to the left: a school, a meeting. Its big screen is only there outside an act |
| `studio` | camera and light: makers of films and pictures |
| `laboratory` | shelves and a belt: explaining something |

A flat, a kitchen or a park has no building yet. Take the nearest, let the things on the stage say where we are (a table, a fridge as a `bar` with its name on it), and write the building down as a wish.

## Light

![Day, morning, evening, night](../pictures/hours.webp)

The hour belongs to the story. `day`: people about, comedy. `morning`: something begins. `evening`: a decision, an end. `night`: alone with the papers; windows and lamps are the only light. An act may change the hour at a cut (`hour` in a beat). Going from night to morning is the cheapest way to say "all night".

## Letters on the stage

- Words stand on things: `panel`, `bar`, tags. The kind of art gives lettering and colour (`values.mjs things`): `loss` red, `gain` green, `slip` paper, `card` and `tag` small, `title` and `line` for a sentence, `sign` over a door.
- **On a phone the letters of a panel are at least 15 pixels high** (`doubts.mjs` measures it). In practice at most 8 letters on a tag, 10 in a row on a panel that fills the width. `\n` begins a second row, and makes both smaller when they do not fit.
- One number or one sentence at a time. **A work is seen whole only for a moment**, about .6 s, so that one knows it is there (2 to 2.5 in an act on a work alone, with the small line that says it is real); then one piece, cut out of the real picture, is large enough to read. Nobody reads a table, a plan or a page: of six viewers none could. Or let the numbers stand in the street as bars.
- A tag says the whole thing: 下午没数, not 没数.
- Colours of the state, not decoration: red is a loss or a stop, green is found or won.
