# dizainas

Vienas Claude Code dizaino skillas vietoj daugybės atskirų. Jis pats nusprendžia, kuris dizaino vadovas veda kiekvieną etapą: kryptį, kūrimą, UI animacijas, scroll animacijas ir galutinę patikrą.

![Motion Kit demo](assets/demo.png)

## Kas viduje

- **Kryptis ir UI:** impeccable, taste, soft, UI UX Pro Max (paletės, šriftai, UX taisyklės), cinematic-ui, 58 MotionSites technikos, Magic UI, Vercel interfeiso taisyklės.
- **Animacijos:** Emil Kowalski animacijų skillai, oficialūs GSAP skillai, Three.js, LottieFiles judesio principai, 152 taisyklių UI wiki.
- **Motion Kit:** savas UI ir scroll animacijų rinkinys be jokių priklausomybių, du failai. Pinned scenos, horizontalios sekcijos, kortelių krūvos, kadrų sekos, parallax, tekstas, meniu, dialogai, tempiami lapai, toast'ai ir kt. Atsidaryk `motion/kit/demo.html`.

## Įdiegimas

```bash
git clone https://github.com/tadasendriukaitis/dizainas ~/.claude/skills/dizainas
```

Papildomos bibliotekos (MotionSites pavyzdžiai ir transitions.dev). Jų autoriai leidžia jas naudoti, bet ne platinti, todėl jos parsisiunčiamos tiesiai iš jų:

```bash
bash ~/.claude/skills/dizainas/scripts/fetch-extras.sh
```

Pradėk naują chatą ir parašyk `/dizainas padaryk landing page kavinei`. Skillas įsijungia ir pats, kai prašai svetainės, appso ar animacijų.

Savo taisykles surašyk faile `my-rules.md` (pavyzdys yra `my-rules.example.md`). Atnaujinimai jo neliečia:

```bash
git -C ~/.claude/skills/dizainas pull
```

## Autoriai

Dauguma turinio sukurta kitų žmonių, jų licencijos išsaugotos. Visas sąrašas: [THIRD_PARTY.md](THIRD_PARTY.md). Skillo režisūra ir Motion Kit: MIT.

---

## English

One Claude Code design skill instead of a dozen. It decides which guide leads each stage: direction, build, UI animation, scroll animation, final checks. It bundles impeccable, taste, UI UX Pro Max, cinematic-ui, MotionSites techniques, Emil Kowalski's animation skills, the official GSAP skills, Three.js guides and more, plus **Motion Kit**, a dependency-free set of scroll and interface animations with a live demo and browser tests.

Install with the `git clone` line above, start a new chat, and type `/dizainas build a landing page for a café`. Run `scripts/fetch-extras.sh` for two libraries that may be used but not redistributed. UI UX Pro Max search needs Python 3. Credits and licences: [THIRD_PARTY.md](THIRD_PARTY.md).

Run the tests:

```bash
npm i --no-save playwright && npx playwright install chromium && node --test tests/*.test.mjs
```
