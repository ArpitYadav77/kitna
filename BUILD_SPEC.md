# KITNA? — build spec

A daily guessing game. Three Indian products a day, guess the MRP printed on
the pack, scored on how close you got. One attempt. Shareable grid at the end.

Everyone in the country gets the same three products on the same day.

*(Name options: Kitna?, MRP, Daam, Kitne Ka?. "Kitna?" is used throughout.)*

---

## 0. Read this first — the thing that can kill the project

**You cannot use product photos from Amazon, Flipkart, Blinkit, or brand
websites.** Those photographs are owned by whoever shot them. Using them in a
game you monetise is straightforward copyright infringement, and the realistic
outcome is not a lawsuit — it is a takedown that removes your game on the day
it finally gets traffic.

**What you do instead: photograph the products yourself.**

That sounds like a burden. It is actually your advantage. Your own photos on a
plain background, shot on a phone, look handmade and Indian and real in a way
that scraped catalogue images never will — and that look is *better* for
Reels, not worse.

Rules to follow, all of them easy:

- Photograph only products **you have bought or own**. A plain white or single
  colour background, good daylight, phone camera. That is enough.
- **Ask before photographing inside a shop.** Most kirana owners will say yes
  if you explain and show them the game. Many will find it funny and help.
- Brand names and logos *appearing in your photo of the real product* is fine.
  You are stating a fact about a real product, the same way a price-comparison
  site does.
- **Never** use a brand's logo as your own branding, in your app icon, or in a
  way that suggests the brand endorses you.
- Put a contact email in the footer. If a brand ever objects, remove that
  product the same day and move on. One product is not worth an argument.
- If you ever take money to feature a product, **label it as sponsored on the
  card itself**. A price game that quietly takes payment to choose products is
  deceiving the player about the one thing the game is for.

**And the second thing that can kill it: wrong prices.** The whole premise is
"the number on the pack is the truth." Ship one wrong price and the first
commenter who owns that product says so in public, and the game's credibility
is gone. `src/products.ts` has a `verified` flag and the code refuses to serve
unverified products. Do not route around it.

---

## 1. Why MRP and not "the price"

MRP is printed on the pack by law, it is the same across the country, and
anyone holding the item can check it. A market price would vary by shop, by
city and by day — and every player who got a different number would be
*correct*, which makes the game unplayable.

Say "MRP" everywhere in the UI. Never "price".

---

## 2. What is already built for you

Three files, written and tested:

| File | What it does |
|---|---|
| `src/scoring.ts` | Relative-error scoring, bands, hot/cold feedback in Hinglish, the share grid |
| `src/daily.ts` | Date → day number (IST), deterministic product selection, no repeats |
| `src/products.ts` | Catalogue schema, 24 seed entries, the verification gate |

### Decisions inside them, and why

**Scoring is on relative error, never absolute.** ₹10 off on ₹20 biscuits is
terrible; ₹10 off on ₹2,000 shoes is excellent. Tested: the same percentage
scores identically at ₹10, ₹20, ₹500 and ₹2,000.

**The curve is cubic, not linear.** A linear curve made a 40%-off guess feel
nearly as good as a 10%-off guess, which killed the tension. Now 5% off scores
86, 10% scores 73, 25% scores 42, 40% scores 22.

**There is a ₹1 absolute tolerance.** Pure percentage scoring was brutal on
cheap items — guessing ₹6 for a ₹5 Parle-G is a 20% error and scored as a near
miss, even though you were one rupee away and nobody could do better. Within
₹1 is now always a bullseye.

**The day rolls over at midnight IST for everyone**, not at the player's local
midnight. Otherwise anyone can get tomorrow's puzzle by changing their clock,
and at any given moment your audience is split across two different puzzles —
which breaks the one thing a daily game needs.

**Products are drawn from a shuffled permutation, not picked at random.** A
naive random pick repeats products within the first fortnight and players
notice. Tested over a 90-product catalogue: all 90 used in 30 days, zero
repeats.

**The share grid contains no prices and no product names.** If the grid leaked
answers, nobody could play after seeing a friend's post. A daily game cannot
survive being spoilable.

