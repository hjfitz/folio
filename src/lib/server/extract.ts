import { Readability } from '@mozilla/readability';
import { parseHTML } from 'linkedom';
import { safeDisplayUrl } from './fetch';

export type ReaderSegment = { text: string; href: string | null };
export type ReaderBlock =
  | { kind: 'paragraph' | 'heading' | 'quote' | 'code'; segments: ReaderSegment[] }
  | { kind: 'list'; ordered: boolean; items: ReaderSegment[][] }
  | { kind: 'image'; src: string; alt: string; caption: string };
export type ReaderContent = { byline: string | null; blocks: ReaderBlock[] };

const skip = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'IFRAME', 'FORM', 'BUTTON', 'SVG']);
function segmentsFor(node: Node, baseUrl: string): ReaderSegment[] {
  const segments: ReaderSegment[] = [];
  function visit(current: Node, href: string | null) {
    if (current.nodeType === 3) {
      const text = (current.textContent ?? '').replace(/\s+/g, ' ');
      if (text) segments.push({ text, href });
      return;
    }
    if (current.nodeType !== 1) return;
    const element = current as Element;
    if (skip.has(element.tagName)) return;
    if (element.tagName === 'BR') { segments.push({ text: ' ', href: null }); return; }
    const nextHref = element.tagName === 'A' ? safeDisplayUrl(element.getAttribute('href') ?? '', baseUrl) : href;
    for (const child of Array.from(element.childNodes)) visit(child, nextHref);
  }
  visit(node, null);
  if (segments.length) {
    segments[0].text = segments[0].text.trimStart();
    segments[segments.length - 1].text = segments[segments.length - 1].text.trimEnd();
  }
  return segments.filter((segment) => segment.text);
}
function textOf(segments: ReaderSegment[]): string { return segments.map((segment) => segment.text).join('').trim(); }

export function extractArticle(html: string, baseUrl: string): ReaderContent | null {
  const source = parseHTML(html).document as unknown as Document;
  const result = new Readability(source, { maxElemsToParse: 12000, charThreshold: 100 }).parse();
  if (!result?.content) return null;
  const document = parseHTML(`<main>${result.content}</main>`).document as unknown as Document;
  const root = document.querySelector('main');
  if (!root) return null;
  const blocks: ReaderBlock[] = [];
  const imageUrls = new Set<string>();
  let length = 0;
  function addText(kind: 'paragraph' | 'heading' | 'quote' | 'code', node: Node) {
    const segments = segmentsFor(node, baseUrl);
    const text = textOf(segments);
    if (!text || length + text.length > 180_000) return;
    length += text.length;
    blocks.push({ kind, segments });
  }
  function addImage(element: Element, caption = '') {
    if (imageUrls.size >= 30) return;
    const width = Number(element.getAttribute('width'));
    const height = Number(element.getAttribute('height'));
    if ((width > 0 && width < 80) || (height > 0 && height < 80)) return;
    const raw = [element.getAttribute('data-src'), element.getAttribute('data-original'), element.getAttribute('src'), element.getAttribute('srcset')?.split(',')[0]?.trim().split(/\s+/)[0]].find((value) => value?.trim()) ?? '';
    const src = safeDisplayUrl(raw, baseUrl);
    if (!src || imageUrls.has(src)) return;
    imageUrls.add(src);
    blocks.push({ kind: 'image', src, alt: (element.getAttribute('alt') ?? '').trim().slice(0, 300), caption: caption.slice(0, 500) });
  }
  function walk(element: Element) {
    if (blocks.length >= 500 || skip.has(element.tagName)) return;
    const tag = element.tagName;
    if (tag === 'FIGURE') {
      const image = element.querySelector('img');
      if (image) addImage(image, (element.querySelector('figcaption')?.textContent ?? '').replace(/\s+/g, ' ').trim());
      return;
    }
    if (tag === 'IMG') { addImage(element); return; }
    if (/^H[1-4]$/.test(tag)) { addText('heading', element); return; }
    if (tag === 'P') {
      addText('paragraph', element);
      for (const image of Array.from(element.querySelectorAll('img'))) addImage(image);
      return;
    }
    if (tag === 'BLOCKQUOTE') { addText('quote', element); return; }
    if (tag === 'PRE') { addText('code', element); return; }
    if (tag === 'UL' || tag === 'OL') {
      const items = Array.from(element.children).filter((child) => child.tagName === 'LI').map((child) => segmentsFor(child, baseUrl)).filter((item) => textOf(item));
      if (items.length) { length += items.reduce((total, item) => total + textOf(item).length, 0); if (length <= 180_000) blocks.push({ kind: 'list', ordered: tag === 'OL', items }); }
      return;
    }
    for (const child of Array.from(element.children)) walk(child);
  }
  for (const child of Array.from(root.children)) walk(child);
  return blocks.some((block) => block.kind !== 'image') ? { byline: result.byline?.trim() || null, blocks } : null;
}
