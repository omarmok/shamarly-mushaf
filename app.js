'use strict';

/* ========= الإعدادات ========= */
const TOTAL_PAGES = 522;
// مسح ٣٠٠ dpi لطبعة الشمرلي على Internet Archive (الصفحة رقم p هي الورقة p-1)، بعرض ١١٥٧ بكسل
const PAGE_URL = (p) => `https://archive.org/download/Shemerlypdf/page/n${p - 1}_s2.jpg`;

const CDN = 'https://cdn.mp3quran.net/audio/';
const RADIO = 'https://backup.qurango.net/radio/';
// كل شيخ وتلاواته المتاحة. أول واحدة هي اللي بتشتغل لو ضغطت على اسم الشيخ.
const RECITERS = [
  { id: 'minshawi', name: 'محمد صديق المنشاوي', short: 'م', radio: RADIO + 'mohammed_siddiq_alminshawi', versions: [
    { label: 'مرتّل', server: CDN + 'muhammad-minshawi/r1/' },
    { label: 'مجوّد', server: CDN + 'muhammad-minshawi/r2/' },
    { label: 'المصحف المعلّم', server: CDN + 'muhammad-minshawi/r3/' },
    // تسجيل نادر أذاعته إذاعة القرآن الكريم سنة ٢٠٢٦ لأول مرة، ناقص منه ٤ سور
    { label: 'تسجيل ١٩٦٧ · جديد', server: CDN + 'muhammad-minshawi/r4/', missing: [16, 23, 24, 35] },
  ] },
  { id: 'banna', name: 'محمود علي البنا', short: 'ب', radio: RADIO + 'mahmoud_ali__albanna', versions: [
    { label: 'مرتّل', server: CDN + 'mahmoud-banna/r1/' },
    { label: 'مجوّد', server: CDN + 'mahmoud-banna/r2/' },
  ] },
  { id: 'abdulbasit', name: 'عبد الباسط عبد الصمد', short: 'ع', radio: RADIO + 'abdulbasit_abdulsamad', versions: [
    { label: 'مرتّل', server: CDN + 'abdulbasit-abdulsamad/r3/' },
    { label: 'مجوّد', server: CDN + 'abdulbasit-abdulsamad/r1/' },
    { label: 'ورش عن نافع', server: CDN + 'abdulbasit-abdulsamad/r2/' },
  ] },
  { id: 'husary', name: 'محمود خليل الحصري', short: 'ح', radio: RADIO + 'mahmoud_khalil_alhussary', versions: [
    { label: 'مرتّل', server: CDN + 'mahmoud-husary/r1/' },
    { label: 'مجوّد', server: CDN + 'mahmoud-husary/r2/' },
    { label: 'ورش عن نافع', server: CDN + 'mahmoud-husary/r3/' },
    { label: 'قالون عن نافع', server: CDN + 'mahmoud-husary/r5/' },
    { label: 'الدوري عن أبي عمرو', server: CDN + 'mahmoud-husary/r4/' },
  ] },
  { id: 'mustafa', name: 'مصطفى إسماعيل', short: 'ص', radio: RADIO + 'mustafa_ismail', versions: [
    { label: 'مرتّل', server: CDN + 'mustafa-ismail/r1/' },
    { label: 'مجوّد', server: CDN + 'mustafa-ismail/r2/' },
  ] },
  { id: 'sufi', name: 'عبد الرشيد صوفي', short: 'ر', radio: RADIO + 'abdulrasheed_soufi_khalaf', versions: [
    { label: 'حفص عن عاصم', server: CDN + 'abdulrasheed-sufi/r3/' },
    { label: 'السوسي عن أبي عمرو', server: CDN + 'abdulrasheed-sufi/r2/' },
    { label: 'خلف عن حمزة', server: CDN + 'abdulrasheed-sufi/r1/' },
  ] },
];
const versionLabel = (r, v) => (['مرتّل', 'مجوّد', 'المصحف المعلّم', 'تسجيل ١٩٦٧ · جديد'].includes(r.versions[v].label))
  ? `${r.versions[v].label} · حفص عن عاصم` : r.versions[v].label;
