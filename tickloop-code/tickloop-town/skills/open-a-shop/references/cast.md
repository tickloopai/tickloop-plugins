# The register: who lives in the town

Everybody with a face has one entry in [cast.json](cast.json), keyed by the id the stage uses (方圆 is `fangyuan`). Before you invent anybody read it, or `node <skill>/scripts/people.mjs who`, one line for each whom another shop may use. Whoever keeps the town adds newcomers there; somebody opening a shop writes theirs into `people` of `shop.json`. This file holds the rules only, so that no look is written twice.

## An entry

- **The person**: `age`, `trade`, `city`, `character` (one sentence, seen in what they do), `carries`, `speaks`, `knows` (ids), `shops` (titles). `null` means that no act has said it: whoever needs it first decides it.
- **The look and the voice** of somebody who has played on the stage are the stage's: `stage/people.json` and its voices. The others have theirs in `cast.json`, in the same fields: `tall`, `coat`, `hair`, `style`, `build`, and where worn `scarf`, `tie`, `glasses`, `moustache`; `voice`. `node <skill>/scripts/people.mjs all <picture> [<id> ...]` draws anybody, and `values.mjs people` and `houses` name styles, builds and paints.
- **`wish`**: a look the stage cannot draw yet. The look fields then hold the nearest it can. A story must not hang on a wish that nobody has agreed to build.

Figures without a name are free to stand in any crowd: `hurry-1` to `hurry-3`, `runner-1` to `runner-3`, `student-1` to `student-4`, `client`, `row-1` to `row-6`. They never become a lead.

## Whom a shop may use

- **Nobody of 慢半拍.** 林夏, 妈妈 (`mama`, `mama-here`), 上一家 (`landlord`), 小穗, 小川, 阿柚, 周老师, 阿澈 and 小满 belong to that shop, under their name and under any other. The stage knows them and does not stop you; this rule does. For somebody's mother, landlord or teacher take another person.
- **Somebody else whom the stage knows** (`values.mjs people` lists them): write their id into the act, nothing more.
- **Somebody of `cast.json` whom the stage does not know**: `node <skill>/scripts/people.mjs into <shop> <id>` writes looks and voice into `people` of `shop.json`.
- **Their looks under another name**: `node <skill>/scripts/people.mjs into <shop> <id> <new id> <name>`. They are somebody else then, and belong to that shop alone.
- **Under their own name** they keep looks, voice, manner and what is known of them. A shop that applies for a place in the town may not have the lead of an official shop, 岑安, as its lead.

## A newcomer

1. **Name.** Not in the register, and nobody known: think of the name together with the trade before you take it. Two or three letters, easy to say, no pun on the product.
2. **Silhouette first.** Choose `style`, `build` and the thing carried so that the figure is known in one colour. Compare with everybody who can stand in the same picture, then with the leads.
3. **Colour second.** There are more people than paints, so a coat may come again. Coat, hair and build together may not. In one picture avoid the same coat twice. The neck stands out against the coat.
4. **Look at 60 px**: `node <skill>/scripts/people.mjs near <id> --shop <shop>` names those too much alike, whom you made them from as well; `people.mjs small <picture> <id> <their ids> --shop <shop>` draws them by day and by night. Two who are near never stand in one picture.
5. **Only what the stage has.** A `round` body swallows a tie and cuts through `papers` held before it: give it a scarf or nothing. `cap` takes the colour of the coat: a yellow helmet over a red coat is a wish.
6. **A voice.** Whoever speaks and is not among the `voices` of `values.mjs sound` needs `voice`, and `check.mjs` names whoever has none: `pitch` in hertz, `pace` in seconds a letter, `mouth` (smaller is a larger person), `range` (ups and downs), `breath`. Start from the person nearest in age and manner, then move them apart. Somebody only heard on the telephone may have nothing but a name, in the act's `called`; the stage lends a voice.
7. **How they speak** is part of the look. Cover the names in the script: one should still know who it is.

## Near pairs, and what keeps them apart

- 何苗 and 老白 (both `leaf`): brown curls against short pale hair, glasses and moustache.
- 赵小跃 and 学徒 (both `blue`): curls and a tray; the smallest, in a cap like his master's.
- 老秦 (`brick`) and 装修师傅 (`sun`), both in a cap with a moustache: colour, and `plain` against `round`.
- 罗一一, 米粒 and 最小的那个, all with plaits: the scarf and a grown woman's height; two children in `pink` and `sun`.
- 姜禾 and 许敏, both with a bun: `grey` under a blanket against `red`.
- 丁丁 and 馒头铺大姐, both `round`: too near at 60 px, never in one picture.

## A guest from another shop

Keeps name, look, thing and way of speaking. They bring one thing from their own story and never explain it, and know only what they could know by then: 小伍 may come by with a cup, he does not tell how the meetings ended. In your report say who was a guest and whom they met: whoever keeps the town adds it to `shops` and `knows`.
