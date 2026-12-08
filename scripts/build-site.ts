// Trang web meetlore.app: tuyên ngôn, TriGiao Hub, Sổ TriGiao, Dữ liệu an toàn, Liên hệ, Đăng ký, Đối tác và văn bản pháp lý, tiếng Việt và tiếng Anh.
// Trang tĩnh, sinh từ dữ liệu của app (catalog, figures, legal) nên luôn khớp với app.
// App web chạy riêng ở app.meetlore.app. Chạy: npm run build:site → thư mục site-dist/.
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { LEGAL, LEGAL_DRAFT, type LegalDoc } from '../src/data/legal.ts';
import { HUBS, TOPICS, type HubSeed } from '../src/data/catalog.ts';
import { FIGURES, UNDATED, FIELDS, type Figure } from '../src/data/figures.ts';
import { loadNews, md, type NewsPost } from './news.ts';

export type Lang = 'vi' | 'en';
const APP = 'https://app.meetlore.app';
const EMAIL = 'hotro@meetlore.app';
const PUBLISHER = 'Santa Claus Vietnam Fdt & Mosa Online Service Joint Stock Company';
/** Đổi live thành true khi app đã lên kho; lúc đó nút tải trỏ tới trang của app. */
export const STORES = {
  ios: { live: false, url: 'https://apps.apple.com/app/id6839131851' },
  android: { live: false, url: 'https://play.google.com/store/apps/details?id=app.meetlore' },
};
export const DOCS: LegalDoc[] = ['terms', 'privacy', 'community', 'safety', 'points', 'content', 'delete-account', 'hub-rules'];
type Page = 'home' | 'hubs' | 'book' | 'news' | 'data' | 'contact' | 'signup' | 'partners' | LegalDoc;

const L = {
  vi: {
    hubs: 'TriGiao Hub', book: 'Sổ TriGiao', news: 'Tin tức', data: 'Dữ liệu an toàn', contact: 'Liên hệ', signup: 'Đăng ký', partners: 'Đối tác', signIn: 'Đăng nhập', webApp: 'Dùng trên web',
    other: 'EN', otherName: 'English', policies: 'Chính sách', product: 'MeetLore', getApp: 'Tải app', soon: 'sắp có', follow: 'Theo dõi MeetLore',
    publisherLabel: 'Đơn vị phát hành', operator: 'Vận hành bởi Công ty Cổ phần Dịch vụ Trực tuyến Mosa (MST 0107945928, Số 28C phố Vạn Bảo, phường Ngọc Hà, Hà Nội), phối hợp với SantaClaus Vietnam Foundation.',
    skip: 'Bỏ qua, đến nội dung chính', menu: 'Menu chính', footNav: 'Liên kết cuối trang',
  },
  en: {
    hubs: 'TriGiao Hubs', book: 'TriGiao Book', news: 'News', data: 'Data & safety', contact: 'Contact', signup: 'Sign up', partners: 'Partners', signIn: 'Sign in', webApp: 'Use on the web',
    other: 'VI', otherName: 'Tiếng Việt', policies: 'Policies', product: 'MeetLore', getApp: 'Get the app', soon: 'coming soon', follow: 'Follow MeetLore',
    publisherLabel: 'Publisher', operator: 'Operated by Mosa Online Service Joint Stock Company (tax code 0107945928, 28C Van Bao Street, Ngoc Ha Ward, Hanoi) in cooperation with SantaClaus Vietnam Foundation.',
    skip: 'Skip to main content', menu: 'Main menu', footNav: 'Footer links',
  },
};

export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const inline = (s: string) => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/([\w.+-]+@meetlore\.app)/g, '<a href="mailto:$1">$1</a>');

/** Chuyển cú pháp văn bản pháp lý ("### ", "- ", "1. ", "> ") thành HTML. */
export function bodyToHtml(body: string): string {
  const out: string[] = []; let list: 'ul' | 'ol' | null = null;
  const close = () => { if (list) { out.push(`</${list}>`); list = null; } };
  for (const raw of body.split('\n')) {
    const x = raw.trim(); if (!x) continue;
    const ul = x.startsWith('- '); const ol = /^\d+\. /.exec(x);
    if (ul || ol) {
      const want = ul ? 'ul' : 'ol';
      if (list !== want) { close(); out.push(`<${want}>`); list = want; }
      out.push(`<li>${inline(x.slice(ul ? 2 : ol![0].length))}</li>`); continue;
    }
    close();
    if (x.startsWith('### ')) out.push(`<h2>${inline(x.slice(4))}</h2>`);
    else if (x.startsWith('> ')) out.push(`<blockquote>${inline(x.slice(2))}</blockquote>`);
    else out.push(`<p>${inline(x)}</p>`);
  }
  close();
  return out.join('\n');
}

const SLUG: Record<Page, string> = { home: '', hubs: 'hubs', book: 'book', news: 'news', data: 'data-safety', contact: 'contact', signup: 'sign-up', partners: 'partners', terms: 'terms', privacy: 'privacy', community: 'community', safety: 'safety', points: 'points', content: 'content', 'delete-account': 'delete-account', 'hub-rules': 'hub-rules' };
export const href = (lang: Lang, p: Page) => { const s = SLUG[p]; return lang === 'vi' ? `/${s}` : `/en/${s}`; };