const hasSurah = (r, v, i) => !(r.versions[v].missing || []).includes(i + 1);
const CAIRO_RADIO = { name: 'إذاعة القرآن الكريم من القاهرة', url: 'https://stream.radiojar.com/8s5u5tpdtwzuv' };

/* ========= أدوات ========= */
const $ = (s) => document.querySelector(s);
const ar = (n) => Number(n).toLocaleString('ar-EG', { useGrouping: false });
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
};
const surahOfPage = (p) => { let s = 0; for (let i = 0; i < SURAHS.length; i++) { if (SURAHS[i][1] <= p) s = i; else break; } return s; };
const surahName = (i) => SURAHS[i][0];
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 1800);
}
const icon = (id) => `<svg aria-hidden="true"><use href="#${id}"/></svg>`;

/* ========= الحالة ========= */
const state = {
  page: Math.min(Math.max(store.get('lastPage', 0) || 0, 0), TOTAL_PAGES),
  bookmarks: store.get('bookmarks', []),
  reciter: store.get('reciter', 'minshawi'),
  khatmas: store.get('khatmas', 0),
  khatmaDone: store.get('khatmaDone', false),
  spread: false,
  slides: [],
};

/* ========= الوضع الفاتح والغامق ========= */
function isDark() {
  const t = document.documentElement.dataset.theme;
  return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
}
function paintThemeIcons() {
  document.querySelectorAll('.theme-btn use').forEach((u) => u.setAttribute('href', isDark() ? '#i-sun' : '#i-moon'));
  const meta = document.querySelectorAll('meta[name="theme-color"]');
  meta.forEach((m) => m.setAttribute('content', isDark() ? '#0f1211' : '#f7f6f2'));
}
document.querySelectorAll('.theme-btn').forEach((b) => b.addEventListener('click', () => {
  const next = isDark() ? 'light' : 'dark';
  document.documentElement.dataset.theme = next; store.set('theme', next); paintThemeIcons();
}));
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', paintThemeIcons);
paintThemeIcons();

/* ========= التنقّل بين الرئيسية والقارئ ========= */
function showHome() {
  state.peek = false;
  $('#reader').hidden = true; $('#home').hidden = false; document.body.classList.add('home-on');
  renderContinue();
  if (location.hash) history.replaceState(null, '', location.pathname);
}
function showReader(page, peek = false) {
  state.peek = peek;
  $('#home').hidden = true; $('#reader').hidden = false; document.body.classList.remove('home-on');
  if (!state.slides.length) buildSlides();
  goTo(page || state.page || 2, false);
  $('#track').focus({ preventScroll: true });
}
function renderContinue() {
  const b = $('#continueBtn');
  b.textContent = state.page ? `أكمل من صفحة ${ar(state.page)} · ${surahName(surahOfPage(state.page))}` : 'ابدأ القراءة';
  renderKhatma();
}

/* ========= الختمة ========= */
function renderKhatma() {
  const p = state.page;
  const pct = state.khatmaDone ? 100 : (p >= 2 ? Math.round(((p - 1) / (TOTAL_PAGES - 1)) * 100) : 0);
  $('#kCount').textContent = ar(state.khatmas);
  $('#kBar').style.width = `${pct}%`;
  $('#kBar').parentElement.setAttribute('aria-valuenow', pct);
  $('#kInfo').textContent = state.khatmaDone ? 'خلّصت الختمة، ابدأ ختمة جديدة'
    : p >= 2 ? `صفحة ${ar(p)} من ${ar(TOTAL_PAGES)} · ${ar(pct)}٪` : 'لسه ما بدأتش';
}
$('#kReset').addEventListener('click', () => {
  if (!state.khatmaDone && state.page > 2 && !confirm('تبدأ ختمة جديدة من الفاتحة؟ مكانك الحالي هيتمسح.')) return;
  state.page = 2; state.khatmaDone = false;
  store.set('lastPage', 2); store.set('khatmaDone', false);
  current = -1; renderContinue();
  toast('بدأت ختمة جديدة من الفاتحة');
});
$('#continueBtn').addEventListener('click', () => showReader(state.page || 2));
$('#homeBtn').addEventListener('click', showHome);
$('#homeIndexBtn').addEventListener('click', () => openSheet('#indexSheet'));
$('#homeRadioBtn').addEventListener('click', () => playRadio(CAIRO_RADIO.name, CAIRO_RADIO.url, 'بث مباشر'));

