# Camera and sound

The camera is the narrator. Four shots carry nearly everything; the numbers below are those the acts of the town use most.

## The four shots

**A face**, for a line, a decision, silence. Two beats out of five.

```json
{"cut": true, "on": "<who>", "high": 1.7, "yaw": -14, "pitch": 3, "far": 6, "push": 1.05}
```

`side` moves the camera to the right, so that the person stands further left (negative: further right, with room for a thing on the left); `lift` raises it, with more room above the head. `high` is how many units fit into the height: 1.5 is a head, 1.9 head and chest, 3.2 the whole figure. `yaw` turns the camera round the person (−30 to 30): the same side as long as they speak, the other side for whoever answers. `push` 1.05 comes slowly nearer; .96 draws back.

A sign or a clock right behind the speaker runs into the bubble: a `yaw` of 10 to 20 to the side moves it away. Somebody who runs may be out of the picture on a phone before the moment the sketch shows: look at `--at .3` too.

Look at every face in the sketch: a lamp or a street light may stand before it, most often with a large `yaw`. A panel nearer to us than the person looks larger than its `wide`.

**A thing with somebody beside it**, for what happens in the world.

```json
{"cut": true, "on": [0, 1.9, 1.7], "high": 3.4, "wide": 3.3, "yaw": 0, "pitch": 3, "far": 11}
```

`on` is a place. `wide` is what must fit into the width, and on a phone it is `wide` that decides: 2.6 to 3.4 for two people or a panel, 3.7 for two people with a thing between them. More than 4.5 makes everybody tiny on a phone.

**The question.** In acts 1 and 2 the asker holds the telephone up, so that one learns who asks:

```json
{"cut": true, "on": "phone", "side": -0.16, "high": 1.75, "wide": 1.12, "yaw": 0, "pitch": 3, "far": 6, "push": 1.04}
```

From act 3 on **no more back before a telephone**: the screen is the whole picture, and the question is large. Both who saw eight acts in a row named that back as the moment they knew it for an advertisement. The skeleton holds the first shot; change it to this one; the asker still stands in the act, and nobody is seen:

```json
{"cut": true, "on": "screen", "high": 1.2, "yaw": 0, "pitch": 0, "far": 6}
```

Both 2.3 to 3 seconds, with `"asks"`, `"screen": "on"` and the cue `screen-on`; in the first the asker's `turn` is 180. An act on a work alone has no such shot.

**The street**, for the last picture, with the people of the act in it, and for a place we have not seen. `high` 4.4 to 5.5, `wide` 5 to 6, `far` 13 to 16, and always less than 20: from there on the big screens come into the picture and the keys to the talk and the work go. At most twice an act.

`"phone": {...}` in a shot gives other values for an upright screen. Give one whenever `wide` is above 3.6: usually nearer, and on the one thing that counts.

## Cutting

- A cut goes to **another** size or another person. The same person at nearly the same size jumps: leave `cut` out and let the camera travel with `"over": .6`.
- Never begin with an empty street. The first shot is on a person with the trouble in the same picture, and the first line comes in the first three seconds.
- Whoever speaks shows their face until the line can be read; they turn away after it. When the line hits somebody, have both faces in the picture.
- After a line, the face of whoever heard it. That is where a laugh is.
- A fast part: beats of .8 to 1.3 s without words, each nearer than the last. Then one long one.
- **The same picture again, with one thing changed**, says that time goes by and nothing gets better. In 第六次会 five meetings pass in five seconds: the same shot of 小伍, each a little nearer (`high` 2.5, 2.4, 2.3, 2.2), the sign turns from 第二次会 to 第五次会, the light changes, and his hand sinks: `raise`, `lift`, `show`, `point`. Nobody says a word. Change one thing that hurts and one that counts, nothing else; three to five times, 1.1 s each, the last one longer.

  ![Four meetings](../pictures/one-thing-changes.webp)
- Two shots in one beat: `then`, with `after`. For a work, the whole and then its one piece ([look.md](look.md)); else rarely.

## The one big moment

Each act has one: the turn, or, in an act that ends on the question, the thing that fails. Stage it so:

1. **Before**: noise. Short beats, the tick high (120 to 150), things in motion.
2. **Stop**: everything at once. `"tick": 0`, `"pace": 0`, cue `hush`, and `"do": "freeze"` for everybody in the picture.
3. **The one thing**: a number or a sentence fills the width, alone, on a thing or as a `"large"` `answer`. 2 to 3 s. Cue `tick-alone` if it wants a sound.
4. **Silence**: the face, `holding`, 1.2 to 1.6 s, no bubble.
5. **A short line**, or none. Then on, with a slower tick than before.

Seen in 慢半拍, act 1: `workdays`, `stops`, `turns-over`, `hand-back` (first picture in SKILL.md, second row). What spoils it: a whole table instead of one number, a line during the silence, a second big moment.

## Sound

It has to work without. With sound, it is a metronome or a music of the shop's own, small noises and voices that babble; nobody speaks words. `node <skill>/scripts/values.mjs sound` lists the cues and the moods of voices.

- `tick` is the lead's pulse: 60 calm, 96 usual, 130 pressed, 0 for the big moment. Change it two to four times an act.
- A shop with a `music` (in `shop.json`) has no `tick`. Its acts say how full the music is, from there on: `"music": 1` single notes, 2 a second voice, 3 everything, 0 nothing. Quiet for the big moment, 3 once at most, where the act turns. It steps back under a line and under the question by itself.
- `room`: where we are, from there on. It opens or shuts out the street, and gives an echo or takes it. A bare flat echoes, a finished one does not.
- `hush` silences all of it for one beat. The music comes back with the next beat, the street a little later.
- One or two cues a beat, on what is seen to happen. A cue has its own delay: put the thing's `after` near it, .2 to .5.
- `question` on the last beat of an act that ends open, also when that beat is the question to Tickloop.

## Lengths

| | Seconds |
| --- | --- |
| a line of 5, 10, 14 letters | 1.8, 2.7, 3.5 |
| the question on the telephone | 2.3 to 3 |
| something lands | 1.6 to 2.2 |
| the one thing | 2 to 3 |
| silence | 1.2 to 1.6 |
| the last picture | 2.5 to 3 |
