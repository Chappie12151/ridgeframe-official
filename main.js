const $ = (id) => document.getElementById(id);

/* ---- her voice: three bands of the sound drive the three lamps of the logo ---- */
const Voice = (() => {
  let ctx, ana, late, src, data, timer; const kept = new Map(), said = $('said'), asks = [...document.querySelectorAll('[data-say]')], roof = [0.2, 0.2, 0.2];
  const listen = () => {
    if (!Alice.speaking) return; requestAnimationFrame(listen); ana.getFloatFrequencyData(data); const hz = ctx.sampleRate / ana.fftSize;
    [[110, 520], [520, 1700], [1700, 5200]].forEach(([a, b], i) => { let s = 0, n = 0; for (let k = Math.ceil(a / hz); k < b / hz; k++) { s += 10 ** (data[k] / 10); n++; } const v = Math.sqrt(s / n); roof[i] = Math.max(roof[i] * 0.996, v, 1e-4); Alice.bands[i] = Math.min(1, (v / roof[i]) ** 0.75); });
  };
  const hush = () => { if (src) { src.onended = null; try { src.stop(); } catch {} src = null; } Alice.speaking = false; Alice.bands.fill(0); said.classList.remove('live'); asks.forEach((b) => b.setAttribute('aria-pressed', 'false')); clearTimeout(timer); };
  const fetchLine = (k) => { const u = `voice/${Words.lang}-${k}.mp3?v=2`; if (!kept.has(u)) kept.set(u, fetch(u).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((b) => ctx.decodeAudioData(b)).catch((e) => { kept.delete(u); throw e; })); return kept.get(u); };
  const say = async (k, where = said) => {
    hush(); const turn = (say.turn = (say.turn ?? 0) + 1);
    if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); ana = ctx.createAnalyser(); ana.fftSize = 1024; ana.smoothingTimeConstant = 0.35; data = new Float32Array(ana.frequencyBinCount); late = ctx.createDelay(1); late.delayTime.value = 0.05; ana.connect(late); late.connect(ctx.destination); }   // the light starts a moment before the sound, as a lamp needs time to rise
    ctx.resume?.(); Words.put(where, k); asks.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.say === k)));
    try {
      const buf = await fetchLine(k); if (turn !== say.turn) return; src = ctx.createBufferSource(); src.buffer = buf; src.connect(ana); roof.fill(1e-4); src.start(); Alice.speaking = true; where.classList.add('live'); listen();
      src.onended = () => { hush(); };
    } catch { if (turn === say.turn) { hush(); if (where === said) Words.put(said, 'mute'); } }
  };
  asks.forEach((b) => { b.setAttribute('aria-pressed', 'false'); b.addEventListener('click', () => { if (b.getAttribute('aria-pressed') === 'true') { say.turn++; hush(); } else say(b.dataset.say); }); });
  addEventListener('lang', () => { say.turn = (say.turn ?? 0) + 1; hush(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { say.turn = (say.turn ?? 0) + 1; hush(); } });
  return { say, hush: () => { say.turn = (say.turn ?? 0) + 1; hush(); } };
})();

/* ---- the logo in the corner is drawn as the page is read ---- */
{ const parts = ['.p1', '.p2', '.p3'].map((c) => document.querySelector('.brand ' + c)), spans = [[0, 0.62], [0.62, 0.8], [0.8, 1]];
  const draw = () => { const max = document.documentElement.scrollHeight - innerHeight, k = max > 0 ? 0.0 + scrollY / max : 1, all = scrollY < 8 ? 1 : k; parts.forEach((p, i) => p.style.setProperty('--k', Math.min(1, Math.max(0, (all - spans[i][0]) / (spans[i][1] - spans[i][0]))))); };
  parts.forEach((p) => { p.style.transition = 'stroke-dashoffset .35s ease-out'; }); addEventListener('scroll', draw, { passive: true }); draw(); }

/* ---- films ---- */
{ const box = $('cinema'), film = $('film'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const eye = new IntersectionObserver((list) => { for (const { target: v, isIntersecting: on } of list) { if (on && !calm.matches) { v.src ||= v.dataset.src; v.play().catch(() => {}); } else v.pause(); } }, { threshold: 0.35 });
  for (const b of document.querySelectorAll('[data-film]')) {
    eye.observe(b.querySelector('video'));
    b.addEventListener('click', () => { Voice.hush(); film.src = `video/${b.dataset.film}.mp4`; film.poster = `video/${b.dataset.film}.jpg`; $('filmName').textContent = b.querySelector('b').textContent; box.showModal(); film.play().catch(() => {}); });
  }
  $('shut').addEventListener('click', () => box.close()); box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
  box.addEventListener('close', () => { film.pause(); film.removeAttribute('src'); film.load(); }); }

/* ---- sending a project: the same mailbox as before. ?demo tries the form without sending ---- */
{ const SEND_TO = 'https://script.google.com/macros/s/AKfycbzTeEspLqj4o-16qxSoselhToGZXUDkPU4Z3v60hXjA31ot3xDn2TKg3-tBnq7wjw1zSw/exec', MAX = 10 * 1048576, DEMO = new URLSearchParams(location.search).has('demo');
  const form = $('form'), name = $('name'), mail = $('mail'), file = $('file'), picked = $('picked'), note = $('note'), go = $('go'); let busy = false;
  const tell = (k, kind = '') => { Words.put(note, k); note.className = kind; }, wrong = (el, k) => { (el === file ? picked : el).setAttribute('aria-invalid', 'true'); tell(k, 'bad'); el.focus(); return false; };
  const fine = () => [name, mail, picked].forEach((e) => e.removeAttribute('aria-invalid'));
  const checkFile = () => {
    const f = file.files[0]; let bad = '';
    if (f && (!/\.(pdf|docx?|xlsx?|pptx?|txt|zip|jpe?g|png)$/i.test(f.name) || !f.size)) bad = 'eKind'; else if (f && f.size > MAX) bad = 'eBig';
    if (!f || bad) { file.value = ''; Words.put(picked, 'pick'); file.parentElement.classList.remove('has'); if (bad) wrong(file, bad); return false; }
    delete picked.dataset.t; picked.textContent = f.name; file.parentElement.classList.add('has'); return true;
  };
  file.addEventListener('change', () => { fine(); if (checkFile()) tell('kinds'); }); for (const e of [name, mail]) e.addEventListener('input', () => e.removeAttribute('aria-invalid'));
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); if (busy) return; fine();
    if (!name.value.trim()) return wrong(name, 'eName'); if (!/^\S+@\S+\.\S+$/.test(mail.value.trim())) return wrong(mail, 'eMail'); if (!file.files[0]) return wrong(file, 'eFile'); if (!checkFile()) return;
    busy = go.disabled = true; tell('sending'); const f = file.files[0], dot = f.name.lastIndexOf('.');
    try {
      if (!DEMO) {
        const data = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = no; r.readAsDataURL(f); });
        const title = `${name.value.trim().replace(/[\s\/\\:*?"<>|]+/g, ' ')} - ${f.name.slice(0, dot).slice(0, 70)}${f.name.slice(dot)}`, stop = new AbortController(), timer = setTimeout(() => stop.abort(), 120000);
        try { const r = await fetch(SEND_TO, { method: 'POST', body: JSON.stringify({ email: mail.value.trim(), name: title, data }), signal: stop.signal }); if (!(await r.json()).ok) throw new Error('refused'); } finally { clearTimeout(timer); }
      }
      form.reset(); checkFile(); Voice.say('thanks', note); note.className = 'good live';
    } catch { tell('eSend', 'bad'); } finally { busy = go.disabled = false; }
  }); }