/* ========= الصفحات ========= */
// صفحة واحدة على الموبايل، وصفحتين جنب بعض على الشاشات العريضة والآيفون Duo وهو مفتوح
const segMQ = matchMedia('(horizontal-viewport-segments: 2)');
function wantSpread() {
  const w = innerWidth, h = innerHeight;
  return segMQ.matches || (w >= 640 && w / h >= 0.95);
}
function buildSlides() {
  state.spread = wantSpread();
  const track = $('#track');
  track.textContent = '';
  const slides = [];
  if (state.spread) {
    slides.push([1]);
    for (let p = 2; p <= TOTAL_PAGES; p += 2) slides.push(p + 1 <= TOTAL_PAGES ? [p, p + 1] : [p]);
  } else {
    for (let p = 1; p <= TOTAL_PAGES; p++) slides.push([p]);
  }
  const frag = document.createDocumentFragment();
  slides.forEach((pages, i) => {
    const s = document.createElement('div');
    s.className = 'slide' + (pages.length > 1 ? ' spread' : '');
    s.dataset.i = i;
    pages.forEach((p) => {
      const d = document.createElement('div');
      d.className = 'page';
      d.innerHTML = `<img alt="صفحة ${ar(p)}" data-p="${p}" decoding="async">`;
      s.appendChild(d);
    });
    frag.appendChild(s);
  });
  track.appendChild(frag);
  state.slides = slides;
  observeSlides();
}
function slideOfPage(p) { return state.spread ? (p <= 1 ? 0 : Math.floor(p / 2)) : p - 1; }

function loadAround(i) {
  const els = $('#track').children;
  for (let k = i - 2; k <= i + 3; k++) {
    const el = els[k]; if (!el) continue;
    el.querySelectorAll('img:not([src])').forEach((img) => {
      img.onload = () => img.classList.add('ok');
      img.onerror = () => { img.alt = 'تعذّر تحميل الصفحة، تأكد من الإنترنت'; };
      img.src = PAGE_URL(img.dataset.p);
    });
  }
}

let io;
let current = -1;
function observeSlides() {
  if (io) io.disconnect();
  io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting && e.intersectionRatio >= 0.6) setCurrent(Number(e.target.dataset.i)); });
  }, { root: $('#track'), threshold: [0.6] });
  [...$('#track').children].forEach((el) => io.observe(el));
}
function setCurrent(i) {
  if (i === current) return;
  const prev = current;
  current = i;
  const page = state.slides[i][0];
  // صفحة مفتوحة من الأذكار: نعرضها بس من غير ما نغيّر مكان الختمة
  if (!state.peek) { state.page = page; store.set('lastPage', page); }
  loadAround(i);
  const sName = surahName(surahOfPage(state.slides[i][state.slides[i].length - 1]));
  $('#whereSurah').textContent = sName;
  $('#wherePage').textContent = state.slides[i].length > 1
    ? `صفحة ${ar(state.slides[i][0])} – ${ar(state.slides[i][1])}` : `صفحة ${ar(page)}`;
  $('#prevPage').disabled = i === 0;
  $('#nextPage').disabled = i === state.slides.length - 1;
  paintBookmark();
  if (!$('#reader').hidden) history.replaceState(null, '', `#p${page}`);
  // وصلت آخر صفحة: الختمة خلصت وتتحسب مرة واحدة بس
  if (state.slides[i].includes(TOTAL_PAGES) && prev === i - 1 && !state.peek && !state.khatmaDone && !$('#reader').hidden) {
    state.khatmaDone = true; state.khatmas += 1;
    store.set('khatmaDone', true); store.set('khatmas', state.khatmas);
    toast(`مبارك، ختمت القرآن! عدد ختماتك ${ar(state.khatmas)}`);
  }
}
function goTo(page, smooth = true) {
  page = Math.min(Math.max(page, 1), TOTAL_PAGES);
  const i = slideOfPage(page);
  const el = $('#track').children[i];
  if (!el) return;
  loadAround(i);
  el.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', inline: 'start', block: 'nearest' });
  setCurrent(i);
}
function step(dir) { const i = current + dir; if (i >= 0 && i < state.slides.length) goTo(state.slides[i][0]); }

