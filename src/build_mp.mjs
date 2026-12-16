// 확정 시안(시안1 + Pretendard)을 페이지별 HTML로 미리 그려서 폴더 구조로 출력.
//   node build_mp.mjs            → ../zipsuri-redesign/  (내 PC 미리보기용: 링크 끝에 index.html)
//   node build_mp.mjs --deploy D → D/                    (GitHub Pages 배포용: /about/ 같은 깔끔한 주소)
// 나중에는 data.js 대신 Supabase에서 읽은 사례로 같은 과정을 GitHub Actions가 실행.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const SRC = path.dirname(fileURLToPath(import.meta.url));
const di = process.argv.indexOf('--deploy');
const DEPLOY = di > -1;
const OUT = DEPLOY ? path.resolve(process.argv[di + 1]) : path.resolve(SRC, '../zipsuri-redesign');
const SITE_URL = 'https://zipsurilee.com/';

const read = f => fs.readFileSync(path.join(SRC, f), 'utf8');
// <script> 안에 넣는 글에서 '</script>'·'<!--'가 태그를 끝내지 못하게 (DB·블로그에서 온 글이 섞여 있음)
const safeInline = t => String(t).replace(/<\//g, '<\\/').replace(/<!--/g, '<\\!--');
const safeJson = v => JSON.stringify(v).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
const baseCss = read('base.css'), siteJs = read('site.js');
// 문구 파일(data.js) + 실제 사례(real/cases.js, 있으면)
// 우선순위: db/cases.js(Supabase에서 내보낸 것) > real/cases.js(로컬 이전용) > data.js 예시
const DB = fs.existsSync(path.join(SRC, 'db/cases.js'));
const REAL = !DB && fs.existsSync(path.join(SRC, 'real/cases.js'));
// 블로그 전체 글 수 = 홈 "누적 시공" ({blog}). 네이버 → 실패하면 지난번 사이트에 저장한 숫자 → 그것도 없으면 site.js가 "300+"로 표시
const okN = n => Number.isInteger(n) && n > 0 && n < 100000;
const getJson = async (u, h = {}) => { const r = await fetch(u, { headers: h, signal: AbortSignal.timeout(8000) }); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); };
const BLOG = await (async () => {
  try { const j = await getJson('https://m.blog.naver.com/api/blogs/leesunsaeng-/category-list', { 'User-Agent': 'Mozilla/5.0 (iPhone)', Referer: 'https://m.blog.naver.com/leesunsaeng-' }); const n = j?.result?.mylogPostCount; if (okN(n)) return { n, src: 'naver' }; throw new Error('bad count'); } catch (e) { console.log('blog count (naver) failed:', e.message); }
  try { const j = await getJson(SITE_URL + 'blog-count.json?nc=' + Date.now()); if (okN(j?.n)) return { n: j.n, at: j.at, src: 'last' }; } catch (e) { console.log('blog count (last) failed:', e.message); }
  return null;
})();
console.log('blog posts:', BLOG ? `${BLOG.n} (${BLOG.src})` : 'unknown → 300+');
let dataJs = read('data.js') + (DB ? '\n' + read('db/cases.js') : REAL ? '\n' + read('real/cases.js') : '') + (BLOG ? `\nwindow.ZD.blogCount=${BLOG.n};` : '');
console.log('cases source:', DB ? 'Supabase (db/cases.js)' : REAL ? 'local (real/cases.js)' : 'example (data.js)');
const design = read('1-clean.html');
const designCss = design.match(/<style>([\s\S]*?)<\/style>/)[1].replace('--font:"Gothic A1",system-ui,sans-serif', '--font:"Pretendard",system-ui,sans-serif');
if (designCss.includes('Gothic A1')) throw new Error('font swap failed');
const CFG = { hero: 'stack', home: ['find', 'cases', 'intro'], name: '', designs: [], pheadKind: 'rail', mp: true };
// 방문·상담 버튼 숫자 기록용: Supabase 주소 + 공개용 키(브라우저에 들어가도 되는 키). 실제 주소에서만 동작(site.js bindTrack)
CFG.track = { u: 'https://tnfoiazemqtyjsgtvekg.supabase.co', k: 'sb_publishable_GcxaG033HB9ahwMyVDCrtQ_Owu7Jah_' };

