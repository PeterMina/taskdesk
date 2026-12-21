// Text direction of what people and agents write. Arabic, Hebrew, Persian and Urdu read right to left. Each block of
// a message takes the direction of its first letter (HTML's "first strong character" rule, as dir="auto" does), so a
// list, a quote or a table in Arabic starts on the right, with its bullets and bars there, and English stays as it was.
// A list item, a table cell and what is inside them follow their list or table: an English item in an Arabic list
// keeps its bullet on the right with the others, and the columns of a table stay in line (its words still read left
// to right, css/bidi.css).
// Code always reads left to right and does not count for the block around it: a reply in Arabic that starts with
// `web/App.tsx` still reads right to left, and `save()` keeps its brackets in place.
// The block's dir gives its side; css/bidi.css lets each line read in its own direction.

/** Markdown's blocks (what marked makes of a message): each takes the direction of its first letter. */
export const BLOCKS = ['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'blockquote', 'table'];

/** List items and table cells: they and every block inside them take the direction of their list or table. */
export const FOLLOW = ['li', 'th', 'td'];

/** Code, as a block or inside a sentence: always left to right. */
export const CODE = ['pre', 'code'];

// Letters of the scripts written right to left: Unicode's right-to-left blocks (Hebrew to Arabic Extended-A, their
// presentation forms, and the right-to-left areas of the supplementary planes, Adlam and Hanifi Rohingya among them),
// and the right-to-left marks (RLM, ALM). The same ranges as the phones (TextDir.kt, TextDir.swift).
const RTL = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF\u{10800}-\u{10FFF}\u{1E800}-\u{1EFFF}\u200F\u061C]/u;
// A letter of any script, or a direction mark. Digits, spaces, punctuation and emoji have no direction of their own.
const STRONG = /[\p{L}‎‏؜]/u;

/** The direction of a text: that of its first letter; null when it has none (only digits, signs or emoji). */
export function textDirection(text: string): 'rtl' | 'ltr' | null {
  const first = STRONG.exec(text);
  return first ? (RTL.test(first[0]) ? 'rtl' : 'ltr') : null;
}

// The first letter's direction inside an element. An element with a dir of its own (code, or one the text set) does
// not count, as with dir="auto". Node types by number: the tests run in Node, without a DOM.
function firstDirection(el: Element): 'rtl' | 'ltr' | null {
  for (const n of el.childNodes) {
    const d = n.nodeType === 3 ? textDirection(n.textContent ?? '') : n.nodeType === 1 && !(n as Element).hasAttribute('dir') ? firstDirection(n as Element) : null;
    if (d) return d;
  }
  return null;
}

/** Gives the code and each block of rendered Markdown its direction (md.tsx, after sanitizing). A dir the text set
 *  itself stays; a block with no letter at all keeps the direction around it. */
export function markDirection(root: ParentNode) {
  for (const el of root.querySelectorAll(CODE.join(', '))) if (!el.hasAttribute('dir')) el.setAttribute('dir', 'ltr');
  // Parents come before their children here, so a list's or a quote's own text decides its direction.
  for (const el of root.querySelectorAll(BLOCKS.join(', '))) {
    if (el.hasAttribute('dir') || el.parentElement?.closest(FOLLOW.join(', '))) continue;
    const d = firstDirection(el);
    if (d) el.setAttribute('dir', d);
  }
}