---

## 3. The content treadmill — the actual hard part

The game is a week of work. **The content is forever.**

Three products a day is 1,095 products a year. Here is the real maths:

| Verified products | Days of content |
|---|---|
| 30 | 10 days |
| 90 | 30 days |
| 270 | 3 months |

**Do not launch below 90.** Launching with two weeks of content means running
out exactly when the game starts working.

**The batch session.** Set aside one Saturday. Go through your kitchen,
bathroom, desk and bag. Photograph everything with an MRP on it against a
white sheet by a window. Type each MRP straight off the pack. One afternoon
gets you 50–80 products comfortably. Do that twice and you have launched.

**Monthly top-up.** Two hours a month keeps you ahead. Put it in your calendar
now, because the month you forget is the month the game dies.

**Later: let players submit.** A form that takes a photo and an MRP. You still
verify every one before it goes live — the `verified` flag exists for exactly
this. Do not build this until the game has an audience.

**Mine the hard ones.** The products that make people argue in the comments
are worth ten easy ones. Saffron per gram. A USB cable. Anything from a
pharmacy. Anything imported. These are what the Reels are made of.

---

## 4. Setting up, from nothing

If you have never done this, here is every step.

```bash
# 1. Install Node.js 20+ from nodejs.org if you don't have it.
node --version        # should print v20 or higher

# 2. Make the project
mkdir kitna && cd kitna
npm create vite@latest . -- --template vanilla-ts
npm install

# 3. Drop in the three files you were given
#    src/scoring.ts, src/daily.ts, src/products.ts
#    and BUILD_SPEC.md at the root

# 4. Make it a git repo
git init && git add -A && git commit -m "start"

# 5. Run it
npm run dev           # opens on localhost:5173

# 6. Open Claude Code in this folder and paste the kickoff prompt below
```

Deploying later, when you have something: push to GitHub, go to vercel.com,
import the repo, done. Free, and it gives you a URL. Buy a domain when you are
ready to tell people about it, not before.

---

## 5. Stack — use exactly this

| Layer | Choice | Why |
|---|---|---|
| Build | Vite + TypeScript | — |
| Framework | **None.** Vanilla TS. | Three screens and a number input. React is more code than the game |
| Styling | One `styles.css` | — |
| Backend | **None.** The catalogue ships in the client | Free to run, cannot fall over, no database |
| Storage | `localStorage` for streak and today's result | No accounts, ever |
| Images | Your own photos, WebP, 800px wide | — |
| Hosting | Vercel free tier | — |

**Portrait-first. 9:16. Always.** This game lives or dies on screen
recordings posted to Reels. If it is designed for a desktop window, every clip
you post is a letterboxed strip and the channel does not work. Design for a
390×844 phone and let desktop be a centred column.

---

## 6. Build milestones

One at a time. Each has an acceptance test. Do not let the agent run ahead.

### M0 — One round, ugly
A product name and image, a number input, a submit button. On submit, call
`scoreRound` and show the score and the actual MRP.
**Accept:** you can guess one hardcoded product and see a sensible score.
**Do not build:** three rounds, daily logic, styling, sharing.

### M1 — The three-round game
Wire up `productsForDay(PRODUCTS, dayNumber())`. Three rounds, running total,
`feedbackLine` after each guess, result screen at the end.
**Accept:** a full three-round game plays through to a total out of 300.

### M2 — The reveal
This is the whole feel of the game, so it gets its own milestone. After each
guess: the number counts up from the guess toward the real MRP, the band
colour fills in, the Hinglish line lands. It should take about 1.5 seconds and
feel like a slot machine stopping.
**Accept:** the reveal is satisfying enough that you want to play again. If it
isn't, keep working — this is the dopamine, and nothing else in the game
supplies it.

### M3 — Once a day, and the streak
One attempt per day, stored in `localStorage` against the day number. After
playing, the screen shows your result, your streak, and a countdown to
tomorrow. Returning the same day shows the result, not a new game.
**Accept:** you cannot play twice. Changing the device clock forward shows
tomorrow's puzzle but does not restore today's attempt.

