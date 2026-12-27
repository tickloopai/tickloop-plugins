# The stage: how an act is written

`acts/<act>.json`. Allowed names: `node <skill>/scripts/values.mjs`. `stage/check.mjs` refuses every name and field it does not know, a thing or a move that lacks what it needs, words on what cannot be written on, a cut outside its picture; and it measures what goes wrong while the act moves: who stands in a table, what goes through the wall or under the ground. `scripts/doubts.mjs` finds what is written well and may look wrong: an empty shot, a panel behind a head, small letters. Run both.

## The lot

Every place is `[right, towards the reader, up]` in units from the middle of the act's own lot. People have two numbers (they stand on the ground), things three. Heights count from the road: the pavement is .1 up, the floor of a room .3, so a thing in a room has at least `.3` as its third number.

```
              back wall  y -1.5
   +--------- room ----------+      s -3.4 .. 3.4, floor 0.3 up, ceiling 2.6
   |  desk, screens, clock   |
   +------ open front -------+      y 0.6, no glass
      pavement   y 0.9 .. 3.1       people play here: y 2 .. 3
      road       y 3.1 .. 7.1
      the reader                    looks this way, towards smaller y
```

- `shop` before it opens has no inside: play on the pavement. In a room people stand at y -0.8 to 0.4; its light fades over the sill, from y .5 to .95. The desk of `office` takes s 0 to 3, y -.4 to .2, that of `classroom` s .5 to 2.2, y -.35 to .3: stand before it (y .4), behind it, or left of it, never in it. `values.mjs houses` gives the room of each building.
- `turn` 0 looks at the reader, 90 to the right of the picture, -90 to the left, 180 away.
- Heads are about 1 unit wide: people stand at least 1.1 apart, 1.4 when they talk. A row of more than three does not fit a phone; stand them in two depths, or show them in two shots.
- On a phone the picture is about 1.7 units wide at a face and 3 at a whole figure: count before you place.
- `sits` draws no chair. In a room put a `{"kind": "dressing", "what": "crate"}` under them with `sits` .4; behind the desk of a building .35 looks right.
- Every kind of thing has fields it needs and some it may have: `values.mjs things`, `fields`, with usual sizes. The check refuses one that lacks a field, and any other field.
- Things for the reader stand beside a person, never before the face, and a little behind: a panel at y 1.9 with the person at y 2.4.
- A `bar` is .25 deep and lies behind its `at`; a panel is flat. A `cup` is always full of coffee.
- A panel's `at` is its lower edge. `legs` is one number, how far that edge is above the ground; without it the panel hangs in the air; that is fine for what comes from Tickloop, not for furniture.

## The act

| Field | |
| --- | --- |
| `hour`, `tick`, `pace` | light; the metronome in beats a minute (0: none), the pulse of the lead; how fast passers-by walk: 1 usual, 0 they stand still, above 1 in a hurry |
| `music`, `room` | how full the shop's own music is, 0 to 3, 0 unless you say so; where the act is, for the ear: `street` unless you say so (`values.mjs sound` lists both) |
| `asker` | who asks Tickloop, if it is not the lead of the act |
| `cast` | everybody of the act and how they stand at first: `at`, `turn`, `mood`, `arms`, `look`, `holds`, `sits` (height of the seat). Who comes later starts far off the picture, such as `[-9, 3]`. |
| `called` | `{"hemiao-mama": "何苗的妈妈"}`: what the text of the page calls somebody who speaks, on the stage or from off it, if they have no name (催她的人) or the name alone says too little. It stands on the plate of the telephone when they call, there at most 6 letters, and over their first words if they are `named`, at most 25 |
| `named` | `["foreman"]`: people who stand here and whose name is written over their first words. **Everybody who speaks and is not the lead belongs in it**; it does not come by itself |
| `art` | what stands on things: `"tag-late": {"text": "8,600"}`; the name begins with a kind. Or a piece of a real work: `{"from": "works/<name>.webp", "cut": [x, y, w, h]}` in pixels |
| `props` | things: `kind`, `at`, `art`, `wide`, for a bar `tall` and `paint`; `"shown": false` until a beat brings it |
| `card` | the beat, and the part of it from 0 to 1, that is the picture to pass on |
| `less` | three beats that tell the act as still pictures; each has a `seen` |
| `stands`, `beside` | the act plays before the house of another act; `beside`: how far other houses are from its own, checked against the street. Seldom |

