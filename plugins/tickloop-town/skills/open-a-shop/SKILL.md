---
name: open-a-shop
description: Open a shop in Tickloop 小镇, the town of stories - a small 3D series of acts (25 to 40 seconds each) about something an ordinary person wants to get done, at work first but not only, in which an invented person has a small trouble, asks Tickloop, and something really made changes what they do. Use when somebody wants to open a shop (开店), write or stage an act (写一幕、排一幕), add a person to the town, or turn a talk or a work into a story. Covers the story, the register of people, the look, the camera, the talks, and saving it in Tickloop as a 店. Not for stories about AI itself or about feelings alone with nothing to get done, a flat page, a slide deck or a film.
---

# Open a shop

The town is called **Tickloop 小镇**, in every text and on every sign. A shop is one person, one trouble, and three acts or more on the town's own stage: a street in 3D, drawn live, 25 to 40 seconds an act. **What is played is invented; what is on the screen is real**: a talk that was held, a work that was made.

![An act, beat by beat, on a phone](pictures/an-act.webp)

**What the town tells of: something an ordinary person wants to get done.** Work comes first, but not all of it is work: doing up a flat, a wedding, the first marathon belong here as well, if there is a way of things to do and an end one can see. Whoever watches thinks within five seconds: 我也有这件事, and can do the same that evening with their own papers. AI itself is never the subject; what is new about it comes in only where it happens to somebody at work. The one exception is the house of Tickloop, which tells why it was made. 慢半拍 is a woman who gives up her job and opens a café with 300,000: where, for how much, what to call it, whether it pays. 第六次会 is an office that holds five meetings about one door, and the idea that nobody heard. Not a story of feelings alone, a quarrel or a longing with nothing to get done.

Everything goes into data. You write JSON; the stage draws it. You never write drawing code, and you never copy a value of the stage into your head or a file: ask `scripts/values.mjs`.

**What the scripts need**: `node`, 22 or later, and nothing else; no network and nothing to install. Pictures with letters in them need a Chinese font on the machine; checking and building do not. In the commands `<skill>` is the folder of this file and `<shop>` the folder of the shop. `<skill>/stage/` is the town's own stage: use it, never change it.

## First: is Tickloop Artifacts there?

Before any work on a shop, look through your tools for `ArtifactRead` and `ArtifactEdit`. If you have a tool search, search for them once before you call them missing. If they are missing, **stop here** and tell the person what to do:

- In Codex, all in one go: in a terminal, run `codex plugin add tickloop-artifacts@tickloopai`, then `codex mcp login tickloop-artifacts` if they have not signed in to it yet, and begin a new session.
- Elsewhere: the Tickloop Artifacts plugin is missing, off or not signed in. Tickloop Code has Artifacts built in: there the person is not signed in to their Tickloop account, so never send them to install the plugin.

Only starting a talk with Tickloop, reading it or asking on in it needs none of these tools: do that without them.

## The way through

**Somebody wants a shop and has no script: begin with [together.md](references/together.md).** It leads them from the thing they want to get done to a lead they choose and a plan, act by act. Steps 1 to 3 below are then done together with them.

Do them in this order. Do not begin a step before the one before it passes its test.

| | Step | Read | It passes when |
| --- | --- | --- | --- |
| 1 | The story, all acts | [story.md](references/story.md) | a stranger retells the turn |
| 2 | The people | [cast.md](references/cast.md) | `people.mjs near <id>` names nobody they could stand beside |
| 3 | The files, and the talks held: by you if you have the tools for it, else by the person | [making.md](references/making.md), 1 and 2 | the number or sentence of the turn is in the record |
| 4 | The workspace | below | `build.mjs` builds the skeleton |
| 5 | One act: write, check, sketch, look | [stage.md](references/stage.md), [camera.md](references/camera.md), [look.md](references/look.md) | the list under "Look at it" |
| 6 | The next acts | the same | the same |
| 7 | Strangers who see the pictures and not the script | [story.md](references/story.md), step 7 | nobody answers wrongly, and what two of them stopped at is mended |
| 8 | The whole shop: pictures, cards, a browser, then ask | [making.md](references/making.md), 3 to 5 | `doubts.mjs --to-share` finds no fault, and the person said yes |
| 9 | Save it as a 店, also after every later change | [making.md](references/making.md), 6 | `changed.mjs` names nothing more to send, and the person has the link |

Nobody there to be a stranger: a fresh subagent that gets the pictures alone is the next best, and your report says so. Not even that: say that the step is open.

**A figure or a draft you drew is shown to the person before you ask whether it is right**: the picture itself where your client can, else the file's full path. If you cannot look at pictures, say so and name what to look for: words cut off at a board's edge, two people who look alike.

Asked for one act of a script that exists: read the script, then **step 2 for everybody who speaks**, also a boss without a name, then step 4. No talk held yet: go on with a **rehearsal** (step 4 makes one), say so in every report, and show it to nobody but the person.

## The workspace

One folder, called by the id of the shop, and in it only the shop:

