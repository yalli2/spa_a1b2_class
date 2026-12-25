/* ============ 강의 목록 ============ */
const PARTS = [
  [1, '명사와 관사', '#2F6FED'], [12, '지시사 · 형용사 · 소유사', '#F28C28'], [20, '부정어 · 숫자 · 관계사', '#8A4FD8'],
  [30, '의문문과 감탄문', '#2DB37A'], [34, '대명사', '#0e7490'], [42, '현재 시제', '#be185d'],
  [58, '과거 시제', '#2F6FED'], [67, '미래와 조건법', '#F28C28'], [73, '명령형', '#8A4FD8'],
  [79, '접속법 · 간접화법 · 조건문', '#2DB37A'], [93, '동사원형과 분사', '#0e7490'], [100, '부사', '#be185d'],
  [110, '전치사', '#2F6FED'], [116, '접속사와 문장', '#F28C28'], [123, '강세 · 대문자 · vos', '#8A4FD8']
];
const SECTIONS = {};
PARTS.forEach(([n, t], i) => { SECTIONS[n] = `PARTE ${i + 1} · ${t}`; });
const colorOf = (n) => PARTS.filter((p) => p[0] <= n).pop()[2];
const L = [];                       // 강의 번호로 바로 찾는다 (L[1] ~ L[126])
LECTURES.forEach(([n, t, es, sub, d]) => { L[n] = { n, t, es, sub, d, c: colorOf(n) }; });
const ALL = L.filter(Boolean);
const FIRST = 1, LAST = 126;
const lab = (n) => n + '강';
const pad3 = (n) => String(n).padStart(3, '0');

/* ============ 저장소 ============ */
const KEY = 'dainedu_spanish_grammar_class_v1';
const store = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })();
store.p = store.p || {};            // n -> {pos, max, done}
store.speed = store.speed || 1;
store.auto = store.auto !== false;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} };