An act that belongs to a guest may have two more fields, in its entry in `shop.json` and not here. Left out, the shop's own hold:

- `lead`: the id of the person whose act it is.
- `look`: `building`, `wall` and `trim`, all three; it replaces the whole look of the shop for this act. `state`, `words`, `sum` and what can be seen `inside` then go by this house. If it has signs (`values.mjs houses`), `blade` and `roof` in the act's `words` may give it its own: a name and a trade, `\n` between them.

## A beat

`name` (small letters and dashes, what happens), `seconds`, `shot` ([camera.md](camera.md)), and of these what it needs:

- `say`: `[who, words, mood]`. `"quoted": true` if the words are in the record.
- `asks`: `true` for the first question, or the words of a later one. At most 40 letters show well; shorten a longer question with …… in `says` (`shop.json`); `asks` there and the record keep it whole. Its shot is `on: "phone"` or `on: "screen"`, the two forms of [camera.md](camera.md). With `phone` the asker turns `180` with `"holds": "nothing"` and `"arms": "show"`, and the telephone appears .76 to their right: keep that place free. With `screen` nothing else is seen.
- `answer`: words of Tickloop on a white card. `note`: small, the narrator's; one an act at most, in a beat where nobody speaks. `"large": true` writes the `note` or the `answer` of the beat in large letters in the middle.
- `days`: how many days are left, in the corner; whole, and never more than before. It changes as the beat begins, or `daysAfter` seconds into it, so that one sees it change.
- `cast`, `props`: changes, a list of steps for each name: `{"after": .4, "mood": "tired"}`. `after` counts from the start of the beat. `over` is how long the change takes. `to` walks there and leaves them turned the way they walked: write `turn` again after it. `jump` is there at once (only together with `cut`); with `jump` and `to` in one beat write the `turn` into the first of the two steps; `do` is one gesture.
- **A room has a ceiling.** In it a bar comes with `grow` (from the floor), a sheet with `pop`, or with `leave` and `"arc": 0`; things go with `swept`, out by the open side (`by`: how far to the right, less than 0 to the left). `drop`, `crash` and `blown` are for the street.
- A cut hides what begins with it: a turn, a raised hand or a `hide` at the start of a shot is over before one sees it. Show it before the cut, or let it begin `after` some tenths.
- Hands and what they hold belong together: `notebook` with `write`, `papers` with `pages`, `phone` with `read`, `camera` with `clasp`. Nobody stands in a table, a lamp or somebody else.
- `leave` is an arrival: the thing leaves the telephone and lands in its place. `arc` says how high it flies on the way (.7 unless you say so): lower, when it would fly over a face or out of the picture. Away go `hide`, `flip-away` and `blown`. **What goes is seen going**: `slide` it out while it is in the picture, one beat with nothing else in it, then `hide`. A big sign that is simply not there any more in the next shot was not sent back, it was forgotten.
- An empty street cannot be asked for: with `pace` 0 the passers-by stand still. They are gone in every shot nearer than 20 (`far`), unless the beat has `"crowd": true`, which brings them in.
- `seen`: one sentence on what the picture shows without words: 三个铺位的招租牌翻了过来。 Never drawn; it is for those who read the story instead of watching it. Every beat of `less` needs one, also with a line.
- `cue`: sounds. `tick`, `hour`, `pace`, `music`, `room`: from here on.
- A thing comes in with `do`: `drop`, `pop`, `flip-in`, `unroll` ...; `hide` takes it away. Some need `to` (a place) or `by` (degrees; `turn` goes about its own middle): `values.mjs things`, `do`.
- `mark`: a yellow frame on a part of a panel, the rest goes darker, unless `"light": true` keeps it bright, for a drawing whose arrows are needed: `{"on": "<panel>", "part": [left, top, width, height], "after": .4}`, parts from 0 to 1. It follows a thing that moved `to` a place, not one that was turned. It lies over everything, also over a face before the panel: nobody stands there in that shot. `inside`: the id of an act whose shop is seen without its front; `values.mjs houses` says which have an inside. `dark`: the second at which the lamps go out.

