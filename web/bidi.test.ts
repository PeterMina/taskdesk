import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { marked } from 'marked';
import { BLOCKS, CODE, FOLLOW, markDirection, textDirection } from './bidi.ts';

const cases = JSON.parse(fs.readFileSync(new URL('./bidi.cases.json', import.meta.url), 'utf8'));

for (const c of cases.directions) test(`textDirection: ${c.name}`, () => assert.equal(textDirection(c.text), c.dir));

// Inline parts read in the direction of the block around them; rules and table rows hold no text of their own.
const INLINE = ['a', 'strong', 'em', 'del', 'br', 'img', 'input'];
const STRUCTURE = ['hr', 'thead', 'tbody', 'tr'];

// One message with every kind of block marked makes (GFM, as md.tsx sets it).
const SAMPLE = [
  '# One', '## Two', '### Three', '#### Four', '##### Five', '###### Six',
  'A line with `code`, **bold**, *italic*, ~~gone~~, a [link](https://example.com) and ![a picture](https://example.com/a.png)',
  'and a second line.',
  '',
  '- a point', '  1. a step', '- [x] a done item',
  '',
  '> a quote',
  '',
  '```ts', 'const a = 1;', '```',
  '',
  '---',
  '',
  '| Name | Value |', '| :--- | ---: |', '| a | 1 |',
].join('\n');

test('every element marked makes of a message gets a direction or has no text of its own', () => {
  const html = marked.parse(SAMPLE, { async: false, gfm: true, breaks: true }) as string;
  const tags = new Set([...html.matchAll(/<([a-z][a-z0-9]*)\b/g)].map((m) => m[1]));
  for (const tag of tags) assert.ok([...BLOCKS, ...CODE, ...FOLLOW, ...INLINE, ...STRUCTURE].includes(tag), `<${tag}> gets no direction`);
  for (const tag of [...BLOCKS, ...CODE, ...FOLLOW]) assert.ok(tags.has(tag), `the sample makes no <${tag}>`);
  const all = [...BLOCKS, ...CODE, ...FOLLOW];
  assert.equal(new Set(all).size, all.length);
});

// A small stand-in for the DOM (the tests run in Node without one): elements with children, text and attributes.
type Text = { nodeType: 3; textContent: string };
type El = {
  nodeType: 1; tagName: string; childNodes: (El | Text)[]; parentElement: El | null;
  hasAttribute(k: string): boolean; setAttribute(k: string, v: string): void; closest(sel: string): El | null; dir(): string | undefined;
};
const is = (e: El, sel: string) => sel.split(', ').includes(e.tagName.toLowerCase());
const h = (tag: string, kids: (El | string)[] = [], dir?: string): El => {
  const attrs = new Map<string, string>(dir ? [['dir', dir]] : []);
  const childNodes = kids.map((k) => (typeof k === 'string' ? ({ nodeType: 3, textContent: k } as const) : k));
  const el: El = {
    nodeType: 1, tagName: tag.toUpperCase(), childNodes, parentElement: null,
    hasAttribute: (k) => attrs.has(k), setAttribute: (k, v) => void attrs.set(k, v), dir: () => attrs.get('dir'),
    closest: (sel) => { for (let e: El | null = el; e; e = e.parentElement) if (is(e, sel)) return e; return null; },
  };
  for (const k of childNodes) if (k.nodeType === 1) k.parentElement = el;
  return el;
};
const below = (el: El): El[] => el.childNodes.flatMap((n) => (n.nodeType === 1 ? [n, ...below(n)] : []));
const mark = (...kids: El[]) => {
  const all = below(h('div', kids));
  markDirection({ querySelectorAll: (sel: string) => all.filter((e) => is(e, sel)) } as unknown as ParentNode);
};

test('markDirection: a quote or a list takes the direction of the text inside it', () => {
  const p = h('p', ['ملاحظة: لم أغيّر أي ملف بعد.']);
  const quote = h('blockquote', [p]);
  const code = h('code', ['save()']);
  const li = h('li', [code, ' انقل الاستدعاء.']);
  const list = h('ul', [li]);
  mark(quote, list);
  assert.deepEqual([quote, p, list, li, code].map((e) => e.dir()), ['rtl', 'rtl', 'rtl', undefined, 'ltr']);
});

