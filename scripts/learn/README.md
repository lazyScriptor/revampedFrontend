# The Learn guides

The book button in the top bar opens lessons for the screen that is showing. This folder keeps them right while the app changes.

| What | Where |
|---|---|
| The words of a guide | `src/features/learn/guides/<guide>.ts`, one file each |
| The list and order of guides | `src/features/learn/guides/index.ts` |
| Screens with no guide, and why | `src/features/learn/guides/noGuide.ts` |
| Pictures | `public/learn/si` and `public/learn/en` |
| How each picture is taken | `scripts/learn/pictures.mjs` |
| Which code each guide is about | `scripts/learn/screens.json` |

## You changed a screen

1. `npm run learn:check` lists the guides that may be out of date. It never blocks a deploy.
2. Take their pictures again (below) and read the lesson next to the screen.
3. `node scripts/learn/check.mjs --done <guide>` once it is right.

A renamed button needs nothing in the words: `[[common.save]]` in a lesson is the app's own word.

## Taking pictures

Only from a **made-up shop on this computer**. The pictures are public, and the tool refuses any other address.

```bash
npm i --no-save puppeteer-core
LEARN_URL=http://localhost:5173 LEARN_USER=… LEARN_PASS=… node scripts/learn/take.mjs si          # all
LEARN_URL=http://localhost:5173 LEARN_USER=… LEARN_PASS=… node scripts/learn/take.mjs en cu ex     # only those starting with cu, ex
```

The shop needs the people named at the top of `pictures.mjs`, a late bill, a broken machine, one being repaired and a few costs, with names in the language of the pictures. `FAIL … not on the page` means the screen changed: fix the picture's entry and check the lesson.

Pictures starting with `nb`, `bl`, `st`, `ss`, `lk` and `dc` were taken by hand before this tool. When one needs taking again, add its entry to `pictures.mjs`.

## A new guide

1. Write `guides/<guide>.ts`. Copy a short one, such as `expenses.ts`. It names its screens, plan feature (`feature`), right (`can`), a story of four pictures, the road and the lessons.
2. Add it to `guides/index.ts` and `screens.json`, and its pictures to `pictures.mjs`.
3. `npx vitest run src/features/learn` checks both languages, button words, pictures, and that every menu screen has a guide or a reason.

## How they are written

- Sinhala first, the way people speak in a shop. A 5th grader should understand it.
- The story says why: an ordinary day, the small mistake, what it cost, and the same day done right. Made-up people only.
- One action in each step. At most one warning about the thing that really goes wrong.
- Nothing true of only one shop: every shop reads the same lessons. Use `feature` and `can` for what some don't have.
