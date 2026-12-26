# The making: files, talks, pictures, checks, handing over

## 1. The files the talk is given

The person's own papers, as they would really look: a list, minutes, a chat, a plan. Rules for the numbers: [story.md](story.md), step 4. In short: **the file holds how to reckon, never the result**, and nothing that says "this is the important one".

- Invented throughout. No real name, company, telephone number, address or account; no picture of a real person.
- A script writes the rows and asserts every number that will be seen or spoken. Keep the script beside the files.
- Open each file once as the person would: does it look like something one has lying about?

## 2. Hold the talk

There are two ways, and which one is open depends on your tools. Look at your list of tools: does the server `tickloop-chat` give you `ChatStart`, `ChatRead` and `ChatAsk`? It comes with the plugin that has this Skill.

| | All three are there | One is missing |
| --- | --- | --- |
| Who talks | you, from the first question to the last | the person, on the web page, in a new Chat |
| You give | the question and the files | the person the question to paste, the files, and what must come out |
| You get | what `ChatRead` gives back, saved as it came | the whole talk, copied by the person: every question and every answer |
| When it is wrong | you ask on, or hold it again | you write the next sentence, the person sends it |

With the tools:

1. **`ChatStart`** with a `request_id` of your own and the first question as `message`. It answers `chat_id`, `url` and `status`. A new `request_id` for every new question; the same one, with the same words, when no answer came back or when you call again after supplying what was missing: it counts and costs once. Leave `tier` out unless the person named one. Without `project` the talk stands by itself.
   - **With files**: `files` is a list of `{"name", "size"}`, the size in bytes. The first call answers `needs_files` with an address for each. Send each file there from the shell, unchanged, then call again with **the same** `request_id`: only now the talk begins. Send nothing but the files made for this shop.
   - **`project`** only when the person named a Project of theirs, never one you chose: its id, its link or the name as they said it. The first call answers `needs_approval` with an address. Give it to them, 请打开这个网址，选好项目，点允许，好了告诉我; wait until they say so, then call again with **the same** `request_id`. What stands in the Project may come into the talk: look through the answer for it before the act quotes anything.
2. **`ChatRead`** with the `chat_id` and `wait_seconds`, at most 40, again and again while the status is `running`. `done`: go on. `needs_you`: the talk waits for the person; ask them to answer on the web page, then read on. `stopped`: it ended without a whole answer; say so.
3. Look at the work. Something is really wrong: **`ChatAsk`** with the `chat_id`, a new `request_id` and the `message`, and read as before. It takes `files` in the same way.
4. **Save the whole talk.** `ChatRead` gives the last question and answer only: call it again with the `before` it gave you until that is `null`, and save each answer of the tool to a file of its own, unchanged.
5. `node <skill>/scripts/record.mjs <shop> <act> <file> [<file> ...]` puts them together, compares with `total_exchanges`, and writes `records/<act>.json` in place of the rehearsal's. What the person added on the page while an answer was being written stands there as a turn of theirs, between the two parts of the answer.

Starting and asking go off the person's plan, reading does not. When a tool refuses:

| | |
| --- | --- |
| `allowance_used_up` | **stop**. Tell the person when it opens again, `resets_at`, and give them the address. Do not try again, do not go another way |
| `still_running` | read until it is done, then ask |
| `needs_you` | the person has something to do on the web page first |
| `not_found` | the `chat_id` is wrong, or the talk is not theirs |
| `tier_unknown` | leave `tier` out |

Without the tools: the person copies the talk, and you write `records/<act>.json` out of what they pasted, unchanged: `{"person": "<name of whoever asks>", "turns": [{"who": "<the same name>", "text"}, {"who": "AI", "text"}]}`, every turn whole. That is the one time a record is not written by the script; say so in your report.

The same for both:

- Connectors and memory off, so that nothing of the account comes in: what a shop shows is public. The tools neither show nor turn these switches, so before you begin ask the person to check that both are off in Tickloop's settings, in the Town plugin's section, and wait for their answer. A talk that has begun with one on is turned off on its own page. The account's own name must not appear.
- The first question word for word as in the script. Later ones only fix what is really wrong with what was made: look at the work first, then write the sentence.
- Wait until the answer is whole and the work is made. Half an answer is not a record.
- **Compare the numbers.** Every number the act needs, against the answer, against the work, and against the script that wrote the files (step 1). They agree in all three, or the talk does not stand.
- What must come out did not come out, and the answer is right: **change the act, not the talk**. Hold it again only when the answer itself is wrong or broken off, never for the sake of a picture or a line. **Never mend a work or an answer by hand.** Looks may differ; then the act follows the work.
- A failure of the tool is not an answer: say what failed. Never fill a gap with words of your own.