const ctx = { console }; ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(dataJs, ctx);
const D = ctx.ZD;
D.cats = D.cats.filter(c => D.cases.some(k => k.cat === c.id));  /* 사례 0건 분야는 페이지·메뉴·사이트맵 모두에서 제외 (사례가 생기면 자동으로 나타남) */
/* 홈 첫 화면 대표 사례 3곳 — 매주 월요일 0시(한국) 자동 교체
   - 후보: hero_score.py 점수(특징점 매칭 + 후 사진 선명도 + 글 속 파손 단어, 2026-12-15 사람 평가로 검증) 상위 10건
     · 최소 조건: 특징점 매칭(good) 6 이상(전후가 같은 장소), 후 사진 선명도 150 이상, data.js heroExclude에 없음
   - 매주 후보를 차례로 돌며 서로 다른 분야 3건
   - 관리자에서 ★를 바꾸면 그 주 일요일까지 ★ 사례(모자라면 자동으로 채움), 다음 월요일부터 다시 자동
   - 상태는 사이트의 hero-pick.json에 저장해 다음 빌드가 이어받음. 점수가 없으면 예전처럼 ★ 그대로 */
const HERO = await (async () => {
  const has = id => D.cases.some(k => k.id === id);
  const star = (D.featured || []).filter(has);
  let S = null;
  if (fs.existsSync(path.join(SRC, 'hero-score.json'))) try { S = JSON.parse(read('hero-score.json')); } catch (e) { console.log('hero: bad hero-score.json', e.message); }
  if (!S && DEPLOY) try { S = await getJson(SITE_URL + 'hero-score.json?nc=' + Date.now()); } catch (e) { console.log('hero: no score cache', e.message); }
  if (!S?.cases) return { show: star, mode: 'star-only', S: null };
  const kst = new Date(Date.now() + 9 * 3600e3), mon = new Date(kst - ((kst.getUTCDay() + 6) % 7) * 864e5);
  const week = mon.toISOString().slice(0, 10), wi = Math.round((Date.parse(week) - Date.parse('2026-01-05')) / (7 * 864e5));
  const R = D.cases.map(k => ({ k, s: S.cases[String(k.id)] })).filter(x => x.s);
  const z = f => { const v = R.map(f), m = v.reduce((a, b) => a + b, 0) / v.length, sd = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length) || 1; return v.map(x => (x - m) / sd); };
  const zi = z(x => Math.log1p(x.s.good) + Math.log1p(x.s.cc)), zs = z(x => Math.log1p(x.s.sharp)), zd = z(x => x.s.dmg);
  R.forEach((x, i) => { x.score = zi[i] + zs[i] + zd[i]; });
  const ex = new Set(D.heroExclude || []);
  const pool = R.filter(x => x.s.good >= 6 && x.s.sharp >= 150 && !ex.has(x.k.id)).sort((a, b) => b.score - a.score || a.k.id - b.k.id).slice(0, 10);
  /* 줄 세우기: 매주 줄 앞에서부터 분야가 겹치지 않게 3건 → 보여준 3건은 줄 맨 뒤로 (연속 중복 없이 골고루 한 바퀴) */
  const vc = k => D.cats.some(c => c.id === k.cat) ? k.cat : 'etc';  /* 화면에 보이는 분야 기준 (목록에 없는 분야는 '기타'로 보임) */
  let prev = null; if (DEPLOY) try { prev = await getJson(SITE_URL + 'hero-pick.json?nc=' + Date.now()); } catch (e) { console.log('hero: no previous pick', e.message); }
  /* 새 주가 시작되면 지난주에 보여준 사례는 이번 주 후보에서 뺌 (2주 연속 노출 금지) */
  const lastShown = new Set(prev && prev.week !== week && Array.isArray(prev.show) ? prev.show : []);
  let q = pool.map(x => x.k), auto = [];
  for (let w = 0; w <= Math.max(0, wi) && q.length; w++) {
    const pick = [], cats = new Set(), cand = w === Math.max(0, wi) ? q.filter(k => !lastShown.has(k.id)) : q;
    for (const k of cand) if (pick.length < 3 && !cats.has(vc(k))) { cats.add(vc(k)); pick.push(k); }
    for (const k of cand) if (pick.length < 3 && !pick.includes(k)) pick.push(k);
    for (const k of q) if (pick.length < 3 && !pick.includes(k)) pick.push(k);  /* 후보가 3건이 안 될 때만 어쩔 수 없이 채움 */
    q = [...q.filter(k => !pick.includes(k)), ...pick]; auto = pick.map(k => k.id);
  }
  for (const id of star) if (auto.length < 3 && !auto.includes(id)) auto.push(id);
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const mode = !prev || prev.week !== week ? 'auto' : !same(star, prev.star) ? (star.length ? 'star' : 'auto') : prev.mode === 'star' && star.length ? 'star' : 'auto';
  let show = mode === 'star' ? [...star, ...auto.filter(id => !star.includes(id))].slice(0, 3) : auto;
  /* 같은 주 + ★ 그대로면 지난번에 정한 3건 유지 (새 사례가 생겨 점수 줄이 바뀌어도 주 중간에 안 바뀌게).
     지워졌거나 비공개·제외된 사례만 빼고 그 자리를 새로 채움 */
  let kept = false;
  if (prev && prev.week === week && same(star, prev.star) && Array.isArray(prev.show)) {
    const base = prev.show.filter(id => Number.isInteger(id) && has(id) && !ex.has(id)).slice(0, 3);
    show = [...base, ...show.filter(id => !base.includes(id))].slice(0, 3); kept = true;
  }
  return { show, mode, week, star, S, kept, pool: pool.map(x => x.k.id) };
})();
console.log(`hero: ${HERO.mode}${HERO.kept ? ' (kept)' : ''} week ${HERO.week || '-'} show ${HERO.show.join(',')} pool ${(HERO.pool || []).join(',')}`);
D.featured = HERO.show;
dataJs += `\nwindow.ZD.featured=${JSON.stringify(HERO.show)};`;
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cut = (t, n) => { t = String(t).replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1) + '…' : t; };
const catName = id => (D.cats.find(c => c.id === id) || {}).name || '';
const BRAND = D.brand;
// 합친 경력: 회사 경력(text.career_num) + career_since(기본 2024-01-01)부터 지난 햇수, 한국 날짜 기준 — site.js careerNum 과 같게
const careerTotal = (() => { const T = D.text || {}, base = parseInt(T.career_num, 10), since = /^\d{4}-\d{2}-\d{2}$/.test(T.career_since || '') ? T.career_since : '2024-01-01'; if (!(base >= 0)) return String(T.career_num || ''); const s = new Date(since + 'T00:00:00Z'), n = new Date(Date.now() + 9 * 3600e3); let y = n.getUTCFullYear() - s.getUTCFullYear(); if (n.getUTCMonth() < s.getUTCMonth() || (n.getUTCMonth() === s.getUTCMonth() && n.getUTCDate() < s.getUTCDate())) y--; return String(base + Math.max(0, y)); })();
const careerFill = s => String(s ?? '').replace(/\{career\}/g, careerTotal).replace(/\{blog\}/g, BLOG ? String(BLOG.n) : '300+');

