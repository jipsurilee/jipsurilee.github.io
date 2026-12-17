/* 공통 렌더러: data.js(window.ZD)를 읽어 7개 탭 + 시공사례 상세 화면을 그립니다.
   각 시안 HTML은 window.ZCFG = { hero: 'type'|'slider'|'corp'|'profile'|'quote', name } 를 지정하고
   자기만의 CSS로 모양을 바꿉니다. */
(function () {
  const D = window.ZD, C = window.ZCFG || {};
  if (D.cases && D.cases.length) D.cats = D.cats.filter(c => D.cases.some(k => k.cat === c.id));  /* 사례 0건 분야 숨김 */
  if (D.cases && D.cases.length && Array.isArray(D.finder)) {  /* 수리할 곳 찾기: 연결 분야에 사례가 없는 증상·장소 숨김 */
    const live = new Set(D.cases.map(k => k.cat));
    const cov = new Set();
    D.finder = D.finder.map(f => { const lk = Array.isArray(f[3]) ? f[3] : []; const keep = (f[1] || []).map((s, i) => [s, lk[i]]).filter(([, c]) => !c || live.has(c)); keep.forEach(([, c]) => c && cov.add(c)); return [f[0], keep.map(x => x[0]), f[2] || '']; }).filter(f => f[1].length);
    /* 빈틈 막기: 사례는 있는데 연결된 증상이 하나도 없는 분야 → '그 외' 칸에 "분야명 관련 수리"로 자동 표시 (증상 문구를 넣으면 저절로 빠짐) */
    const miss = (D.cats || []).filter(c => !cov.has(c.id) && c.id !== 'etc').map(c => /(수리|교체|제거|복구|시공|작업)$/.test(c.name) ? `${c.name}이 필요함` : `${c.name} 관련 수리가 필요함`);
    if (miss.length) { let o = D.finder.find(f => f[0] === '그 외'); if (!o) { o = ['그 외', [], '문제 부위 근접 1장, 주변이 보이는 전체 1장']; D.finder.push(o); } o[1] = miss.concat(o[1]); }
  }
  /* MP: 페이지마다 실제 주소(/about/, /cases/3/). ROOT: 현재 페이지에서 사이트 최상위까지 상대경로. IDX: 내 PC 미리보기용 index.html 붙이기 */
  const QF = !!C.quoteForm; /* 온라인 견적 요청서: 지금은 숨김(false). 관리 준비되면 true */
  const MP = !!C.mp, ROOT = C.root || './', IDX = C.idx ? 'index.html' : '';
  const U = r => { if (!MP) return '#' + r; const m = String(r).match(/^case-(\d+)$/), sv = String(r).match(/^svc-([a-z]+)$/); return ROOT + (m ? 'cases/' + m[1] + '/' : sv ? 'service/' + sv[1] + '/' : r === 'home' ? '' : r + '/') + IDX; };
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dur = k => k.days ? k.days + ' 소요' : '-';  /* 작업 기간 없으면 '-' */
  const meta = k => esc(k.bld) + (k.days ? ' · ' + esc(k.days) + ' 소요' : '');
  const cat = id => D.cats.find(c => c.id === id) || D.cats.find(c => c.id === 'etc') || D.cats[D.cats.length - 1];
  const ic = n => `<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const stars = n => `<span class="stars">${ic('star').repeat(n)}</span>`;

  const DESIGNS = C.designs || [['1-clean.html', '1 클린 그린형'], ['2-magazine.html', '2 사진 매거진형'], ['3-note.html', '3 수리 노트형'], ['4-qa.html', '4 물음표→느낌표형'], ['5-blueprint.html', '5 설비 도면형']];
  const T = D.text || {};  /* 화면 문구 (data.js text / 관리자 페이지 사이트 문구) */
  const NAV = [['home', T.nav_home], ['about', T.nav_about], ['service', T.nav_service], ['cases', T.nav_cases], ['faq', T.nav_faq], ['contact', T.nav_contact]].map(([k, n]) => [k, esc(n || k)]);

  /* ---------- 현장 사진 자리 (예시 일러스트) ---------- */
  function photo(kind, after) {
    const A = after;
    let s = '';
    if (kind === 'louver') {
      s += `<rect width="400" height="300" fill="${A ? '#e4e0d8' : '#bdb5a8'}"/><rect x="0" y="250" width="400" height="50" fill="${A ? '#cfc9bf' : '#a49b8d'}"/>`;
      s += `<rect x="104" y="34" width="192" height="226" rx="4" fill="${A ? '#5d6670' : '#6e6a64'}"/><rect x="114" y="44" width="172" height="206" fill="${A ? '#2d343b' : '#3b3833'}"/>`;
      for (let i = 0; i < 10; i++) {
        if (!A && (i === 2 || i === 6 || i === 7)) continue;
        const y = 50 + i * 20, r = A ? 0 : (i % 2 ? 7 : -5);
        s += `<g transform="rotate(${r} 200 ${y + 6})"><rect x="118" y="${y}" width="164" height="13" rx="2" fill="${A ? '#eef2f5' : '#9b978f'}"/><rect x="118" y="${y + 10}" width="164" height="3" fill="${A ? '#b9c2ca' : '#7c776f'}"/></g>`;
      }
      if (A) s += `<rect x="288" y="132" width="8" height="34" rx="3" fill="#cfd6dc"/>`;
    } else if (kind === 'leak') {
      s += `<rect width="400" height="300" fill="${A ? '#f2efe9' : '#e2dcd0'}"/><rect width="400" height="96" fill="${A ? '#e9e5dd' : '#d8d0c1'}"/><path d="M0 96h400" stroke="#c9c1b3" stroke-width="3"/>`;
      for (let i = 1; i < 5; i++) s += `<path d="M${i * 80} 0v96" stroke="${A ? '#ddd7cc' : '#c8bfae'}" stroke-width="2"/>`;
      if (!A) {
        s += `<ellipse cx="190" cy="58" rx="96" ry="34" fill="#9c7643" opacity=".45"/><ellipse cx="200" cy="64" rx="52" ry="20" fill="#7d5a2c" opacity=".45"/>`;
        s += `<path d="M196 96q4 14 0 22q-4-8 0-22z" fill="#6f8fa8"/><circle cx="198" cy="150" r="5" fill="#6f8fa8"/><circle cx="198" cy="196" r="4" fill="#6f8fa8"/>`;
        s += `<path d="M160 290l10-50h56l10 50z" fill="#4c7fb3"/><ellipse cx="198" cy="240" rx="28" ry="6" fill="#3d6a99"/>`;
      } else {
        s += `<rect x="70" y="86" width="250" height="14" rx="3" fill="#aab3bb"/><rect x="70" y="86" width="250" height="4" fill="#d6dce1"/>`;
        s += `<rect x="312" y="86" width="14" height="214" fill="#aab3bb"/><rect x="312" y="86" width="4" height="214" fill="#d6dce1"/>`;
        s += `<rect x="304" y="150" width="30" height="6" fill="#8d969e"/><rect x="304" y="230" width="30" height="6" fill="#8d969e"/>`;
      }
    } else if (kind === 'pipe') {
      s += `<rect width="400" height="300" fill="${A ? '#cfd3d8' : '#b7b4ad'}"/>`;
      for (let i = 0; i < 6; i++) s += `<path d="M0 ${i * 50 + 25}h400" stroke="${A ? '#bfc4ca' : '#a29e95'}" stroke-width="2"/>`;
      s += `<rect x="0" y="0" width="400" height="22" fill="${A ? '#9aa3ac' : '#8a857b'}"/>`;
      if (!A) {
        s += `<rect x="190" y="22" width="26" height="110" fill="#8b6b4a"/><rect x="196" y="170" width="26" height="130" fill="#7a5c3f" transform="rotate(4 209 235)"/>`;
        s += `<path d="M203 132l-6 14 10 6-4 16" stroke="#5b4430" stroke-width="3" fill="none"/><path d="M210 140q-30 60-20 160" stroke="#8a7f6d" stroke-width="10" opacity=".35" fill="none"/>`;
      } else {
        s += `<rect x="190" y="22" width="26" height="278" fill="#d5dbe0"/><rect x="194" y="22" width="6" height="278" fill="#f1f4f6"/><rect x="210" y="22" width="6" height="278" fill="#aeb6bd"/>`;
        for (let y = 70; y < 300; y += 80) s += `<rect x="182" y="${y}" width="42" height="8" rx="2" fill="#8e979f"/>`;
        s += `<path d="M150 22h90v14h-90z" fill="#c3cad0"/>`;
      }
    } else if (kind === 'garage') {
      s += `<rect width="400" height="300" fill="${A ? '#c4c9ce' : '#aaa59c'}"/><rect x="0" y="270" width="400" height="30" fill="#7c7f82"/>`;
      s += `<rect x="54" y="52" width="292" height="218" fill="${A ? '#5d646b' : '#56524c'}"/>`;
      for (let i = 0; i < 5; i++) {
        const y = 58 + i * 42, dx = A ? 0 : [0, 6, -4, 10, 2][i];
        s += `<rect x="${62 + dx}" y="${y}" width="276" height="38" rx="2" fill="${A ? '#e6e9ec' : '#a7a49e'}"/><path d="M${66 + dx} ${y + 19}h268" stroke="${A ? '#c7ccd1' : '#8c8882'}" stroke-width="2"/>`;
      }
      if (!A) s += `<path d="M170 150q30 20 70 4q-20 26-70 14z" fill="#7b7770"/><path d="M190 140l18 30" stroke="#6c6862" stroke-width="3"/>`;
    } else if (kind === 'trench') {
      s += `<rect width="400" height="300" fill="${A ? '#7a7f84' : '#6a6c6e'}"/><rect width="400" height="90" fill="${A ? '#b9bec3' : '#a4a29c'}"/>`;
      s += `<path d="M0 170h400v44H0z" fill="${A ? '#40464c' : '#2c2d2f'}"/>`;
      if (!A) {
        for (let i = 0; i < 9; i++) s += `<rect x="${i * 46 + 6}" y="${166 + (i % 3) * 6}" width="34" height="18" fill="#8c8a86" transform="rotate(${(i % 2 ? 9 : -7)} ${i * 46 + 23} 180)"/>`;
        s += `<circle cx="120" cy="230" r="6" fill="#55534f"/><circle cx="300" cy="150" r="5" fill="#55534f"/>`;
      } else {
        s += `<rect x="0" y="172" width="400" height="40" fill="#c9ced3"/>`;
        for (let x = 6; x < 400; x += 14) s += `<rect x="${x}" y="178" width="7" height="28" rx="2" fill="#41474d"/>`;
      }
      s += `<path d="M0 120h400" stroke="${A ? '#e7e9eb' : '#c8c6c0'}" stroke-width="5" stroke-dasharray="30 20"/>`;
    } else if (kind === 'rail') {
      s += `<rect width="400" height="300" fill="${A ? '#dbe4ec' : '#c9cdd0'}"/><rect x="0" y="232" width="400" height="68" fill="${A ? '#b7aea2' : '#9d958a'}"/>`;
      s += `<rect x="0" y="0" width="400" height="232" fill="${A ? '#cfe0ee' : '#bcc3c8'}" opacity=".6"/>`;
      const col = A ? '#d9dfe4' : '#8d7a66', hi = A ? '#f6f8fa' : '#a4907b';
      if (A) s += `<rect x="20" y="104" width="360" height="12" rx="4" fill="${col}"/><rect x="20" y="104" width="360" height="4" fill="${hi}"/>`;
      else s += `<path d="M20 108 Q140 108 200 136 T380 112" stroke="${col}" stroke-width="12" fill="none"/>`;
      for (let x = 34; x < 380; x += 26) {
        const top = A ? 116 : 112 + Math.sin((x - 20) / 360 * Math.PI) * 24;
        s += `<rect x="${x}" y="${top}" width="6" height="${232 - top}" fill="${col}"/>`;
      }
      s += `<rect x="20" y="214" width="360" height="8" fill="${col}"/>`;
    } else if (kind === 'floor') {
      s += `<rect width="400" height="300" fill="${A ? '#3f8a5f' : '#8e938d'}"/><rect width="400" height="70" fill="${A ? '#cfd6d2' : '#b5b3ac'}"/>`;
      if (A) s += `<path d="M60 300L180 70h60L160 300z" fill="#ffffff" opacity=".14"/><path d="M0 70h400" stroke="#2f6e4a" stroke-width="3"/>`;
      else {
        for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) s += `<circle cx="${40 + c * 64 + r * 6}" cy="${110 + r * 52}" r="${5 + r}" fill="#3f403d"/>`;
        s += `<ellipse cx="260" cy="230" rx="60" ry="18" fill="#7c7f79"/>`;
      }
    } else { /* deck */
      s += `<rect width="400" height="300" fill="${A ? '#d8d2c6' : '#bdb9b1'}"/>`;
      for (let i = 0; i < 3; i++) {
        const y = 120 + i * 60, x = 60 - i * 20, w = 280 + i * 40;
        s += `<rect x="${x}" y="${y}" width="${w}" height="16" fill="${A ? '#a8774b' : '#9a9891'}"/><rect x="${x}" y="${y + 16}" width="${w}" height="44" fill="${A ? '#8d5f38' : '#83817a'}"/>`;
        if (A) for (let k = 1; k < 4; k++) s += `<path d="M${x} ${y + 16 + k * 11}h${w}" stroke="#7a5030" stroke-width="2"/>`;
        else s += `<path d="M${x + 60} ${y + 20}l20 18-10 14" stroke="#5f5d58" stroke-width="2" fill="none"/>`;
      }
      s += `<rect x="0" y="0" width="400" height="120" fill="${A ? '#e9e4da' : '#cbc7bf'}"/>`;
    }
    return `<svg class="pic" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${A ? '작업 후' : '작업 전'} 예시 사진">${s}</svg>`;
  }
  /* 전후 비교 슬라이더: 손가락·마우스로 좌우로 밀기(세로로 밀면 화면 스크롤), 키보드는 숨은 range 입력으로 */
  const baBox = (l, r, cls, label) => `<div class="ba ${cls}" style="--x:50%" data-ba><div class="ba-l">${l}</div><div class="ba-r">${r}</div><i class="ba-k"></i><span class="ba-t b">작업 전</span><span class="ba-t a">작업 후</span><input type="range" min="0" max="100" value="50" aria-label="${esc(label)}"></div>`;
  const ba = (kind, cls = '') => baBox(photo(kind, 0), photo(kind, 1), cls, '작업 전후 비교');
  /* 실제 사진: 사례에 photos가 있으면 <img>, 없으면 예시 그림 */
  const AS = src => /^https?:/.test(src) ? src : ROOT + src;  /* Supabase 주소(https)는 그대로, 로컬 파일은 상대경로 */
  const th = p => /\.pstatic\.net\//.test(p) ? p.replace(/\?type=\w+$/, '?type=w400') : /-d\.(webp|jpg)$/.test(p) ? p.replace(/-d\.(webp|jpg)$/, '-t.$1') : p.replace(/\.jpg$/, '-t.jpg');  /* 관리자용(브라우저)에서 WebP를 못 만들면 JPG로 저장됨 */
  /* sizes를 주면 목록용(360)·상세용(1080) 중 화면에 맞는 것을 브라우저가 고름 */
  const IMG = (src, alt = '', eager, sizes) => `<img class="pic" src="${esc(AS(sizes ? th(src) : src))}"${sizes ? ` srcset="${esc(AS(th(src)))} 360w, ${esc(AS(src))} 1080w" sizes="${sizes}"` : ''} alt="${esc(alt)}" width="1080" height="1440" ${eager ? 'fetchpriority="high" ' : 'loading="lazy" '}decoding="async">`;
  const cov = (k, r) => k.photos && k.photos[r] && k.photos[r][0];
  const SZ_HALF = '(max-width:860px) 48vw, 200px';
  const splitK = k => cov(k, 'before') && cov(k, 'after') ? `<div class="split"><div>${IMG(cov(k, 'before'), k.title + ' 작업 전', 0, SZ_HALF)}<span>전</span></div><div>${IMG(cov(k, 'after'), k.title + ' 작업 후', 0, SZ_HALF)}<span>후</span></div></div>` : split(k.kind);
  const baK = (k, cls, eager = 1, sizes = '(max-width:640px) 100vw, 600px') => cov(k, 'before') && cov(k, 'after') ? baBox(IMG(cov(k, 'before'), cat(k.cat).name + ' ' + k.title + ' 작업 전', eager, sizes), IMG(cov(k, 'after'), cat(k.cat).name + ' ' + k.title + ' 작업 후', eager, sizes), cls, k.title + ' 작업 전후 비교') : ba(k.kind, cls);
  const split = kind => `<div class="split"><div>${photo(kind, 0)}<span>전</span></div><div>${photo(kind, 1)}<span>후</span></div></div>`;

  /* ---------- 공통 조각 (화면 문구는 전부 T = D.text, 관리자 페이지 "사이트 문구"에서 수정) ---------- */
  const t = (k, def = '') => esc(CR(T[k] ?? def)).replace(/\n/g, '<br>');
  const blogNum = () => (Number.isInteger(D.blogCount) && D.blogCount > 0) ? D.blogCount : '300+';  /* {blog} = 네이버 블로그 전체 글 수 (사이트 만들 때 매일 자동 갱신, 못 가져오면 300+) */
  const CR = s => String(s ?? '').replace(/\{career\}/g, () => careerNum()).replace(/\{blog\}/g, () => blogNum());  /* 문구 속 {career} = 합친 경력 숫자 (매년 1월 1일 +1) */  /* def: 관리자 페이지에 아직 없는 새 문구의 기본값 */
  const KK = (D.links && /^https:\/\/[^\s"'<>]+$/.test(String(D.links.kakao || '').trim())) ? String(D.links.kakao).trim() : '';  /* 카카오톡 상담 링크(https만): 비어 있으면 카톡 버튼을 숨김 */
  /* 카톡 링크가 없을 때 문구 속 '카카오톡' 언급을 자연스럽게 빼기 (링크를 넣으면 원래 문구 그대로) */
  const KKX = v => KK ? String(v ?? '') : String(v ?? '').replace(/\s*[·,]\s*카카오톡/g, '').replace(/문자나 카카오톡/g, '문자').replace(/전화나 카카오톡/g, '전화나 문자').replace(/카카오톡이나 문자/g, '문자');
  const tk = (k, def = '') => esc(CR(KKX(T[k] ?? def))).replace(/\n/g, '<br>');
  const kakao = (cls, label) => KK ? `<a class="${cls}" href="${esc(KK)}" target="_blank" rel="noopener">${ic('chat')}${label}</a>` : '';
  const pimg = key => D.images && D.images.pheads && D.images.pheads[key] ? IMG(D.images.pheads[key], '') : photo(C.pheadKind || 'pipe', 1);
  const sec = (id, title, lead, body, cls = '') => `<section class="sec ${cls}" id="${id}"><div class="in"><div class="sec-h"><h2>${title}</h2>${lead ? `<p>${lead}</p>` : ''}</div>${body}</div></section>`;
  /* 사례 카드: 위는 전후 비교 슬라이더(끌어서 비교), 아래 글자 부분을 누르면 상세로 */
  const card = (k, sizes = '(max-width:600px) 48vw, (max-width:1100px) 32vw, 300px') => { const c = cat(k.cat); return `<article class="card">${baK(k, 'ba-card', 0, sizes)}<a class="card-b" href="${U('case-' + k.id)}"><span class="tag">${esc(c.name)}</span><h3>${esc(k.title)}</h3><p class="meta">${meta(k)}</p><i class="card-go">${t('hero_case_link', '사례 자세히 보기')} ${ic('arrow')}</i></a></article>`; };
  const processHTML = () => `<ol class="proc n${D.process.length}">${D.process.map(([a, b], i) => `<li><span class="num">${i + 1}</span><b>${esc(a)}</b><p>${esc(b)}</p></li>`).join('')}</ol>`;
  const statsHTML = () => `<ul class="stats">${D.stats.map(([n, l]) => `<li><b>${esc(CR(n))}</b><span>${esc(CR(l))}</span></li>`).join('')}</ul>`;
  const valuesHTML = () => `<div class="values">${D.values.map(([a, b], i) => `<div class="val"><span class="val-n">${String(i + 1).padStart(2, '0')}</span><b>${esc(a)}</b><p>${esc(b)}</p></div>`).join('')}</div>`;
  const quoteBtn = cls => `<a class="btn-cta ${cls}" href="${U('contact')}">${ic('cam')}${t('btn_quote')}</a>`;
  const telBtn = cls => `<a class="btn-line ${cls}" href="tel:${esc(D.tel)}">${ic('phone')}${esc(D.phone)}</a>`;
  const cta = () => `<section class="cta-band"><div class="in"><div><h2>${t('cta_title')}</h2><p>${t('cta_desc')}</p></div><div class="cta-btns">${quoteBtn('big')}${telBtn('big')}</div></div></section>`;
  const phead = key => `<section class="phead"><div class="phead-bg">${pimg(key)}</div><div class="in"><p class="crumb"><a href="${U('home')}">${t('nav_home')}</a> <span>›</span> <b>${t('pg_' + key + '_title')}</b></p><h1>${t('pg_' + key + '_title')}</h1><p class="phead-d">${t('pg_' + key + '_desc')}</p></div></section>`;
  const subtabs = list => `<nav class="subtabs"><div class="in">${list.map(([id, n], i) => `<button type="button" data-scroll="${id}" class="${i ? '' : 'on'}">${n}</button>`).join('')}</div></nav>`;

  function quoteForm(p, compact) {
    const works = ['잘 모르겠어요', ...D.cats.map(c => c.name)];
    return `<form class="qform" data-q>
      <div class="q-row"><span class="q-lab">어떤 작업이 필요하세요?</span><div class="q-chips">${works.map((n, i) => `<label><input type="radio" name="${p}-w" value="${esc(n)}" ${i ? '' : 'checked'}><span>${esc(n)}</span></label>`).join('')}</div></div>
      <div class="q-two"><label class="q-f"><span>지역</span><input id="${p}-region" placeholder="예: 경기도 김포시" required></label>
      <label class="q-f"><span>건물 형태</span><select id="${p}-bld"><option>아파트</option><option>빌라</option><option>단독주택</option><option>상가</option><option>공장·창고</option><option>기타</option></select></label></div>
      ${compact ? '' : `<label class="q-f"><span>불편한 점</span><textarea id="${p}-memo" rows="4" placeholder="수리가 필요한 곳이나 불편한 점을 알려주세요."></textarea></label>
      <label class="q-f q-file"><span>현장 사진 <em>문제 부위 근접 1장 + 전체 1장</em></span><input type="file" id="${p}-photo" accept="image/*" multiple></label>`}
      <label class="q-f"><span>연락처</span><input id="${p}-phone" inputmode="tel" placeholder="010-0000-0000" required></label>
      <label class="q-agree"><input type="checkbox" id="${p}-agree" required> 개인정보 수집·이용 동의 (상담 목적, 상담 완료 후 파기)</label>
      <button class="btn-cta q-send" type="submit">무료 견적 요청하기</button>
      <p class="q-ok" hidden>요청이 접수됐습니다.</p>
    </form>`;
  }

  /* ---------- 홈 첫 화면 ---------- */
  /* 대표 사례: PC는 3개 나란히, 휴대폰은 위 탭(1·2·3)으로 하나씩 크게. 사진은 전후 비교 슬라이더 */
  function hero() {
    const feat = D.featured.map(id => D.cases.find(x => x.id === id)).filter(Boolean);
    const short = k => esc(k.title.split(',')[0]);
    return `<section class="hero hero-stack"><div class="in">
        <div class="hs-top"><h1>${t('hero_title')}</h1><div class="hs-side"><p>${t('hero_desc')}</p><div class="btns">${quoteBtn('big')}${telBtn('big')}</div></div></div>
        ${feat.length > 1 ? `<div class="hs-tabs" role="tablist" aria-label="${t('hero_feat_label', '대표 시공 사례')}">${feat.map((k, i) => `<button type="button" role="tab" id="hs-t${i}" aria-controls="hs-p${i}" aria-selected="${!i}" data-hs="${i}"><em>${String(i + 1).padStart(2, '0')}</em><span>${short(k)}</span></button>`).join('')}</div>` : ''}
        <div class="hs-strip">${feat.map((k, i) => `<div class="hs-panel${i ? '' : ' on'}" id="hs-p${i}" role="tabpanel" aria-labelledby="hs-t${i}">${baK(k, 'ba-hs', i === 0, '(max-width:860px) 92vw, (max-width:1100px) 46vw, 300px')}<a class="hs-cap" href="${U('case-' + k.id)}"><em>${esc(cat(k.cat).name)}</em><span>${short(k)}</span><i>${t('hero_case_link', '사례 자세히 보기')} ${ic('arrow')}</i></a></div>`).join('')}<div class="hs-side2"><a class="hs-panel hs-ask" href="${U('contact')}"><b>${t('hero_ask')}</b><span>${ic('cam')}${t('hero_ask_btn')} ${ic('arrow')}</span></a><div class="hs-call"><em>${t('hero_call_label', '바로 상담')}</em><a class="hc-tel" href="tel:${esc(D.tel)}" data-ev="tel">${ic('phone')}${esc(D.phone)}</a><a class="hc-sms" href="sms:${esc(D.tel)}" data-ev="sms">${ic('sms')}${t('mbar_sms', '사진 문자 보내기')} ${ic('arrow')}</a>${KK ? `<a class="hc-sms" href="${esc(KK)}" target="_blank" rel="noopener" data-ev="kakao">${ic('chat')}${t('kakao_ask', '카카오톡 문의')} ${ic('arrow')}</a>` : ''}</div></div></div>
      </div></section><div class="hs-band"><div class="in">${statsHTML()}</div></div>`;
  }

  /* ---------- 페이지 ---------- */
  let filter = 'all', fq = '', fi = 0, pending = null;
  const P = {};
  let q = '', bld = '';
  const byDate = (a, b) => String(b.date).localeCompare(String(a.date));
  const recent = () => D.cases.filter(k => !D.featured.includes(k.id)).sort(byDate).slice(0, 6);
  const hay = k => [k.title, k.problem, k.solution, k.work.join(' '), k.region, k.bld, cat(k.cat).name].join(' ');
  const match = k => { const h = hay(k); return q.trim().split(/\s+/).filter(Boolean).every(w => h.includes(w) || (D.syn[w] || []).some(s => h.includes(s))); };
  const findCases = () => D.cases.filter(k => (filter === 'all' || k.cat === filter) && (!bld || k.bld === bld) && match(k)).sort(byDate);  /* 새 사례가 맨 앞 */
  const searchBox = where => `<form class="fsearch" data-search="${where}"><label class="fs-box">${ic('search')}<input id="q-${where}" value="${esc(q)}" placeholder="${esc(T.search_ph)}" autocomplete="off"></label><button class="btn-cta" type="submit">${t('search_btn')}</button></form><div class="kwchips"><span>${t('kw_label')}</span>${D.keywords.map(w => `<button type="button" data-kw="${esc(w)}">${esc(w)}</button>`).join('')}</div>`;
  const narrowed = () => filter !== 'all' || !!q.trim() || !!bld;
  const emptyCases = () => `<div class="empty-s"><b>${t('empty_title')}</b><span>${t('empty_desc')}</span><div class="btns">${narrowed() ? `<button type="button" class="btn-line" data-reset>${t('empty_reset', '조건 모두 지우기')}</button>` : ''}<a class="btn-cta" href="${U('contact')}">${ic('cam')}${t('empty_btn')}</a></div></div>`;
  const HS = {
    cases: cls => sec('h-cases', t('cases_title'), t('cases_desc'), `<div class="cards cards-home">${recent().map(k => card(k, '120px')).join('')}</div><p class="more"><a href="${U('cases')}">${t('cases_more')} ${ic('arrow')}</a></p>`, cls),
    find: cls => sec('h-find', t('find_title'), t('find_desc'), searchBox('home'), cls),
    intro: cls => sec('h-intro', t('intro_title'), '', `<div class="intro-row"><p>${esc(D.company.greeting[1] || '')}</p><a class="btn-line" href="${U('about')}">${t('intro_btn')} ${ic('arrow')}</a></div>`, cls),
  };
  P.home = () => hero() + (C.home || ['find', 'cases', 'intro']).map((k, i) => HS[k](i % 2 ? 'alt' : '')).join('') + cta() + popupHTML();

  /* ===== 메인 팝업 (관리자 '📢 메인 팝업'). 홈에서만. 처음엔 숨겨 두고, 기간·'오늘 안 보기'는 보는 사람 브라우저에서 판단 (popupInit) =====
     관리자 미리보기(p.preview)는 날짜와 상관없이 바로 보임. 기본 그림 4개는 직접 그린 단순 도형(저작권 없음) */
  const ZP_ART = {
    seol: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><rect width="800" height="600" fill="#f5eee3"/><circle cx="560" cy="250" r="120" fill="#e8613c"/><circle cx="560" cy="250" r="170" fill="#e8613c" opacity=".12"/><path d="M0 420 L170 300 L300 390 L450 270 L620 400 L800 310 L800 600 L0 600Z" fill="#8fbfa6"/><path d="M0 480 L140 400 L280 470 L430 380 L600 480 L800 410 L800 600 L0 600Z" fill="#2f7d62"/><path d="M0 540 L200 480 L400 540 L620 470 L800 530 L800 600 L0 600Z" fill="#155e4b"/><g fill="#e8613c" opacity=".9"><circle cx="150" cy="140" r="7"/><circle cx="190" cy="110" r="5"/><circle cx="120" cy="100" r="4"/></g></svg>`,
    chu: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><defs><radialGradient id="g" cx=".5" cy=".5" r=".5"><stop offset=".55" stop-color="#f6e7b0" stop-opacity=".35"/><stop offset="1" stop-color="#f6e7b0" stop-opacity="0"/></radialGradient></defs><rect width="800" height="600" fill="#123a31"/><circle cx="530" cy="220" r="190" fill="url(#g)"/><circle cx="530" cy="220" r="110" fill="#f6e7b0"/><g fill="#f6e7b0"><circle cx="140" cy="120" r="3"/><circle cx="230" cy="80" r="2"/><circle cx="320" cy="150" r="2.5"/><circle cx="700" cy="420" r="2"/><circle cx="90" cy="260" r="2"/></g><path d="M0 430 L180 330 L330 420 L500 320 L680 420 L800 360 L800 600 L0 600Z" fill="#1f5a4a"/><path d="M0 500 L160 430 L320 500 L520 420 L700 500 L800 460 L800 600 L0 600Z" fill="#2f7d62"/><path d="M0 560 L220 500 L420 560 L640 500 L800 550 L800 600 L0 600Z" fill="#c8f06a" opacity=".85"/></svg>`,
    rain: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><rect width="800" height="600" fill="#dfe9ea"/><g fill="#b7cbcf"><circle cx="250" cy="150" r="70"/><circle cx="330" cy="120" r="90"/><circle cx="420" cy="160" r="65"/><rect x="230" y="150" width="240" height="70" rx="35"/></g><g fill="#c9d8db"><circle cx="590" cy="110" r="45"/><circle cx="645" cy="95" r="58"/><rect x="560" y="105" width="150" height="45" rx="22"/></g><g stroke="#6f97a3" stroke-width="5" stroke-linecap="round"><path d="M250 260l-18 40M310 250l-18 40M370 265l-18 40M430 250l-18 40M280 330l-18 40M340 320l-18 40M400 335l-18 40M610 190l-14 32M660 185l-14 32M635 240l-14 32"/></g><path d="M0 450 L170 370 L330 440 L500 360 L680 440 L800 390 L800 600 L0 600Z" fill="#8fbfa6"/><path d="M0 520 L200 450 L400 520 L620 440 L800 510 L800 600 L0 600Z" fill="#155e4b"/></svg>`,
    snow: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><rect width="800" height="600" fill="#d6e4ec"/><circle cx="580" cy="190" r="80" fill="#f2f6f8"/><g fill="#fff"><circle cx="120" cy="90" r="6"/><circle cx="210" cy="170" r="4"/><circle cx="300" cy="80" r="5"/><circle cx="380" cy="200" r="7"/><circle cx="450" cy="110" r="4"/><circle cx="700" cy="80" r="5"/><circle cx="740" cy="250" r="6"/><circle cx="160" cy="260" r="5"/><circle cx="420" cy="300" r="4"/><circle cx="680" cy="330" r="5"/></g><path d="M0 430 L180 320 L330 410 L500 300 L680 410 L800 350 L800 600 L0 600Z" fill="#2f7d62"/><path d="M180 320 L230 350 L205 362 L180 348 L150 362 L130 350Z M500 300 L555 334 L528 346 L500 332 L470 346 L448 334Z" fill="#fff"/><path d="M0 510 L200 440 L400 510 L620 430 L800 500 L800 600 L0 600Z" fill="#155e4b"/><path d="M0 560 L220 520 L420 560 L640 515 L800 550 L800 600 L0 600Z" fill="#eaf1f5"/></svg>`
  };
  const zpImg = v => { v = String(v || ''); const a = v.match(/^art:(seol|chu|rain|snow)$/); return a ? 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(ZP_ART[a[1]]) : /^https:\/\/[^\s"'<>]+$/.test(v) ? v : ''; };
  const MEGA = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>';
  function popupHTML() {
    const p = D.popup; if (!p || !p.on || !String(p.title || '').trim()) return '';
    const img = zpImg(p.img);
    const href = { contact: U('contact'), cases: U('cases'), tel: 'tel:' + D.tel, sms: 'sms:' + D.tel }[p.link] || U('contact');
    const ev = p.link === 'tel' || p.link === 'sms' ? ` data-ev="${p.link}"` : '';
    return `<div class="zpop ${p.pos === 'right' ? 'right' : 'left'}" role="dialog" aria-labelledby="zpop-t" data-from="${esc(p.from || '')}" data-to="${esc(p.to || '')}" data-v="${esc(p.v || '')}"${p.preview ? '' : ' hidden'}><div class="zp-card">
      <button type="button" class="zp-x" data-zp="close" aria-label="${t('pop_close', '닫기')}">✕</button>
      ${img ? `<img class="zp-img" src="${esc(img)}" alt="" width="800" height="600">` : `<div class="zp-band">${MEGA}<span>${esc(D.brand)} ${t('pop_band', '알림')}</span></div>`}
      <div class="zp-main"><div class="zp-body"><b id="zpop-t">${esc(p.title)}</b>${p.body ? `<p>${esc(p.body)}</p>` : ''}</div>
      ${p.btn ? `<a class="zp-cta" href="${href}"${ev}>${esc(p.btn)}<span aria-hidden="true"> →</span></a>` : ''}
      <div class="zp-foot"><button type="button" data-zp="today">${t('pop_today', '오늘 하루 보지 않기')}</button><button type="button" data-zp="close" class="zp-close2">${t('pop_close', '닫기')}</button></div></div>
    </div></div>`;
  }
  function popupInit() {
    const zp = document.querySelector('.zpop'); if (!zp) return;
    const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);  /* 한국 날짜 */
    const tag = (zp.dataset.v || '') + '|' + today, from = zp.dataset.from, to = zp.dataset.to;
    const get = (s, k) => { try { return s.getItem(k); } catch (_) { return null; } }, set = (s, k, v) => { try { s.setItem(k, v); } catch (_) { } };
    const hide = () => { zp.hidden = true; document.removeEventListener('keydown', esc_); };
    const esc_ = e => { if (e.key === 'Escape') hide(); };
    zp.addEventListener('click', e => { const b = e.target.closest('[data-zp]'); if (!b) return;
      if (b.dataset.zp === 'today') set(localStorage, 'zs_pop_today', tag); else set(sessionStorage, 'zs_pop_closed', zp.dataset.v || '1');  /* ✕·닫기 = 이번 방문 동안 */
      hide(); });
    if ((from && today < from) || (to && today > to)) return;
    if (get(localStorage, 'zs_pop_today') === tag || get(sessionStorage, 'zs_pop_closed') === (zp.dataset.v || '1')) return;
    setTimeout(() => { zp.hidden = false; document.addEventListener('keydown', esc_); }, 700);
  }

  /* 회사소개 '시공 범위': 실제 사례의 건물 종류별 건수(자동) + 지역·일정 카드(D.scope 3·4번째). 사례가 없으면 예전 4칸 */
  const scopeHTML = () => {
    const cnt = {}; (D.cases || []).forEach(k => { if (k.bld && k.bld !== '기타') cnt[k.bld] = (cnt[k.bld] || 0) + 1; });
    let ty = Object.entries(cnt).sort((a, b) => b[1] - a[1]);
    if (!ty.length) return `<div class="scope">${D.scope.map(([a, b], i) => `<div>${ic(['house', 'factory', 'pin', 'clock'][i] || 'check')}<b>${esc(a)}</b><span>${esc(b)}</span></div>`).join('')}</div>`;
    if (ty.length > 6) ty = ty.slice(0, 5).concat([['', ty.slice(5).reduce((s, x) => s + x[1], 0)]]);  /* 6칸 넘으면 6번째는 '그 외 현장' */
    const home = /아파트|빌라|주택/;
    const tyH = ty.map(([b, n]) => `<a class="sc-ty" href="${U('cases')}${b ? '?bld=' + encodeURIComponent(b) : ''}">${ic(home.test(b) ? 'house' : 'factory')}<b>${b ? esc(b) : t('scope_etc', '그 외 현장')}</b><span class="sc-go">${t('scope_go', '사례 보기')}${ic('arrow')}</span></a>`).join('');  /* 건수는 표시 안 함 (사이트 사례 수가 블로그 전체보다 적어 보여서) — 순서만 사례 많은 순 */
    const info = D.scope.slice(2, 4).map(([a, b], i) => `<div class="sc-info">${ic(['pin', 'clock'][i])}<b>${esc(a)}</b><span>${esc(b)}</span></div>`).join('');
    return `<div class="scope">${tyH}${info}</div>`;
  };
  /* 경력 큰 숫자 = 회사 경력(career_num) + career_since(기본 2024-01-01)부터 지난 햇수. 매년 1월 1일에 +1 (사이트는 매일 새로 빌드) */
  const careerSince = () => /^\d{4}-\d{2}-\d{2}$/.test(T.career_since || '') ? T.career_since : '2024-01-01';
  const careerNum = () => { const base = parseInt(T.career_num, 10); if (!(base >= 0)) return t('career_num'); const s = new Date(careerSince() + 'T00:00:00Z'), n = new Date(Date.now() + 9 * 3600e3); /* 한국 시간 기준 (빌드 서버는 UTC) */ let y = n.getUTCFullYear() - s.getUTCFullYear(); if (n.getUTCMonth() < s.getUTCMonth() || (n.getUTCMonth() === s.getUTCMonth() && n.getUTCDate() < s.getUTCDate())) y--; return base + Math.max(0, y); };
  P.about = () => phead('about')
    + subtabs([['ab-1', T.tab_greeting], ['ab-2', T.tab_career], ['ab-3', T.tab_values], ['ab-4', T.tab_scope], ['ab-5', T.tab_process]].map(([a, b]) => [a, esc(b)]))
    + `<section class="sec" id="ab-1"><div class="in about-intro"><div class="ai-txt"><h2>${t('about_heading')}</h2>${D.company.greeting.map(g => `<p>${esc(g)}</p>`).join('')}<p class="sign">${esc(D.brand)} ${t('about_sign')}</p></div><div class="ai-vis">${D.images && D.images.about ? IMG(D.images.about, D.brand + ' ' + (T.about_sign || ''), 1) : photo('rail', 1) + `<span class="ai-cap">${t('about_photo_cap')}</span>`}</div></div></section>`
    + `<section class="sec alt" id="ab-2"><div class="in career"><div class="cr-big"><b>${careerNum()}</b><span>${t('career_unit')}</span><p class="cr-cap">${t('career_cap', '대기업 기술팀 설비')} ${t('career_num')}${t('career_unit')}<br>${careerSince().slice(0, 4)}${t('career_since_tail', '년부터 직접 시공')}</p></div><div class="cr-txt"><h2>${t('career_title')}</h2><p>${t('career_desc')}</p><ul class="cr-pills">${D.company.strengths.map(s => `<li>${ic('check')}${esc(s)}</li>`).join('')}</ul></div><div class="slogan"><p>${t('slogan_top')}</p><b>${esc(D.company.slogan[0])}</b><i>↓</i><b>${esc(D.company.slogan[1])}</b><p>${t('slogan_bottom')}</p></div></div></section>`
    + sec('ab-3', t('values_title'), '', valuesHTML())
    + sec('ab-4', t('scope_title'), '', scopeHTML(), 'alt')
    + sec('ab-5', t('process_title'), '', processHTML())
    + cta();

  const svcCard = c => { const list = D.cases.filter(k => k.cat === c.id).sort(byDate).slice(0, 3); return `<div class="svc-card"><div class="sc-head"><span class="sc-ic">${ic(c.kind)}</span><b>${t('svc_recent')}</b>${t('svc_recent_note') ? `<em>${t('svc_recent_note')}</em>` : ''}</div>${list.map(k => `<a class="sc-row" href="${U('case-' + k.id)}">${cov(k, 'after') ? IMG(th(cov(k, 'after')), k.title) : photo(k.kind, 1)}<span>${esc(k.title.split(',')[0])}<em>${meta(k)}</em></span>${ic('arrow')}</a>`).join('')}</div>`; };
  P.service = () => phead('service')
    + subtabs(D.cats.map(c => ['svc-' + c.id, esc(c.name)]))
    + D.cats.map((c, i) => {
      const n = D.cases.filter(k => k.cat === c.id).length;
      return `<section class="sec svc ${i % 2 ? 'alt rev' : ''}" id="svc-${c.id}"><div class="in svc-in"><div class="svc-vis">${svcCard(c)}</div><div class="svc-txt"><span class="svc-n">${String(i + 1).padStart(2, '0')}</span><h2>${esc(c.name)}</h2><p>${esc(c.desc)}</p><ul class="svc-items">${c.items.map(x => `<li>${ic('check')}${esc(x)}</li>`).join('')}</ul><div class="btns"><a class="btn-line" href="${U('cases')}${MP ? '?cat=' + c.id : ''}" data-filter="${c.id}">${t('svc_cases_btn')} ${n}건</a><a class="btn-cta" href="${U('contact')}">${t('svc_quote_btn')}</a></div>${MP ? `<a class="svc-more" href="${U('svc-' + c.id)}">${esc(c.name)} ${t('svc_more', '자세히 보기')} ${ic('arrow')}</a>` : ''}</div></div></section>`;
    }).join('')
    + sec('svc-home', t('svc_extra_title'), '', `<div class="extra">${D.home_extra.map(([a, b]) => `<div><b>${esc(a)}</b><span>${esc(b)}</span></div>`).join('')}</div>`)
    + cta();

  P.cases = () => {
    const list = findCases();
    const chips = [['all', T.all_label, D.cases.length], ...D.cats.map(c => [c.id, c.name, D.cases.filter(k => k.cat === c.id).length]).filter(([id, , cnt]) => cnt > 0 || filter === id)];  /* 사례 0건 분야는 버튼 숨김 */
    const blds = [...new Set(D.cases.map(k => k.bld))];
    return phead('cases')
      + `<section class="sec"><div class="in"><div class="case-search">${searchBox('cases')}</div>
      <div class="toolbar"><div class="chips">${chips.map(([id, n, cnt]) => `<button type="button" data-f="${id}" aria-pressed="${filter === id}">${esc(n)}<em>${cnt}</em></button>`).join('')}</div>
      <div class="tb-r"><label class="bld">${t('bld_label')} <select id="bld"><option value="">${t('all_label')}</option>${blds.map(x => `<option ${x === bld ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label><p class="count">총 <b id="case-count">${list.length}</b>건</p></div></div>
      <h2 class="sr-only">${t('cases_list_h', '시공사례 목록')}</h2><div id="case-grid">${list.length ? `<div class="cards">${list.map(card).join('')}</div>` : emptyCases()}</div></div></section>` + cta();
  };
  /* 목록만 다시 그림(버튼·입력칸은 그대로 → 화면 위치·키보드 초점 유지). 선택 상태는 주소(?cat=&q=&bld=)에 남겨 새로고침·뒤로가기·공유에도 유지 */
  function updateGrid() {
    const g = document.getElementById('case-grid'); if (!g) return;
    const list = findCases();
    g.innerHTML = list.length ? `<div class="cards">${list.map(card).join('')}</div>` : emptyCases();
    document.getElementById('case-count').textContent = list.length;
    document.querySelectorAll('[data-f]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.f === filter)));
    const qi = document.getElementById('q-cases'); if (qi && qi.value !== q) qi.value = q;
    const bs = document.getElementById('bld'); if (bs && bs.value !== bld) bs.value = bld;
    if (MP && C.page === 'cases') {
      const sp = new URLSearchParams();
      if (filter !== 'all') sp.set('cat', filter);
      if (q.trim()) sp.set('q', q.trim());
      if (bld) sp.set('bld', bld);
      const s = sp.toString();
      history.replaceState(history.state, '', location.pathname + (s ? '?' + s : ''));
    }
  }
  /* 결과 목록이 화면 밖이면 목록 위치로 이동 (검색어를 갖고 들어왔을 때 등) */
  const toResults = smooth => {
    const tb = document.querySelector('.toolbar'); if (!tb) return; const r = tb.getBoundingClientRect();
    if (!(r.top < 0 || r.top > innerHeight * 0.6)) return;
    if (smooth && SMOOTH() === 'smooth') { tb.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    const h = document.documentElement, old = h.style.scrollBehavior; h.style.scrollBehavior = 'auto';  /* 페이지 열 때는 미끄러지는 효과 없이 바로 */
    tb.scrollIntoView({ block: 'start' }); h.style.scrollBehavior = old;
  };

  function caseDetail(id) {
    const k = D.cases.find(x => x.id === id) || D.cases[0], c = cat(k.cat);
    const i = D.cases.indexOf(k), prev = D.cases[i - 1], next = D.cases[i + 1];
    const rel = D.cases.filter(x => x.cat === k.cat && x.id !== k.id).sort(byDate).slice(0, 4);
    return `<section class="cd-head"><div class="in"><p class="crumb"><a href="${U('home')}">${t('nav_home')}</a> <span>›</span> <a href="${U('cases')}">${t('nav_cases')}</a> <span>›</span> <b>${esc(c.name)}</b></p>${MP ? `<a class="tag" href="${U('svc-' + c.id)}">${esc(c.name)}</a>` : `<span class="tag">${esc(c.name)}</span>`}<h1>${esc(k.title)}</h1><p class="meta">${meta(k)}</p></div></section>
    <section class="sec cd"><div class="in cd-in"><div class="cd-main">${baK(k, 'ba-big')}<p class="cd-hint">${t('cd_hint')}</p>
      ${k.videos && (k.videos.before || k.videos.after) ? `<div class="cd-block"><h2>${t('cd_videos')}</h2><div class="cd-videos">${['before', 'after'].filter(r => k.videos[r]).map(r => `<figure><video controls muted loop playsinline preload="none" data-auto src="${AS(k.videos[r])}"${cov(k, r) ? ` poster="${AS(th(cov(k, r)))}"` : ''}></video><figcaption>${r === 'before' ? '작업 전' : '작업 후'}</figcaption></figure>`).join('')}</div></div>` : ''}
      ${k.problem ? `<div class="cd-block cd-prob"><h2>${t('cd_problem')}</h2><p>${esc(k.problem)}</p></div>` : ''}
      ${k.solution ? `<div class="cd-block cd-sol"><h2>${t('cd_solution')}</h2><p>${esc(k.solution)}</p></div>` : ''}
      <div class="cd-block"><h2>${t('cd_flow')}</h2><ol class="cd-flow">${k.work.map((w, j) => `<li><h3><span>${j + 1}</span>${esc(w)}</h3><div class="step-pics">${(k.steps && k.steps[j] ? k.steps[j].pics : [0, 1, 2]).map((pp, x) => `<button type="button" class="zoom" data-zoom${typeof pp === 'string' ? ` data-full="${AS(pp)}"` : ''} aria-label="${esc(w)} 사진 ${x + 1} 크게 보기">${typeof pp === 'string' ? IMG(pp, w + ' 사진 ' + (x + 1), 0, '(max-width:600px) 46vw, 200px') : photo(k.kind, j >= k.work.length / 2 ? 1 : 0)}</button>`).join('')}</div></li>`).join('')}</ol></div>
      ${k.faqs && k.faqs.length ? `<div class="cd-block cd-faq"><h2>${t('cd_faq', '자주 묻는 질문')}</h2><div class="faq">${k.faqs.map((f, i) => faqItem({ q: f.q, a: f.a }, !i)).join('')}</div></div>` : ''}
      ${k.blog ? `<a class="cd-blog" href="${esc(k.blog)}" target="_blank" rel="noopener" data-blog>${ic('blog')}<span><b>${t('cd_blog')}</b><em>${t('cd_blog_desc')}</em></span>${ic('arrow')}</a>` : ''}
    </div><aside class="cd-side"><dl class="cd-info"><div><dt>${t('cd_cat')}</dt><dd>${MP ? `<a href="${U('svc-' + c.id)}">${esc(c.name)}</a>` : esc(c.name)}</dd></div><div><dt>${t('cd_bld')}</dt><dd>${esc(k.bld)}</dd></div><div><dt>${t('cd_dur')}</dt><dd>${esc(dur(k))}</dd></div></dl>
      <div class="cd-ask"><b>${t('cd_ask_title')}</b><p>${t('cd_ask_desc')}</p><a class="btn-cta" href="${U('contact')}">${t('cd_ask_btn')}</a>${telBtn('')}</div></aside></div></section>
    <section class="sec"><div class="in"><div class="cd-nav">${prev ? `<a href="${U('case-' + prev.id)}">‹ ${t('cd_prev')}<span>${esc(prev.title)}</span></a>` : '<span></span>'}<a class="cd-list" href="${U('cases')}">${t('cd_list')}</a>${next ? `<a href="${U('case-' + next.id)}" class="nx">${t('cd_next')} ›<span>${esc(next.title)}</span></a>` : '<span></span>'}</div>
    ${rel.length ? `<div class="sec-h" style="margin-top:56px"><h2>${t('cd_related')}</h2></div><div class="cg"><div class="cards">${rel.map(k => card(k)).join('')}</div></div>` : ''}</div></section>`;
  }

  /* 없는 주소로 들어왔을 때 (404.html) */
  P.notfound = () => `<section class="sec nf"><div class="in"><p class="nf-code">404</p><h1>${t('nf_title', '찾으시는 페이지가 없습니다')}</h1><p class="nf-d">${t('nf_desc', '주소가 바뀌었거나 정리된 페이지입니다. 아래에서 원하시는 곳으로 이동해 주세요.')}</p>
    <div class="btns"><a class="btn-cta" href="${U('home')}">${t('nf_home', '홈으로 가기')}</a><a class="btn-line" href="${U('cases')}">${t('nf_cases', '시공사례 보기')}</a>${telBtn('')}</div>
    <div class="svd-others nf-svc">${D.cats.map(x => `<a href="${MP ? U('svc-' + x.id) : U('service')}"><span class="sc-ic">${ic(x.kind)}</span><b>${esc(x.name)}</b><em>${esc(x.desc)}</em>${ic('arrow')}</a>`).join('')}</div></div></section>`;
  /* 개인정보처리방침: 홈페이지는 개인정보를 저장하지 않음 + 전화·문자·카톡 상담 때 받는 정보의 처리 */
  P.privacy = () => {
    const B = esc(D.brand), own = esc(D.owner || ''), ph = esc(D.phone);
    const S = (h, body) => `<h2>${h}</h2>${body}`;
    return `<section class="phead"><div class="phead-bg">${pimg('contact')}</div><div class="in"><p class="crumb"><a href="${U('home')}">${t('nav_home')}</a> <span>›</span> <b>개인정보처리방침</b></p><h1>개인정보처리방침</h1><p class="phead-d">${B}은(는) 고객의 개인정보를 소중히 다루며 「개인정보 보호법」을 지킵니다.</p></div></section>
    <section class="sec"><div class="in legal">
      ${S('1. 홈페이지에서 저장하는 개인정보', `<p>이 홈페이지에는 회원가입·로그인·온라인 신청서가 없으며, 방문자의 이름·연락처 등 개인정보를 저장하지 않습니다. 쿠키도 사용하지 않습니다.</p>`)}
      ${S('2. 방문 통계', `<p>홈페이지 개선을 위해 아래 항목을 날짜별 <b>숫자로만</b> 집계합니다. 개인을 알아볼 수 있는 정보는 포함되지 않습니다.</p><ul><li>본 페이지 주소, 들어온 경로(예: 네이버 검색·블로그), 기기 종류(휴대폰/PC), 누른 상담 버튼 종류(전화·문자·카카오톡)</li><li>과도한 반복 접속을 막기 위해 접속 주소(IP)를 매일 바뀌는 값과 섞은 짧은 코드로 바꿔 수 분간만 사용하고 지웁니다. IP 자체는 저장하지 않습니다.</li></ul>`)}
      ${S('3. 상담 시 받는 정보', `<p>전화·문자·카카오톡으로 상담하실 때 고객이 직접 알려 주시는 연락처, 시공 장소(주소), 현장 사진, 증상 설명을 받습니다.</p><ul><li>이용 목적: 상담, 견적 안내, 시공 일정 연락, 시공 및 사후 관리(A/S)</li><li>보관: 휴대폰의 통화·문자·카카오톡 기록 외에 고객 명단을 따로 만들어 보관하지 않습니다. 상담·시공·사후 관리가 끝나면 받은 사진과 연락 내용은 지체 없이 지웁니다. 다만 세금 신고 등 관계 법령에 따라 보관해야 하는 서류는 그 법령이 정한 기간 동안 보관합니다.</li><li>현장 사진은 고객을 알아볼 수 있는 정보(얼굴, 집 번호, 차량 번호 등)를 가린 뒤에만 시공 사례로 소개합니다.</li></ul>`)}
      ${S('4. 제3자 제공·처리 위탁', `<p>고객의 개인정보를 다른 곳에 제공하거나 판매하지 않습니다. 홈페이지는 GitHub Pages(호스팅)와 Supabase(시공 사례·방문 통계 저장)를 이용하며, 이 서비스에는 고객 개인정보를 맡기지 않습니다.</p>`)}
      ${S('5. 파기 방법', `<p>전자 파일은 복구할 수 없는 방법으로 지우고, 종이 문서는 분쇄하거나 태워서 없앱니다.</p>`)}
      ${S('6. 고객의 권리', `<p>고객은 언제든지 본인 정보의 열람·정정·삭제·처리정지를 요청할 수 있으며, 아래 연락처로 요청하시면 지체 없이 처리합니다.</p>`)}
      ${S('7. 개인정보 보호책임자', `<ul><li>책임자: ${own ? '대표 ' + own : B}</li><li>연락처: <a href="tel:${esc(D.tel)}">${ph}</a></li></ul><p>개인정보 침해 신고·상담은 개인정보침해신고센터(국번 없이 118, privacy.kisa.or.kr), 개인정보분쟁조정위원회(1833-6972, www.kopico.go.kr)에도 하실 수 있습니다.</p>`)}
      ${S('8. 시행일', `<p>이 방침은 ${t('privacy_date', '2026년 12월 2일')}부터 시행합니다. 내용이 바뀌면 이 페이지에 알립니다.</p>`)}
    </div></section>`;
  };
  /* 자주 묻는 질문: 공통 질문 + 시공분야별 질문(각 사례 블로그 글 맨 아래 'Q&A'에서 가져옴). 위쪽 탭으로 분야만 골라 보기 */
  const faqGroups = () => {
    const g = [];
    if (D.faq.length) g.push({ key: '_', name: t('faq_common', '견적·일정 등 공통'), list: D.faq.map(f => ({ q: f.q, a: f.a, c: f.c })) });
    D.cats.forEach(c => {
      const seen = new Set(), list = [];
      D.cases.filter(k => k.cat === c.id).sort(byDate).forEach(k => (k.faqs || []).forEach(f => { if (f.q && !seen.has(f.q)) { seen.add(f.q); list.push({ q: f.q, a: f.a, id: k.id }); } }));
      if (list.length) g.push({ key: c.id, name: c.name, list });
    });
    return g;
  };
  const faqItem = (f, open) => `<details${open ? ' open' : ''}><summary>${f.c ? `<span class="fq-c">${esc(f.c)}</span>` : ''}<span class="fq-q">Q. ${esc(f.q)}</span></summary><p>${esc(f.a)}</p>${f.id ? `<a class="fq-case" href="${U('case-' + f.id)}">${t('faq_case', '이 질문이 나온 시공 사례 보기')} ${ic('arrow')}</a>` : ''}</details>`;
  /* 자주 묻는 질문 더보기: 전체 탭은 분야마다 5개씩, 한 분야 탭은 8개씩 보여 주고 더보기마다 같은 수만큼 늘림 (숨긴 질문도 페이지 안에 있음) */
  const FQ_STEP = () => fq ? 8 : 5;
  const faqLim = (g, n) => { const ds = [...g.querySelectorAll('.faq > details')], b = g.querySelector('.fq-more'); ds.forEach((d, i) => d.classList.toggle('fq-x', i >= n)); g.dataset.shown = n; if (b) { b.hidden = n >= ds.length; const em = b.querySelector('em'); if (em) em.textContent = Math.min(n, ds.length) + '/' + ds.length; } };
  P.faq = () => {
    const G = faqGroups(), n = G.reduce((a, g) => a + g.list.length, 0);
    return phead('faq')
      + `<section class="sec"><div class="in faq-in"><div class="chips fq-tabs" role="tablist"><button type="button" data-fq="" aria-pressed="${!fq}">${t('all_label')}<em>${n}</em></button>${G.map(g => `<button type="button" data-fq="${esc(g.key)}" aria-pressed="${fq === g.key}">${esc(g.name)}<em>${g.list.length}</em></button>`).join('')}</div>
      ${G.map((g, gi) => `<div class="fq-g" data-c="${esc(g.key)}"${fq && fq !== g.key ? ' hidden' : ''}><h2 class="fq-h">${esc(g.name)}</h2><div class="faq">${g.list.map((f, i) => i < FQ_STEP() ? faqItem(f, !gi && !i) : faqItem(f, false).replace('<details', '<details class="fq-x"')).join('')}</div><button type="button" class="fq-more" data-fqall="${esc(g.key)}"${g.list.length > FQ_STEP() ? '' : ' hidden'}>질문 더보기 <em>${Math.min(FQ_STEP(), g.list.length)}/${g.list.length}</em> ${ic('arrow')}</button></div>`).join('')}
      <div class="faq-more"><b>${t('faq_more_title')}</b><span>${tk('faq_more_desc')}</span>${telBtn('')}${kakao('btn-kakao', t('kakao_ask'))}</div></div></section>`;
  };

  /* ---------- 견적문의: 증상·지역 고르면 문자 내용 자동 작성 (손님 폰 안에서만 만들어짐, 어디에도 저장·전송 안 함) ---------- */
  const SM = { pick: new Set(), oth: {}, area: '', town: '', memo: '', edited: false, text: '' };  /* pick: "장소번호:증상번호" / oth: 장소번호 → 직접 적은 내용 ('' 도 선택됨) */
  const SM_AREAS = [['서울', '예: 강남구 역삼동'], ['경기', '예: 수원시 영통동'], ['인천', '예: 연수구 송도동'], ['그 외 지역', '예: 충남 천안시']];
  const smCount = i => [...SM.pick].filter(k => k.startsWith(i + ':')).length + (i in SM.oth ? 1 : 0);
  const smMsg = () => {
    const items = [];
    D.finder.forEach((f, i) => { f[1].forEach((s, j) => { if (SM.pick.has(i + ':' + j)) items.push([f[0], s]); }); if (i in SM.oth) items.push([f[0], SM.oth[i].trim() || t('sm_oth_blank', '기타 문제 (사진 참고)')]); });
    const where = [SM.area === '그 외 지역' ? '' : SM.area, SM.town.trim()].filter(Boolean).join(' ');
    const L = [t('sm_hello', '안녕하세요, 홈페이지 보고 연락드립니다.')];
    if (items.length === 1) L.push(`${items[0][0]} 쪽에 "${items[0][1]}" 문제가 있어서 견적 문의드려요.`);
    else if (items.length) { L.push('아래 부분 수리가 필요해서 견적 문의드려요.', ''); items.forEach(([p, s]) => L.push(`- ${p}: ${s}`)); }
    else L.push('수리 견적 문의드려요.');
    if (SM.memo.trim()) L.push('', SM.memo.trim());
    L.push('', `지역: ${where || (SM.area === '그 외 지역' ? '(지역을 적어주세요)' : '(동네를 적어주세요)')}`, t('sm_bye', '사진도 함께 보내드려요. 확인 부탁드립니다!'));
    return L.join('\n').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/<br>/g, '\n');  /* t()는 HTML용으로 바꿔 주므로 문자 내용은 원래 글자로 */
  };
  const fdPlaces = () => D.finder.map((x, i) => { const n = QF ? 0 : smCount(i); return `<button type="button" data-fi="${i}" aria-pressed="${i === fi}">${esc(x[0])}${n ? `<em class="sm-cnt">${n}</em>` : ''}</button>`; }).join('');
  const fdBody = () => {
    const i = Math.min(fi, D.finder.length - 1), f = D.finder[i] || ['', [], ''];
    if (QF) return `<h3>${esc(f[0])}</h3><ul>${f[1].map(s => `<li><button type="button" data-fill="${esc(f[0] + ' · ' + s)}">${esc(s)}<span>견적서에 넣기 ${ic('arrow')}</span></button></li>`).join('')}</ul><div class="fd-photo">${ic('cam')}<span><b>${t('finder_photo')}</b>${esc(f[2])}</span></div>`;
    const oth = i in SM.oth;
    return `<h3>${esc(f[0])}</h3><p class="sm-tip">${t('sm_tip', '해당하는 증상을 눌러 주세요 (여러 개 가능)')}</p>
      <ul class="sm-syms">${f[1].map((s, j) => `<li><button type="button" class="sm-sym" data-sym="${j}" aria-pressed="${SM.pick.has(i + ':' + j)}"><i>${ic('check')}</i>${esc(s)}</button></li>`).join('')}
      <li><button type="button" class="sm-sym" data-symo aria-pressed="${oth}"><i>${ic('check')}</i>${t('sm_oth', '그 외 (직접 적기)')}</button>${oth ? `<input class="sm-in sm-oth" type="text" maxlength="60" placeholder="${t('sm_oth_ph', '예: 화장실 문이 잘 안 닫혀요')}" value="${esc(SM.oth[i])}" aria-label="${esc(f[0])} 그 외 증상">` : ''}</li></ul>
      <div class="fd-photo">${ic('cam')}<span><b>${t('finder_photo')}</b>${esc(f[2])}</span></div>`;
  };
  const smArea = () => `<div class="sm-chips">${SM_AREAS.map(([a]) => `<button type="button" data-area="${a}" aria-pressed="${SM.area === a}">${a}</button>`).join('')}</div>
      <input class="sm-in sm-town" type="text" maxlength="30" placeholder="동네까지 (${esc((SM_AREAS.find(x => x[0] === SM.area) || SM_AREAS[1])[1])})" value="${esc(SM.town)}" aria-label="동네">`;
  const smHTML = () => `<div class="sm"><div class="sm-l">
      <div class="sm-step"><span class="sm-n">1</span><b>${t('sm_s1', '어디가 문제인가요?')}</b></div>
      <div class="finder"><div class="fd-places">${fdPlaces()}</div><div class="fd-body" aria-live="polite">${fdBody()}</div></div>
      <div class="sm-step"><span class="sm-n">2</span><b>${t('sm_s2', '지역을 골라주세요')}</b></div>
      <div class="sm-area">${smArea()}</div>
      <div class="sm-step"><span class="sm-n">3</span><b>${t('sm_s3', '더 적을 내용이 있으면 (선택)')}</b></div>
      <input class="sm-in sm-memo" type="text" maxlength="80" placeholder="${t('sm_memo_ph', '예: 주말에 방문 가능할까요? / 2층 상가입니다')}" aria-label="더 적을 내용">
    </div>
    <div class="sm-out" id="sms"><div class="sm-out-h"><b>${t('sm_out', '보낼 문자 내용')}</b><button type="button" class="sm-reset" hidden>${t('sm_reset', '처음 내용으로')}</button></div>
      <textarea class="sm-text" rows="8" aria-label="보낼 문자 내용">${esc(smMsg())}</textarea>
      <p class="sm-note">${t('sm_note', '그대로 보내셔도 되고, 자유롭게 고쳐도 됩니다. 사진은 문자 앱에서 함께 붙여 주세요.')}</p>
      <div class="sm-btns"><a class="sm-send" href="sms:${esc(D.tel)}" data-ev="sms">${ic('sms')}${t('sm_send', '이 내용으로 문자 보내기')}</a><button type="button" class="sm-copy">${ic('copy')}<span>${t('sm_copy', '복사하기')}</span></button></div>
      ${KK ? `<p class="sm-note">${t('sm_kk', '카카오톡으로 보내실 땐 <b>복사하기</b>를 누른 뒤 카톡 대화창에 붙여넣어 주세요.').replace('&lt;b&gt;', '<b>').replace('&lt;/b&gt;', '</b>')}</p>` : ''}
    </div></div>`;
  function smInit() {
    const root = document.querySelector('.sm'); if (!root) return;
    const ta = root.querySelector('.sm-text'), send = root.querySelector('.sm-send');
    const sync = () => { send.href = `sms:${D.tel}${/iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent) ? '&' : '?'}body=${encodeURIComponent(ta.value)}`; };  /* 아이폰은 &body=, 안드로이드는 ?body= */
    const redo = () => { if (!SM.edited) ta.value = smMsg(); sync(); };
    const paintFinder = () => { const p = root.querySelector('.fd-places'), b = root.querySelector('.fd-body'); if (p) p.innerHTML = fdPlaces(); if (b) b.innerHTML = fdBody(); };
    root.addEventListener('click', e => {
      const b = e.target.closest('[data-sym],[data-symo],[data-area],.sm-copy,.sm-reset'); if (!b) return;
      const i = Math.min(fi, D.finder.length - 1);
      if (b.dataset.sym != null) { const k = i + ':' + b.dataset.sym; SM.pick.has(k) ? SM.pick.delete(k) : SM.pick.add(k); paintFinder(); }
      else if (b.hasAttribute('data-symo')) { if (i in SM.oth) delete SM.oth[i]; else SM.oth[i] = ''; paintFinder(); const o = root.querySelector('.sm-oth'); if (o) o.focus(); }
      else if (b.dataset.area) { SM.area = SM.area === b.dataset.area ? '' : b.dataset.area; const town = root.querySelector('.sm-town'), had = town === document.activeElement; root.querySelector('.sm-area').innerHTML = smArea(); if (had) root.querySelector('.sm-town').focus(); }
      else if (b.classList.contains('sm-reset')) { SM.edited = false; b.hidden = true; }
      else if (b.classList.contains('sm-copy')) {
        const s = b.querySelector('span'), done = () => { s.textContent = t('sm_copied', '복사됐어요!'); b.classList.add('ok'); setTimeout(() => { s.textContent = t('sm_copy', '복사하기'); b.classList.remove('ok'); }, 1800); };
        (navigator.clipboard && window.isSecureContext ? navigator.clipboard.writeText(ta.value) : Promise.reject()).then(done, () => { ta.select(); try { if (document.execCommand('copy')) done(); } catch (_) { } });
        return;
      }
      redo();
    });
    root.addEventListener('input', e => {
      const c = e.target.classList;
      if (c.contains('sm-oth')) SM.oth[Math.min(fi, D.finder.length - 1)] = e.target.value;
      else if (c.contains('sm-town')) SM.town = e.target.value;
      else if (c.contains('sm-memo')) SM.memo = e.target.value;
      else if (c.contains('sm-text')) { SM.edited = true; root.querySelector('.sm-reset').hidden = false; }
      redo();
    });
    sync();
  }
  P.contact = () => {
    return phead('contact')
      + `<section class="sec"><div class="in ${QF ? 'ct-in' : 'ct-in ct-noform'}">${QF ? `<div class="ct-form"><h2>온라인 견적 요청</h2>${quoteForm('c', false)}</div>` : ''}
      <aside class="ct-side"><div class="ct-box"><span>${t('ct_tel')}</span><a class="ct-tel" href="tel:${esc(D.tel)}">${esc(D.phone)}</a><p>${esc(D.hours)}</p>${t('ct_reply', '') ? `<p class="ct-reply">${t('ct_reply', '')}</p>` : ''}</div>
      <div class="ct-box${QF ? '' : ' ct-smsbox'}"><span>${tk('ct_sms_title')}</span><div class="ct-btns">${QF ? `<a class="btn-line" href="sms:${esc(D.tel)}">${ic('sms')}${t('ct_sms_btn')}</a>` : `<a class="btn-line" href="#finder">${ic('sms')}${t('ct_sms_make', '문자 내용 만들기')}</a>`}${kakao('btn-kakao', t('ct_kakao_btn'))}</div><p>${QF ? t('ct_sms_desc') : t('ct_sms_desc2', '아래에서 증상과 지역을 고르면 보낼 문자를 만들어 드려요.')}</p></div>
      ${t('ct_pay', '') || t('ct_docs', '') || t('ct_as', '') ? `<div class="ct-box ct-pay"><span>${t('ct_pay_title', '결제 · 서류 · A/S')}</span><dl>${[['ct_pay_l', '결제', 'ct_pay'], ['ct_docs_l', '서류', 'ct_docs'], ['ct_as_l', 'A/S', 'ct_as']].filter(([, , k]) => t(k, '')).map(([l, d, k]) => `<dt>${t(l, d)}</dt><dd>${t(k, '')}</dd>`).join('')}</dl>${t('ct_pay_note', '') ? `<p>${t('ct_pay_note', '')}</p>` : ''}</div>` : ''}
      <div class="ct-box"><span>${t('ct_area')}</span><p><b>${esc(D.area)}</b><br>${t('ct_area_desc')}</p>${D.address || D.email ? `<p class="ct-more">${D.address ? `${esc(D.address)}` : ''}${D.address && D.email ? '<br>' : ''}${D.email ? `<a href="mailto:${esc(D.email)}">${esc(D.email)}</a>` : ''}</p>` : ''}</div></aside></div>${QF ? '' : `<a class="ct-cue" href="#finder"><span>${t('ct_cue', '문자 내용 미리 작성하기')}</span>${ic('arrow')}</a>`}</section>
      <section class="sec alt" id="finder"><div class="in"><div class="sec-h"><h2>${t('finder_title')}</h2><p>${tk('finder_desc')}</p></div>
      ${QF ? `<div class="finder"><div class="fd-places">${fdPlaces()}</div><div class="fd-body" aria-live="polite">${fdBody()}</div></div>` : smHTML()}</div></section>`;
  };

  /* ---------- 레이아웃 ---------- */
  const SPRITE = `<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <symbol id="i-logo" viewBox="0 0 64 64"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M7 31 L32 9.5 L57 31M14.5 24.5V13H21v5.8M13 29v27h38V29" stroke-width="3.6"/><path d="M21 51 37.6 35.4M42.6 25A6 6 0 1 0 48 30.4M43 51 27.5 35.5" stroke-width="2.9"/><path d="M21.2 37.8 29.8 29.2" stroke-width="6.4"/></g></symbol>
  <symbol id="i-phone" viewBox="0 0 24 24"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></symbol>
  <symbol id="i-chat" viewBox="0 0 24 24"><path d="M12 4c5 0 9 3 9 7s-4 7-9 7c-1 0-2 0-3-.3L5 20l1-3.5C4 15 3 13 3 11c0-4 4-7 9-7z"/></symbol>
  <symbol id="i-sms" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></symbol>
  <symbol id="i-copy" viewBox="0 0 24 24"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></symbol>
  <symbol id="i-cam" viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></symbol>
  <symbol id="i-search" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></symbol>
  <symbol id="i-check" viewBox="0 0 24 24"><path d="M5 12l4 4 10-10"/></symbol>
  <symbol id="i-arrow" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></symbol>
  <symbol id="i-star" viewBox="0 0 24 24"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></symbol>
  <symbol id="i-pin" viewBox="0 0 24 24"><path d="M12 21s7-6 7-12a7 7 0 0 0-14 0c0 6 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/></symbol>
  <symbol id="i-clock" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></symbol>
  <symbol id="i-blog" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 8v8h3.5a2 2 0 0 0 0-4H9M9 12h3a2 2 0 0 0 0-4H9"/></symbol>
  <symbol id="i-house" viewBox="0 0 24 24"><path d="M3 11l9-7 9 7v9H3z"/><path d="M9 20v-6h6v6"/></symbol>
  <symbol id="i-factory" viewBox="0 0 24 24"><path d="M3 20V10l6 4V10l6 4V6h6v14z"/></symbol>
  <symbol id="i-louver" viewBox="0 0 24 24"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M7 7h10M7 10.5h10M7 14h10M7 17.5h10"/></symbol>
  <symbol id="i-leak" viewBox="0 0 24 24"><path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z"/></symbol>
  <symbol id="i-pipe" viewBox="0 0 24 24"><path d="M3 5h18"/><path d="M15 5v9a3 3 0 0 0 3 3v4"/><path d="M11 5v9a7 7 0 0 0 3 5.7"/></symbol>
  <symbol id="i-garage" viewBox="0 0 24 24"><path d="M3 10l9-6 9 6v10H3z"/><path d="M7 20v-7h10v7M7 16.5h10"/></symbol>
  <symbol id="i-trench" viewBox="0 0 24 24"><rect x="3" y="8" width="18" height="8" rx="1.5"/><path d="M7.5 8v8M12 8v8M16.5 8v8"/></symbol>
  <symbol id="i-rail" viewBox="0 0 24 24"><path d="M3 6h18M3 20h18M6 6v14M10 6v14M14 6v14M18 6v14"/></symbol>
  </svg>`;

  function shellHTML(view = '') {
    const file = typeof location === 'undefined' ? '' : decodeURIComponent(location.pathname.split('/').pop());
    return SPRITE + `<a class="skip" href="#view">${t('skip_link', '본문 바로가기')}</a>
    ${C.name ? `<div class="demo"><span>${esc(C.name || '디자인 시안')} · 사진·가격·날짜는 예시</span>${DESIGNS.length < 2 ? '' : `<nav class="demo-sw"><a href="index.html">보고서</a>${DESIGNS.map(([f, n]) => `<a data-sw="${f}" class="${f === file ? 'on' : ''}" href="${f}">${n}</a>`).join('')}</nav>`}</div>` : ''}
    <div class="shell">
    <header class="gnb"><div class="in">
      <a class="logo" href="${U('home')}"><b class="mk" aria-hidden="true"><svg><use href="#i-logo"/></svg></b><span><strong>${esc(D.brand)}</strong><small>${esc(D.area)} ${t('head_sub')}</small></span></a>
      <div class="profile"><div class="pf-score"><b>${t('pf_score')}</b><span>${t('pf_career')}</span></div>
        <ul class="pf-info"><li>${ic('clock')}<span><em>${t('pf_hours')}</em> ${esc(D.hours)}</span></li><li>${ic('pin')}<span>${esc(D.area)} · ${t('pf_area_note')}</span></li></ul>
        <div class="pf-acts"><a href="tel:${esc(D.tel)}" class="main">${ic('phone')}<span>${t('act_tel')}</span></a><a href="sms:${esc(D.tel)}">${ic('sms')}<span>${t('act_sms')}</span></a>${KK ? `<a href="${esc(KK)}" target="_blank" rel="noopener" class="k">${ic('chat')}<span>${t('act_kakao')}</span></a>` : ''}</div></div>
      <nav class="menu" aria-label="주 메뉴">${navLinks()}</nav>
      <div class="hact"><a class="tel" href="tel:${esc(D.tel)}">${ic('phone')}${esc(D.phone)}</a><a class="btn-cta" href="${U('contact')}">${t('btn_quote_head')}</a></div>
      <button type="button" class="nav-btn" aria-expanded="false" aria-controls="mnav" aria-label="${t('nav_open', '전체 메뉴 열기')}"><i></i><i></i><i></i></button>
    </div></header>
    <div class="mnav" id="mnav" hidden><div class="mnav-in"><nav aria-label="전체 메뉴">${navLinks()}</nav>
      <div class="mnav-acts"><a class="btn-cta" href="tel:${esc(D.tel)}" data-ev="tel">${ic('phone')}${t('act_tel')} ${esc(D.phone)}</a><a class="btn-line" href="sms:${esc(D.tel)}" data-ev="sms">${ic('sms')}${t('mbar_sms', '사진 문자 보내기')}</a>${kakao('btn-kakao', t('act_kakao'))}</div>
      <p class="mnav-h">${esc(D.hours)}</p></div></div>
    <main id="view">${view}</main>
    </div>
    <footer class="foot"><div class="in"><div class="ft-brand"><b><svg class="ft-mk" aria-hidden="true"><use href="#i-logo"/></svg>${esc(D.brand)}</b><p>${t('foot_slogan')}</p></div>
      <div class="ft-info"><p>${[`상호 ${esc(D.brand)}${/\s/.test(D.brand) ? `(${esc(D.brand.replace(/\s+/g, ''))})` : ''}`, D.owner && `대표 ${esc(D.owner)}`, D.biz && `사업자등록번호 ${esc(D.biz)}`].filter(Boolean).join(' · ')}</p>${D.address ? `<p>주소 ${esc(D.address)}</p>` : ''}<p>${[`전화 ${esc(D.phone)}`, D.email && `이메일 ${esc(D.email)}`, D.hours && esc(D.hours), `영업 지역 ${esc(D.area)}`].filter(Boolean).join(' · ')}</p><p class="ft-c">${t('foot_copy')} © ${new Date().getFullYear()} ${esc(D.brand)}</p></div>
      <nav class="ft-nav">${NAV.map(([k, n]) => `<a href="${U(k)}">${n}</a>`).join('')}</nav>${MP ? `<nav class="ft-svc" aria-label="${t('nav_service')}">${D.cats.map(c => `<a href="${U('svc-' + c.id)}">${esc(c.name)}</a>`).join('')}<a class="ft-priv" href="${U('privacy')}">개인정보처리방침</a></nav>` : ''}</div></footer>
    ${KK ? `<a class="float-kakao" href="${esc(KK)}" target="_blank" rel="noopener" aria-label="${esc(T.float_kakao)}">${ic('chat')}<span>${t('float_kakao')}</span></a>` : ''}
    <nav class="mbar" aria-label="${t('mbar_label', '빠른 상담')}"><a class="mb-tel" href="tel:${esc(D.tel)}" data-ev="tel">${ic('phone')}<span class="lg">${t('mbar_tel', '전화 상담')}</span><span class="sh">${t('act_tel', '전화')}</span></a><a class="mb-sms" href="sms:${esc(D.tel)}" data-ev="sms">${ic('sms')}<span class="lg">${t('mbar_sms', '사진 문자 보내기')}</span><span class="sh">${t('act_sms', '문자')}</span></a>${KK ? `<a class="mb-kakao" href="${esc(KK)}" target="_blank" rel="noopener" data-ev="kakao">${ic('chat')}<span>${t('act_kakao', '카톡')}</span></a>` : ''}</nav>
    ${quickBar()}`;
  }
  /* PC 오른쪽 빠른 상담 메뉴: 홈은 첫 화면 상담 칸을 지나면, 다른 페이지는 머리 부분을 지나면 나타남 (휴대폰은 아래 상담 바가 대신함) */
  function quickBar() {
    if (MP && C.page === 'contact') return '';
    return `<aside class="qbar" aria-label="${t('qbar_label', '빠른 상담')}" hidden>
      <a class="qb-quote" href="${U('contact')}">${ic('cam')}<span>${t('qbar_quote', '사진으로\n무료 견적')}</span></a>
      <a class="qb-tel" href="tel:${esc(D.tel)}" data-ev="tel">${ic('phone')}<span>${t('qbar_tel', '바로 상담')}<em>${esc(D.phone)}</em></span></a>
      ${KK ? `<a class="qb-kakao" href="${esc(KK)}" target="_blank" rel="noopener" data-ev="kakao">${ic('chat')}<span>${t('act_kakao', '카톡')}</span></a>` : ''}
      <button type="button" class="qb-top" data-top aria-label="${t('qbar_top', '맨 위로')}"><svg class="ic" aria-hidden="true" viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg><span>${t('qbar_top', '맨 위로')}</span></button>
    </aside>`;
  }
  function bindQuickBar() {
    const qb = document.querySelector('.qbar'); if (!qb) return;
    const mark = document.querySelector('.hs-side2') || document.querySelector('.phead, .cd-head');
    const show = on => { qb.hidden = !on; };
    if (!mark || !('IntersectionObserver' in window)) { show(true); return; }
    new IntersectionObserver(([en]) => show(!en.isIntersecting && en.boundingClientRect.top < 0)).observe(mark);
  }
  /* 메뉴 링크 (PC 상단 메뉴와 휴대폰 전체 메뉴가 같이 씀) */
  function navLinks() {
    return NAV.map(([k, n]) => { const on = MP && (C.page === k || (k === 'cases' && /^case-/.test(C.page || ''))); return `<a href="${U(k)}" data-r="${k}" class="${on ? 'on' : ''}"${on ? ' aria-current="page"' : ''}>${n}</a>`; }).join('');
  }
  function shell() { document.body.insertAdjacentHTML('afterbegin', shellHTML()); }

  function route() {
    const h = decodeURIComponent(location.hash.slice(1)) || 'home';
    const m = h.match(/^case-(\d+)$/);
    const key = m ? 'cases' : (P[h] ? h : 'home');
    document.getElementById('view').innerHTML = m ? caseDetail(+m[1]) : P[key]();
    autoVid();
    document.body.dataset.page = m ? 'case' : key;
    document.querySelectorAll('[data-r]').forEach(a => a.classList.toggle('on', a.dataset.r === key));
    document.querySelectorAll('[data-sw]').forEach(a => { a.href = a.dataset.sw + location.hash; });
    if (pending) { const el = document.getElementById(pending); pending = null; if (el) { el.scrollIntoView(); return; } }
    window.scrollTo(0, 0);
  }
  const onCases = () => MP ? C.page === 'cases' : location.hash === '#cases';
  const goCases = () => { if (MP) location.href = U('cases') + (q ? '?q=' + encodeURIComponent(q) : ''); else location.hash = 'cases'; };

  /* ---------- 겹쳐 뜨는 화면(휴대폰 메뉴·사진 크게 보기) ----------
     열면 방문 기록을 하나 추가 → 휴대폰 '뒤로'를 누르면 페이지를 떠나지 않고 겹친 화면만 닫힘. 뒤 화면 스크롤 잠금, Tab 키는 안에서만 돎 */
  const SMOOTH = () => (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) ? 'auto' : 'smooth';  /* '움직임 줄이기' 설정이면 부드러운 스크롤도 끔 */
  const layers = [];
  const lockScroll = () => document.documentElement.classList.toggle('locked', layers.length > 0);
  function openLayer(el, onClose, back) {
    const L = { el, onClose, back: back || document.activeElement };
    layers.push(L); lockScroll();
    history.pushState({ zl: layers.length }, '');
    return L;
  }
  function closeTop(viaHistory) {  /* viaHistory: '뒤로'로 이미 기록이 빠진 경우 */
    if (!layers.length) return;
    if (!viaHistory && history.state && history.state.zl) { history.back(); return; }  /* popstate에서 다시 불림 */
    const L = layers.pop(); L.onClose(); lockScroll();
    if (L.back && L.back.focus) L.back.focus({ preventScroll: true });
  }
  function dropLayers() { while (layers.length) { const L = layers.pop(); L.onClose(); } lockScroll(); }
  function bindLayers() {
  window.addEventListener('popstate', () => { if (layers.length) closeTop(true); });
  window.addEventListener('pageshow', e => { if (e.persisted) dropLayers(); });  /* 뒤로가기 캐시로 돌아왔을 때 열린 채로 남지 않게 */
  document.addEventListener('keydown', e => {
    const L = layers[layers.length - 1]; if (!L) return;
    if (e.key === 'Escape') { e.preventDefault(); closeTop(); return; }
    if (e.key === 'Tab') {
      const f = [...L.el.querySelectorAll('a[href],button:not([disabled])')].filter(x => x.offsetParent !== null);
      if (!f.length) return;
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  });
  }

  /* 휴대폰 전체 메뉴 */
  function openNav(btn) {
    const m = document.getElementById('mnav'); if (!m || !m.hidden) return;
    m.hidden = false; btn.setAttribute('aria-expanded', 'true'); btn.classList.add('x');
    requestAnimationFrame(() => m.classList.add('open'));
    openLayer(m, () => { m.classList.remove('open'); m.hidden = true; btn.setAttribute('aria-expanded', 'false'); btn.classList.remove('x'); }, btn);
    const box = m.querySelector('.mnav-in'); box.tabIndex = -1; box.focus({ preventScroll: true });  /* 메뉴 안으로 초점 이동(테두리는 안 보이게) */
  }

  /* 사진 크게 보기: 같은 사례의 사진을 좌우로 넘김(버튼·화살표 키·손가락 밀기) */
  function openLB(btn) {
    const list = [...(btn.closest('.cd-flow') || document).querySelectorAll('[data-zoom]')];
    let i = Math.max(0, list.indexOf(btn));
    const lb = document.createElement('div');
    lb.className = 'lb'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', T.lb_label || '사진 크게 보기');
    const many = list.length > 1;
    lb.innerHTML = `<figure class="lb-f"></figure>${many ? `<p class="lb-n" aria-live="polite"></p><button type="button" class="lb-b lb-p" aria-label="이전 사진">‹</button><button type="button" class="lb-b lb-nx" aria-label="다음 사진">›</button>` : ''}<button type="button" class="lb-x" aria-label="닫기">×</button>`;
    const fig = lb.querySelector('.lb-f');
    const show = j => {
      i = (j + list.length) % list.length;
      const b = list[i], im = b.querySelector('img');
      if (im) {
        const first = im.currentSrc || im.src, full = b.dataset.full || first;
        fig.innerHTML = `<img class="pic" src="${first}" alt="${esc(im.alt)}">`;
        if (full !== first) { const pre = new Image(); pre.onload = () => { const cur = fig.querySelector('img'); if (cur && list[i] === b) cur.src = full; }; pre.src = full; }
      } else fig.innerHTML = b.innerHTML;
      if (many) lb.querySelector('.lb-n').textContent = `${i + 1} / ${list.length}`;
    };
    show(i);
    lb.addEventListener('click', e => {
      if (e.target.closest('.lb-x') || e.target === lb) closeTop();
      else if (e.target.closest('.lb-p')) show(i - 1);
      else if (e.target.closest('.lb-nx')) show(i + 1);
    });
    lb.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(i - 1); if (e.key === 'ArrowRight') show(i + 1); });
    let sx = null, sy = 0;
    fig.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; });
    fig.addEventListener('pointerup', e => { if (sx === null) return; const dx = e.clientX - sx, dy = e.clientY - sy; sx = null; if (many && Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) show(i + (dx < 0 ? 1 : -1)); });
    document.body.appendChild(lb);
    openLayer(lb, () => lb.remove(), btn);
    lb.querySelector('.lb-x').focus({ preventScroll: true });
  }

  /* 전후 비교 슬라이더 끌기: 가로로 밀면 비교, 세로로 밀면 평소처럼 화면 스크롤. 살짝 누르면 그 자리로 이동 */
  function baDrag(e) {
    const b = e.target.closest('[data-ba]'); if (!b || e.button > 0) return;
    const inp = b.querySelector('input');
    const set = ev => { const r = b.getBoundingClientRect(); const v = Math.max(0, Math.min(100, (ev.clientX - r.left) / r.width * 100)); b.style.setProperty('--x', v + '%'); inp.value = Math.round(v); };
    const sx = e.clientX, sy = e.clientY, id = e.pointerId;
    let drag = e.pointerType === 'mouse';
    if (drag) { e.preventDefault(); set(e); try { b.setPointerCapture(id); } catch (_) { } b.classList.add('drag'); }
    const move = ev => {
      if (ev.pointerId !== id) return;
      if (!drag) {
        const dx = Math.abs(ev.clientX - sx), dy = Math.abs(ev.clientY - sy);
        if (dy > 10 && dy > dx) return end();
        if (dx < 6) return;
        drag = true; b.classList.add('drag'); try { b.setPointerCapture(id); } catch (_) { }
      }
      set(ev);
    };
    const up = ev => { if (ev.pointerId !== id) return; if (!drag && Math.abs(ev.clientX - sx) < 6 && Math.abs(ev.clientY - sy) < 6) set(ev); end(); };
    const end = () => { b.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', end); b.classList.remove('drag'); };
    b.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', end);
  }

  /* 시공분야·회사소개 위쪽 탭: 지금 보고 있는 구역을 자동으로 표시하고, 탭 줄에서 보이게 옆으로 맞춤 */
  function spy() {
    const tabs = [...document.querySelectorAll('[data-scroll]')]; if (!tabs.length || !('IntersectionObserver' in window)) return;
    const bar = tabs[0].parentNode;
    const mark = t => { tabs.forEach(b => { const on = b === t; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }); const l = t.offsetLeft - (bar.clientWidth - t.offsetWidth) / 2; bar.scrollTo({ left: Math.max(0, l), behavior: SMOOTH() }); };
    const io = new IntersectionObserver(es => { es.forEach(en => { if (en.isIntersecting) { const t = tabs.find(b => b.dataset.scroll === en.target.id); if (t) mark(t); } }); }, { rootMargin: '-35% 0px -60% 0px' });
    tabs.forEach(b => { const s = document.getElementById(b.dataset.scroll); if (s) io.observe(s); });
    spy.mark = mark;
  }

  /* 방문·상담 버튼 숫자 기록: 쿠키·개인정보 없이 "어디서 왔는지 / 어떤 페이지 / 어떤 버튼"만 날짜별 숫자로.
     실제 주소(zipsurilee.com)에서만 동작. 관리자 화면 안 미리보기·검색 로봇·?nostat=1 로 제외한 기기는 세지 않음 */
  function bindTrack() {
    const T = C.track;
    if (!T || !/^(www\.)?zipsurilee\.com$/.test(location.hostname)) return;
    if (window.top !== window || navigator.webdriver || /bot|crawl|spider|slurp|yeti|lighthouse|headless|preview/i.test(navigator.userAgent)) return;
    let ss = null;
    try {
      if (new URLSearchParams(location.search).has('nostat')) localStorage.setItem('zs_nostat', '1');  /* 가족·운영자 기기 제외용 */
      if (localStorage.getItem('zs_nostat')) return;
      ss = sessionStorage;
    } catch (_) { }
    const send = e => { try { fetch(T.u + '/rest/v1/rpc/track', { method: 'POST', headers: { apikey: T.k, 'content-type': 'application/json' }, body: JSON.stringify({ e }) }).catch(() => { }); } catch (_) { } };
    const path = location.pathname.replace(/index\.html$/, '');
    const dv = matchMedia('(max-width: 860px)').matches || /Mobi|Android|iPhone/i.test(navigator.userAgent) ? 'm' : 'pc';
    let src = null; try { src = ss && ss.getItem('zs_src'); } catch (_) { }
    const first = !src; let kw = '';
    if (first) {
      const sp = new URLSearchParams(location.search);
      const fr = String(sp.get('from') || sp.get('utm_source') || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12);  /* 명함 QR 등: ?from=card */
      let ref = null; try { ref = new URL(document.referrer); } catch (_) { }
      const h = ref ? ref.hostname : '';
      src = fr ? 'from_' + fr
        : !h || h === location.hostname ? 'direct'
        : /(^|\.)search\.naver\.com$/.test(h) ? 'naver_search'
        : /(^|\.)blog\.naver\.com$/.test(h) ? 'naver_blog'
        : /(^|\.)(place|map)\.naver\.com$/.test(h) ? 'naver_place'
        : /(^|\.)naver\.(com|me)$/.test(h) ? 'naver_etc'
        : /(^|\.)google\.[a-z.]+$/.test(h) ? 'google'
        : /(^|\.)daum\.net$/.test(h) ? 'daum'
        : /(^|\.)bing\.com$/.test(h) ? 'bing'
        : /(^|\.)kakao\.com$/.test(h) ? 'kakao'
        : /(^|\.)instagram\.com$/.test(h) ? 'instagram'
        : /(^|\.)youtube\.com$/.test(h) ? 'youtube'
        : /(^|\.)facebook\.com$/.test(h) ? 'facebook'
        : /(^|\.)daangn\.com$/.test(h) ? 'daangn'
        : /(^|\.)band\.us$/.test(h) ? 'band' : 'other';
      if (ref) kw = String(ref.searchParams.get('query') || ref.searchParams.get('q') || '').slice(0, 40);  /* 검색어가 주소에 실려 온 경우만 (대부분은 검색엔진이 숨김) */
      try { ss && ss.setItem('zs_src', src); } catch (_) { }
    }
    send({ t: 'pv', p: path, s: src, d: dv, n: first ? '1' : '0', k: kw });
    document.addEventListener('click', e => {
      const a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
      const h = a.getAttribute('href');
      const act = /^tel:/.test(h) ? 'tel' : /^sms:/.test(h) ? 'sms' : /^https:\/\/([a-z0-9-]+\.)*kakao\.com\//.test(h) ? 'kakao' : /^https:\/\/(m\.)?blog\.naver\.com\//.test(h) ? 'blog' : '';
      if (act) send({ t: 'act', a: act, p: path, s: src, d: dv });
    }, true);
  }

  /* 사례 영상: 화면에 보이면 소리 없이 자동 재생, 벗어나면 멈춤 (브라우저는 소리 없는 영상만 자동 재생 허용).
     직접 멈춘 영상은 다시 틀지 않음. 움직임 줄이기·데이터 절약 설정이면 자동 재생 안 함 */
  let vio = null;
  function autoVid() {
    if (!('IntersectionObserver' in window)) return;
    try { if (matchMedia('(prefers-reduced-motion: reduce)').matches || (navigator.connection && navigator.connection.saveData)) return; } catch (_) { }
    vio = vio || new IntersectionObserver(es => es.forEach(en => {
      const v = en.target; if (v.dataset.stop) return;
      if (en.isIntersecting) { v.muted = true; const p = v.play(); if (p && p.catch) p.catch(() => { }); }
      else if (!v.paused) { v.dataset.self = '1'; v.pause(); }
    }), { threshold: .5 });
    document.querySelectorAll('video[data-auto]:not([data-seen])').forEach(v => {
      v.dataset.seen = '1'; v.muted = true;
      v.addEventListener('pause', () => { if (v.dataset.self) delete v.dataset.self; else if (!v.ended) v.dataset.stop = '1'; });
      vio.observe(v);
    });
  }

  function setFq(v) {
    fq = v;
    document.querySelectorAll('[data-fq]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.fq === fq)));
    document.querySelectorAll('.fq-g').forEach(d => { d.hidden = !!fq && d.dataset.c !== fq; });
    document.querySelectorAll('.fq-g').forEach(g => faqLim(g, FQ_STEP()));
    const on = document.querySelector('.fq-tabs [aria-pressed=true]'); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'center' });
  }

  /* 블로그(네이버)에서 바로 불러오는 사진·영상이 안 열리면(블로그 글 삭제·네이버 정책 변경) 빈 칸 대신 그 자리를 숨김 */
  function bindBlogMediaGuard() {
    document.addEventListener('error', e => {
      const t = e.target; if (!t || !/^(IMG|VIDEO)$/.test(t.tagName) || !/\.pstatic\.net\//.test(t.currentSrc || t.src || '')) return;
      const box = t.closest('button.zoom, figure') || t; box.hidden = true; box.style.display = 'none';
    }, true);
  }

  function bind() {
    bindTrack();
    bindBlogMediaGuard();
    autoVid();
    bindLayers();
    document.addEventListener('pointerdown', baDrag);
    document.addEventListener('click', e => {
      const nb = e.target.closest('.nav-btn'); if (nb) { if (nb.getAttribute('aria-expanded') === 'true') closeTop(); else openNav(nb); return; }
      const mn = e.target.closest('#mnav');
      if (mn) {
        const a = e.target.closest('a[href]');
        if (!a) { if (e.target === mn) closeTop(); return; }
        if (/^(tel|sms):/.test(a.getAttribute('href')) || a.target === '_blank') return;  /* 전화·문자·카톡은 그대로 */
        e.preventDefault(); const L = layers.pop(); if (L) L.onClose(); lockScroll();
        location.replace(a.href);  /* 메뉴용 기록을 새 페이지로 바꿔서 '뒤로'가 한 번에 이전 페이지로 */
        return;
      }
      if (e.target.closest('[data-top]')) { window.scrollTo({ top: 0, behavior: SMOOTH() }); const lg = document.querySelector('.logo'); if (lg) lg.focus({ preventScroll: true }); return; }
      const t = e.target.closest('[data-goto],[data-filter],[data-scroll],[data-f],[data-fq],[data-fi],[data-fill],[data-pick],[data-fqall],[data-kw],[data-zoom],[data-hs],[data-reset]');
      if (!t) return;
      if (t.dataset.pick) { fi = +t.dataset.pick; pending = 'finder'; return; }
      if (t.dataset.goto) { if (MP) return; pending = 'svc-' + t.dataset.goto; if (location.hash === '#service') { e.preventDefault(); route(); } return; }
      if (t.dataset.filter) { if (MP) return; filter = t.dataset.filter; if (location.hash === '#cases') { e.preventDefault(); route(); } return; }
      if (t.dataset.scroll) { const el = document.getElementById(t.dataset.scroll); if (el) el.scrollIntoView({ behavior: SMOOTH() }); if (spy.mark) spy.mark(t); else t.parentNode.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === t)); return; }
      if (t.dataset.hs !== undefined) {
        const n = t.dataset.hs;
        document.querySelectorAll('[data-hs]').forEach(b => b.setAttribute('aria-selected', String(b === t)));
        document.querySelectorAll('.hs-panel[role=tabpanel]').forEach(p => p.classList.toggle('on', p.id === 'hs-p' + n));
        return;
      }
      if (t.dataset.kw) { q = t.dataset.kw; filter = 'all'; if (onCases()) { updateGrid(); toResults(true); } else goCases(); return; }
      if (t.dataset.reset !== undefined) { filter = 'all'; q = ''; bld = ''; updateGrid(); return; }
      if (t.dataset.f) { filter = t.dataset.f; updateGrid(); return; }
      if (t.dataset.fq !== undefined) {
        setFq(t.dataset.fq);
        return;
      }
      if (t.dataset.fi) {
        fi = +t.dataset.fi;
        document.querySelectorAll('[data-fi]').forEach(b => b.setAttribute('aria-pressed', String(b === t)));
        const fb = document.querySelector('.fd-body'); if (fb) fb.innerHTML = fdBody(); try { t.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' }); } catch (_) { }
        return;
      }
      if (t.dataset.fqall !== undefined) { const g = t.closest('.fq-g'); if (g) faqLim(g, (+g.dataset.shown || FQ_STEP()) + FQ_STEP()); return; }
      if (t.dataset.zoom !== undefined) { openLB(t); return; }
      if (t.dataset.fill) { const m = document.getElementById('c-memo'); if (m) { m.value = (m.value ? m.value + '\n' : '') + t.dataset.fill; m.scrollIntoView({ behavior: 'smooth', block: 'center' }); m.focus({ preventScroll: true }); } }
    });
    /* 대표 사례 탭: 좌우 화살표 키로 이동 */
    document.addEventListener('keydown', e => {
      const tb = e.target.closest && e.target.closest('[data-hs]'); if (!tb || !/^Arrow(Left|Right)$/.test(e.key)) return;
      const all = [...document.querySelectorAll('[data-hs]')], n = all.indexOf(tb) + (e.key === 'ArrowRight' ? 1 : -1);
      const nx = all[(n + all.length) % all.length]; nx.focus(); nx.click();
    });
    document.addEventListener('input', e => { if (e.target.matches('.ba input')) e.target.parentNode.style.setProperty('--x', e.target.value + '%'); });
    document.addEventListener('submit', e => {
      if (!e.target.matches('[data-search]')) return;
      e.preventDefault(); const inp = e.target.querySelector('input'); q = inp.value; filter = 'all';
      if (onCases()) { updateGrid(); inp.blur(); toResults(true); } else goCases();  /* blur: 휴대폰 자판 닫기 */
    });
    document.addEventListener('input', e => { if (e.target.id === 'q-cases') { q = e.target.value; updateGrid(); } });
    document.addEventListener('change', e => { if (e.target.id === 'bld') { bld = e.target.value; updateGrid(); } });
    document.addEventListener('submit', e => { if (!e.target.matches('[data-q]')) return; e.preventDefault(); const ok = e.target.querySelector('.q-ok'); ok.hidden = false; ok.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
    window.addEventListener('resize', () => { if (innerWidth > 1100 && layers.length && layers[layers.length - 1].el.id === 'mnav') closeTop(); });
    if (!MP) window.addEventListener('hashchange', route);
    spy();
    bindQuickBar();
  }

  /* 분야별 페이지 (/service/louver/ 등): 그 분야 검색에 걸리는 독립 페이지 — 소개 · 작업 목록 · 사례 전체 · 관련 질문 · 다른 분야 */
  /* 분야 페이지의 '이렇게도 불러요 · 이런 증상이면' (손님이 쓰는 말 = 검색어. 화면에 작게, 실제로 보이는 글) */
  const kwOf = id => { const c = D.cats.find(x => x.id === id) || {}, d = (D.svcKeywords || {})[id] || {}; return { aka: c.aka && c.aka.length ? c.aka : d.aka || [], sym: c.sym && c.sym.length ? c.sym : d.sym || [] }; };
  const kwBlock = id => { const K = kwOf(id); if (!K.aka.length && !K.sym.length) return ''; return `<div class="svd-kw">${K.aka && K.aka.length ? `<p><b>${t('svd_aka', '이렇게도 불러요')}</b> ${K.aka.map(esc).join(' · ')}</p>` : ''}${K.sym && K.sym.length ? `<p><b>${t('svd_sym', '이런 증상이면 상담하세요')}</b></p><ul>${K.sym.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</div>`; };
  /* 분야 페이지 '비용 안내' 상자: 참고 비용(숫자가 있을 때만) + 정하는 방식 + A/S */
  const priceBox = c => { const p = String(c.price || ''); return `<div class="svd-price"><h3>${t('svd_price_title', '비용 안내')}</h3>${/\d/.test(p) ? `<p class="svd-pr"><span>${t('svd_price_ref', '참고 비용')}</span><b>${esc(p)}</b></p>` : ''}<ul>${[t('svd_price_how', '사진으로 대략적인 비용 범위를 먼저 안내드리고, 현장 실측 후 금액을 확정합니다.'), t('svd_price_trip', '현장 확인 출장비는 받지 않습니다.'), t('svd_as', '모든 시공은 1년 동안 무상 A/S해 드립니다.')].filter(Boolean).map(x => `<li>${ic('check')}${x}</li>`).join('')}</ul></div>`; };
  function svcPage(id) {
    const c = cat(id), list = D.cases.filter(k => k.cat === c.id).sort(byDate);
    const words = c.name.split(/[·,\s]+/).filter(w => w.length >= 2 && !/^(기타|및|외부작업)$/.test(w));
    const own = (faqGroups().find(g => g.key === c.id) || { list: [] }).list;
    const faqs = own.length ? own.slice(0, 5) : words.length ? D.faq.filter(f => words.some(w => (f.q + f.a).includes(w))).slice(0, 5) : [];
    const intro = String(c.intro || (D.svcIntro || {})[c.id] || '').split(/\n+/).map(x => x.trim()).filter(Boolean);
    return `<section class="phead"><div class="phead-bg">${pimg('service')}</div><div class="in"><p class="crumb"><a href="${U('home')}">${t('nav_home')}</a> <span>›</span> <a href="${U('service')}">${t('nav_service')}</a> <span>›</span> <b>${esc(c.name)}</b></p><h1>${esc(c.name)}</h1><p class="phead-d">${esc(c.desc)}</p></div></section>
    <section class="sec"><div class="in cd-in"><div class="cd-main svd-main"><h2>${t('svd_items', '이런 작업을 합니다')}</h2>${intro.map(x => `<p>${esc(x)}</p>`).join('')}<ul class="svc-items">${c.items.map(x => `<li>${ic('check')}${esc(x)}</li>`).join('')}</ul>${priceBox(c)}${kwBlock(c.id)}</div>
      <aside class="cd-side"><div class="cd-ask"><b>${esc(c.name)} ${t('svd_ask_title', '상담')}</b><p>${t('cd_ask_desc')}</p><a class="btn-cta" href="${U('contact')}">${t('cd_ask_btn')}</a>${telBtn('')}</div></aside></div></section>
    <section class="sec alt"><div class="in"><div class="sec-h"><h2>${esc(c.name)} ${t('svd_cases', '시공 사례')} ${list.length}${t('unit_case', '건')}</h2><p>${t('svd_cases_desc', '실제 현장의 작업 전·후 사진입니다. 가운데 손잡이를 밀어 비교해 보세요.')}</p></div>
      ${list.length ? `<div class="cg"><div class="cards">${list.slice(0, 12).map(k => card(k)).join('')}</div></div>${list.length > 12 ? `<p class="svd-all"><a class="btn-line" href="${U('cases')}?cat=${c.id}">${t('svd_all', '이 분야 사례 모두 보기')} ${list.length}${t('unit_case', '건')}</a></p>` : ''}` : `<p class="svd-empty">${t('svd_empty', '사례를 정리하고 있습니다. 사진 한 장으로 먼저 상담해 보세요.')}</p>`}</div></section>
    ${D.process && D.process.length ? `<section class="sec svd-proc"><div class="in"><div class="sec-h"><h2>${t('svd_proc_title', '이렇게 진행돼요')}</h2></div>${processHTML()}</div></section>` : ''}
    ${faqs.length ? `<section class="sec alt"><div class="in faq-in"><div class="sec-h"><h2>${esc(c.name)} ${t('svd_faq', '자주 묻는 질문')}</h2></div><div class="faq">${faqs.map((f, i) => faqItem(f, !i)).join('')}</div><p class="svd-all"><a class="btn-line" href="${U('faq')}${own.length ? '?c=' + c.id : ''}">${t('svd_faq_all', '자주 묻는 질문 전체 보기')}</a></p></div></section>` : ''}
    <section class="sec${faqs.length ? '' : ' alt'}"><div class="in"><div class="sec-h"><h2>${t('svd_others', '다른 시공분야')}</h2></div><div class="svd-others">${D.cats.filter(x => x.id !== c.id).map(x => `<a href="${U('svc-' + x.id)}"><span class="sc-ic">${ic(x.kind)}</span><b>${esc(x.name)}</b><em>${esc(x.desc)}</em>${ic('arrow')}</a>`).join('')}</div></div></section>`;
  }
  const pageHTML = key => { const m = String(key).match(/^case-(\d+)$/), sv = String(key).match(/^svc-([a-z]+)$/); return m ? caseDetail(+m[1]) : sv ? svcPage(sv[1]) : P[key](); };
  if (C.prerender) { window.ZR = { shellHTML, pageHTML }; return; }  /* 빌드 때: 화면을 미리 HTML로 그리기만 함 */
  if (MP) {
    /* 화면은 이미 HTML에 들어 있음. 시공사례 목록의 ?cat= ?q= 만 반영하고 동작 연결 */
    const sp = new URLSearchParams(location.search);
    const fromURL = C.page === 'cases' && (sp.get('cat') || sp.get('q') || sp.get('bld'));
    if (fromURL) {
      if (D.cats.some(c => c.id === sp.get('cat'))) filter = sp.get('cat');
      q = sp.get('q') || '';
      if (D.cases.some(k => k.bld === sp.get('bld'))) bld = sp.get('bld');
      document.getElementById('view').innerHTML = P.cases();
    }
    if (C.page === 'faq' && sp.get('c') && document.querySelector(`.fq-g[data-c="${String(sp.get('c')).replace(/[^a-z_]/g, '')}"]`)) setFq(String(sp.get('c')).replace(/[^a-z_]/g, ''));
    bind();
    if (C.page === 'home') popupInit();
    if (C.page === 'contact') smInit();
    if (fromURL) requestAnimationFrame(() => toResults(false));
    /* 휴대폰 대표 사례 탭 2·3번 사진을 미리 받아 둠 (탭을 눌렀을 때 빈 화면이 잠깐 보이지 않게) */
    addEventListener('load', () => setTimeout(() => document.querySelectorAll('.hs-panel[role=tabpanel] img[loading=lazy]').forEach(im => { im.loading = 'eager'; }), 1200));  /* 홈에서 검색어를 누르고 왔으면 결과 위치로 */
  } else { shell(); bind(); route(); }
})();