An act may stand on a later question of the talk: `asks` in `shop.json` is then that question, whole. Two acts on one talk each get the whole record.

**Sharing is always the person's own press on the web page.** You never share a talk or a work, also when a tool would let you. When the act is right, ask the person to look at the talk and the work and to share them; then write the two links into the act's entry in `shop.json`: `replay`, the shared talk (`https://…/s/…`), and `work`, the work (`https://…/artifacts/…`). Without a `replay` the page has no key 看它怎么做的; without a `work` none that opens it.

**A rehearsal** (no talk yet) is a record with `"rehearsal": true` and the question alone. An act may be staged on it up to the moment the question is sent. No `answer`, no number of a work. `doubts.mjs --to-share` refuses it.

**A work alone.** The person has something that was really made and no talk, or none they want to show: leave `asks`, `says` and `replay` out, give `work` and its picture. The turn is then something one can see in the work itself, a piece cut out of it. Nothing in the act says or hints how it was made, and the small line of act 1 is 人物和店是编的，作品是真做的.

**A talk alone.** Tickloop answered and made nothing that opens by itself: leave `work` out, and the page has no key that opens one. The act's `picture` is then a photograph of the talk, where the answer stands.

## 3. Pictures of the works, and the cards

Photograph the finished work at 1280 wide, light, without a mouse pointer, as PNG or JPEG. Then

```
node <skill>/scripts/photo.mjs <photograph> <shop>/screens/<act>.webp
```

and name it as the act's `picture` in `shop.json`: the big screen shows it after the act. Only a house of the kind `shop` may have a `sum` instead: `{"text", "line"}`, a number that was made and one sentence on it. Pieces for the act go to `works/`, and the act cuts out of them with `cut`; give `photo.mjs` a larger number at the end, such as 2400, for a picture that is cut small. Look at each: no account name, no half-loaded page. A piece shown in the act holds one number or one sentence.

You have no tool that photographs a page: ask the person for the pictures, one by one, and say what each must show.

`node <skill>/scripts/sketch.mjs <shop> <act> <shop>/cards/<act>.webp card` draws the card: the moment named in the act's `card`, without words, 1080 x 760. It is framed otherwise than the sketches: open it, and see that no head is cut off. Draw it again when the act changes. Places that show links cut some 95 pixels off its top and bottom.

## 4. Check, build, look

The loop of SKILL.md, until nothing fails and the sketch is right, phone and wide. Then compare by hand what no machine sees:

- every quoted line, number and name against the record and the work, one by one;
- what an act says against the other acts: days, sums, who was there;
- `node <skill>/scripts/people.mjs near <new ids> --shop <shop>`.

Then build the shop and see it in a real browser, every act on an upright and a wide window:

```
node <skill>/stage/build.mjs <shop> --to <page.html>
node <skill>/scripts/browser.mjs <page.html> <act> <folder> phone
```

`browser.mjs` uses a Chrome, Chromium or Edge that is on the machine, and says so when there is none. It names what goes wrong on the page and photographs every beat. The page is one file: the person can open it too, by a double click. Say which you did: a sketch is not a browser, and a browser on a computer is not a telephone.

## 5. Before anybody else sees it

In this order:

1. `node <skill>/scripts/doubts.mjs <shop> --to-share`: no rehearsal, no talk without its link, nothing missing.
2. **Private data.** Read the record, the shared talk and the work, all of it, files too: the person's name, their account, telephone numbers, addresses, people they know. Then the pictures with your own eyes. The built page holds what the acts show, not the records; whoever opens the shared talk reads all of it.
3. Show the person the list of every quoted sentence, number and picture. They may strike any.
4. Give them the page and ask, in words: may others see it, and who? **Sharing the talk, the work or the shop is their step.** A yes to the story is not a yes to sharing.
5. **Keep the folder of the shop and the built page**, and tell the person where both lie. <!-- 店 type: saving the shop as an artifact comes here --> Saving it in Tickloop as a shop comes with the artifact type 店, which is not there yet: do not put it into another type instead, and do not promise a date.

## 6. What to report

What was played on a held talk, what on a work alone and what on a rehearsal; what was checked by machine, looked at in a sketch, seen in a browser, seen on a telephone; the wishes for the stage; what a stranger said, and that a subagent is not the public.