$('#prevPage').addEventListener('click', () => step(-1));
$('#nextPage').addEventListener('click', () => step(1));
// لمسة في نص الصفحة تخفي أو تظهر الأشرطة
$('#track').addEventListener('click', () => $('#reader').classList.toggle('chrome-off'));
// الكيبورد: السهم الشمال يقلب للصفحة اللي بعدها (المصحف بيتقرا من اليمين للشمال)
document.addEventListener('keydown', (e) => {
  if ($('#reader').hidden || document.querySelector('.sheet-wrap:not([hidden])')) return;
  if (e.key === 'ArrowLeft') { e.preventDefault(); step(1); }
  if (e.key === 'ArrowRight') { e.preventDefault(); step(-1); }
});
// لو الشاشة اتغيّرت (لفّيت الموبايل، أو فتحت أو قفلت الـ Duo) نعيد الترتيب ونفضل على نفس الصفحة
let rT;
function relayout() {
  if (wantSpread() === state.spread) return;
  const keep = state.page || 2;
  current = -1; buildSlides();
  if (!$('#reader').hidden) requestAnimationFrame(() => goTo(keep, false));
}
addEventListener('resize', () => { clearTimeout(rT); rT = setTimeout(relayout, 150); });
segMQ.addEventListener?.('change', relayout);

/* ========= العلامات ========= */
function paintBookmark() {
  const on = state.bookmarks.includes(state.page);
  const b = $('#bmToggle'); b.classList.toggle('on', on);
  b.querySelector('use').setAttribute('href', on ? '#i-bm-on' : '#i-bm');
  b.setAttribute('aria-pressed', on);
}
$('#bmToggle').addEventListener('click', () => {
  const p = state.page;
  if (state.bookmarks.includes(p)) { state.bookmarks = state.bookmarks.filter((x) => x !== p); toast('اتشالت العلامة'); }
  else { state.bookmarks = [...state.bookmarks, p].sort((a, b) => a - b); toast(`اتعلّمت صفحة ${ar(p)}`); }
  store.set('bookmarks', state.bookmarks); paintBookmark();
});
function renderBookmarks() {
  const ul = $('#bmList'); ul.textContent = '';
  $('#bmEmpty').hidden = state.bookmarks.length > 0;
  state.bookmarks.forEach((p) => {
    const li = document.createElement('li');
    li.innerHTML = `<div class="row" role="button" tabindex="0"><span class="n">${ar(p)}</span><span class="t"><b>${surahName(surahOfPage(p))}</b><small>صفحة ${ar(p)}</small></span><button class="del" type="button" aria-label="شيل العلامة">${icon('i-x')}</button></div>`;
    const row = li.firstElementChild;
    const open = () => { closeSheets(); showReader(p); };
    row.addEventListener('click', (e) => { if (e.target.closest('.del')) return; open(); });
    row.addEventListener('keydown', (e) => { if (e.key === 'Enter') open(); });
    li.querySelector('.del').addEventListener('click', () => {
      state.bookmarks = state.bookmarks.filter((x) => x !== p); store.set('bookmarks', state.bookmarks);
      renderBookmarks(); paintBookmark();
    });
    ul.appendChild(li);
  });
}
$('#bmListBtn').addEventListener('click', () => { renderBookmarks(); openSheet('#bmSheet'); });

/* ========= القوائم المنبثقة ========= */
function openSheet(sel) {
  closeSheets();
  if (sel === '#indexSheet') { $('#search').value = ''; renderIndex(); }
  $(sel).hidden = false;
}
function closeSheets() { document.querySelectorAll('.sheet-wrap').forEach((s) => (s.hidden = true)); }
document.querySelectorAll('[data-close]').forEach((el) => el.addEventListener('click', closeSheets));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheets(); });