test('markDirection: list items, table cells and what is inside them follow their list or table', () => {
  const para = h('p', ['A paragraph in English']);
  const inner = h('ul', [h('li', ['A nested list in English'])]);
  const items = [h('li', ['البند الأول']), h('li', ['Second item in English']), h('li', [para, inner])];
  const list = h('ul', items);
  const cells = [h('th', ['الملف']), h('th', ['التغيير']), h('td', ['web/App.tsx']), h('td', ['نقل سطر واحد'])];
  const table = h('table', [h('thead', [h('tr', cells.slice(0, 2))]), h('tbody', [h('tr', cells.slice(2))])]);
  mark(list, table);
  assert.deepEqual([list, table].map((e) => e.dir()), ['rtl', 'rtl']);
  assert.deepEqual([...items, para, inner, ...cells].map((e) => e.dir()), Array(9).fill(undefined));
});

test('markDirection: code does not count, English stays left to right, no letter keeps the direction around it', () => {
  const ar = h('p', [h('code', ['web/App.tsx']), ' هو الملف']);
  const en = h('p', ['The ', h('code', ['save()']), ' call']);
  const digits = h('p', ['123 ✓']);
  mark(ar, en, digits);
  assert.deepEqual([ar, en, digits].map((e) => e.dir()), ['rtl', 'ltr', undefined]);
});

test('markDirection: a dir the text set itself stays, and its words do not count for the block around it', () => {
  const own = h('p', ['مرحبا'], 'ltr');
  const around = h('p', [h('span', ['Hello'], 'ltr'), ' مرحبا']);
  const ownCode = h('code', ['x'], 'rtl');
  mark(own, around, h('p', [ownCode]));
  assert.deepEqual([own, around, ownCode].map((e) => e.dir()), ['ltr', 'rtl', 'rtl']);
});

// marked's HTML as stand-in elements: tags and text, enough for the cases (the phones read the same Markdown as source).
const VOID = new Set(['br', 'img', 'input', 'hr']);
const ENTITIES: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" };
const fromHtml = (html: string): El[] => {
  const stack: { tag: string; kids: (El | string)[] }[] = [{ tag: 'div', kids: [] }];
  for (const m of html.matchAll(/<(\/?)([a-z][a-z0-9]*)[^>]*>|([^<]+)/g)) {
    const top = stack[stack.length - 1];
    if (m[3] !== undefined) top.kids.push(m[3].replace(/&(amp|lt|gt|quot|#39);/g, (e) => ENTITIES[e]));
    else if (m[1]) { stack.pop(); stack[stack.length - 1].kids.push(h(top.tag, top.kids)); }
    else if (VOID.has(m[2])) top.kids.push(h(m[2]));
    else stack.push({ tag: m[2], kids: [] });
  }
  return stack[0].kids.filter((k): k is El => typeof k !== 'string');
};

for (const c of cases.markdown) test(`markDirection on Markdown: ${c.name}`, () => {
  const blocks = fromHtml(marked.parse(c.md, { async: false, gfm: true, breaks: true }) as string);
  mark(...blocks);
  assert.equal(blocks[0].dir() ?? null, c.dir);
});

// A to-do's title and a folded card are one line, cut when it is too long: with dir="auto" the text reads in its own direction and is
// cut at its end, so an Urdu title keeps its first words. Every element that draws one has it.
const TODO = /<\w+([^<>]*)>\s*(?:<Highlight text=\{[ir]\.text\}|\{[brt]\.text\})/g;
const FOLDED = /<\w+([^<>]*)>\{(?:title|answer)\}/g;
for (const [file, line, count] of [
  ['Issues.tsx', TODO, 3], ['IssueBlockers.tsx', TODO, 2], ['Todos.tsx', TODO, 1], ['Chat.tsx', TODO, 1], ['Dock.tsx', TODO, 1], ['DecisionLook.tsx', FOLDED, 2],
] as const) test(`${file}: a one-line text a person or an agent wrote has dir="auto"`, () => {
  const lines = [...fs.readFileSync(new URL(`./${file}`, import.meta.url), 'utf8').matchAll(line)];
  assert.equal(lines.length, count);
  for (const [tag, attrs] of lines) assert.match(attrs, / dir="auto"/, tag);
});

// An option's name shares a flex row with its badges, and there Firefox does not use the row's unicode-bidi for the bare text: the
// name is in a <bdi>, which reads in its own direction in every browser.
for (const [file, count] of [['Dock.tsx', 6], ['Stack.tsx', 1]] as const) test(`${file}: the name of an option is in a <bdi>`, () => {
  const src = fs.readFileSync(new URL(`./${file}`, import.meta.url), 'utf8');
  const names = [...src.matchAll(/<span className="opt-label">\s*(\S+)/g)].map((m) => m[1]).filter((first) => !/^\{tr\(|^<I\./.test(first));
  assert.equal(names.length, count);
  for (const first of names) assert.match(first, /^<bdi>/);
});
