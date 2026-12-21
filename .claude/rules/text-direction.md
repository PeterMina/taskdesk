---
paths:
  - "web/bidi.ts"
  - "web/bidi.test.ts"
  - "web/bidi.cases.json"
  - "web/css/bidi.css"
  - "web/components/ui/input.tsx"
  - "android/app/src/main/java/dev/taskdesk/mobile/TextDir.kt"
  - "android/app/src/main/java/dev/taskdesk/mobile/ui/Markdown.kt"
  - "ios/Dreamshift/TextDir.swift"
  - "ios/Dreamshift/Markdown.swift"
---

Text direction (Arabic, Hebrew, Persian, Urdu read right to left): `markDirection` in `web/bidi.ts` runs in `Md` (`web/md.tsx`) after sanitizing and after the card parts. Each block (p, h1–h6, ul, ol, blockquote, table) gets `dir` from its first letter, the "first strong character" rule of `dir="auto"`. Code (`pre`, `code`) is always `dir="ltr"` and does not count, so an Arabic sentence that starts with a file path still reads right to left. List items, table cells and every block inside them get no `dir` of their own: they follow their list or table, so bullets, numbers and columns stay on one side. A block with no letter (digits, emoji) keeps the direction around it. Plain `dir="auto"` on each block is not enough: the browser skips children with a `dir` of their own, so a list whose items had one found no letter and stayed left to right.

`web/css/bidi.css`: `unicode-bidi: plaintext` on paragraphs, headings, list items and cells, so each line reads in the direction of its own first letter (an Arabic line, then an English one; "Ready." in an Arabic table keeps its full stop at the end). With plaintext, `text-align: start` follows each line, so list items and cells take `left` or `right` from their list's or table's `dir` and stay next to their bullet, in their column. Other styles of `.md` and the card parts use start/end (`padding-inline-start`, `border-inline-start`, `inset-inline`, `text-align: start`), never left/right: for left-to-right text they are the same sides. `Textarea` (`web/components/ui/textarea.tsx`) and `Input` (`web/components/ui/input.tsx`) have `dir="auto"`; a caller's `dir` wins. Chat titles in the sidebar (`web/TaskRow.tsx`) and the chat header (`web/Chat.tsx`) get `dir="rtl"` from `textDirection()` when their first letter says so, and `.fade-text[dir=rtl]` fades the left edge. Use `[dir=rtl]`, not `:dir(rtl)`: the build turns `:dir()` into a list of `:lang()`, which follows the page's language, not the text.

The phones use the same rule: `TextDir.kt` (Android) and `TextDir.swift` (iPhone) give a text's direction from its first letter, and in Markdown leave out code, a link's address and a task box, as `markDirection` does. Android lays out each paragraph, step and card quote in its direction (`InDirection` in `Markdown.kt`); a list item that changes direction gets a mark (U+200E or U+200F) so it stays on its list's side, and code in a right-to-left line is isolated (U+2066 … U+2069) so `save()` keeps its brackets. The iPhone sets `layoutDirection` per block (`InDirection` in `Markdown.swift`): a list, quote or table takes its first item's, cell's or block's direction, and code is isolated the same way. Code blocks and copy lines read left to right on both.

Tests: `web/bidi.cases.json` holds the shared cases: `directions` (a text's first letter) and `markdown` (a message's first block). `web/bidi.test.ts`, Android's `TextDirTest` and the iPhone's `TextDirTests` all run them; change the rule in all three and add a case. `web/bidi.test.ts` also checks that every tag marked makes of a message is a block, code, a list item or cell, or inline, and runs `markDirection` on a small stand-in DOM (the tests run in Node). Android's `MarkdownDirectionTest` checks where paragraphs, steps and copy lines are drawn. Not covered yet: chat titles and other one-line text in the phones' lists and menus (they use the platform's own text direction).