### M4 — The share grid
A Share button that copies `shareGrid(...)` to the clipboard and offers the
Web Share API on mobile.
**Accept:** you finish a game on your phone, tap Share, and WhatsApp opens
with the grid ready to send.

**M4 is the growth engine, not a feature.** Everything before it is a game
only you play. If you cut anything, do not cut this.

### M5 — Looks like something
Portrait layout, one strong typeface, the band colours, a logo you drew in ten
minutes. It should look like somebody made it on purpose.

### M6 — Only if it is working
Endless practice mode (does not affect the streak), categories, a weekly
roundup. Build none of this until people are coming back on their own.

---

## 7. Kickoff prompt for Claude Code

```
Read BUILD_SPEC.md and the three files in src/ (scoring.ts, daily.ts,
products.ts). They are the tested core of a daily guessing game. Do not edit
them — build the game around them.

Do not write code yet. First:

1. Summarise Milestone 0 and its acceptance test in under 10 lines.
2. Tell me what in the spec is ambiguous or technically wrong, and ask.
3. List the exact files you will create for Milestone 0 only.

Then stop and wait. Build ONLY M0 when I say go. Do not start M1 until I say
M0 passed on my phone.

Hard constraints: vanilla TypeScript, no React, no backend, no database, no
accounts. Portrait 9:16 layout designed for a 390x844 phone. All state in
localStorage. Never display a product where verified is false.
```

---

## 8. The Reel playbook

The game and the content are the same thing. You should never have to think
about what to post.

**The format that works:** film the product, say "comment your guess", hold on
the product for three seconds, then reveal the MRP with your own reaction.
Thirty seconds. One product. Post daily.

**Why it works:** you are not advertising a game, you are making the exact
content people already stop for — then the caption says *"full game in bio,
3 new products daily"*.

Things that measurably help:

- **Post the arguments.** The product where everyone guesses ₹200 and it is
  ₹45 is worth ten easy ones.
- **Comment your guess before watching the reveal** drives comments harder
  than any call to action, because people want to be on record.
- **Ask other people.** Film your family, your hostel floor, a shopkeeper.
  Reaction footage outperforms you alone, every time.
- **Your own share grids in Stories**, daily. Low effort, shows the streak,
  and makes the game look alive.
- **Reply to every comment for the first month.** The algorithm rewards it and
  you will learn which products are good, which is your actual content
  strategy.

Film in portrait, obviously. Record the game screen on your phone, not a
laptop.

---

## 9. Money — read this honestly

**This game will not make ₹10,000 a month for a long time, and possibly ever.**

A daily web game with no accounts and no in-app purchase monetises through ads
only, and AdSense on a site this small earns in the hundreds of rupees. To get
meaningful ad revenue you need traffic in the tens of thousands of sessions a
month, and you will not have that for months.

The portals do not fit either. CrazyGames and Poki want session-based arcade
games people replay for twenty minutes. A one-attempt-per-day game is the
opposite shape. You could build an endless practice mode and submit *that*
separately — worth doing eventually, not now.

So be clear with yourself about what this is: **an audience machine.** If it
works, you get an Instagram following of Indians who like your taste and trust
your work. That audience is what makes the shaadi pack, the birthday videos
and everything else on your build calendar actually sell — because the hardest
part of those was never the building, it was the first hundred customers.

Judged as a business on its own, this is a weak play. Judged as the top of the
funnel for the things that *do* make money, it is a strong one. Build it with
that in mind, and do not be disappointed when the ad revenue is ₹300.

---

## 10. Launch checklist

- [ ] 90+ products with `verified: true`, each price read off the actual pack
- [ ] Every image is a photograph you took
- [ ] Contact email in the footer
- [ ] Plays correctly on a real Android phone, in portrait
- [ ] Share grid pastes correctly into WhatsApp
- [ ] Streak survives closing and reopening the browser
- [ ] You have 14 Reels already filmed, before day one
- [ ] You have put the monthly photo session in your calendar

That second-to-last one is the one people skip. Launching a daily game with no
content buffer means you spend week one filming instead of talking to the
people who turned up.