// 페이지 목록: key(렌더러 화면), dir(출력 폴더), 검색용 제목·설명
const pages = [
  { key: 'home', dir: '', title: `${BRAND} | 서울·경기·인천 집수리·하자보수`, desc: '현장 경력 {career}년. 루버창·우수관·물받이·누수·트렌치·차고문 수리. 서울·경기·인천, 사진 한 장으로 무료 견적.' },
  { key: 'about', dir: 'about', title: `회사소개 | ${BRAND}`, desc: '대기업 설비 10년 포함 현장 경력 {career}년. 불필요한 공사는 줄이고 필요한 부분만 제대로 고치는 집수리 이선생입니다.' },
  { key: 'service', dir: 'service', title: `시공분야 | 루버창·우수관·누수·난간·원상복구 – ${BRAND}`, desc: `${D.cats.filter(c => !/^기타/.test(c.name)).map(c => c.name.split('·')[0].replace(/ .*/, '')).join('·')} 등 분야별 작업 내용과 실제 시공 사례를 확인하세요.` },
  // 분야별 페이지: 분야마다 따로 검색 결과에 걸리게 (/service/louver/ 등)
  ...D.cats.map(c => { const n = D.cases.filter(k => k.cat === c.id).length; const d0 = (D.svcKeywords || {})[c.id] || {}, K = { aka: c.aka && c.aka.length ? c.aka : d0.aka || [], sym: c.sym && c.sym.length ? c.sym : d0.sym || [] }, aka = (K.aka || []).filter(a => !c.name.includes(a)).slice(0, 2); return { key: 'svc-' + c.id, dir: 'service/' + c.id, title: `${c.name}${/수리|교체|제거|복구/.test(c.name) ? '' : ' 시공·수리'}${aka.length ? ` (${aka.join('·')})` : ''} | 서울·경기·인천 ${BRAND}`, desc: cut(`${c.desc} ${(K.sym || c.items).slice(0, 4).join(', ')}.${n ? ` 실제 시공 사례 ${n}건의 작업 전·후 사진.` : ''} 사진 한 장으로 무료 견적.`, 150), svc: c, kw: K }; }),
  { key: 'cases', dir: 'cases', title: `시공사례 | ${BRAND}`, desc: '실제 시공 현장의 작업 전·후 사진과 해결 과정. 증상이나 장소로 나와 비슷한 사례를 찾아보세요.' },
  ...D.cases.map(k => ({ key: 'case-' + k.id, dir: 'cases/' + k.id, title: `${cut(k.title, 60)} | ${BRAND}`, desc: `${catName(k.cat)} · ${k.bld}. ${k.problem} ${k.solution}`, kase: k })),
  { key: 'faq', dir: 'faq', title: `자주 묻는 질문 | ${BRAND}`, desc: '견적·비용, 시공 기간, 출장 지역, A/S 등 집수리 상담 전에 많이 묻는 질문을 정리했습니다.' },
  { key: 'privacy', dir: 'privacy', title: `개인정보처리방침 | ${BRAND}`, desc: `${BRAND} 개인정보처리방침. 상담 때 받은 정보는 상담·시공 목적으로만 사용합니다.` },
  { key: 'contact', dir: 'contact', title: `견적문의 | ${BRAND}`, desc: '현장 사진을 보내주시면 원인과 필요한 작업, 대략 비용을 먼저 안내드립니다. 전화·문자 상담.' },
];