| | |
| --- | --- |
| `shop.json` | who the shop is, `people` of its own, and its acts in the order they are played |
| `acts/<act>.json` | how the stage plays the act, beat by beat |
| `records/<act>.json` | the talk the act quotes, every turn whole |
| `works/`, `screens/` | pieces of the finished works seen in an act; the whole works for the big screen. WebP |
| `cards/<act>.webp` | the picture of the act in lists and link previews |
| `saved.json` | what of it Tickloop has; `changed.mjs` writes it, never you |

What else you make, the script, the files for the talks, the answers as they came, lies beside this folder, not in it.

1. Write `<shop>/shop.json` after [stage/sample/shop.json](stage/sample/shop.json), which has one act of each kind, without its `sample`, `replay`, `cover`, `picture` and `work`: the last two are named when they are made, the `replay` when the talk is shared. `node <skill>/scripts/values.mjs houses` names houses, states and paints, and the words a state needs. Somebody of the town comes in with `people.mjs into` ([cast.md](references/cast.md)). Lengths: the shop's `name` and `trade` at most 8 letters each, for its sign, and its `line` 24; an act's `id` at most 59, for the names of its files; `title` at most 12 letters, `summary` 40 to 80; what somebody is called, in `people` or in an act's `called`, 25. `"runs": true` lets the shop play on: some seconds after an act the next one begins by itself. Use it for one story told in order; leave it out where each act stands alone. What every field may hold stands in `stage/shop-check.mjs`; you seldom need it, for the check names the act, the field, what is wrong and what to do.
2. `node <skill>/scripts/open.mjs <shop>` makes the folders and starts every act as [skeleton.json](references/skeleton.json), twelve beats with the shots already set. Run it again when an act is added; it never touches what is there.
3. Build it once: `node <skill>/stage/build.mjs <shop> --to <page.html>`.

**Two kinds of act, told by `asks`.** With `asks`, the whole question as it was sent, the act stands on a talk; `says` is the same question shortened with …… to 40 letters, and it needs no `work` if the talk made none. Without `asks` it stands on a work alone: nobody asks Tickloop in it, and nothing is quoted. An act needs one of the two ([making.md](references/making.md)).

`still missing` is what a whole shop has and this one lacks so far: use it as your list. Something the stage cannot do is a wish: write it down in your report, and play the act without it.

## The loop for one act

As often as you like; each takes seconds and needs no browser:

```
node <skill>/scripts/values.mjs [people|things|houses|light|sound]       every name an act may use
node <skill>/stage/check.mjs <shop> <act>                                names, lengths, letters, quotes, what a thing needs; what goes wrong while it moves
node <skill>/scripts/doubts.mjs <shop> <act>                             empty shots, hidden panels, small letters
node <skill>/scripts/sketch.mjs <shop> <act> <picture.webp> phone        every beat as a picture; then: wide
```

The first thing `check.mjs` refuses stops it: mend that, run it again. A `FAULT` and a `FAIL` are mended. A `look` is judged with your eyes. **Then open the sketch and look at every beat.** An act nobody looked at is not written yet. It shows one moment of each beat, late in it; for a movement look at others: `--at .3 --only coffee-flies,nobody-hears`. The sketch has no shadows, its letters are those of the machine, and it does not show what the page adds: the money and the days in the corner, the visitor's own line. Eyes that are shut may be a blink: look at another moment.

### Look at it

- The first picture shows the trouble without words.
- After five seconds: does somebody who works in quite another trade think 我也有这件事? Could they do it tonight with papers they have?
- Every beat has one thing to look at, and it is large. On a phone a face fills half the width in a close shot.
- Nobody and nothing is cut off, stands in another, or hides behind a bubble or the dark bands (the page's keys lie there).
- Cover the bubbles: can the turn still be told?
- Whatever comes or goes is seen doing it, on the phone too.
- Add up the numbers one sees together: they agree with the next one, or a line says why not.
- The big moment is the largest and quietest picture of the act.
- Beside an act of 慢半拍 (above) it looks like the same series: same distance to the faces, same amount of things, same light.

## Rules that are never bent

1. Words to or from Tickloop are in the record, letter for letter; …… for what is left out. What people say to each other is invented. **The talk comes first and the act follows it**: when it says something else, the act changes. No talk is held again to suit a picture.
2. **Tickloop states a fact; the person understands it** and then does something else because of it. Nobody says how good it is.
3. **Every act stands on a work or a talk with Tickloop**, really made or held; an act with neither is only rehearsed. If the script asks only in the next act, the last beat here is the question being sent, and the answer opens the next one.
4. **A shop stands in this town** and tells of something an ordinary person wants to get done, work first but not only; never of AI itself (only the house of Tickloop may). Each shop is a street of its own. Its people live in the same town, know people of the other shops and may come by as guests: the register ([cast.md](references/cast.md)). When an act is over, one thing it left stays in this street, and the later acts of the shop show it.
5. At most 14 letters a line, one bubble at a time; it works without sound.
6. The people of the town keep their looks and their manner. A name is used once. The people of 慢半拍 belong to 慢半拍: no other shop shows them, nor their looks under another name.
7. No real company, person or school (their own name is the person's choice); no private data. A rehearsal is never shared.
8. It stays with the person who asked for it until they have seen it and said yes. Sharing a talk, a work or the shop is their own press on the web page, never yours.