const CSS = `
:root{--paper:#F5F0E6;--card:#FFFDF8;--sunk:#ECE5D6;--ink:#1B2A33;--muted:#56636A;--line:#DAD1BF;--indigo:#24426B;--indigo-soft:#E1E7EF;--son:#B23521;--son-soft:#F6E2DC;--tur:#8A6112;--tur-soft:#F4E8CC;--moss:#2F6146;--moss-soft:#DFEBE2}
[hidden]{display:none!important}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--paper);color:var(--ink);font:17px/1.65 "Be Vietnam Pro",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
@font-face{font-family:Lora;font-style:normal;font-display:swap;font-weight:400 700;src:url(/assets/fonts/lora-vietnamese-wght-normal.woff2) format('woff2');unicode-range:U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB}@font-face{font-family:Lora;font-style:normal;font-display:swap;font-weight:400 700;src:url(/assets/fonts/lora-latin-wght-normal.woff2) format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}@font-face{font-family:Lora;font-style:italic;font-display:swap;font-weight:400 700;src:url(/assets/fonts/lora-vietnamese-wght-italic.woff2) format('woff2');unicode-range:U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB}@font-face{font-family:Lora;font-style:italic;font-display:swap;font-weight:400 700;src:url(/assets/fonts/lora-latin-wght-italic.woff2) format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}
h1,h2,h3{font-family:Lora,Georgia,"Times New Roman",serif;line-height:1.25;color:var(--ink);text-wrap:balance}
h1{font-size:clamp(30px,5.2vw,48px);margin:0 0 16px}h2{font-size:clamp(23px,3.4vw,30px);margin:0 0 12px}h3{font-size:20px;margin:0 0 6px}
p{margin:0 0 14px}a{color:var(--indigo)}a:hover{color:var(--son)}
.wrap{max-width:1080px;margin:0 auto;padding:0 20px}
.skip{position:absolute;left:-999px}.skip:focus{left:12px;top:12px;background:#fff;padding:8px 12px;z-index:9}
:focus-visible{outline:3px solid var(--son);outline-offset:2px}
header.top{position:sticky;top:0;z-index:5;background:rgba(245,240,230,.94);backdrop-filter:blur(6px);border-bottom:1px solid var(--line)}
header.top .wrap{display:flex;align-items:center;gap:20px;height:64px}
.logo{display:flex;align-items:center}.logo img{height:36px;width:auto;display:block}
nav.main{display:flex;gap:4px;margin-left:auto;align-items:center}
nav.main a{text-decoration:none;color:var(--ink);padding:8px 10px;border-radius:8px;font-size:15px}
nav.main a[aria-current]{background:var(--sunk);font-weight:600}
nav.main a.lang{color:var(--muted);font-size:14px}
.btn{display:inline-block;text-decoration:none;border-radius:10px;padding:12px 20px;font-weight:600;font-size:16px;border:1.5px solid var(--indigo)}
.btn.primary{background:var(--indigo);color:#fff}.btn.primary:hover{background:#1A3352;color:#fff}
.btn.ghost{color:var(--indigo);background:transparent}.btn.ghost:hover{background:var(--indigo-soft);color:var(--indigo)}
nav.main .btn{padding:8px 14px;font-size:14px;color:#fff;margin-left:6px}
@media (max-width:720px){nav.main a:not(.btn):not(.lang){display:none}header.top .wrap{gap:8px}.logo img{height:30px}}
.mnav{display:none;gap:6px;padding:0 20px 10px;overflow-x:auto}
.mnav a{text-decoration:none;color:var(--ink);background:var(--card);border:1px solid var(--line);border-radius:999px;padding:6px 14px;font-size:14px;white-space:nowrap}
.mnav a[aria-current]{background:var(--indigo);color:#fff;border-color:var(--indigo)}
@media (max-width:720px){.mnav{display:flex}}
section{padding:56px 0}section.tight{padding:36px 0}
.hero{padding:64px 0 48px}.hero .lead{font-size:clamp(18px,2.2vw,21px);color:var(--muted);max-width:640px;margin-bottom:24px}
.hero .grid{display:grid;grid-template-columns:1.2fr .8fr;gap:48px;align-items:center}
@media (max-width:860px){.hero .grid{grid-template-columns:1fr}.hero .mark{display:none}}
.hero .mark img{width:100%;max-width:320px;display:block;margin:0 auto}
.actions{display:flex;flex-wrap:wrap;gap:12px;margin-bottom:16px}
.note{font-size:14px;color:var(--muted)}
.tag{display:inline-block;font-size:13px;font-weight:600;border-radius:6px;padding:3px 9px;background:var(--tur-soft);color:var(--tur)}
.tag.moss{background:var(--moss-soft);color:var(--moss)}.tag.son{background:var(--son-soft);color:var(--son)}
.kicker{font-size:13px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--son);margin-bottom:8px}
.cols{display:grid;gap:20px;grid-template-columns:repeat(auto-fit,minmax(260px,1fr))}
.card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:22px}
.card p:last-child{margin-bottom:0}
.step .n{width:34px;height:34px;border-radius:50%;background:var(--son);color:#fff;display:grid;place-items:center;font-weight:700;margin-bottom:12px}
.band{background:var(--card);border-top:1px solid var(--line);border-bottom:1px solid var(--line)}
ul.ticks{list-style:none;padding:0;margin:0;display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(280px,1fr))}
ul.ticks li{padding-left:30px;position:relative}
ul.ticks li::before{content:"";position:absolute;left:0;top:7px;width:16px;height:16px;border-radius:50%;background:var(--moss-soft);border:4px solid var(--moss)}
.hub h3{margin-bottom:4px}.hub .region{font-size:14px;color:var(--muted);margin-bottom:10px}
.hub dl{margin:12px 0;font-size:15px}.hub dt{font-weight:600}.hub dd{margin:0 0 8px;color:var(--muted)}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 14px}.chips span{font-size:13px;background:var(--indigo-soft);color:var(--indigo);border-radius:999px;padding:3px 10px}
.links{display:flex;flex-wrap:wrap;gap:14px;font-size:15px;font-weight:600}
.figure{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:28px;align-items:center}
.figure img{width:100%;aspect-ratio:3/2;object-fit:cover;border-radius:12px;border:1px solid var(--line);background:var(--sunk)}
@media (max-width:760px){.figure{grid-template-columns:1fr}}
.figure.noimg{grid-template-columns:1fr}
.figure .years{color:var(--muted);margin-bottom:10px}.figure q{font-family:Lora,Georgia,serif;font-style:italic;display:block;margin:12px 0 4px}
.newslist{display:grid;gap:16px;max-width:820px}.newslist a.card{display:block;text-decoration:none;color:var(--ink)}.newslist a.card:hover{border-color:var(--indigo)}.newslist .date{font-size:14px;color:var(--muted)}
.post{max-width:760px}.post h2{font-size:24px;margin:28px 0 10px}.post blockquote{border-left:4px solid var(--tur);margin:16px 0;padding:4px 16px;color:var(--muted)}.post img{max-width:100%}
.doc{max-width:760px}.doc main{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:28px 24px}
.doc h2{font-size:20px;margin:28px 0 8px}.doc ul,.doc ol{padding-left:22px}.doc li{margin-bottom:6px}
blockquote{margin:12px 0;padding:4px 0 4px 14px;border-left:3px solid var(--son)}
footer.foot{background:#1B2A33;color:#C5CDD2;margin-top:0;padding:48px 0 32px;font-size:14px;line-height:1.6}
footer.foot .fgrid{display:grid;gap:32px;grid-template-columns:1.4fr 1fr 1fr 1fr}
@media (max-width:860px){footer.foot .fgrid{grid-template-columns:1fr 1fr}}@media (max-width:520px){footer.foot .fgrid{grid-template-columns:1fr}}
footer.foot h4{font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:#fff;margin:0 0 10px}
footer.foot ul{list-style:none;padding:0;margin:0}footer.foot li{margin-bottom:7px}footer.foot a{color:#C5CDD2}footer.foot a:hover{color:#fff}
footer.foot .brand{display:flex;align-items:center;gap:10px;margin-bottom:12px;font-family:Lora,Georgia,serif;font-size:22px;font-weight:600;color:#fff}
footer.foot .brand img{width:36px;height:36px}
footer.foot .base{border-top:1px solid #33434C;margin-top:32px;padding-top:18px;display:flex;flex-wrap:wrap;gap:8px 20px;justify-content:space-between}
footer.foot .soon{font-size:12px;color:#8E9AA1}
nav.main a.signin{font-weight:600;color:var(--indigo)}nav.main a.btn[aria-current]{background:var(--indigo);color:#fff;font-weight:600}
.manifesto{list-style:none;counter-reset:m;padding:0;margin:24px 0 0;display:grid;gap:18px 32px;grid-template-columns:repeat(auto-fit,minmax(300px,1fr))}
.manifesto li{counter-increment:m;padding:18px 0 0;border-top:2px solid var(--son)}
.manifesto li::before{content:"0" counter(m);font-family:Lora,Georgia,serif;font-size:15px;font-weight:600;color:var(--son);display:block;margin-bottom:4px}
.manifesto h3{font-size:21px}.manifesto p{color:var(--muted);margin:0}
.statement{font-family:Lora,Georgia,serif;font-size:clamp(21px,2.6vw,27px);line-height:1.5;color:var(--indigo);max-width:820px;margin:0}
.ink{background:var(--indigo);color:#E4EAF2}.ink h2,.ink h3{color:#fff}.ink a{color:#F4E8CC}.ink .kicker{color:#F4E8CC}
.ink .btn.primary{background:#fff;color:var(--indigo);border-color:#fff}.ink .btn.ghost{color:#fff;border-color:#fff}.ink .btn.ghost:hover{background:rgba(255,255,255,.12);color:#fff}
.tease a.more{font-weight:600;text-decoration:none}
table.plain{width:100%;border-collapse:collapse;font-size:15px}table.plain th,table.plain td{text-align:left;padding:10px 12px;border-bottom:1px solid var(--line);vertical-align:top}table.plain th{font-size:13px;text-transform:uppercase;letter-spacing:.05em;color:var(--muted)}
.tablebox{overflow-x:auto;background:var(--card);border:1px solid var(--line);border-radius:14px}
.docgrid{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(230px,1fr))}
.docgrid a{display:block;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:16px 18px;text-decoration:none;font-weight:600}
.docgrid a span{display:block;font-weight:400;font-size:14px;color:var(--muted);margin-top:2px}
.split{display:grid;gap:32px;grid-template-columns:1.1fr .9fr;align-items:start}@media (max-width:860px){.split{grid-template-columns:1fr}}
.stores{display:flex;flex-wrap:wrap;gap:10px}.store{display:inline-flex;flex-direction:column;justify-content:center;min-height:52px;padding:8px 16px;border-radius:10px;background:var(--ink);color:#fff;text-decoration:none;font-weight:600;font-size:15px;line-height:1.2}
.store small{font-weight:400;font-size:12px;opacity:.8}.store[aria-disabled="true"]{background:var(--sunk);color:var(--muted)}
ol.steps{padding-left:22px}ol.steps li{margin-bottom:10px}
`;

function storeLinks(lang: Lang, cls = 'store'): string {
  const t = L[lang];
  return (['ios', 'android'] as const).map((k) => {
    const name = k === 'ios' ? 'App Store' : 'Google Play'; const st = STORES[k];
    return st.live ? `<a class="${cls}" href="${st.url}" rel="noopener"><small>${lang === 'vi' ? 'Tải trên' : 'Get it on'}</small>${name}</a>`
      : `<span class="${cls}" aria-disabled="true"><small>${t.soon}</small>${name}</span>`;
  }).join('');
}

// Kênh mạng xã hội chính thức (thêm 07/12/2026).
const SOCIAL = [
  { name: 'Facebook', url: 'https://www.facebook.com/meetloreapp' },
  { name: 'YouTube', url: 'https://www.youtube.com/channel/UCgh7hNhIWCRtDf0c2LcRWtA' },
] as const;

