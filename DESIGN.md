# MoneyMate site: design notes

## Hero (rebuilt Dec 2026)

Brief: the opening read as a wall of text. Show the product working in the first three seconds,
with less copy. Keep the stack (static HTML, CSS, vanilla JS, Lenis), the brand, and the Swiggy
badge that is carried into the next scene.

### Concepts considered

| | Idea | Anchor | Signature | O/F/Fe/P |
|---|---|---|---|---|
| A. Material | Bank texts pour down a column; where they cross MoneyMate's reading line, each one turns into a clean entry | Indian banks send an SMS for every debit and credit, and MoneyMate reads them | two copies of one stream, clipped above and below a glowing line, so every message changes as it crosses | 4 / 5 / 4 / 2 |
| B. Formal | One giant ₹ glyph that fills with the day's spending | the rupee sign | the glyph fills from the bottom as entries land | 3 / 3 / 4 / 4 |
| C. Culture | The hero is a bahi-khata, the red Indian ledger book, writing itself | the traditional money diary | entries ink themselves onto ruled pages | 5 / 4 / 2 / 1 |

Picked A: it explains the product without words, it moves at rest because the concept itself
moves, and it is cheap to run (two CSS transforms on the compositor). Kept from C: the word
"diary" in the copy.

### Concept card

```
Idea:        Your bank's texts go in at the top and come out as a clean money diary.
Metaphor:    a reading line, like a scanner bar over a page
Signature:   SMS rows turn into entries exactly where they cross the line; the Swiggy alert sits on
             the line, larger, flipping from text to entry, and is carried into the next scene
Emotion:     calm order out of noise
Motion verb: glide down and settle
Screenshot:  grey bank texts above the lime line, colourful entries below, the ₹ note watching
```

### System (hero only, inherits the site tokens)

- Ground paper #F3F1EA (site identity), slab night #0E1322, ink #0B0F1A, muted #545B6E,
  line rgb(11 15 26 / .12), accent lime #C8F52F (the logo dot) for the reading line only.
- Type: Plus Jakarta Sans. Headline 600, tracking -0.045em, two short lines.
- Layout: split frame on desktop. Left 7 columns: headline, one sentence, action. Right 5
  columns: the stream slab, inset by the gutter, radius 2.2rem like the feature widgets.
  Phones: headline, slab, sentence, action, in that order.
- Motion: the stream glides down at a constant pace (idle motion is the concept). The featured
  alert flips on the existing chip clock. Reduced motion: still stream, the alert shows its
  entry.