/* ========= فهرس السور ========= */
function renderIndex(q = '') {
  const ul = $('#surahList'); ul.textContent = '';
  const norm = (s) => s.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[ً-ْ]/g, '');
  const qq = norm(q.trim());
  const cur = state.page >= 2 ? surahOfPage(state.page) : -1;
  const frag = document.createDocumentFragment();
  SURAHS.forEach(([name, page, ayat], i) => {
    if (qq && !norm(name).includes(qq) && String(i + 1) !== q.trim() && ar(i + 1) !== q.trim()) return;
    const li = document.createElement('li');
    li.innerHTML = `<button class="row${i === cur ? ' current' : ''}" type="button"><span class="n">${ar(i + 1)}</span><span class="t"><b>${name}</b><small>${ar(ayat)} آية · صفحة ${ar(page)}</small></span><span class="end">${icon('i-head')}</span></button>`;
    li.firstElementChild.addEventListener('click', () => pickReciter(i));
    frag.appendChild(li);
  });
  ul.appendChild(frag);
}
$('#search').addEventListener('input', (e) => renderIndex(e.target.value));
$('#indexBtn').addEventListener('click', () => openSheet('#indexSheet'));

/* ========= اختيار الشيخ وتشغيل السورة ========= */
let pendingSurah = 0;
function pickReciter(i) {
  pendingSurah = i;
  $('#reciterTitle').textContent = `سورة ${surahName(i)}`;
  const ul = $('#reciterList'); ul.textContent = '';
  const prefs = store.get('versions', {});
  RECITERS.forEach((r) => {
    const v = Math.min(prefs[r.id] || 0, r.versions.length - 1);
    const li = document.createElement('li');
    li.className = 'rec';
    li.innerHTML = `<button class="row${r.id === state.reciter ? ' current' : ''}" type="button"><span class="n">${r.short}</span><span class="t"><b>${r.name}</b><small>${versionLabel(r, v)}</small></span><span class="end">${icon('i-play')}</span></button>`
      + (r.versions.length > 1 ? `<div class="chips">${r.versions.map((x, k) => `<button type="button" class="chip${k === v ? ' on' : ''}" data-v="${k}"${hasSurah(r, k, i) ? '' : ' disabled title="السورة دي مش موجودة في التسجيل ده"'}>${x.label}</button>`).join('')}</div>` : '');
    const play = (k) => {
      state.reciter = r.id; store.set('reciter', r.id);
      prefs[r.id] = k; store.set('versions', prefs);
      closeSheets(); showReader(SURAHS[i][1]); playSurah(i, r, k);
    };
    li.querySelector('.row').addEventListener('click', () => play(hasSurah(r, v, i) ? v : 0));
    li.querySelectorAll('.chip').forEach((c) => c.addEventListener('click', () => play(Number(c.dataset.v))));
    ul.appendChild(li);
  });
  openSheet('#reciterSheet');
}
$('#readOnly').addEventListener('click', () => { closeSheets(); showReader(SURAHS[pendingSurah][1]); });