function layout(lang: Lang, page: Page, title: string, description: string, content: string, wide = true, self?: Partial<Record<Lang, string>>): string {
  const t = L[lang]; const other: Lang = lang === 'vi' ? 'en' : 'vi';
  const at = (l: Lang) => self ? (self[l] ?? href(l, page)) : href(l, page);   // bài tin tức: đường dẫn riêng của bài
  const cur = (p: Page) => (p === page ? ' aria-current="page"' : '');
  const main: Page[] = ['hubs', 'book', 'news', 'data', 'contact'];
  const lbl = (p: Page) => t[p as 'hubs'];
  const navLinks = main.map((p) => `<a href="${href(lang, p)}"${cur(p)}>${lbl(p)}</a>`).join('');
  const li = (p: Page, text = lbl(p)) => `<li><a href="${href(lang, p)}">${esc(text)}</a></li>`;
  const policyOrder: LegalDoc[] = ['privacy', 'terms', 'community', 'safety', 'points', 'content', 'hub-rules', 'delete-account'];
  const full = page === 'home' ? `MeetLore · ${title}` : `${title} · MeetLore`;
  const storeItems = (['ios', 'android'] as const).map((k) => { const st = STORES[k]; const name = k === 'ios' ? 'App Store' : 'Google Play';
    return st.live ? `<li><a href="${st.url}" rel="noopener">${name}</a></li>` : `<li>${name} <span class="soon">(${t.soon})</span></li>`; }).join('');
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(full)}</title>
<meta name="description" content="${esc(description)}">
<meta property="og:title" content="${esc(full)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="website">
<meta property="og:url" content="https://meetlore.app${at(lang)}">
<meta property="og:image" content="https://meetlore.app/assets/og.png">
<meta name="theme-color" content="#24426B">
<link rel="canonical" href="https://meetlore.app${at(lang)}">
${!self || self.vi ? `<link rel="alternate" hreflang="vi" href="https://meetlore.app${at('vi')}">` : ''}
${!self || self.en ? `<link rel="alternate" hreflang="en" href="https://meetlore.app${at('en')}">` : ''}
<link rel="icon" type="image/png" href="/assets/favicon.png">
<link rel="apple-touch-icon" href="/assets/icon-180.png">
<style>${CSS}</style>
</head>
<body>
<a class="skip" href="#main">${t.skip}</a>
<header class="top">
<div class="wrap">
<a class="logo" href="${href(lang, 'home')}" aria-label="MeetLore"><img src="/assets/logo.svg" alt="MeetLore" width="113" height="36"></a>
<nav class="main" aria-label="${t.menu}">${navLinks}<a class="lang" href="${at(other)}" hreflang="${other}" lang="${other}" title="${t.otherName}">${t.other}</a><a class="signin" href="${APP}/auth/sign-in">${t.signIn}</a><a class="btn primary" href="${href(lang, 'signup')}"${cur('signup')}>${t.signup}</a></nav>
</div>
<nav class="mnav" aria-label="${t.menu}">${main.map((p) => `<a href="${href(lang, p)}"${cur(p)}>${lbl(p)}</a>`).join('')}<a href="${APP}/auth/sign-in">${t.signIn}</a></nav>
</header>
<div id="main" class="${wide ? '' : 'wrap doc'}">
${content}
</div>
<footer class="foot">
<div class="wrap">
<div class="fgrid">
<div><div class="brand"><img src="/assets/mark.svg" alt="" width="36" height="36">MeetLore</div>
<p><strong style="color:#fff">${t.publisherLabel}:</strong> ${esc(PUBLISHER)}</p><p>${t.operator}</p><p><a href="mailto:${EMAIL}">${EMAIL}</a></p><p class="social">${t.follow}: ${SOCIAL.map((x) => `<a href="${x.url}" rel="me noopener">${x.name}</a>`).join(' · ')}</p></div>
<nav aria-label="${t.footNav}"><h4>${t.product}</h4><ul>${li('hubs')}${li('book')}${li('news')}${li('data')}${li('partners')}${li('contact')}</ul></nav>
<div><h4>${t.policies}</h4><ul>${policyOrder.map((d) => li(d, LEGAL[lang][d].title)).join('')}</ul></div>
<div><h4>${t.getApp}</h4><ul>${li('signup')}<li><a href="${APP}">${t.webApp}</a></li>${storeItems}</ul></div>
</div>
<div class="base"><span>© ${new Date().getFullYear()} MeetLore. ${lang === 'vi' ? 'Dành cho người từ 18 tuổi.' : 'For people aged 18 and over.'}</span><span><a href="${at('vi')}" lang="vi">Tiếng Việt</a> · <a href="${at('en')}" lang="en">English</a></span></div>
</div>
</footer>
</body>
</html>
`;
}

// ---------- Nội dung các trang ----------

const topicName = (lang: Lang, id: string) => TOPICS.find((x) => x.id === id)?.[lang] ?? id;
const REGION: Record<string, { vi: string; en: string }> = { 'vn-hanoi': { vi: 'Hà Nội', en: 'Hanoi' }, 'vn-laocai': { vi: 'Sa Pa, Lào Cai', en: 'Sa Pa, Lao Cai' } };
const dirUrl = (h: HubSeed) => `https://www.google.com/maps/dir/?api=1&destination=${h.lat},${h.lng}`;

/** Thẻ Hub. Tên cơ sở chỉ hiện khi đã có văn bản đồng ý, để web không gắn tên một cơ sở chưa đồng ý vào MeetLore. */
export function hubCard(lang: Lang, h: HubSeed, full: boolean): string {
  const vi = lang === 'vi'; const x = h[lang]; const agreed = h.agreement === true;
  const status = agreed ? `<span class="tag moss">${vi ? 'Đang hoạt động' : 'Active'}</span>` : `<span class="tag">${vi ? 'Đang thử nghiệm' : 'Pilot'}</span>`;
  const place = agreed ? x.meeting : vi ? 'Điểm gặp cụ thể được báo trong app. Hub này đang chờ văn bản đồng ý chính thức của cơ sở.' : 'The exact meeting point is shown in the app. This Hub is awaiting the venue’s formal agreement.';
  const topics = full ? `<div class="chips">${h.topics.slice(0, 6).map((id) => `<span>${esc(topicName(lang, id))}</span>`).join('')}</div>` : '';
  const details = full ? `<dl><dt>${vi ? 'Điểm gặp' : 'Meeting point'}</dt><dd>${esc(place)}</dd>${x.hours ? `<dt>${vi ? 'Giờ Hub' : 'Hub hours'}</dt><dd>${esc(x.hours)}</dd>` : ''}</dl>` : '';
  return `<article class="card hub" id="${h.slug}">
${status}
<h3 style="margin-top:10px">${esc(x.name)}</h3>
<div class="region">${esc(REGION[h.region]?.[lang] ?? '')}</div>
<p>${esc(x.summary)}</p>${full && agreed ? `<p>${esc(x.story)}</p>` : ''}
${details}${topics}
<div class="links"><a href="/h/${h.slug}">${vi ? 'Xem trong app' : 'View in the app'}</a>${full ? `<a href="${dirUrl(h)}" rel="noopener">${vi ? 'Chỉ đường' : 'Directions'}</a>` : ''}</div>
</article>`;
}

