// Mục Tin tức của meetlore.app: đọc các bài trong content/news/*.md (SUM ghi bài vào đây sau khi duyệt, hoặc thêm tay).
// Mỗi bài: phần đầu --- khóa: giá trị --- rồi nội dung tiếng Việt; bản tiếng Anh (nếu có) đặt sau một dòng "=== EN ===".
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export type NewsPost = { slug: string; date: string; cover: string; draft: boolean;
  vi: { title: string; summary: string; body: string }; en: { title: string; summary: string; body: string } | null };

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const safeUrl = (u: string) => (/^(https?:\/\/|\/|mailto:|#)/i.test(u) ? u : '#');
function inline(s: string): string {
  return esc(s)
    .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, a, u) => `<img src="${safeUrl(u)}" alt="${a}" loading="lazy" style="max-width:100%;border-radius:12px">`)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => `<a href="${safeUrl(u)}"${/^https?:/.test(u) ? ' rel="noopener"' : ''}>${t}</a>`)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\s][^*]*?)\*(?!\*)/g, '$1<em>$2</em>');
}
/** Markdown gọn: ## / ###, danh sách - và 1., > trích, ảnh, liên kết, đậm, nghiêng, đoạn văn. */
export function md(body: string): string {
  const out: string[] = []; let list: 'ul' | 'ol' | null = null; let para: string[] = [];
  const flush = () => { if (para.length) { out.push(`<p>${inline(para.join(' '))}</p>`); para = []; } };
  const close = () => { if (list) { out.push(`</${list}>`); list = null; } };
  for (const raw of body.split('\n')) {
    const x = raw.trim();
    if (!x) { flush(); close(); continue; }
    const ul = /^[-*] /.test(x); const ol = /^\d+[.)] /.exec(x);
    if (ul || ol) { flush(); const want = ul ? 'ul' : 'ol'; if (list !== want) { close(); out.push(`<${want}>`); list = want; } out.push(`<li>${inline(x.slice(ul ? 2 : ol![0].length))}</li>`); continue; }
    close();
    const h = /^(#{1,4}) (.+)$/.exec(x);
    if (h) { flush(); const n = Math.min(4, Math.max(2, h[1].length)); out.push(`<h${n}>${inline(h[2])}</h${n}>`); continue; }
    if (x.startsWith('> ')) { flush(); out.push(`<blockquote>${inline(x.slice(2))}</blockquote>`); continue; }
    para.push(x);
  }
  flush(); close();
  return out.join('\n');
}

export function parseNews(text: string, file: string): NewsPost {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text);
  if (!m) throw new Error(`${file}: thiếu phần đầu --- … ---`);
  const meta: Record<string, string> = {};
  for (const line of m[1].split('\n')) { const k = /^([\w-]+)\s*:\s*(.*)$/.exec(line.trim()); if (k) meta[k[1]] = k[2].replace(/^["']|["']$/g, ''); }
  if (!meta.title) throw new Error(`${file}: thiếu title`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(meta.date || '')) throw new Error(`${file}: date phải dạng 2026-12-31`);
  const [viBody, enBody = ''] = m[2].split(/^=== *EN *===\s*$/m);
  const slug = (meta.slug || file.replace(/\.md$/, '')).toLowerCase().replace(/[^a-z0-9-]/g, '');
  return { slug, date: meta.date, cover: /^https:\/\//.test(meta.cover || '') ? meta.cover : '', draft: meta.draft === 'true',
    vi: { title: meta.title, summary: meta.summary || '', body: viBody.trim() },
    en: meta.title_en && enBody.trim() ? { title: meta.title_en, summary: meta.summary_en || '', body: enBody.trim() } : null };
}

export function loadNews(dir: string): NewsPost[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.endsWith('.md') && f !== 'README.md' && !f.startsWith('_'))
    .map((f) => parseNews(readFileSync(join(dir, f), 'utf8'), f)).filter((p) => !p.draft).sort((a, b) => b.date.localeCompare(a.date));
}