/* ============ 도우미 ============ */
const $ = (s) => document.querySelector(s);
const fmt = (s) => { s = Math.round(s); const m = Math.floor(s / 60), r = s % 60; return m + '분' + (r ? ' ' + r + '초' : ''); };
const fmtClock = (s) => { s = Math.floor(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const pctOf = (n) => { const p = store.p[n]; if (!p) return 0; if (p.done) return 100; return Math.min(99, Math.round((p.max || 0) / L[n].d * 100)); };
let toastT; const toast = (m) => { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 1800); };
const LOCAL = location.protocol === 'file:' || ['localhost', '127.0.0.1'].includes(location.hostname);
const inCloud = (n) => !!(CF.customer && CF.uids[n]);
const hasVideo = (n) => inCloud(n) || LOCAL;

/* ============ 목록 ============ */
let query = '';
const plain = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC');
const matches = (x) => {
  const q = plain(query.trim()); if (!q) return true;
  if (/^\d+강?$/.test(q)) return x.n === parseInt(q, 10);
  return plain(`${x.t} ${x.es} ${x.sub}`).includes(q);
};
function renderList() {
  const box = $('#list'); box.innerHTML = '';
  let sec = '', shown = 0;
  ALL.forEach((x) => {
    if (SECTIONS[x.n]) sec = SECTIONS[x.n];
    if (!matches(x)) return;
    if (sec) { const s = document.createElement('div'); s.className = 'sec'; s.textContent = sec; box.appendChild(s); sec = ''; }
    shown++;
    const pc = pctOf(x.n), done = !!(store.p[x.n] && store.p[x.n].done);
    const b = document.createElement('button');
    b.className = 'it' + (x.n === cur ? ' cur' : '') + (done ? ' done' : '') + (hasVideo(x.n) ? '' : ' na');
    b.dataset.n = x.n;
    b.innerHTML = `<span class="no" style="background:${x.c}">${x.n}</span>
      <span class="tx"><span class="tt"></span><span class="el" lang="es"></span>
        <span class="sb"><span>${fmtClock(x.d)}</span>${pc > 0 && !done ? `<span class="mini"><span style="width:${pc}%"></span></span><span>${pc}%</span>` : ''}${done ? '<span>수강 완료</span>' : ''}${hasVideo(x.n) ? '' : '<span>준비 중</span>'}</span></span>
      <span class="st">${done ? '✓' : ''}</span>`;
    b.querySelector('.tt').textContent = x.t;
    b.querySelector('.el').textContent = x.es;
    b.onclick = () => go(x.n, true);
    box.appendChild(b);
  });
  if (!shown) { const e = document.createElement('div'); e.className = 'none'; e.textContent = '찾는 강의가 없어요. 다른 말로 찾아보세요.'; box.appendChild(e); }
  $('#pDone').textContent = ALL.filter((x) => store.p[x.n] && store.p[x.n].done).length;
  const overall = Math.round(ALL.reduce((a, x) => a + pctOf(x.n), 0) / ALL.length);
  $('#pPct').textContent = overall + '%';
  $('#pBar').style.width = overall + '%';
}
$('#find').oninput = (e) => { query = e.target.value; renderList(); $('#list').scrollTop = 0; };

/* ============ 플레이어 ============ */
let cur = FIRST, player = null, lastSaved = 0, ncTimer = null;

function showEmpty(a, b) {
  $('#empty').innerHTML = `<b>${a}</b><span>${b}</span>`;
  $('#empty').style.display = 'flex';
}
function go(n, play) {
  n = Math.max(FIRST, Math.min(LAST, n));
  cur = n; store.last = n; save();
  hideNext();
  const x = L[n];
  history.replaceState(null, '', '#' + n);
  document.title = `${lab(n)} ${x.t} | 스페인어 문법 126강 강의실`;
  $('#chip').textContent = lab(n); $('#chip').style.background = x.c;
  $('#dur').textContent = '· ' + fmt(x.d);
  $('#title').textContent = x.t; $('#es').textContent = `${x.es} · ${x.sub}`;
  $('#prev').disabled = n === FIRST;
  $('#next').disabled = n === LAST;
  $('#next').textContent = n === LAST ? '마지막 강의' : '다음 강의 ▶';
  updLecture();
  renderList();
  loadNote(n);
  const box = $('#list'), it = box.querySelector(`.it[data-n="${n}"]`);
  if (it && window.innerWidth > 980) {      // 페이지는 그대로 두고 목록만 움직인다
    const a = it.getBoundingClientRect(), b = box.getBoundingClientRect();
    if (a.top < b.top || a.bottom > b.bottom) box.scrollTop += a.top - b.top - b.height / 3;
  }

  const stage = $('#stage');
  const old = player; player = null;
  if (old && old.pause) { try { old.pause(); } catch (e) {} }
  stage.querySelectorAll('iframe,video').forEach((f) => f.remove());
  if (!hasVideo(n)) { showEmpty('강의 영상 준비 중입니다', '곧 열릴 예정이에요. 대본은 아래에서 먼저 볼 수 있어요.'); return; }
  $('#empty').style.display = 'none';
  const p = store.p[n] || {};
  const start = p.pos && !p.done && p.pos < x.d - 15 ? Math.max(0, Math.floor(p.pos) - 3) : 0;
  if (start) toast(`지난번에 보던 ${fmtClock(start)}부터 이어서 재생해요`);
  if (inCloud(n)) playCloud(n, x, start, play); else playLocal(n, x, start, play);
}
function listen(pl) {
  const on = (ev, fn) => pl.addEventListener(ev, () => { if (player === pl) fn(); });
  on('loadedmetadata', () => { try { pl.playbackRate = store.speed; } catch (e) {} });
  on('play', () => { try { if (pl.playbackRate !== store.speed) pl.playbackRate = store.speed; } catch (e) {} });
  on('timeupdate', onTime);
  on('pause', () => persist(true));
  on('ended', onEnded);
}
function playCloud(n, x, start, play) {
  const base = `https://customer-${CF.customer}.cloudflarestream.com/${CF.uids[n]}`;
  const q = new URLSearchParams({ preload: 'auto', letterboxColor: 'transparent', primaryColor: '#E8590C',
    poster: base + '/thumbnails/thumbnail.jpg?time=3s&height=720' });
  if (start) q.set('startTime', start + 's');
  if (play) q.set('autoplay', 'true');
  const f = document.createElement('iframe');
  f.src = `${base}/iframe?${q}`;
  f.allow = 'accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture; fullscreen';
  f.allowFullscreen = true;
  f.title = `${lab(n)} ${x.t}`;
  $('#stage').prepend(f);
  try { player = Stream(f); listen(player); } catch (e) { /* SDK 없이도 재생은 됨 */ }
}
function playLocal(n, x, start, play) {
  const v = document.createElement('video');
  v.controls = true; v.playsInline = true; v.preload = 'metadata';
  v.poster = `poster/${pad3(n)}.jpg`;
  v.setAttribute('aria-label', `${lab(n)} ${x.t}`);
  v.src = `../spanish-videos/videos/unidad${String(n).padStart(2, '0')}_narrated.mp4`;
  v.addEventListener('error', () => { if (player === v) { v.remove(); player = null; showEmpty('영상 파일을 찾지 못했어요', 'spanish-videos/videos 폴더가 옆에 있는지 확인해 주세요.'); } });
  if (start) v.addEventListener('loadedmetadata', () => { v.currentTime = start; }, { once: true });
  $('#stage').prepend(v);
  player = v; listen(v);
  if (play) { const r = v.play(); if (r) r.catch(() => {}); }
}

function onTime() {
  const t = player.currentTime || 0, d = player.duration || L[cur].d;
  const p = store.p[cur] = store.p[cur] || {};
  p.pos = t;
  if (t > (p.max || 0) && t - (p.max || 0) < 30) p.max = t;           // 건너뛴 구간은 진도에 넣지 않음
  if (!p.done && (p.max || 0) >= d * 0.9) { p.done = true; persist(true); toast(`${lab(cur)} 수강 완료! 🎉`); }
  updLecture(); markLine(t);
  if (Date.now() - lastSaved > 5000) persist(false);
}
function persist(force) { lastSaved = Date.now(); save(); if (force) { const s = $('#list').scrollTop; renderList(); $('#list').scrollTop = s; } }
function updLecture() {
  const pc = pctOf(cur);
  $('#lpBar').style.width = pc + '%'; $('#lpPct').textContent = pc + '%';
  $('#stat').textContent = store.p[cur] && store.p[cur].done ? '· ✓ 수강 완료' : '';
}
function onEnded() {
  const p = store.p[cur] = store.p[cur] || {};
  p.pos = 0; persist(true); updLecture();
  if (cur < LAST && store.auto) showNext();
  else if (cur === LAST) toast('마지막 126강까지 오셨어요. ¡Enhorabuena!');
}
function showNext() {
  clearInterval(ncTimer);
  const nx = L[cur + 1]; let c = 5;
  $('#ncTitle').textContent = `${lab(nx.n)} ${nx.t}`; $('#ncCnt').textContent = c;
  $('#nextcard').classList.add('show');
  ncTimer = setInterval(() => { c--; $('#ncCnt').textContent = c; if (c <= 0) { hideNext(); go(cur + 1, true); } }, 1000);
}
function hideNext() { clearInterval(ncTimer); $('#nextcard').classList.remove('show'); }

/* ============ 대본 ============ */
let lineEls = [], lineOn = -1;
function loadNote(n) {
  lineEls = []; lineOn = -1; $('#lines').innerHTML = ''; $('#lines').scrollTop = 0;
  $('#goSub').textContent = `${lab(n)} 문장을 누르면 그 장면으로 이동해요`;
  if (NOTES[n]) { drawNote(n); return; }
  const s = document.createElement('script');
  s.src = `notes/${pad3(n)}.js`;
  s.onload = () => { if (cur === n) drawNote(n); };
  s.onerror = () => { if (cur === n) $('#lines').textContent = '대본을 불러오지 못했어요. 새로고침해 주세요.'; };
  document.head.appendChild(s);
}
function drawNote(n) {
  const box = $('#lines'); box.innerHTML = '';
  lineEls = NOTES[n].map(([t, text, es]) => {
    const b = document.createElement('button'); b.type = 'button'; if (es) b.className = 'eb';
    const tm = document.createElement('time'); tm.textContent = fmtClock(t);
    const sp = document.createElement('span'); sp.textContent = text; if (es) { sp.className = 'e'; sp.lang = 'es'; }
    b.append(tm, sp); b.onclick = () => seek(t); box.appendChild(b);
    return b;
  });
}
function markLine(t) {
  const N = NOTES[cur]; if (!N || !lineEls.length) return;
  let i = -1; while (i + 1 < N.length && N[i + 1][0] <= t + 0.15) i++;
  if (i === lineOn) return;
  if (lineEls[lineOn]) lineEls[lineOn].classList.remove('on');
  lineOn = i; const el = lineEls[i]; if (!el) return;
  el.classList.add('on');
  const box = $('#lines');
  if (el.offsetParent && !box.matches(':hover')) box.scrollTop = el.offsetTop - box.clientHeight / 3;
}
function seek(t) {
  if (!player) { toast('영상이 준비되면 이 장면으로 이동할 수 있어요'); return; }
  try { player.currentTime = t; const r = player.play(); if (r && r.catch) r.catch(() => {}); } catch (e) {}
  if (window.innerWidth <= 980) $('#stage').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function setNote(open) {
  $('#note').hidden = !open; $('#goNote').setAttribute('aria-expanded', open);
  $('#noteT').textContent = open ? '이 강의 대본 닫기' : '이 강의 대본 보기'; $('#noteA').textContent = open ? '▲' : '▼';
}
$('#goNote').onclick = () => { store.note = !store.note; save(); setNote(store.note); };
$('#esOnly').onchange = (e) => $('#lines').classList.toggle('es', e.target.checked);
setNote(!!store.note);

/* ============ 조작 ============ */
$('#prev').onclick = () => go(cur - 1, true);
$('#next').onclick = () => go(cur + 1, true);
$('#ncGo').onclick = () => { hideNext(); go(cur + 1, true); };
$('#ncStop').onclick = hideNext;
$('#auto').checked = store.auto;
$('#auto').onchange = (e) => { store.auto = e.target.checked; save(); };
[0.8, 1, 1.2, 1.5, 2].forEach((s) => {
  const b = document.createElement('button'); b.textContent = s + 'x'; b.className = s === store.speed ? 'on' : '';
  b.onclick = () => { store.speed = s; save(); document.querySelectorAll('#speeds button').forEach((o) => o.classList.toggle('on', o === b)); try { if (player) player.playbackRate = s; } catch (e) {} toast(`배속 ${s}x`); };
  $('#speeds').appendChild(b);
});
$('#total').textContent = (() => { const m = Math.round(ALL.reduce((a, x) => a + x.d, 0) / 60); return Math.floor(m / 60) + '시간 ' + (m % 60) + '분'; })();
window.addEventListener('beforeunload', save);
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

/* ============ 시작 ============ */
const okN = (v) => Number.isInteger(v) && v >= FIRST && v <= LAST;
const hashN = () => parseInt(location.hash.slice(1), 10);
window.addEventListener('hashchange', () => { const h = hashN(); if (okN(h) && h !== cur) go(h, false); });
(() => {
  const h = hashN(), last = store.last;
  if (okN(last) && last > FIRST && !okN(h)) {
    const r = $('#resume'); r.hidden = false; r.textContent = `▶ ${lab(last)} 이어보기`;
    r.onclick = () => go(last, true);
  }
  go(okN(h) ? h : (okN(last) ? last : FIRST), false);
})();