/* ========= المشغّل ========= */
const audio = $('#audio');
const now = { kind: null, surah: -1, reciter: null, version: 0 };
function startAudio(url, title, sub, live) {
  audio.src = url; audio.play().catch(() => toast('اضغط تشغيل عشان الصوت يبدأ'));
  $('#player').hidden = false; $('#player').classList.toggle('live', !!live);
  $('#pSurah').textContent = title;
  $('#pReciter').innerHTML = live ? `<i class="dot"></i>${sub}` : sub;
  $('#pBar').style.width = '0';
  if ('mediaSession' in navigator) {
    navigator.mediaSession.metadata = new MediaMetadata({ title, artist: sub.replace(/<[^>]+>/g, ''), album: 'مصحف الشمرلي', artwork: [{ src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }] });
  }
}
function playSurah(i, r, v = 0) {
  now.kind = 'surah'; now.surah = i; now.reciter = r; now.version = v;
  const sub = r.versions.length > 1 ? `${r.name} · ${r.versions[v].label}` : r.name;
  startAudio(`${r.versions[v].server}${String(i + 1).padStart(3, '0')}.mp3`, `سورة ${surahName(i)}`, sub, false);
}
function playRadio(title, url, sub) {
  now.kind = 'radio'; now.surah = -1; now.reciter = null;
  closeSheets(); startAudio(url, title, sub, true);
}
function paintPlay() { $('#playPause use').setAttribute('href', audio.paused ? '#i-play' : '#i-pause'); }
audio.addEventListener('play', paintPlay);
audio.addEventListener('pause', paintPlay);
audio.addEventListener('timeupdate', () => {
  if (audio.duration && isFinite(audio.duration)) $('#pBar').style.width = `${(audio.currentTime / audio.duration) * 100}%`;
});
audio.addEventListener('error', () => { if (audio.src) toast('الصوت مش متاح دلوقتي، جرّب تاني'); });
// لما السورة تخلص يكمّل اللي بعدها بنفس الشيخ
let autoNext = store.get('autoNext', true);
function paintAuto() {
  $('#autoNext').setAttribute('aria-pressed', autoNext);
  $('#autoNext').title = autoNext ? 'متواصل: بيكمّل السور اللي بعدها لحد ما توقفه' : 'بيقف بعد السورة دي';
}
$('#autoNext').addEventListener('click', () => {
  autoNext = !autoNext; store.set('autoNext', autoNext); paintAuto();
  toast(autoNext ? 'التلاوة متواصلة لحد ما توقفها' : 'التلاوة هتقف بعد السورة دي');
});
paintAuto();
audio.addEventListener('ended', () => {
  if (now.kind === 'surah' && autoNext && now.surah < 113) {
    let n = now.surah + 1;
    while (n < 114 && !hasSurah(now.reciter, now.version, n)) n++;
    if (n > 113) { paintPlay(); return; }
    playSurah(n, now.reciter, now.version);
    if (!$('#reader').hidden) goTo(SURAHS[n][1]);
  } else paintPlay();
});
$('#playPause').addEventListener('click', () => (audio.paused ? audio.play() : audio.pause()));
$('#playerClose').addEventListener('click', () => {
  audio.pause(); audio.removeAttribute('src'); audio.load(); $('#player').hidden = true; now.kind = null;
});
$('#playerInfo').addEventListener('click', () => { if (now.kind === 'surah') showReader(SURAHS[now.surah][1]); });

/* ========= الإذاعة ========= */
function renderRadio() {
  const ul = $('#radioList'); ul.textContent = '';
  const items = [{ name: CAIRO_RADIO.name, sub: 'بث مباشر من القاهرة', url: CAIRO_RADIO.url, n: '•' },
    ...RECITERS.map((r) => ({ name: `إذاعة الشيخ ${r.name}`, sub: 'تلاوات على مدار اليوم', url: r.radio, n: r.short }))];
  items.forEach((it, k) => {
    const li = document.createElement('li');
    li.innerHTML = `<button class="row${k === 0 ? ' current' : ''}" type="button"><span class="n">${k === 0 ? '<i class="dot"></i>' : it.n}</span><span class="t"><b>${it.name}</b><small>${it.sub}</small></span><span class="end">${icon('i-play')}</span></button>`;
    li.firstElementChild.addEventListener('click', () => playRadio(it.name, it.url, k === 0 ? 'بث مباشر' : 'إذاعة'));
    ul.appendChild(li);
  });
}
$('#radioBtn').addEventListener('click', () => { renderRadio(); openSheet('#radioSheet'); });