const urlOf = p => SITE_URL + (p.dir ? p.dir + '/' : '');
// 카톡·문자로 링크를 보낼 때 보이는 그림: 사례는 그 사례 사진, 분야는 그 분야 최근 사례 사진, 나머지는 대표 카드(1200×630)
const absImg = u => /^https?:/.test(u) ? u : SITE_URL + u;
const ogImg = p => {
  const k = p.kase || (p.svc && D.cases.filter(c => c.cat === p.svc.id && c.photos && c.photos.after && c.photos.after[0]).sort((a, b) => String(b.date).localeCompare(String(a.date)))[0]);
  const ph = k && k.photos && k.photos.after && k.photos.after[0];
  return ph ? `<meta property="og:image" content="${esc(absImg(ph))}">` : `<meta property="og:image" content="${SITE_URL}og-default.png">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">`;
};
const jsonLd = p => {
  const org = { '@context': 'https://schema.org', '@type': 'HomeAndConstructionBusiness', name: BRAND, url: SITE_URL, logo: SITE_URL + 'apple-touch-icon.png', image: SITE_URL + 'apple-touch-icon.png', telephone: D.phone, areaServed: ['서울특별시', '경기도', '인천광역시'], description: pages[0].desc };
  if (D.owner) org.founder = { '@type': 'Person', name: D.owner };
  if (D.address && !/예시/.test(D.address)) org.address = { '@type': 'PostalAddress', streetAddress: D.address, addressCountry: 'KR' };
  if (D.email && !/example\.com/.test(D.email)) org.email = D.email;
  if (p.key === 'home') return [org, { '@context': 'https://schema.org', '@type': 'WebSite', name: BRAND, alternateName: ['집수리이선생', 'zipsurilee'], url: SITE_URL }];  /* 구글 검색결과에 주소 대신 사이트 이름 표시 */
  const crumbs = [{ n: '홈', u: SITE_URL }];
  if (p.kase) crumbs.push({ n: '시공사례', u: SITE_URL + 'cases/' });
  if (p.svc) crumbs.push({ n: '시공분야', u: SITE_URL + 'service/' });
  crumbs.push({ n: p.kase ? cut(p.kase.title, 40) : p.svc ? p.svc.name : p.title.split(' | ')[0], u: urlOf(p) });
  const bc = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.n, item: c.u })) };
  if (!p.svc) return bc;
  const { '@context': _, ...prov } = org;
  return [{ '@context': 'https://schema.org', '@type': 'Service', name: p.svc.name, serviceType: p.svc.name, ...(p.kw && p.kw.aka && p.kw.aka.length ? { alternateName: p.kw.aka } : {}), description: p.desc, url: urlOf(p), areaServed: org.areaServed, provider: prov }, bc];
};

