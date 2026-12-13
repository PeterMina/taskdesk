---
paths:
  - "web/bidi.ts"
  - "web/bidi.test.ts"
  - "web/bidi.cases.json"
  - "web/css/bidi.css"
---

Text direction (Arabic, Hebrew, Persian, Urdu read right to left): `markDirection` in `web/bidi.ts` runs in `Md` (`web/md.tsx`) after sanitizing and after the card parts. Each block (p, h1–h6, ul, ol, blockquote, table) gets `dir` from its first letter, the "first strong character" rule of `dir="auto"`. Code (`pre`, `code`) is always `dir="ltr"` and does not count, so an Arabic sentence that starts with a file path still reads right to left. List items, table cells and every block inside them get no `dir` of their own: they follow their list or table, so bullets, numbers and columns stay on one side. A block with no letter (digits, emoji) keeps the direction around it. Plain `dir="auto"` on each block is not enough: the browser skips children with a `dir` of their own, so a list whose items had one found no letter and stayed left to right.

`web/css/bidi.css`: `unicode-bidi: plaintext` on paragraphs, headings, list items and cells, so each line reads in the direction of its own first letter (an Arabic line, then an English one; "Ready." in an Arabic table keeps its full stop at the end). With plaintext, `text-align: start` follows each line, so list items and cells take `left` or `right` from their list's or table's `dir` and stay next to their bullet, in their column. Other styles of `.md` and the card parts use start/end (`padding-inline-start`, `border-inline-start`, `inset-inline`, `text-align: start`), never left/right: for left-to-right text they are the same sides. `Textarea` (`web/components/ui/textarea.tsx`) has `dir="auto"`; a caller's `dir` wins.

Tests: `web/bidi.test.ts` with the cases in `web/bidi.cases.json`; a check that every tag marked makes of a message is a block, code, a list item or cell, or inline; `markDirection` on a small stand-in DOM (the tests run in Node). Not covered yet: chat titles in the header and sidebar, one-line inputs, the iPhone and Android apps.
