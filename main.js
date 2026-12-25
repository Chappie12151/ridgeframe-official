/* The first page plays like a scene: scroll once, the words turn into light and flow into Alice, she speaks, and the choices open around her */
const Scene = (() => {
  const $ = (id) => document.getElementById(id), root = document.documentElement, hero = $('top'), choices = $('choices'), t = Words.t;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), phone = () => matchMedia('(max-width: 800px), (max-aspect-ratio: 1/1)').matches;
  // phase: front (the words are up) or talk. act: what is going on within talk, at: seconds since it began
  const s = { phase: 'front', since: 0, act: null, at: 0, did: {}, open: false, free: 0, flash: 0, light: 0 };
  const FRONT = { p: 0, x: 0.1, y: 0 }, MIDDLE = { p: 0, x: 0, y: 0 };
  const lines = () => LINES[Words.lang];

  /* ---- the page stands still while the scene plays ---- */
  const lock = (on) => root.classList.toggle('held', on);
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  if (['', '#', '#top'].includes(location.hash)) { if (location.hash) history.replaceState(null, '', location.pathname + location.search); scrollTo(0, 0); lock(true); }
  document.querySelector('.brand').addEventListener('click', (e) => { e.preventDefault(); scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); });
  addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });
  let met = false, toured = false; try { met = localStorage.getItem('rf-met') === '1'; toured = sessionStorage.getItem('rf-toured') === '1'; } catch { /* storage can be switched off */ }
  let greeting = 'hello';

  /* ---- her voice: three bands of the sound drive the three lamps on her face. If the browser holds the sound back, the words and lamps carry on and a tap brings the voice ---- */
  const say = $('say'), line = say.querySelector('.line span'), tap = say.querySelector('.tap');
  let ctx = null, ana, data, source = null, shown = -1; const clips = new Map(), roof = [0.2, 0.2, 0.2], v = { words: null, said: null, sec: -1, heard: false };
  const wake = () => {
    if (!ctx) try {
      ctx = new (window.AudioContext || window.webkitAudioContext)(); ana = ctx.createAnalyser(); ana.fftSize = 1024; ana.smoothingTimeConstant = 0.35; data = new Float32Array(ana.frequencyBinCount);
      const late = ctx.createDelay(1); late.delayTime.value = 0.05; ana.connect(late); late.connect(ctx.destination);      // the light starts a moment before the sound, as a lamp needs time to rise
    } catch { ctx = null; return; }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  };
  const load = (k) => { const u = `voice/${Words.lang}-${k}.mp3?v=3`; if (!clips.has(u)) clips.set(u, fetch(u).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((b) => ctx.decodeAudioData(b)).catch(() => { clips.delete(u); return null; })); return clips.get(u); };
  const allowed = () => navigator.userActivation?.hasBeenActive ?? ctx?.state === 'running';
  const silence = () => { if (source) { source.onended = null; try { source.stop(); } catch { /* already over */ } source = null; } };
  const speak = async (k) => {
    silence(); const words = v.words = lines()[k]; v.said = k; v.sec = 0; shown = -1; roof.fill(1e-4);
    wake(); if (!ctx) return; const asked = performance.now(), b = await load(k); if (!b || v.words !== words) return;
    await Promise.race([ctx.resume(), new Promise((r) => setTimeout(r, 400))]).catch(() => {}); if (ctx.state !== 'running' || v.words !== words) return;
    const from = (performance.now() - asked) / 1000; if (from >= b.duration) return;
    silence(); const mine = source = ctx.createBufferSource(); mine.buffer = b; mine.connect(ana); if (from > 0.3) v.sec = 0; mine.start(0, 0);      // a late recording starts from its first word, and the subtitles with it
    mine.onended = () => { if (source === mine) source = null; }; v.heard = true; tap.hidden = true;
  };
  const hush = () => { silence(); v.words = null; v.sec = -1; tap.hidden = true; line.className = ''; };
  const voiceStep = (dt) => {
    if (v.sec < 0 || !v.words) { Alice.speaking = false; Alice.bands.fill(0); return; }
    v.sec += dt; let i = -1; v.words.lines.forEach((l, k) => { if (v.sec >= l[0]) i = k; });
    if (i !== shown) { shown = i; const w = v.words; line.className = ''; if (i >= 0) setTimeout(() => { if (shown !== i || v.words !== w) return; line.textContent = w.lines[i][1]; line.className = 'on'; }, 140); }
    Alice.speaking = v.sec < v.words.long; if (!Alice.speaking) { Alice.bands.fill(0); return; }
    if (source) {
      ana.getFloatFrequencyData(data); const hz = ctx.sampleRate / ana.fftSize;
      [[110, 520], [520, 1700], [1700, 5200]].forEach(([a, b], k) => { let q = 0, n = 0; for (let j = Math.ceil(a / hz); j < b / hz; j++) { q += 10 ** (data[j] / 10); n++; } const x = Math.sqrt(q / n); roof[k] = Math.max(roof[k] * 0.996, x, 1e-4); Alice.bands[k] = Math.min(1, (x / roof[k]) ** 0.75); });
    } else for (let k = 0; k < 3; k++) Alice.bands[k] = 0.3 + 0.3 * Math.max(0, Math.sin(v.sec * (9 + k * 2.3) + k) * Math.sin(v.sec * 3.1 + k * 1.7));
  };
  for (const kind of ['pointerup', 'touchend', 'keydown']) addEventListener(kind, (e) => {
    if (!allowed()) return; wake();
    if (s.phase !== 'talk' || s.act || v.heard || tap.hidden || e.target.closest?.('button, a, .song')) return;
    speak(greeting);                                               // say it again, this time aloud
  }, { passive: true });

  /* ---- between the front page and the talk ---- */
  const open = () => { if (s.open) return; s.open = true; met = true; try { localStorage.setItem('rf-met', '1'); } catch { /* same */ } s.free = performance.now() + 500; choices.classList.add('open'); lock(false); };
  const go = () => {
    if (s.phase !== 'front') return; greeting = met ? 'again' : 'hello'; s.phase = 'talk'; s.since = 0; s.did = {}; s.act = null; s.open = false; v.heard = false; hush(); lock(true);
    wake(); if (ctx) { load(greeting); load('next'); } Song.rest(); Dust.start(1); hero.classList.remove('back'); hero.classList.add('lit');
  };
  const back = () => {
    if (s.phase !== 'talk' || s.act || !s.open) return;
    s.phase = 'front'; s.since = 0; hush(); s.open = false; lock(true); choices.classList.remove('open'); reset(); Dust.start(-1); hero.classList.remove('lit'); hero.classList.add('back'); Alice.look(null); Alice.go(FRONT); Song.wake();
  };
  const top = () => scrollY < 3, down = () => { if (!top()) return false; if (s.phase === 'front') { go(); return true; } return !s.open || !!s.act || performance.now() < s.free; };
  const covered = (e) => e.target.closest?.('.about, .cinema');
  let lastWheel = 0;
  addEventListener('wheel', (e) => {
    if (e.ctrlKey || covered(e) || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return; const fresh = e.timeStamp - lastWheel > 260; lastWheel = e.timeStamp;
    if (e.deltaY > 0) { if (down()) e.preventDefault(); } else if (e.deltaY < 0 && fresh && scrollY <= 0) back();
  }, { passive: false });
  let y0 = null, used = false;
  addEventListener('touchstart', (e) => { y0 = e.touches.length === 1 && !covered(e) && !e.target.closest?.('input') ? e.touches[0].clientY : null; used = false; }, { passive: true });
  addEventListener('touchmove', (e) => {
    if (y0 === null) return; const d = e.touches[0].clientY - y0;
    if (d < 0 && top() && !(s.open && !s.act && !used)) { if (e.cancelable) e.preventDefault(); if (d < -14 && !used) { used = true; down(); } } else if (d > 40 && scrollY <= 0 && !used) { used = true; back(); }
  }, { passive: false });
  addEventListener('keydown', (e) => {
    if (covered(e)) return; if (e.key === 'Escape' && s.act) { leave(); return; } if (e.target.closest?.('button, a, input, iframe')) return;
    if (['ArrowDown', 'PageDown', ' ', 'Enter'].includes(e.key)) { if (down()) e.preventDefault(); } else if (['ArrowUp', 'PageUp', 'Escape'].includes(e.key) && scrollY <= 0) back();
  });

  /* ---- the eight choices ---- */
  const act = (name) => { s.act = name; s.at = 0; s.did = {}; if (name) hero.dataset.act = name; else delete hero.dataset.act; if (name) lock(true); };
  const once = (key, time, what) => { if (s.at >= time && !s.did[key]) { s.did[key] = true; what(); } };
  const reset = () => { for (const n of choices.querySelectorAll('.soon')) { n.classList.remove('soon'); const m = n.querySelector('small'); Words.put(m, m.dataset.own); } };
  for (const n of choices.querySelectorAll('small')) n.dataset.own = n.dataset.t;
  let picked = null;
  choices.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || s.act || !s.open) return; reset(); wake(); const what = b.dataset.act;
    if (what === 'soon') { b.classList.add('soon'); Words.put(b.querySelector('small'), 'soon'); speak('soon'); return; }
    picked = b; if (scrollY) scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
    if (what === 'ai') s.quick = toured; if (what === 'magic') s.taken = 0; act(what);
  });
  const face = () => { const h = hero.getBoundingClientRect(), f = Alice.face ?? [h.width / 2, h.height * 0.42]; return [h.left + f[0], h.top + f[1]]; };
  // the pressed window flies into the light on her face; whatever comes next grows out of the same light
  const drink = (n, long = 760) => {
    const r = n.getBoundingClientRect(), [x, y] = face(), dx = x - r.left - r.width / 2, dy = y - r.top - r.height / 2;
    n.animate([{ transform: 'none', filter: 'none', opacity: 1 }, { filter: 'brightness(1.5)', opacity: 1, offset: 0.35 }, { transform: `translate(${dx}px, ${dy}px) scale(.05)`, filter: 'brightness(3) blur(6px)', opacity: 0 }], { duration: calm ? 1 : long, easing: 'cubic-bezier(.55,0,.6,1)', fill: 'forwards' }); setTimeout(() => { s.flash = 1; }, calm ? 0 : long * 0.82);
  };
  const born = (n, delay = 0, long = 760) => {
    if (calm) return; const r = n.getBoundingClientRect(), [x, y] = face(), end = getComputedStyle(n).transform, m = end === 'none' ? '' : end;
    n.animate([{ transform: `translate(${x - r.left - r.width / 2}px, ${y - r.top - r.height / 2}px) ${m} scale(.05)`, filter: 'brightness(4)', opacity: 0 }, { opacity: 1, offset: 0.25 }, { transform: m || 'none', filter: 'none', opacity: 1 }], { duration: long, delay, easing: 'cubic-bezier(.15,.8,.25,1)', fill: 'backwards' });
  };
  const pick = () => { choices.classList.add('picked'); picked.classList.add('chosen'); drink(picked); };
  const home = () => {
    for (const n of ['form', 'answer', 'again', 'gift', 'reel']) $(n).classList.remove('open'); reel.classList.remove('ready'); loops(false); if (sheet.classList.contains('open')) { sheet.classList.remove('open'); if (!s.gone) drink(sheet, 600); }
    hush(); Alice.look(null); Alice.go(MIDDLE); act('back');
  };
  const leave = () => { if (s.act === 'back' || sending || (s.act === 'read' && !s.did.end)) return; home(); };

  /* ---- sending a project: the same mailbox as before. ?demo plays it all without sending ---- */
  const SEND_TO = 'https://script.google.com/macros/s/AKfycbzTeEspLqj4o-16qxSoselhToGZXUDkPU4Z3v60hXjA31ot3xDn2TKg3-tBnq7wjw1zSw/exec', DEMO = new URLSearchParams(location.search).has('demo'), MAX = 10 * 1048576;
  const form = $('form'), who = $('name'), mail = $('mail'), file = $('file'), pickedName = $('picked'), note = $('note'), send = $('go'), sheet = $('sheet'); let sending = false;
  const tell = (k, bad = false) => { Words.put(note, k); note.classList.toggle('bad', bad); }, greet = () => tell(DEMO ? 'demo' : 'kinds');
  const accept = (f) => {
    const bad = !f ? null : !/\.(pdf|docx?|xlsx?|pptx?|txt|zip|jpe?g|png)$/i.test(f.name) || !f.size ? 'eKind' : f.size > MAX ? 'eBig' : '';
    if (bad !== '') { file.value = ''; Words.put(pickedName, 'pick'); form.classList.remove('has'); if (bad) tell(bad, true); return false; }
    delete pickedName.dataset.t; pickedName.textContent = f.name; form.classList.add('has'); greet(); return true;
  };
  file.addEventListener('change', () => accept(file.files[0])); form.addEventListener('dragover', (e) => e.preventDefault());
  form.addEventListener('drop', (e) => { e.preventDefault(); if (e.dataTransfer.files.length) { file.files = e.dataTransfer.files; accept(file.files[0]); } });
  const titled = (n, f) => { const dot = f.lastIndexOf('.'); return `${n.trim().replace(/[\s/\\:*?"<>|]+/g, ' ')} - ${f.slice(0, dot).slice(0, 70)}${f.slice(dot)}`; };
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); if (sending || s.act !== 'ask') return; const f = file.files[0];
    if (!f) { tell('eFile', true); file.focus(); return; } if (!accept(f)) return;
    if (!who.value.trim()) { tell('eName', true); who.focus(); return; } if (!/^\S+@\S+\.\S+$/.test(mail.value.trim())) { tell('eMail', true); mail.focus(); return; }
    sending = send.disabled = true; tell('sending');
    try {
      if (!DEMO) {
        const body = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = no; r.readAsDataURL(f); }), stop = new AbortController(), timer = setTimeout(() => stop.abort(), 120000);
        try { const r = await fetch(SEND_TO, { method: 'POST', body: JSON.stringify({ email: mail.value.trim(), name: titled(who.value, f.name), data: body }), signal: stop.signal }); if (!(await r.json()).ok) throw new Error('refused'); } finally { clearTimeout(timer); }
      }
      if (s.act !== 'ask') return; document.activeElement?.blur(); s.sent = f.name; act('read');
    } catch { tell('eSend', true); } finally { sending = send.disabled = false; }
  });
  const clear = () => { form.reset(); accept(null); for (const n of [form, sheet, ...choices.querySelectorAll('button')]) for (const a of n.getAnimations()) if (!(a instanceof CSSAnimation) && !(a instanceof CSSTransition)) a.cancel(); };
  const showSheet = (text) => { delete $('sheetName').dataset.t; $('sheetName').textContent = text; s.gone = false; sheet.classList.add('open'); born(sheet, 0, 900); };
  $('formBack').addEventListener('click', leave); $('again').addEventListener('click', leave); $('giftBack').addEventListener('click', leave); $('ansBack').addEventListener('click', leave);
  $('giftTake').addEventListener('click', (e) => { if (s.act !== 'magic' || s.taken) { e.preventDefault(); return; } s.taken = s.at; s.gone = true; $('gift').classList.remove('open'); if (!calm) sheet.animate([{ translate: '0 0', opacity: 1 }, { translate: '0 60vh', opacity: 0 }], { duration: 800, easing: 'cubic-bezier(.6,0,.8,.4)', fill: 'forwards' }); else sheet.classList.remove('open'); });
  const toForm = () => { picked = choices.querySelector('[data-act="ask"]'); act('ask'); };
  $('ansSend').addEventListener('click', () => { if (!VIEW[s.act]) return; $('answer').classList.remove('open'); Alice.look(null); hush(); act('ask'); s.did.pick = true; choices.classList.add('picked'); });
  $('contactSend').addEventListener('click', () => {
    scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); wake(); if (s.act && s.act !== 'ask') return;
    if (s.phase === 'front') { Song.rest(); hero.classList.remove('back'); hero.classList.add('lit'); s.phase = 'talk'; s.since = 9; s.did = {}; Alice.go(MIDDLE); } open(); reset(); if (!s.act) toForm();
  });

  /* ---- AI content ---- */
  const reel = $('reel'), cards = [...reel.querySelectorAll('.films li')], tools = [...reel.querySelectorAll('.tools li')], price = reel.querySelector('.price'), aims = reel.querySelector('.aims');
  const cinema = $('cinema'), screen = $('screen'), video = $('cineVideo'), about = $('about'), leaf = $('leaf'); let showing = null, told = null, fly = null, reaching = false;
  const loops = (on) => { for (const c of cards) { const q = c.querySelector('video'); if (on && !calm) { q.src ||= q.dataset.src; q.play().catch(() => {}); } else q.pause(); } };
  const clean = () => { for (const n of [...cards, ...tools, price, aims]) n.classList.remove('on'); for (const f of reel.querySelectorAll('.dim, .lit')) f.classList.remove('dim', 'lit'); for (const n of aims.querySelectorAll('[data-aim]')) n.setAttribute('aria-pressed', 'false'); };
  const pop = (n) => { if (n.classList.contains('on')) return; n.classList.add('on'); born(n, 0, 720); s.flash = Math.max(s.flash, 0.55); };
  const finish = () => { reel.classList.add('ready'); price.classList.add('on'); aims.classList.add('on'); };
  aims.addEventListener('click', (e) => {
    const b = e.target.closest('[data-aim]'); if (!b) return; const on = b.getAttribute('aria-pressed') !== 'true'; for (const o of aims.querySelectorAll('[data-aim]')) o.setAttribute('aria-pressed', String(on && o === b));
    for (const c of cards) { const f = c.firstElementChild; f.classList.toggle('dim', on && f.dataset.for !== b.dataset.aim); f.classList.toggle('lit', on && f.dataset.for === b.dataset.aim); }
  });
  $('reelBack').addEventListener('click', () => { if (s.act === 'ai' && !showing && !told) leave(); });
  // a window pressed: she turns to it, her lamps answer, and it opens
  const reach = (li, side, then) => { if (reaching || showing || told || s.act !== 'ai') return; hush(); Alice.look(side); if (calm) { then(); return; } reaching = true; setTimeout(() => { s.flash = 1; li.firstElementChild.animate([{ filter: 'none' }, { filter: 'brightness(1.7)', offset: 0.4 }, { filter: 'none' }], { duration: 340 }); }, 260); setTimeout(() => { reaching = false; if (s.act === 'ai') then(); }, 430); };
  const grow = (li, to) => { const a = li.getBoundingClientRect(), b = to.getBoundingClientRect(); return `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width}, ${a.height / b.height})`; };
  const lift = (box, li, to) => { box.classList.add('open'); li.classList.add('away'); if (!calm) fly = to.animate([{ transform: grow(li, to), filter: 'brightness(1.7)', opacity: 0.6 }, { transform: 'none', filter: 'none', opacity: 1 }], { duration: 640, fill: 'backwards', easing: 'cubic-bezier(.3,.05,.15,1)' }); };
  const lower = (box, li, to, end) => {
    const last = () => { box.style.visibility = ''; li.classList.remove('away'); fly?.cancel(); fly = null; end(); if (s.act === 'ai') li.firstElementChild.focus({ preventScroll: true }); }; box.classList.remove('open'); if (calm) { last(); return; }
    box.style.visibility = 'visible'; fly = to.animate([{ transform: 'none', opacity: 1 }, { transform: grow(li, to), opacity: 0.4 }], { duration: 460, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' }); fly.finished.then(last, () => {});
  };
  const busy = () => fly && fly.playState === 'running';
  const tellOf = (li) => { told = li; const b = li.firstElementChild; $('aboutName').textContent = b.querySelector('b').textContent; $('aboutBy').textContent = b.querySelector('small').textContent; Words.put($('aboutText'), 'ai_' + b.dataset.tool); lift(about, li, leaf); $('aboutBack').focus({ preventScroll: true }); };
  const foldUp = () => { if (told && !busy()) lower(about, told, leaf, () => { told = null; Alice.look(null); }); };
  const openFilm = (li) => {
    showing = li; const b = li.firstElementChild; Song.rest(); loops(false); screen.style.setProperty('--ar', { humid: 1.7778, night: 1.7778, robot: 1.7667, dinner: 1.7722 }[b.dataset.film]);
    $('cineName').textContent = b.querySelector('b').textContent; $('cineFault').hidden = true; video.poster = b.querySelector('video').poster; lift(cinema, li, screen); $('cineShut').focus({ preventScroll: true }); video.play().catch(() => {});
  };
  const closeFilm = () => { if (!showing || busy()) return; video.pause(); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); lower(cinema, showing, screen, () => { showing = null; video.removeAttribute('src'); video.load(); Alice.look(null); if (s.act === 'ai') loops(true); }); };
  reel.querySelector('.tools').addEventListener('click', (e) => { const li = e.target.closest('li'); if (li?.classList.contains('on') && reel.classList.contains('ready')) reach(li, -1, () => tellOf(li)); });
  reel.querySelector('.films').addEventListener('click', (e) => {
    const li = e.target.closest('li'); if (!li || reaching || showing || told || !reel.classList.contains('ready')) return;
    video.src = `video/${li.firstElementChild.dataset.film}.mp4`; video.play().catch(() => {}); video.pause(); reach(li, 1, () => openFilm(li));      // started inside the click, as some browsers allow sound only from there
  });
  about.addEventListener('click', foldUp); cinema.addEventListener('click', (e) => { if (e.target !== video) closeFilm(); }); video.addEventListener('error', () => { if (video.getAttribute('src')) $('cineFault').hidden = false; });
  for (const [box, shut] of [[about, foldUp], [cinema, closeFilm]]) {
    for (const kind of ['wheel', 'touchmove']) box.addEventListener(kind, (e) => { if (e.target !== video) e.preventDefault(); }, { passive: false });
    box.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); shut(); } else if (e.key === 'Tab') { const all = box === cinema ? [video, $('cineShut')] : [$('aboutBack')]; e.preventDefault(); all[(all.indexOf(document.activeElement) + 1) % all.length].focus(); } });
  }

  /* ---- three services: the camera walks around her while she answers ---- */
  const VIEW = { dev: { p: 0.34, x: -0.17, y: 0, name: 'c2' }, team: { p: 0.70, x: -0.17, y: 0, name: 'c3' }, web: { p: 1, x: -0.17, y: 0, name: 'c6' } };

  const play = () => {
    const L = lines();
    if (s.act === 'ask') {
      once('pick', 0, pick); once('place', 0.35, () => Alice.go({ ...MIDDLE, y: -0.1 })); once('give', 0.95, () => { load('done'); speak('give'); });
      once('form', 1.05, () => { greet(); form.classList.add('open'); born(form); });
    } else if (s.act === 'read') {
      once('take', 0, () => { hush(); form.classList.remove('open'); showSheet(s.sent); }); once('eat', 1.15, () => { sheet.classList.remove('open'); s.gone = true; drink(sheet, 700); });
      once('talk', 1.3, () => speak('done')); once('end', 1.3 + L.done.long + 0.3, () => { $('again').classList.add('open'); $('again').focus({ preventScroll: true }); });
      const n = s.at - 1.9; if (n > 0 && n < 1.6) s.flash = Math.max(s.flash, 0.35 + 0.35 * Math.sin(n * 16));
    } else if (s.act === 'magic') {
      const spell = 0.75 + L.magic.lines[1][0]; once('pick', 0, pick); once('place', 0.4, () => Alice.go({ ...MIDDLE, y: -0.1 })); once('say', 0.75, () => speak('magic'));
      if (s.at > spell && s.at < spell + 1.5) s.flash = Math.max(s.flash, (s.at - spell) / 1.3); once('sheet', spell + 1.45, () => showSheet(t('sheet')));
      once('gift', 0.75 + L.magic.lines[2][0] + 1.3, () => { $('gift').classList.add('open'); $('giftTake').focus({ preventScroll: true }); });
      if (s.taken && s.at > Math.max(s.taken + 1.4, 0.75 + L.magic.long + 0.6)) home();
    } else if (s.act === 'ai') {
      const l = L.ai.lines, n = 0.6; once('pick', 0, pick);
      if (s.quick) { once('films', 0.8, () => { clean(); reel.classList.add('open'); loops(true); }); if (s.did.films) [cards, tools].forEach((list) => list.forEach((c, i) => { if (s.at > 0.85 + i * 0.09) pop(c); })); once('ready', 1.45, finish); return; }
      once('say', n, () => speak('ai')); once('films', n + l[1][0] - 0.1, () => { clean(); reel.classList.add('open'); loops(true); Alice.look(0.9); }); cards.forEach((c, i) => once('f' + i, n + l[1][0] + 0.25 + i * 0.42, () => pop(c)));
      once('left', n + l[2][0] - 0.1, () => Alice.look(-0.9)); tools.forEach((c, i) => once('t' + i, n + l[2][0] + 0.25 + i * 0.42, () => pop(c))); once('front', n + l[3][0] - 0.1, () => { reel.classList.add('ready'); if (!showing && !told) Alice.look(null); }); once('price', n + l[3][0] + 0.4, () => price.classList.add('on'));
      once('aims', n + l[4][0], () => { aims.classList.add('on'); toured = true; try { sessionStorage.setItem('rf-toured', '1'); } catch { /* same */ } });
    } else if (VIEW[s.act]) {
      const w = VIEW[s.act]; once('pick', 0, pick); once('walk', 0.55, () => Alice.go(phone() ? { ...w, x: 0 } : w)); once('say', 1.1, () => { load('give'); speak(s.act); });
      once('panel', 1.35, () => { Words.put($('ansName'), w.name); $('ansText').textContent = L[s.act].lines[0][1]; $('answer').classList.add('open'); born($('answer')); });
    } else if (s.act === 'back') {
      once('next', 0.75, () => speak('next')); once('open', 1.05, () => { clear(); choices.classList.remove('picked', 'open'); picked?.classList.remove('chosen'); void choices.offsetWidth; choices.classList.add('open'); act(null); lock(false); s.free = performance.now() + 400; picked?.focus({ preventScroll: true }); });
    }
  };

  /* another language: the page is already rewritten; she says her latest words again in it */
  addEventListener('lang', () => {
    clips.clear(); if (s.phase !== 'talk') return; if (VIEW[s.act]) $('ansText').textContent = lines()[s.act].lines[0][1]; if (s.act === 'magic' && sheet.classList.contains('open')) $('sheetName').textContent = t('sheet');
    if (!v.words) return; if (s.act && v.sec > v.words.long) { v.words = lines()[v.said]; v.sec = v.words.long + 1; shown = -1; return; } speak(v.said);
  });

  if (!Alice.ok) Alice.go = Alice.look = () => {}; Alice.go(FRONT);
  let last = 0;
  const step = (now) => {
    requestAnimationFrame(step); const real = (now - last) / 1000; last = now; const dt = Math.min(real || 0, 0.25); s.since += dt;
    const f = Alice.face; if (f) Dust.aim(f[0], f[1]); const arriving = Dust.step(Math.min(dt, 0.05)); s.flash = Math.max(0, s.flash - dt * 1.7); Alice.charge = Math.max(arriving, s.flash) * 1.25;
    if (s.phase === 'talk') {
      if (!s.act && !s.open) { const m = lines()[greeting], from = calm ? 0.2 : 1.9; if (s.since > (calm ? 0 : 0.75) && !s.did.mid) { s.did.mid = true; Alice.go(MIDDLE); }
        if (s.since > from && !s.did.hi) { s.did.hi = true; speak(greeting); setTimeout(() => { if (s.phase === 'talk' && !s.act && !v.heard) tap.hidden = false; }, 900); } if (s.did.hi && v.sec > m.lines[m.lines.length - 1][0] + 0.9) open(); }
      if (s.act) { s.at += dt; play(); }
    }
    voiceStep(dt);
  };
  requestAnimationFrame(step); s.v = v; return s;
})();