// 배포할 때 예시 값이 남아 있으면 멈춤 (관리자 페이지에서 실제 값으로 바꾸거나 비워야 함)
const placeholders = ['phone', 'biz', 'hours', 'address', 'email'].filter(k => /예시|example\.com|1234-5678|000-00-00000/.test(String(D[k] || '')));
if (placeholders.length) {
  const msg = `예시 값이 남아 있음: ${placeholders.join(', ')} → 관리자 페이지 '상호·연락처'에서 실제 값으로 바꾸거나 비우세요`;
  if (DEPLOY) throw new Error(msg); else console.warn('⚠ ' + msg);
}
fs.mkdirSync(OUT, { recursive: true });
// 예전 단일 파일 결과물·이전 빌드 정리 (출력 폴더 안의 우리 산출물만)
for (const d of ['about', 'service', 'cases', 'faq', 'contact', 'assets']) fs.rmSync(path.join(OUT, d), { recursive: true, force: true });
if (REAL) fs.cpSync(path.join(SRC, 'real/assets'), path.join(OUT, 'assets'), { recursive: true });

pages.push({ key: 'notfound', dir: '', file: '404.html', title: `페이지를 찾을 수 없습니다 | ${BRAND}`, desc: '주소가 바뀌었거나 정리된 페이지입니다.', noindex: true, nositemap: true });
/* 검색 설명 80자 이내: 넘으면 80자 안의 마지막 띄어쓰기에서 자르고 … */
const fit80 = t => { t = String(t ?? '').replace(/\s+/g, ' ').trim(); if (t.length <= 80) return t; const c = t.slice(0, 79), i = Math.max(c.lastIndexOf(' '), c.lastIndexOf('·'), c.lastIndexOf(',')); return (i > 50 ? c.slice(0, i) : c).replace(/[\s,·.]+$/, '') + '…'; };
for (const p of pages) {
  const seo = (D.seo || {})[p.key] || {};   // 관리자 페이지에서 고친 검색엔진용 제목·설명
  if (seo.title) p.title = seo.title;
  if (seo.desc) p.desc = seo.desc;
  p.title = careerFill(p.title); p.desc = fit80(careerFill(p.desc));  // {career} = 합친 경력 (site.js careerNum 과 같은 계산) · 설명은 80자 이내 (네이버 권장)
  const depth = p.dir ? p.dir.split('/').length : 0;
  const root = p.key === 'notfound' ? (DEPLOY ? '/' : './') : depth ? '../'.repeat(depth) : './';
  const cfg = { ...CFG, page: p.key, root, idx: !DEPLOY };
  const c = { console }; c.window = c; vm.createContext(c);
  vm.runInContext(dataJs, c);
  c.ZCFG = { ...cfg, prerender: true };
  vm.runInContext(siteJs, c);
  const body = c.ZR.shellHTML(c.ZR.pageHTML(p.key));
  const bodyPage = p.kase ? 'case' : p.svc ? 'svc' : p.key;
  const html = `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#f5f8f6">
<!-- 아이콘 주소 끝 ?v=3: 브라우저가 예전 사이트 때 기억한 아이콘 대신 새로 받게 함 (아이콘을 바꾸면 숫자 올리기) -->
<link rel="icon" href="${root}favicon.ico?v=3" sizes="32x32">
<link rel="icon" href="${root}favicon-32.png?v=3" type="image/png" sizes="32x32">
<link rel="icon" href="${root}favicon.svg?v=3" type="image/svg+xml">
<link rel="icon" href="${root}favicon-192.png?v=3" type="image/png" sizes="192x192">
<link rel="apple-touch-icon" href="${root}apple-touch-icon.png?v=3">
<link rel="alternate" type="application/rss+xml" title="${esc(BRAND)} 시공사례" href="${SITE_URL}rss.xml">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.desc)}">
${p.noindex ? '' : `<link rel="canonical" href="${urlOf(p)}">`}
<meta property="og:type" content="${p.kase ? 'article' : 'website'}">
<meta property="og:site_name" content="${esc(BRAND)}">
<meta property="og:title" content="${esc(p.title)}">
<meta property="og:description" content="${esc(p.desc)}">
<meta property="og:url" content="${urlOf(p)}">
<meta property="og:locale" content="ko_KR">
${ogImg(p)}
<meta name="twitter:card" content="summary_large_image">${p.noindex ? '\n<meta name="robots" content="noindex">' : ''}
<script type="application/ld+json">${safeJson(jsonLd(p))}</script>
<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css" media="print" onload="this.media='all'">
<noscript><link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css"></noscript>
<style>
${baseCss}
</style>
<style>${designCss}</style>
</head>
<body data-page="${bodyPage}">
${body}
<script>window.ZCFG=${safeJson(cfg)}</script>
<script>
${safeInline(dataJs)}
</script>
<script>
${safeInline(siteJs)}
</script>
</body>
</html>
`;
  const dir = path.join(OUT, p.dir);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, p.file || 'index.html'), html);
}