**What a person has stays until it is changed**: mood, arms, look, holds. Most odd pictures come from a gesture left over from two beats before. After asking, always set `turn`, `arms` and `look`. **A thing goes back only if you say so**, at a cut away from it: `{"do": "turn", "by": 0, "over": 0.01}`, `{"do": "slide", "to": <its first place>, "over": 0.01}`. Each `turn` starts from 0 again.

## Seconds

A line stands .8 + .19 for each letter; ……，。？！、 and spaces do not count, quotation marks and colons do: 14 letters 3.5 s, 5 letters 1.8 s. A shot without words needs 1.5 to 2.5. The act needs 25 to 40 (with a `mention` the other beats at most 36.5), so 12 to 18 beats, about half of them with a line.

## From a script to beats

A script of thirty seconds usually holds a minute. Take in this order:

1. the first picture, the last picture, and the turn or the question at the end;
2. what the person does alone, and that it fails;
3. one joke, played fully, with its pause;
4. what a later act needs planted.

Strike the rest. A repeat (three bangs) becomes one long and two short beats. Two people who say the same become one. Write the names of the beats first, one line each, and read them as a story; then fill them in.

## When the stage does not have it

| Wanted | Take |
| --- | --- |
| a door, a fridge, a printer, a box | a `bar` with a paint and its name as `art` (it must have one; it stands on top as a white sign, as wide as the bar and as high as that kind is, `values.mjs things`: count it in when you stack them. `"text": " "` leaves it blank). Only a `panel` has a `label`, a strip above it: red if its name begins with `loss` or `loses`, else green |
| a door that bangs | two bars, the door behind and to the left of what it hits; see below |
| a slam, something heavy | `"shake": .1` in the shot, the thing `crash`, a person `hop`, a cue such as `card-fall` or `sign-fall` |
| a fridge that is open, a lit cupboard | a dark `bar`; before it (y + .25) a `panel` with a blank `tile` (`"text": " "`; it is square), which stays bright at night while bars and walls go dark; a narrow second bar as its door; the things inside at y + .4. `card`, `tile` and `title` may all be blank. A `poster` takes no words |
| something in the hand that `holds` does not have | a small bar or panel before the hands. It does not follow: only while they stand still |
| something flies off | a small panel or a `cup` with `fly` or `fall` and `to` |
| something is counted | a `tally`, a page with a stroke for each, at most 40 in a row; or a `bar` with `hours` in place of `tall`, a block for each hour, `null` for one nobody counted and `none`, the art that says so |
| days go by | `days` in the corner; or panels that `flip-in` one after another; `hour` changes at the cut |
| a crowd round a table | the lead and two others near, the rest in a second row or as voices from outside the picture: a bubble may come from somebody not seen |
| rain, animals, cars, a hug | not there: tell it by what people do |

The door of 第六次会, from the trial of this Skill; .3 s of standing still, the blow, then the noise:

```json
"props": {
  "door": {"kind": "bar", "art": "door-room", "wide": 0.95, "tall": 1.6, "paint": "trunk", "at": [-2.78, -0.72, 0.3]},
  "printer": {"kind": "bar", "art": "tag-printer", "wide": 0.85, "tall": 0.62, "paint": "grey", "at": [-2.2, 0.05, 0.3]}}

in the beat, with "shake": 0.42 in its shot and the cue card-fall:
"door": [{"after": 0.3, "do": "turn", "by": -64, "over": 0.14}],
"printer": [{"after": 0.42, "do": "slide", "to": [-2.02, 0.12, 0.3], "over": 0.12}]
```

A substitute must be understood without its label. If not, change the picture, not the label. What is still missing goes to the keeper of the stage as a wish.