/* ========= الأذكار ========= */
// العدّاد بيعدّ لفوق: ١، ٢، ٣… لحد العدد المطلوب لكل ذكر، وكل يوم بيبدأ من جديد
const today = () => new Date().toLocaleDateString('en-CA');
let adhkarKind = new Date().getHours() < 15 ? 'sabah' : 'masa';
function adhkarState() {
  let s = store.get('adhkarCount', null);
  if (!s || s.day !== today()) s = { day: today(), sabah: {}, masa: {} };
  return s;
}
function saveCount(i, c) { const s = adhkarState(); s[adhkarKind][i] = c; store.set('adhkarCount', s); }
function paintDhikr(li, d, i, c) {
  const done = c >= d.n;
  const card = li.querySelector('.dhikr');
  card.classList.toggle('done', done);
  li.querySelector('.cnt').innerHTML = done ? `${icon('i-check')}<span>${ar(d.n)}</span>` : `${ar(c)}<small>/${ar(d.n)}</small>`;
  li.querySelector('.cnt').setAttribute('aria-label', `${c} من ${d.n}`);
  li.querySelector('.redo').hidden = c === 0;
  const bar = li.querySelector('.d-bar i'); if (bar) bar.style.width = `${(c / d.n) * 100}%`;
}
function paintAdhkarProgress() {
  const s = adhkarState(); const list = ADHKAR[adhkarKind];
  const done = list.filter((d, i) => (s[adhkarKind][i] || 0) >= d.n).length;
  $('#adhkarProgress').textContent = done === list.length ? 'خلّصت الأذكار، تقبّل الله' : `خلّصت ${ar(done)} من ${ar(list.length)}`;
}
function renderAdhkar() {
  const s = adhkarState();
  document.querySelectorAll('.seg button').forEach((b) => b.setAttribute('aria-selected', b.dataset.kind === adhkarKind));
  $('#adhkarTitle').textContent = adhkarKind === 'sabah' ? 'أذكار الصباح' : 'أذكار المساء';
  const ul = $('#adhkarList'); ul.textContent = '';
  ADHKAR[adhkarKind].forEach((d, i) => {
    const quran = !!d.page;
    const li = document.createElement('li');
    li.innerHTML = `<div class="dhikr" role="button" tabindex="0">
      <p class="${quran ? 'q' : ''}">${d.t}</p>
      ${d.n > 1 ? '<div class="d-bar"><i></i></div>' : ''}
      <div class="d-foot">
        <span>${quran ? `<a class="open" href="#p${d.page}">افتح في المصحف · صفحة ${ar(d.page)}</a>` : (d.note || (d.n > 1 ? `${ar(d.n)} مرات` : 'مرة واحدة'))}</span>
        <span class="d-actions"><button type="button" class="redo" aria-label="عدّ الذكر ده من الأول" hidden>↺</button><span class="cnt"></span></span>
      </div></div>`;
    const card = li.firstElementChild;
    const tap = (e) => {
      if (e.target.closest('.open')) { e.preventDefault(); closeSheets(); current = -1; showReader(d.page, true); return; }
      if (e.target.closest('.redo')) { saveCount(i, 0); paintDhikr(li, d, i, 0); paintAdhkarProgress(); return; }
      const c = adhkarState()[adhkarKind][i] || 0;
      if (c >= d.n) return;
      saveCount(i, c + 1); paintDhikr(li, d, i, c + 1); paintAdhkarProgress();
      if (navigator.vibrate) navigator.vibrate(c + 1 >= d.n ? [20, 40, 20] : 12);
    };
    card.addEventListener('click', tap);
    card.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target === card) { e.preventDefault(); tap(e); } });
    paintDhikr(li, d, i, s[adhkarKind][i] || 0);
    ul.appendChild(li);
  });
  paintAdhkarProgress();
}
function openAdhkar(kind) {
  if (kind) adhkarKind = kind;
  openSheet('#adhkarSheet'); renderAdhkar(); $('#adhkarList').scrollTop = 0;
}
document.querySelectorAll('.seg button').forEach((b) => b.addEventListener('click', () => { adhkarKind = b.dataset.kind; renderAdhkar(); $('#adhkarList').scrollTop = 0; }));
document.querySelectorAll('[data-adhkar]').forEach((b) => b.addEventListener('click', () => openAdhkar(b.dataset.adhkar)));
$('#adhkarBtn').addEventListener('click', () => openAdhkar());
$('#adhkarReset').addEventListener('click', () => {
  const s = adhkarState(); s[adhkarKind] = {}; store.set('adhkarCount', s); renderAdhkar(); $('#adhkarList').scrollTop = 0;
  toast('الأذكار رجعت من الأول');
});

/* ========= البداية ========= */
const m = location.hash.match(/^#p(\d+)$/);
if (m) showReader(Number(m[1])); else showHome();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