// 검색엔진용 파일
const today = new Date().toISOString().slice(0, 10);
const cday = k => { const d = String(k.date || '').replace(/\./g, '-').slice(0, 10); return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : today; };
const newest = list => list.map(cday).sort().pop() || today;
/* 수정일: 사례는 등록일, 분야 페이지는 그 분야 최신 사례, 나머지는 전체 최신 사례 날짜 (매일 '오늘'로 찍지 않음) */
const lastmod = p => p.kase ? cday(p.kase) : p.svc ? newest(D.cases.filter(k => k.cat === p.svc.id)) : newest(D.cases);  /* 구글 형식: YYYY-MM-DD */
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.filter(p => !p.nositemap).map(p => `  <url><loc>${urlOf(p)}</loc><lastmod>${lastmod(p)}</lastmod></url>`).join('\n')}
</urlset>
`);
/* RSS: 최신 사례 30건 (네이버 서치어드바이저 RSS 제출용) */
{ const xe = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
  const rfc = d => new Date(d + 'T09:00:00+09:00').toUTCString();
  const items = [...D.cases].sort((a, b) => cday(b).localeCompare(cday(a)) || b.id - a.id).slice(0, 30);
  fs.writeFileSync(path.join(OUT, 'rss.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
<channel>
<title>${xe(BRAND)} 시공사례</title>
<link>${SITE_URL}</link>
<description>${xe(fit80('서울·경기·인천 집수리·하자보수 실제 시공 현장의 작업 전·후 사진과 해결 과정'))}</description>
<language>ko</language>
<lastBuildDate>${rfc(newest(D.cases))}</lastBuildDate>
${items.map(k => `<item><title>${xe(k.title)}</title><link>${SITE_URL}cases/${k.id}/</link><guid isPermaLink="true">${SITE_URL}cases/${k.id}/</guid><pubDate>${rfc(cday(k))}</pubDate><description>${xe(cut(`${k.problem} ${k.solution}`, 200))}</description></item>`).join('\n')}
</channel>
</rss>
`); }
fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}sitemap.xml\n`);  // 관리자 페이지는 인터넷에 없으므로 /admin 줄 불필요
// 사이트 아이콘: brand/ 폴더의 로고 (B안 라임 동그라미 + 휴대폰 홈 화면용 PNG)
for (const f of ['favicon.svg', 'favicon.ico', 'favicon-32.png', 'favicon-192.png', 'apple-touch-icon.png', 'og-default.png']) fs.copyFileSync(path.join(SRC, 'brand', f), path.join(OUT, f));
// 검색엔진 소유 확인 파일(네이버 서치어드바이저 등): 그대로 최상위에 둠 — 지우면 소유 확인이 풀림
const VER = path.join(SRC, 'verify'); if (fs.existsSync(VER)) for (const f of fs.readdirSync(VER)) if (/^(naver|google)[\w-]*\.html$/.test(f)) fs.copyFileSync(path.join(VER, f), path.join(OUT, f));
if (DEPLOY) fs.writeFileSync(path.join(OUT, 'CNAME'), 'zipsurilee.com\n');
if (BLOG) fs.writeFileSync(path.join(OUT, 'blog-count.json'), JSON.stringify({ n: BLOG.n, at: BLOG.src === 'naver' ? new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10) : BLOG.at }) + '\n');  // 다음 빌드 때 네이버가 안 되면 이 숫자를 씀
if (HERO.S) {  // 다음 빌드가 이어받을 대표 사례 상태 + 점수 캐시(이미 계산한 사진은 다시 받지 않음)
  fs.writeFileSync(path.join(OUT, 'hero-pick.json'), JSON.stringify({ week: HERO.week, star: HERO.star, mode: HERO.mode, show: HERO.show, at: new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10) }) + '\n');
  fs.writeFileSync(path.join(OUT, 'hero-score.json'), JSON.stringify(HERO.S) + '\n');
}
console.log(`${pages.length} pages → ${OUT}`);