function home(lang: Lang): string {
  const vi = lang === 'vi';
  const beliefs = vi
    ? [['Ai cũng có điều để cho đi', 'Một nghề, một món ăn, một ngôn ngữ, ký ức về một con phố. Giá trị của tri thức không nằm ở bằng cấp: một giờ của nghệ nhân bằng một giờ của giáo sư.'],
       ['Gặp gỡ ngang hàng', 'Không có người bán và người mua. Không phải hướng dẫn viên, không phải hẹn hò. Hai người cùng cho và cùng nhận.'],
       ['An toàn đi trước', 'Gặp ở nơi công cộng có người phụ trách. Mọi người đều được xác minh, và chỉ kết nối khi cả hai cùng đồng ý.'],
       ['Không có tiền giữa người với người', 'Không ai trả hay nhận tiền qua MeetLore. Điểm ghi nhận công sức, không quy ra tiền.'],
       ['Tri thức được ghi công', 'Người chia sẻ được ghi tên. Cộng đồng bản địa giữ quyền với tri thức của mình và có quyền yêu cầu gỡ.'],
       ['Dữ liệu của bạn là của bạn', 'Thu ít nhất có thể, không bán, không dùng cho quảng cáo. Bạn xóa được tài khoản bất cứ lúc nào.']]
    : [['Everyone has something to give', 'A craft, a dish, a language, the memory of a street. Knowledge is not measured by degrees: an artisan’s hour equals a professor’s.'],
       ['Meeting as equals', 'No sellers and no buyers. Not a tour guide, not a dating app. Two people who both give and both receive.'],
       ['Safety comes first', 'Meet in public places with someone in charge. Everyone is verified, and you only connect when both of you agree.'],
       ['No money between people', 'Nobody pays or gets paid through MeetLore. Points recognise effort and have no cash value.'],
       ['Knowledge is credited', 'The person who shares is named. Local communities keep their rights over their own knowledge and can ask for removal.'],
       ['Your data is yours', 'We collect as little as we can, never sell it and never use it for ads. You can delete your account at any time.']];
  const steps = vi
    ? [['Kể điều bạn có thể cho đi', 'Rồi chọn điều bạn muốn học từ người khác.'], ['Được xác minh', 'Admin duyệt từng hồ sơ sau 24 đến 48 giờ. Không ai được duyệt tự động.'], ['Gặp nhau tại Hub', 'Sau buổi gặp, ghi lại điều đã học vào Sổ TriGiao.']]
    : [['Share what you can give', 'Then choose what you would like to learn from others.'], ['Get verified', 'An Admin reviews every profile after 24 to 48 hours. Nobody is approved automatically.'], ['Meet at a Hub', 'Afterwards, write down what you learned in the TriGiao Book.']];
  const teasers: [Page, string, string][] = vi
    ? [['hubs', 'Nơi gặp có thật', `Quán cà phê, không gian văn hóa ở Hà Nội và Sa Pa nhận làm điểm gặp. Hiện có ${HUBS.length} Hub trong đợt thử nghiệm.`],
       ['book', 'Điều đã học được giữ lại', 'Ghi chép ngắn về một nghề, một món ăn, một lễ hội, được duyệt và ghi công cho người chia sẻ.'],
       ['data', 'Biết dữ liệu của bạn đi đâu', 'Chúng tôi thu gì, ai xử lý, giữ bao lâu, và cách bạn xem, sửa hay xóa.']]
    : [['hubs', 'Real places to meet', `Cafés and cultural spaces in Hanoi and Sa Pa act as meeting points. ${HUBS.length} Hubs are in the pilot.`],
       ['book', 'What you learn is kept', 'Short notes on a craft, a dish or a festival, reviewed and credited to the person who shared them.'],
       ['data', 'Know where your data goes', 'What we collect, who processes it, how long we keep it, and how you can see, fix or delete it.']];
  return `
<section class="hero"><div class="wrap grid">
<div>
<div class="kicker">${vi ? 'Tuyên ngôn MeetLore' : 'The MeetLore manifesto'}</div>
<h1>${vi ? 'Đi để hiểu một nơi, qua chính người sống ở đó' : 'Travel to understand a place, through the people who live there'}</h1>
<p class="lead">${vi ? 'MeetLore kết nối du khách với người bản địa tại các TriGiao Hub: gặp ở nơi an toàn, trao nhau điều mình biết. Mỗi cuộc gặp là một lần trao đổi tri thức: ngôn ngữ, nghề, văn hoá và đời sống của nơi bạn đến.' : 'MeetLore connects travellers with locals at TriGiao Hubs: meet somewhere safe and trade what you know. Every meeting is an exchange of knowledge: the language, crafts, culture and everyday life of the place you visit.'}</p>
<div class="actions"><a class="btn primary" href="${href(lang, 'signup')}">${vi ? 'Đăng ký tài khoản' : 'Create an account'}</a><a class="btn ghost" href="${href(lang, 'hubs')}">${vi ? 'Xem các Hub' : 'See the Hubs'}</a></div>
<p class="note">${vi ? 'Đang thử nghiệm ở Hà Nội và Sa Pa · Miễn phí · Từ 18 tuổi · 11 ngôn ngữ' : 'Piloting in Hanoi and Sa Pa · Free · 18+ · 11 languages'}</p>
</div>
<div class="mark"><img src="/assets/mark.svg" alt="" width="320" height="320"></div>
</div></section>

<section class="band"><div class="wrap">
<p class="statement">${vi ? 'Chúng tôi tin rằng hiểu biết thật về một vùng đất không nằm trong sách hướng dẫn, mà ở người làm nghề, người nấu bữa cơm, người kể chuyện của chính nơi đó. MeetLore được làm ra để những cuộc gặp ấy diễn ra an toàn, công bằng và được ghi nhớ.' : 'We believe real understanding of a place is not in a guidebook, but with the people who practise its crafts, cook its meals and tell its stories. MeetLore exists so those meetings can happen safely, fairly and be remembered.'}</p>
<ol class="manifesto">${beliefs.map(([a, b]) => `<li><h3>${a}</h3><p>${b}</p></li>`).join('')}</ol>
</div></section>

<section><div class="wrap">
<div class="kicker">${vi ? 'Cách hoạt động' : 'How it works'}</div>
<h2>${vi ? 'Ba bước, không vội' : 'Three steps, no rush'}</h2>
<div class="cols" style="margin-top:20px">${steps.map(([a, b], i) => `<div class="card step"><div class="n">${i + 1}</div><h3>${a}</h3><p>${b}</p></div>`).join('')}</div>
</div></section>

<section class="band"><div class="wrap cols tease">
${teasers.map(([p, h, b]) => `<div class="card"><div class="kicker">${L[lang][p as 'hubs']}</div><h3>${h}</h3><p>${b}</p><p><a class="more" href="${href(lang, p)}">${vi ? 'Xem thêm' : 'Learn more'} →</a></p></div>`).join('')}
</div></section>

<section class="ink"><div class="wrap" style="text-align:center">
<h2>${vi ? 'Sẵn sàng cho cuộc gặp đầu tiên?' : 'Ready for your first meeting?'}</h2>
<p style="max-width:620px;margin:0 auto 24px">${vi ? 'Tạo tài khoản trên web hoặc trong app, khai điều bạn có thể cho đi, và chờ Admin duyệt.' : 'Create an account on the web or in the app, share what you can give, and wait for an Admin to approve you.'}</p>
<div class="actions" style="justify-content:center"><a class="btn primary" href="${href(lang, 'signup')}">${vi ? 'Đăng ký' : 'Sign up'}</a><a class="btn ghost" href="${href(lang, 'partners')}">${vi ? 'Mở một Hub' : 'Open a Hub'}</a></div>
</div></section>`;
}

function hubs(lang: Lang): string {
  const vi = lang === 'vi';
  return `
<section class="hero" style="padding-bottom:24px"><div class="wrap">
<div class="kicker">TriGiao Hub</div>
<h1>${vi ? 'Nơi gặp gỡ có thật, có người phụ trách' : 'Real meeting places, with someone in charge'}</h1>
<p class="lead">${vi ? 'Hub là nơi công cộng nhận làm điểm gặp: có chỗ ngồi, có người phụ trách, có giờ mở cửa rõ ràng. Bạn chỉ gặp người khác tại Hub sau khi cả hai đã được xác minh và cùng đồng ý.' : 'A Hub is a public place that acts as a meeting point: seating, a person in charge and clear opening hours. You only meet someone at a Hub after you are both verified and both agree.'}</p>
</div></section>
<section class="tight" style="padding-top:0"><div class="wrap">
<ul class="ticks" style="margin-bottom:28px">${(vi ? ['Khu vực chung có chỗ ngồi, không phải phòng riêng', 'Có người phụ trách và giờ mở cửa rõ ràng', 'Có văn bản đồng ý của cơ sở trước khi hoạt động', 'Không bán thứ hạng: Hub nào cũng hiện như nhau'] : ['A shared area with seating, never a private room', 'Someone in charge and clear opening hours', 'A signed venue agreement before going live', 'No paid ranking: every Hub is shown equally']).map((x) => `<li>${x}</li>`).join('')}</ul>
<h2>${vi ? 'Các Hub trong đợt thử nghiệm' : 'Hubs in the pilot'}</h2>
<div class="cols" style="margin-top:16px">${HUBS.map((h) => hubCard(lang, h, true)).join('')}</div></div></section>
<section class="band"><div class="wrap cols">
<div><h2>${vi ? 'Muốn có Hub ở nơi bạn sống?' : 'Want a Hub where you live?'}</h2><p>${vi ? 'Đề xuất trong app. Chúng tôi chấm theo nhu cầu, tri thức địa phương, an toàn và sự đồng ý của cộng đồng.' : 'Suggest one in the app. We score requests on demand, local knowledge, safety and community consent.'}</p><a class="btn ghost" href="${APP}/hub-request">${vi ? 'Đề xuất Hub' : 'Suggest a Hub'}</a></div>
<div><h2>${vi ? 'Bạn có một không gian?' : 'Do you run a space?'}</h2><p>${vi ? 'Quán cà phê, nhà văn hóa, cơ sở lưu trú, CLB cộng đồng có thể đăng ký. Admin đến khảo sát trước khi duyệt.' : 'Cafés, cultural houses, guesthouses and community clubs can apply. An Admin visits before approval.'}</p><a class="btn ghost" href="${href(lang, 'partners')}">${vi ? 'Đăng ký làm Hub' : 'Apply to be a Hub'}</a></div>
</div></section>`;
}

type FigLite = { key: string; name: string; y: number; m?: number; d?: number; died: number; field: string; hint: string; fact: string; q?: string; qsrc?: string; image: string; portrait: boolean };
const lite = (lang: Lang, key: string, f: Figure): FigLite => ({ key, name: f.name, y: f.born.y, m: f.born.m, d: f.born.d, died: f.died, field: FIELDS[f.field][lang], hint: f[lang].hint, fact: f[lang].fact, q: f.quote?.[lang], qsrc: f.quote?.src, image: f.image ?? `${f.id}.webp`, portrait: f.art === 'portrait' });

/** Dữ liệu cho thẻ "Nhân vật hôm nay"; trình duyệt chọn theo ngày, cùng quy tắc với app (pickFigure). */
export function figureData(lang: Lang) {
  return { dated: Object.entries(FIGURES).map(([k, f]) => lite(lang, k, f)), undated: UNDATED.map((f) => lite(lang, '', f)) };
}

