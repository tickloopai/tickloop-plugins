# Making it with the person

Somebody says 我想开店 and has no script. You lead, they decide. Talk in their language, in plain words; none of the words of this Skill (act, beat, record, register) are theirs.

- **One question at a time**, with two or three suggestions to choose from, made from what they have already said. 你定 is an answer too: then choose, say what you chose, go on.
- Never a form, never a list of ten questions. What you can find out yourself you do not ask.
- **Say nothing about their life that they did not say.** Every number, place and way of doing things in the story comes from them, or you call it invented in the same message. In a trial the plan had six tables; there were fourteen.
- The same for what they think and what they have not done: 你跑过几回？ and not 你没练过. Small inventions are named too, a sofa as well as a sister.
- **Offer only what the stage can show.** Before you speak of a scene, look at `values.mjs things` and `values.mjs houses`: there are no stairs, no sofa, no bed, no cars. Say at once what will stand for it, not after their yes. Faces have no wrinkles, and a `cap` has the colour of the coat; say so before you draw somebody of their age.
- Health, law and money: the shop shows what they asked and did. You give no advice, and never invent what a doctor or an office said.
- A word they cannot know is explained where it first stands. Tickloop: 一个能聊天的 AI，网页上打开，像发微信一样问它，它也能帮你做表、写东西。 A rehearsal: 先演个样子给你看，回答空着，真问过再填。
- They change the subject: take it without a word about the work done. Keep the person they chose, if they still like them, and begin again at step 1.
- After each step say in two lines what stands now, and what comes next.
- They may stop, change or take back anything. What is on paper changes easily, what is staged costs more: so ask before you stage.

## 1. What do they want to get done?

你最近想办成的一件事是什么？工作上的，生活里的都行。 Only this. Then, one by one and only what is missing: who waits for it, by when; what stands in the way; how one will see that it is done.

Say it back as one sentence in **their** words, and hold it against the two tests of [story.md](story.md), "Where it begins". It is too large (我想创业): ask for the part of this week. It is only a feeling: ask what they would do about it tomorrow. It is about AI itself: ask what they need it for.

If it is about their job, ask once before step 2: 下班以后还想看这个吗？ Some find out only when the people stand there.

**It passes when** they say 对，就是这个.

## 2. Who plays them?

Three ways, all equally good:

| They want | You do |
| --- | --- |
| somebody of the town | choose four to six (`node <skill>/scripts/people.mjs who`) who fit by age, trade and manner; draw them, `node <skill>/scripts/people.mjs all <picture> <id> <id> …`; show the picture with one line on each |
| that one, under another name | `node <skill>/scripts/people.mjs into <shop> fangyuan xiaozhou 小周`: a new id in `people` of `shop.json`; looks and voice come along |
| somebody of their own | ask for three things only: 多大年纪、做什么的、身上总带着什么. Take the nearest in the same way and change in `shop.json` what differs; draw them, `node <skill>/scripts/people.mjs all <picture> <id> --shop <shop>`; show the picture; change until they say yes |

- Anybody of the town may be the lead of anybody's shop, **but nobody of 慢半拍**: 林夏 and the others there belong to their own shop, under their name and under any other. Do not offer them. Under their own name they keep looks, voice and manner, and nothing in the shop contradicts what one knows of them; for more freedom take another name.
- One more limit, only for a shop that is to **apply for a place in Tickloop 小镇** itself: its lead is not 岑安, who leads an official shop. The same looks under another name are fine. So when they choose 岑安, ask once: 以后想申请进小镇吗？
- `people` belongs to this shop. The Skill's register is not changed by it.
- Their own name is their choice: say once that whoever gets the link will read it. No name of anybody else who exists, no real company; offer an invented one.
- Where it plays: suggest one house that fits, `node <skill>/scripts/values.mjs houses`.
- Two or three others at most: somebody who hurries them, somebody who helps. Suggest them.

## 3. The way, act by act

**First the facts the plan rests on**, one at a time, and only those it needs: how many (几桌、几个人、多少钱), by which day, where it goes on (群里、电话、一张表). Then say **what they will have to do themselves**, before they agree to anything: whether you hold the talk or they do, with their own account, that it uses some of its allowance, and that you lead them through it. Asked what it costs, say what is true: it goes off the allowance of their plan, how much nobody knows before; begin with one question and look at what it used, on the page 用量 in Tickloop; pay nothing for this. Asked who sees it: they alone, until they share the link, then whoever has it.

Suggest three acts, one line each: what goes wrong, what they find out, how one sees that it is done. Then **every act needs one of two things, something that was really made or a talk with Tickloop that was really held.** An act with neither is not staged. Go through them in order:

1. 这一步你手上有什么？ A list, a chat, a plan, a photograph of a page: what they really have. Names and numbers of others are changed before anything is sent anywhere; show them what you changed. 都在脑子里: they tell it, one thing after another as it comes, titles instead of names (二姨、三舅); or you invent the file whole and say so. Many take the second; it is as good.
2. 这件事你已经和 Tickloop 聊过，或者做出过什么吗？ Their answer decides, not you. A work stands alone only if they had it before you asked; one still to be made is asked of Tickloop, in a talk. Never make it yourself to spare them the talk or its allowance.
   - **A talk**: with `ChatRead` you read it by its id; else they paste it, whole. Read all of it; look for the sentence or number that made them do something else.
   - **A work, and the talk in which it was made**: the same, by that talk.
   - **A work without a talk**, or with one they do not want to show: the act stands on the work alone, and nobody asks in it. They need a picture of it and, if it is to be opened, its address.
   - **Nothing yet**: write the first question together, in their words, and hold the talk ([making.md](making.md), step 2). With the tools you hold it, and say before you begin that it uses their allowance; without them they do. Somebody who has never used it is led one step to a message: open the page and sign in; a new Chat; paste this; send, wait until it is finished; copy the whole talk, question and answer, and paste it here. The share link comes at the end, when the act is right.
3. 看到这个，你接下来做了什么不一样的？ Their answer is the end of the act. 没什么 means that the act has no turn yet: ask on in the talk, or take another question. Never invent an effect for somebody who tells their own story. For an invented lead, or before the talk is held, **you suggest it** and say that it changes if the answer is another one.

A later question of the same talk may carry the next act. The same answer may not carry two.

Write the plan down and show it, before any stage. At most twelve letters to a cell. Under the table three short lines, no more: 编的有……；要你做的是……；开头你会看到……. Then the question whether it is right. Nothing may come up after their yes that they should have known before:

| | 出了什么事 | 问 Tickloop，或拿出什么 | 之后 |
| --- | --- | --- | --- |
| 一 | 翻着群数三遍，三个数 | 一共来多少人？（还没问） | 名单贴上墙 |
| 二 | 以为家家都在变 | 哪几家改过？（还没问） | 只在群里 @ 三家 |

A question not yet asked counts as a filled cell and is marked 还没问; its act stays a rehearsal, for their eyes only, until the talk is held. The whole questions, and every number you invented for the files, are shown to them before anything is sent.

**It passes when** no cell of the third column is empty and they say yes.

## 4. Staging, with them

Go on with [story.md](story.md) from step 2 for the turn and the lines, lay out the workspace (SKILL.md), then the loop for one act. **One act at a time**: stage it, look at it yourself, then show them the phone sketch and ask one thing: 这一幕像你想的吗？ The next act begins when this one is right.

At the end they see everything that is quoted, every number and picture, and strike what they like. Then save it as a 店 and give them the link ([making.md](making.md), 6). Sharing is their press.