function book(lang: Lang, mediaBase: string | null): string {
  const vi = lang === 'vi';
  const data = JSON.stringify(figureData(lang)).replace(/</g, '\\u003c');
  const label = vi ? { today: 'Nhân vật hôm nay', remember: 'Nhân vật để nhớ', born: 'Sinh ngày', ai: 'Ký họa minh họa bằng AI' } : { today: 'Born on this day', remember: 'A figure to remember', born: 'Born', ai: 'AI-assisted illustrative sketch' };
  return `
<section class="hero" style="padding-bottom:24px"><div class="wrap">
<div class="kicker">${vi ? 'Sổ TriGiao' : 'The TriGiao Book'}</div>
<h1>${vi ? 'Tri thức được ghi công, không bị bán' : 'Knowledge that is credited, not sold'}</h1>
<p class="lead">${vi ? 'Mỗi buổi gặp có thể để lại một điều đáng nhớ. MeetLore giúp ghi lại, duyệt và ghi công cho người đã chia sẻ, đồng thời tôn trọng quyền của cộng đồng với tri thức của họ.' : 'Every meeting can leave something worth keeping. MeetLore helps record it, review it and credit the person who shared it, while respecting each community’s rights over its own knowledge.'}</p>
</div></section>

<section class="tight" style="padding-top:0"><div class="wrap">
<div class="card" id="figure" hidden>
<div class="figure noimg" id="fig-grid">
<div id="fig-media" hidden><img id="fig-img" alt="" width="1200" height="800" hidden><p class="note" id="fig-ai" hidden style="margin-top:6px">${label.ai}</p></div>
<div><div class="kicker" id="fig-label"></div><h2 id="fig-name"></h2><div class="years" id="fig-years"></div><p id="fig-fact"></p><q id="fig-q" hidden></q><div class="note" id="fig-src"></div>
<p style="margin-top:14px"><a href="${APP}">${vi ? 'Đoán năm sinh trong app' : 'Guess the birth year in the app'} →</a></p></div>
</div></div>
</div></section>

<section><div class="wrap cols">
<div class="card"><h3>${vi ? 'Sổ TriGiao' : 'The TriGiao Book'}</h3><p>${vi ? 'Ghi chép ngắn về một nghề, một món ăn, một lễ hội hay một câu chuyện của nơi bạn đến. Mỗi ghi chép được người duyệt kiểm tra về độ chính xác, nguồn và sự đồng ý trước khi đăng.' : 'Short notes on a craft, a dish, a festival or a story from the place you visit. Each note is checked by a reviewer for accuracy, sources and consent before it is published.'}</p></div>
<div class="card"><h3>${vi ? 'Giờ tri thức' : 'Knowledge Hours'}</h3><p>${vi ? '100 điểm bằng 1 Giờ tri thức. Điểm đo công sức tạo ra nội dung, không đo bằng cấp: một giờ của nghệ nhân bằng một giờ của giáo sư. Điểm không có giá trị tiền mặt, không nạp, không rút.' : '100 points equal 1 Knowledge Hour. Points measure the effort behind the content, not degrees: an artisan’s hour equals a professor’s. Points have no cash value and cannot be bought or withdrawn.'}</p></div>
<div class="card"><h3>${vi ? 'Quỹ cộng đồng' : 'Community funds'}</h3><p>${vi ? 'Du khách có thể tặng điểm vào quỹ cộng đồng của Hub. Tri thức của cộng đồng dân tộc có thể ghi điểm cho cả cộng đồng thay vì một người, và cộng đồng có quyền yêu cầu gỡ nội dung.' : 'Travellers can donate points to a Hub’s community fund. Knowledge from an ethnic community can be credited to the whole community rather than one person, and the community can ask for content to be removed.'}</p></div>
</div>
<div class="wrap" style="margin-top:20px"><p><a href="${href(lang, 'points')}">${esc(LEGAL[lang].points.title)}</a> · <a href="${href(lang, 'content')}">${esc(LEGAL[lang].content.title)}</a> · <a href="${href(lang, 'community')}">${esc(LEGAL[lang].community.title)}</a></p></div>
</section>
<script>
(function(){
var D=${data};var MEDIA=${JSON.stringify(mediaBase)};var L=${JSON.stringify(label)};
var now=new Date(new Date().toLocaleString('en-US',{timeZone:'Asia/Ho_Chi_Minh'}));
var mm=String(now.getMonth()+1).padStart(2,'0'),dd=String(now.getDate()).padStart(2,'0');
var f=null,birthday=false;for(var i=0;i<D.dated.length;i++){if(D.dated[i].key===mm+'-'+dd){f=D.dated[i];birthday=true;break;}}
if(!f){var all=D.dated.concat(D.undated);var n=Math.floor((Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())-Date.UTC(2026,0,1))/86400000);f=all[((n%all.length)+all.length)%all.length];}
var $=function(id){return document.getElementById(id)};
$('fig-label').textContent=(birthday?L.today:L.remember)+' · '+f.field;$('fig-name').textContent=f.name;
$('fig-years').textContent=(f.d&&f.m?L.born+' '+f.d+'/'+f.m+'/':'')+f.y+' – '+f.died;$('fig-fact').textContent=f.fact;
if(f.q){$('fig-q').textContent=f.q;$('fig-q').hidden=false;$('fig-src').textContent=f.qsrc||'';}
if(MEDIA){var img=$('fig-img');img.onload=function(){img.hidden=false;$('fig-ai').hidden=false;$('fig-media').hidden=false;$('fig-grid').classList.remove('noimg');};img.onerror=function(){img.remove();};img.alt=f.name;img.src=MEDIA+f.image;}
$('figure').hidden=false;
})();
</script>`;
}

function partners(lang: Lang): string {
  const vi = lang === 'vi';
  const cards = vi
    ? [
        ['Trở thành TriGiao Hub', 'Cơ sở lưu trú, quán cà phê, hàng quán, CLB cộng đồng, nhà văn hóa. Đơn miễn phí. Admin đến khảo sát thực tế rồi mới duyệt. MeetLore không bán thứ hạng: Hub nào cũng hiện như nhau.', ['Có chỗ ngồi công cộng, giờ mở cửa rõ ràng', 'Một người phụ trách nhận việc đối chiếu giấy tờ khi cần', 'Văn bản đồng ý của cơ sở trước khi Hub chính thức hoạt động'], `${APP}/partner/apply`, 'Đăng ký trong app'],
        ['Đối tác ưu đãi', 'Cơ sở ăn uống, lưu trú, di chuyển tự tài trợ ưu đãi để đón khách. Du khách dùng điểm để nhận ưu đãi; mỗi ưu đãi dùng một lần, có hạn và được xác nhận bằng mã QR.', ['Bạn tự chọn mức và số lượng ưu đãi mỗi tháng', 'Không có thanh toán qua app', 'Bắt đầu với 3 đến 5 đối tác trong đợt thử nghiệm'], `mailto:${EMAIL}?subject=Doi%20tac%20uu%20dai`, 'Gửi email'],
        ['Nhà tài trợ', 'Một màn hình nhà tài trợ hiện tối đa một lần mỗi ngày khi mở app, có nhãn "Quảng cáo" rõ ràng và nút Đóng. Nhà tài trợ được luân phiên đều nhau.', ['Ảnh dọc 9:16, chữ và logo ở vùng giữa', 'Không nhận quảng cáo thuốc lá, rượu mạnh, cờ bạc, thuốc', 'Nhà tài trợ chịu trách nhiệm về nội dung quảng cáo'], `mailto:${EMAIL}?subject=Tai%20tro`, 'Gửi email'],
      ]
    : [
        ['Become a TriGiao Hub', 'Guesthouses, cafés, eateries, community clubs and cultural houses. Applying is free. An Admin visits in person before approval. MeetLore never sells ranking: every Hub is shown equally.', ['Public seating and clear opening hours', 'One person in charge who can check documents when needed', 'A signed venue agreement before the Hub goes live'], `${APP}/partner/apply`, 'Apply in the app'],
        ['Reward partners', 'Food, lodging and transport businesses fund their own offers to welcome guests. Travellers use points to claim them; each offer is single-use, time-limited and confirmed by QR code.', ['You set the value and number of offers each month', 'No payments through the app', 'The pilot starts with 3 to 5 partners'], `mailto:${EMAIL}?subject=Reward%20partner`, 'Email us'],
        ['Sponsors', 'One sponsor screen appears at most once a day when the app opens, clearly labelled "Advertisement" with a Close button. Sponsors rotate evenly.', ['Portrait 9:16 image, text and logo in the centre area', 'No tobacco, strong alcohol, gambling or medicine ads', 'Sponsors are responsible for their ad content'], `mailto:${EMAIL}?subject=Sponsorship`, 'Email us'],
      ];
  return `
<section class="hero" style="padding-bottom:24px"><div class="wrap">
<div class="kicker">${vi ? 'Đối tác' : 'Partners'}</div>
<h1>${vi ? 'Cùng mở những nơi gặp gỡ tử tế' : 'Help open good places to meet'}</h1>
<p class="lead">${vi ? 'MeetLore do Công ty CP Dịch vụ Trực tuyến Mosa vận hành, phối hợp với SantaClaus Vietnam Foundation. Chúng tôi tìm những người muốn giữ cho việc gặp gỡ giữa du khách và người bản địa an toàn, công bằng và có ích cho nơi đó.' : 'MeetLore is operated by Mosa Online Service JSC in cooperation with SantaClaus Vietnam Foundation. We are looking for people who want meetings between travellers and locals to be safe, fair and good for the place.'}</p>
</div></section>
<section class="tight" style="padding-top:0"><div class="wrap cols">
${cards.map(([title, body, items, link, cta]) => `<div class="card"><h3>${title}</h3><p>${body}</p><ul>${(items as string[]).map((i) => `<li>${i}</li>`).join('')}</ul><a class="btn ghost" href="${link}">${cta}</a></div>`).join('')}
</div></section>
<section class="band"><div class="wrap">
<h2>${vi ? 'Cộng đồng địa phương và nhà trường' : 'Local communities and schools'}</h2>
<p style="max-width:720px">${vi ? 'Với các bản làng như Cát Cát, Tả Van, chúng tôi chỉ mở Hub khi có sự đồng ý của cộng đồng, có người kết nối tại chỗ và có quỹ cộng đồng. Trường đại học, CLB sinh viên có thể giới thiệu người bản địa từ 18 tuổi tham gia, theo quy tắc an toàn chung.' : 'In villages such as Cat Cat and Ta Van, we only open a Hub with the community’s consent, a local connector and a community fund. Universities and student clubs can introduce locals aged 18 and over, under the same safety rules.'}</p>
<p>${vi ? 'Liên hệ hợp tác' : 'Partnership enquiries'}: <a href="mailto:${EMAIL}">${EMAIL}</a> · <a href="${href(lang, 'hub-rules')}">${esc(LEGAL[lang]['hub-rules'].title)}</a></p>
</div></section>`;
}

/** Lấy một mục "### n." trong văn bản pháp lý, để trang web luôn khớp với chính sách. */
export function legalSection(body: string, n: number): string {
  const parts = body.split(/\n(?=### )/); const sec = parts.find((p) => p.startsWith(`### ${n}.`));
  return sec ? sec.split('\n').slice(1).join('\n') : '';
}

const pageHead = (kicker: string, h1: string, lead: string) => `<section class="hero" style="padding-bottom:24px"><div class="wrap"><div class="kicker">${kicker}</div><h1>${h1}</h1><p class="lead">${lead}</p></div></section>`;
const mail = (subject: string) => `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}`;

function dataSafety(lang: Lang): string {
  const vi = lang === 'vi'; const P = LEGAL[lang].privacy.body;
  const summary = vi
    ? ['Chỉ thu dữ liệu cần để kết nối an toàn; không bán, không dùng cho quảng cáo.', 'Ảnh giấy tờ được che phần nhạy cảm ngay trên điện thoại; máy chủ không nhận ảnh gốc và xóa ảnh 30 ngày sau khi duyệt.', 'Vị trí GPS được so trên điện thoại để báo gần Hub, không gửi lên máy chủ, không lưu vết di chuyển.', 'AI chỉ giúp sơ duyệt hồ sơ; mọi quyết định do Admin là con người đưa ra. Dữ liệu gửi AI không dùng để huấn luyện.', 'Tin nhắn chỉ hai người trong cuộc thấy; Admin chỉ đọc tin nằm trong báo cáo.', 'Bạn xem, sửa, tải về hoặc xóa dữ liệu bất cứ lúc nào.']
    : ['We collect only what is needed for safe connections; we never sell it or use it for ads.', 'Sensitive parts of ID photos are covered on your phone; our servers never get the original and delete the photo 30 days after review.', 'GPS is compared on your phone for Hub alerts, never sent to our servers, and no movement history is kept.', 'AI only helps pre-screen profiles; every decision is made by a human Admin. Data sent to the AI is not used for training.', 'Only the two people in a conversation see its messages; Admins read only messages included in a report.', 'You can view, correct, download or delete your data at any time.'];
  const rights: [string, string, string, string][] = vi
    ? [['Xem và sửa', 'Phần lớn thông tin sửa được ngay trong app.', `${APP}/me/privacy`, 'Mở Tôi → Quyền riêng tư'],
       ['Nhận bản sao dữ liệu', 'Gửi email từ địa chỉ bạn đã đăng ký; chúng tôi gửi bản sao trong thời hạn luật định.', mail('Yêu cầu bản sao dữ liệu'), 'Gửi yêu cầu'],
       ['Rút lại đồng ý hoặc hạn chế xử lý', 'Rút lại đồng ý xác minh sẽ dừng các chức năng kết nối.', mail('Rút lại đồng ý / hạn chế xử lý'), 'Gửi yêu cầu'],
       ['Xóa tài khoản', 'Xóa ngay trong app, hoặc theo hướng dẫn nếu đã gỡ app.', href(lang, 'delete-account'), 'Xem cách xóa'],
       ['Khiếu nại', 'Nếu bạn cho rằng dữ liệu bị xử lý sai, hãy cho chúng tôi biết.', mail('Khiếu nại về dữ liệu cá nhân'), 'Gửi khiếu nại']]
    : [['View and correct', 'Most details can be changed right in the app.', `${APP}/me/privacy`, 'Open Me → Privacy'],
       ['Get a copy of your data', 'Email us from your registered address; we send a copy within the legal time limit.', mail('Data copy request'), 'Send a request'],
       ['Withdraw consent or restrict processing', 'Withdrawing consent to verification stops connection features.', mail('Withdraw consent / restrict processing'), 'Send a request'],
       ['Delete your account', 'Delete it in the app, or follow the steps if you have removed the app.', href(lang, 'delete-account'), 'See how'],
       ['Complain', 'If you think your data was handled wrongly, tell us.', mail('Personal data complaint'), 'Send a complaint']];
  const docs: [LegalDoc, string][] = vi
    ? [['privacy', 'Thu gì, vì sao, giữ bao lâu'], ['terms', 'Điều kiện dùng MeetLore'], ['community', 'Cư xử với nhau thế nào'], ['safety', 'Chuẩn bị và gặp mặt an toàn'], ['points', 'Điểm, Giờ tri thức, ưu đãi'], ['content', 'Quyền với nội dung bạn viết'], ['hub-rules', 'Điều Hub cam kết'], ['delete-account', 'Xóa tài khoản và dữ liệu']]
    : [['privacy', 'What we collect, why, how long'], ['terms', 'Conditions for using MeetLore'], ['community', 'How we treat each other'], ['safety', 'Preparing and meeting safely'], ['points', 'Points, Knowledge Hours, rewards'], ['content', 'Rights in what you write'], ['hub-rules', 'What Hubs commit to'], ['delete-account', 'Deleting your account and data']];
  return `
${pageHead(L[lang].data, vi ? 'Dữ liệu của bạn, quyền của bạn' : 'Your data, your rights', vi ? 'Bạn nên biết rõ MeetLore giữ gì về mình, ai xử lý giúp chúng tôi, và cách bạn kiểm soát dữ liệu đó. Trang này tóm tắt; bản đầy đủ nằm trong Chính sách riêng tư.' : 'You should know exactly what MeetLore keeps about you, who processes it for us, and how you stay in control. This page is a summary; the full text is in the Privacy Policy.')}
<section class="tight" style="padding-top:0"><div class="wrap"><ul class="ticks">${summary.map((x) => `<li>${x}</li>`).join('')}</ul></div></section>
<section class="band"><div class="wrap">
<h2>${vi ? 'Ai xử lý dữ liệu giúp chúng tôi' : 'Who processes data for us'}</h2>
<div class="doc" style="max-width:none">${bodyToHtml(legalSection(P, 4))}</div>
</div></section>
<section><div class="wrap">
<h2>${vi ? 'Thực hiện quyền của bạn' : 'Use your rights'}</h2>
<p style="max-width:720px">${vi ? 'Để bảo vệ bạn, yêu cầu qua email cần gửi từ địa chỉ đã đăng ký tài khoản. Chúng tôi trả lời trong vòng 3 ngày làm việc.' : 'To protect you, email requests must come from the address registered to your account. We reply within 3 working days.'}</p>
<div class="cols" style="margin-top:16px">${rights.map(([h, b, link, cta]) => `<div class="card"><h3>${h}</h3><p>${b}</p><a href="${link}">${cta} →</a></div>`).join('')}</div>
</div></section>
<section class="band"><div class="wrap">
<h2>${vi ? 'An toàn khi gặp mặt' : 'Safety when meeting'}</h2>
<p style="max-width:720px">${vi ? 'Lần gặp đầu luôn ở Hub. Có việc khẩn cấp: gọi 113 (công an) hoặc 115 (cấp cứu) trước, rồi báo trong app tại mục Báo cáo. Báo cáo khẩn được xử lý trong 2 giờ, từ 7:00 đến 22:00.' : 'Your first meeting is always at a Hub. In an emergency, call 113 (police) or 115 (ambulance) in Vietnam first, then report it in the app. Urgent reports are handled within 2 hours, 7:00 to 22:00.'}</p>
<p><a href="${href(lang, 'safety')}">${esc(LEGAL[lang].safety.title)} →</a></p>
</div></section>
<section><div class="wrap">
<h2>${vi ? 'Chính sách và điều khoản' : 'Policies and terms'}</h2>
<div class="docgrid" style="margin-top:16px">${docs.map(([d, sub]) => `<a href="${href(lang, d)}">${esc(LEGAL[lang][d].title)}<span>${sub}</span></a>`).join('')}</div>
</div></section>`;
}

function contact(lang: Lang): string {
  const vi = lang === 'vi';
  const cards: [string, string, string, string][] = vi
    ? [['Tài khoản và hỗ trợ', 'Không đăng nhập được, hồ sơ chưa được duyệt, lỗi trong app.', mail('Hỗ trợ tài khoản'), EMAIL],
       ['Dữ liệu cá nhân', 'Xem, sao chép, sửa, xóa dữ liệu hoặc khiếu nại.', href(lang, 'data'), 'Trang Dữ liệu an toàn'],
       ['Hợp tác và mở Hub', 'Quán cà phê, không gian văn hóa, đối tác ưu đãi, nhà tài trợ.', href(lang, 'partners'), 'Trang Đối tác'],
       ['Báo chí', 'Thông tin về MeetLore và đợt thử nghiệm.', mail('Báo chí'), EMAIL]]
    : [['Account and support', 'Cannot sign in, profile not yet approved, a bug in the app.', mail('Account support'), EMAIL],
       ['Personal data', 'See, copy, correct or delete your data, or complain.', href(lang, 'data'), 'Data & safety page'],
       ['Partnerships and Hubs', 'Cafés, cultural spaces, reward partners, sponsors.', href(lang, 'partners'), 'Partners page'],
       ['Press', 'About MeetLore and the pilot.', mail('Press'), EMAIL]];
  return `
${pageHead(L[lang].contact, vi ? 'Liên hệ MeetLore' : 'Contact MeetLore', vi ? 'Chúng tôi trả lời trong vòng 3 ngày làm việc.' : 'We reply within 3 working days.')}
<section class="tight" style="padding-top:0"><div class="wrap">
<div class="card" style="border-color:var(--son);background:var(--son-soft);margin-bottom:24px"><h3>${vi ? 'Đang gặp nguy hiểm?' : 'In danger right now?'}</h3><p>${vi ? 'Gọi 113 (công an) hoặc 115 (cấp cứu) trước, rồi báo cho chúng tôi trong app tại mục Báo cáo.' : 'Call 113 (police) or 115 (ambulance) in Vietnam first, then tell us in the app under Report.'}</p></div>
<div class="cols">${cards.map(([h, b, link, cta]) => `<div class="card"><h3>${h}</h3><p>${b}</p><a href="${link}">${cta}</a></div>`).join('')}</div>
</div></section>
<section class="band"><div class="wrap split">
<div><h2>${vi ? 'Đơn vị phát hành và vận hành' : 'Publisher and operator'}</h2>
<p><strong>${L[lang].publisherLabel}:</strong> ${esc(PUBLISHER)}</p>
<p>${L[lang].operator}</p></div>
<div><h2>${vi ? 'Xóa tài khoản' : 'Delete your account'}</h2><p>${vi ? 'Trong app: Tôi → Quyền riêng tư → Xóa tài khoản.' : 'In the app: Me → Privacy → Delete account.'}</p><p><a href="${href(lang, 'delete-account')}">${esc(LEGAL[lang]['delete-account'].title)} →</a></p></div>
</div></section>`;
}

function signUp(lang: Lang): string {
  const vi = lang === 'vi';
  const need = vi
    ? ['Đủ 18 tuổi, là du khách hoặc người đang sống ở nơi có Hub.', 'Một địa chỉ email để nhận mã xác nhận.', 'Ảnh giấy tờ tùy thân: app tự che số giấy tờ, mã QR, địa chỉ ngay trên điện thoại trước khi gửi.', 'Một người trợ giúp để liên hệ khi khẩn cấp.']
    : ['You are 18 or older, a traveller or someone living where there is a Hub.', 'An email address to receive a confirmation code.', 'A photo of your ID: the app covers the number, QR code and address on your phone before sending.', 'A helper we can contact in an emergency.'];
  const steps = vi
    ? ['Tạo tài khoản bằng email và mật khẩu.', 'Khai điều bạn có thể cho đi và muốn học, ngôn ngữ, kế hoạch chuyến đi.', 'Tải ảnh giấy tờ và ảnh chân dung để xác minh.', 'Chờ Admin duyệt (24 đến 48 giờ). Trong lúc chờ, bạn vẫn xem Hub và Sổ TriGiao.']
    : ['Create an account with an email and password.', 'Share what you can give and want to learn, your languages and trip plans.', 'Upload an ID photo and a portrait for verification.', 'Wait for an Admin to approve you (24 to 48 hours). Meanwhile you can browse Hubs and the TriGiao Book.'];
  return `
${pageHead(L[lang].signup, vi ? 'Tạo tài khoản MeetLore' : 'Create your MeetLore account', vi ? 'Miễn phí. Dùng được trên web, iPhone và Android với cùng một tài khoản.' : 'Free. Use the same account on the web, iPhone and Android.')}
<section class="tight" style="padding-top:0"><div class="wrap split">
<div>
<h2>${vi ? 'Bạn cần chuẩn bị' : 'What you need'}</h2>
<ul class="ticks" style="grid-template-columns:1fr">${need.map((x) => `<li>${x}</li>`).join('')}</ul>
<h2 style="margin-top:32px">${vi ? 'Các bước' : 'Steps'}</h2>
<ol class="steps">${steps.map((x) => `<li>${x}</li>`).join('')}</ol>
</div>
<div class="card" style="padding:28px">
<h2>${vi ? 'Bắt đầu' : 'Get started'}</h2>
<div class="actions" style="flex-direction:column"><a class="btn primary" style="text-align:center" href="${APP}/auth/sign-up">${vi ? 'Đăng ký trên web' : 'Sign up on the web'}</a><a class="btn ghost" style="text-align:center" href="${APP}/auth/sign-in">${vi ? 'Đã có tài khoản? Đăng nhập' : 'Have an account? Sign in'}</a></div>
<p class="note" style="margin-top:8px">${vi ? 'Hoặc tải app' : 'Or get the app'}</p>
<div class="stores">${storeLinks(lang)}</div>
<p class="note" style="margin-top:18px">${vi ? 'Khi tạo tài khoản, bạn đồng ý với' : 'By creating an account you accept the'} <a href="${href(lang, 'terms')}">${esc(LEGAL[lang].terms.title)}</a>, <a href="${href(lang, 'community')}">${esc(LEGAL[lang].community.title)}</a> ${vi ? 'và đã đọc' : 'and have read the'} <a href="${href(lang, 'privacy')}">${esc(LEGAL[lang].privacy.title)}</a>.</p>
</div>
</div></section>`;
}

/** Trang danh sách tin tức và từng bài. Bài chỉ có tiếng Việt thì không hiện ở bản tiếng Anh. */
function newsList(lang: Lang, posts: NewsPost[]): string {
  const vi = lang === 'vi'; const dmy = (d: string) => d.split('-').reverse().join('/');
  const items = posts.filter((p) => vi || p.en);
  return `<section class="hero" style="padding-bottom:24px"><div class="wrap"><div class="kicker">${vi ? 'Tin tức' : 'News'}</div><h1>${vi ? 'Tin tức MeetLore' : 'MeetLore news'}</h1><p class="lead">${vi ? 'Hub mới, những buổi gặp đáng nhớ và điều người ta đã trao cho nhau.' : 'New Hubs, memorable meetups and what people have shared with each other.'}</p></div></section>
<section class="tight"><div class="wrap">${items.length ? `<div class="newslist">${items.map((p) => { const x = vi ? p.vi : p.en!; return `<a class="card" href="${href(lang, 'news')}/${p.slug}"><div class="date">${dmy(p.date)}</div><h3 style="margin:6px 0">${esc(x.title)}</h3>${x.summary ? `<p style="margin:0">${esc(x.summary)}</p>` : ''}</a>`; }).join('')}</div>`
    : `<p class="lead">${vi ? 'Chưa có bài viết. Tin mới về các Hub ở Hà Nội, Sa Pa và những buổi TriGiao sẽ sớm có ở đây.' : 'No posts yet. News about Hubs in Hanoi and Sa Pa and TriGiao meetups is coming soon.'}</p>`}</div></section>`;
}
function newsPost(lang: Lang, p: NewsPost): string {
  const vi = lang === 'vi'; const x = vi ? p.vi : p.en!; const dmy = p.date.split('-').reverse().join('/');
  return `<section class="hero" style="padding-bottom:16px"><div class="wrap"><div class="kicker"><a href="${href(lang, 'news')}" style="color:inherit;text-decoration:none">${vi ? 'Tin tức' : 'News'}</a></div><h1>${esc(x.title)}</h1><p class="lead" style="margin:0">${dmy}</p></div></section>
<section class="tight"><div class="wrap"><article class="post">${p.cover ? `<p><img src="${esc(p.cover)}" alt="" style="width:100%;border-radius:14px"></p>` : ''}${md(x.body)}<p style="margin-top:28px"><a href="${href(lang, 'news')}">← ${vi ? 'Tất cả tin tức' : 'All news'}</a></p></article></div></section>`;
}

const docPage = (title: string, inner: string, note?: string) => `<main style="margin:32px 0"><h1 style="font-size:clamp(28px,4.5vw,38px)">${esc(title)}</h1>${note ? `<p><span class="tag">${esc(note)}</span></p>` : ''}${inner}</main>`;

// Đường dẫn của app được chuyển sang app.meetlore.app. Trên điện thoại đã cài app, /h, /k, /invite mở thẳng app trước khi tới đây.
export const REDIRECTS = `# Cloudflare Pages: chuyển các đường dẫn của app sang app.meetlore.app
/legal/:doc /:doc 301
/stories /book 301
/en/stories /en/book 301
/xoa-tai-khoan /delete-account 301
/en/legal/:doc /en/:doc 301
/h/* ${APP}/h/:splat 302
/k/* ${APP}/k/:splat 302
/invite/* ${APP}/invite/:splat 302
/auth/* ${APP}/auth/:splat 302
/partner ${APP}/partner 302
/partner/* ${APP}/partner/:splat 302
/hub-request ${APP}/hub-request 302
/help ${APP}/help 302
/report ${APP}/report 302
/admin ${APP}/admin 302
/admin/* ${APP}/admin/:splat 302
`;

export function buildSite(out: string, opts: { mediaBase?: string | null } = {}): string[] {
  const files: string[] = []; const root = resolve(import.meta.dirname, '..');
  const put = (rel: string, body: string) => { const f = join(out, rel); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, body); files.push(rel); };
  const media = opts.mediaBase ?? null;
  const news = loadNews(join(root, 'content', 'news'));
  for (const lang of ['vi', 'en'] as Lang[]) {
    const vi = lang === 'vi'; const base = vi ? '' : 'en/';
    const t = L[lang];
    put(`${base}index.html`, layout(lang, 'home', vi ? 'Gặp người bản địa, trao nhau tri thức' : 'Meet locals, trade knowledge', vi ? 'MeetLore kết nối du khách với người bản địa tại các TriGiao Hub ở Hà Nội và Sa Pa: gặp ở nơi an toàn, trao nhau điều mình biết.' : 'MeetLore connects travellers with locals at TriGiao Hubs in Hanoi and Sa Pa: meet somewhere safe and trade what you know.', home(lang)));
    put(`${base}hubs/index.html`, layout(lang, 'hubs', t.hubs, vi ? 'Các TriGiao Hub đang thử nghiệm ở Hà Nội và Sa Pa.' : 'TriGiao Hubs in the Hanoi and Sa Pa pilot.', hubs(lang)));
    put(`${base}book/index.html`, layout(lang, 'book', t.book, vi ? 'Sổ TriGiao, Giờ tri thức, quỹ cộng đồng và nhân vật hôm nay.' : 'The TriGiao Book, Knowledge Hours, community funds and a figure for today.', book(lang, media)));
    put(`${base}news/index.html`, layout(lang, 'news', t.news, vi ? 'Tin tức MeetLore: Hub mới, những buổi gặp và điều người ta trao cho nhau.' : 'MeetLore news: new Hubs, meetups and what people share.', newsList(lang, news)));
    for (const p of news) { const x = vi ? p.vi : p.en; if (!x) continue;
      put(`${base}news/${p.slug}/index.html`, layout(lang, 'news', x.title, x.summary || x.title, newsPost(lang, p), true, { vi: `/news/${p.slug}`, en: p.en ? `/en/news/${p.slug}` : undefined })); }
    put(`${base}data-safety/index.html`, layout(lang, 'data', t.data, vi ? 'MeetLore thu gì, ai xử lý, giữ bao lâu và cách bạn xem, sửa, xóa dữ liệu.' : 'What MeetLore collects, who processes it, how long it is kept, and how to view, correct or delete it.', dataSafety(lang)));
    put(`${base}contact/index.html`, layout(lang, 'contact', t.contact, vi ? 'Liên hệ MeetLore và thông tin đơn vị phát hành.' : 'Contact MeetLore and publisher details.', contact(lang)));
    put(`${base}sign-up/index.html`, layout(lang, 'signup', t.signup, vi ? 'Tạo tài khoản MeetLore trên web, iPhone hoặc Android.' : 'Create a MeetLore account on the web, iPhone or Android.', signUp(lang)));
    put(`${base}partners/index.html`, layout(lang, 'partners', t.partners, vi ? 'Mở một TriGiao Hub, làm đối tác ưu đãi hoặc nhà tài trợ của MeetLore.' : 'Open a TriGiao Hub, become a reward partner or a MeetLore sponsor.', partners(lang)));
    for (const d of DOCS) put(`${base}${d}/index.html`, layout(lang, d, LEGAL[lang][d].title, LEGAL[lang][d].title, docPage(LEGAL[lang][d].title, bodyToHtml(LEGAL[lang][d].body), LEGAL_DRAFT[lang]), false));
  }
  put('_redirects', REDIRECTS);
  put('404.html', layout('vi', 'home', 'Không tìm thấy trang', 'Không tìm thấy trang', `<section class="hero"><div class="wrap"><h1>Không tìm thấy trang · Page not found</h1><p class="lead">Trang này không có hoặc đã chuyển chỗ.</p><div class="actions"><a class="btn primary" href="/">Trang chủ</a><a class="btn ghost" href="/en/">Home (English)</a></div></div></section>`));
  put('robots.txt', 'User-agent: *\nAllow: /\nSitemap: https://meetlore.app/sitemap.xml\n');
  const pages: Page[] = ['home', 'hubs', 'book', 'news', 'data', 'contact', 'signup', 'partners', ...DOCS];
  const postUrls = news.flatMap((p) => [`/news/${p.slug}`, ...(p.en ? [`/en/news/${p.slug}`] : [])]);
  put('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...pages.flatMap((p) => (['vi', 'en'] as Lang[]).map((l) => href(l, p))), ...postUrls].map((u) => `<url><loc>https://meetlore.app${u}</loc></url>`).join('\n')}\n</urlset>\n`);
  // Tệp xác minh liên kết app phải nằm ở meetlore.app.
  cpSync(join(root, 'public', '.well-known'), join(out, '.well-known'), { recursive: true }); files.push('.well-known/');
  cpSync(join(root, 'public', '_headers'), join(out, '_headers')); files.push('_headers');
  mkdirSync(join(out, 'assets'), { recursive: true });
  cpSync(join(root, 'assets', 'logo', 'logo-1-ngang.svg'), join(out, 'assets', 'logo.svg'));
  cpSync(join(root, 'assets', 'logo', 'logo-1-an-giao.svg'), join(out, 'assets', 'mark.svg'));
  cpSync(join(root, 'assets', 'favicon.png'), join(out, 'assets', 'favicon.png'));
  for (const [src, dst] of [['site/icon-180.png', 'icon-180.png'], ['site/og.png', 'og.png']]) if (existsSync(join(root, 'assets', src))) cpSync(join(root, 'assets', src), join(out, 'assets', dst));
  // Phông Lora tự lưu (có bộ chữ tiếng Việt, giấy phép SIL OFL), không tải từ Google Fonts.
  cpSync(join(root, 'assets', 'site', 'fonts'), join(out, 'assets', 'fonts'), { recursive: true });
  // Ảnh của bài tin tức (SUM ghi vào content/news/img/) → meetlore.app/news/img/…
  if (existsSync(join(root, 'content', 'news', 'img'))) { cpSync(join(root, 'content', 'news', 'img'), join(out, 'news', 'img'), { recursive: true }); files.push('news/img/'); }
  files.push('assets/');
  return files;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const out = resolve(import.meta.dirname, '..', 'site-dist');
  rmSync(out, { recursive: true, force: true });
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.replace(/\/+$/, '');
  const files = buildSite(out, { mediaBase: url ? `${url}/storage/v1/object/public/media/figures/` : null });
  console.log(`Đã tạo ${files.length} mục trong site-dist/${url ? '' : ' (chưa có EXPO_PUBLIC_SUPABASE_URL nên trang Sổ TriGiao không hiện ảnh nhân vật)'}`);
}
