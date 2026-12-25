/* The song, in the artist's own SoundCloud player. It fades out while Alice speaks and comes back with the front page */
const Song = (() => {
  const START = 2, $ = (id) => document.getElementById(id), toggle = $('toggle'), volume = $('volume'), card = $('songCard');
  let widget = null, on = false, muted = false, touched = false, trying = false, heard = false, rested = false, held = -1e9, quiet = 0, fading = 0, waiting = 0, length = Infinity;
  const show = () => { const live = on && !muted; toggle.classList.toggle('on', live); toggle.dataset.ta = `aria-label:${live ? 'pause' : 'play'}`; toggle.setAttribute('aria-label', Words.t(live ? 'pause' : 'play')); card.classList.toggle('asks', on && muted && trying); };
  const attempt = () => { widget?.setVolume(Number(volume.value)); widget?.play(); };
  const stop = () => { trying = false; clearTimeout(waiting); held = performance.now(); heard = false; widget?.pause(); };
  // no sound after a while (held back or slow): the page asks for a tap, and a late start still counts
  const sing = () => { trying = false; clearTimeout(waiting); held = -1e9; waiting = setTimeout(() => { if (!heard && on) { muted = true; invite(); } }, 6000); attempt(); };
  const mute = (m) => { if (m === muted) { if (!m) widget?.setVolume(Number(volume.value)); return; } muted = m; show(); if (m) stop(); else if (on) sing(); };
  const frame = $('songFrame'), api = document.createElement('script'), load = () => { frame.src = frame.dataset.src; }; api.src = 'https://w.soundcloud.com/player/api.js'; api.onerror = load;
  api.onload = () => {
    load(); const w = SC.Widget('songFrame'), E = SC.Widget.Events;
    w.bind(E.READY, () => { widget = w; w.getDuration((ms) => { length = ms; }); if (on && !muted) sing(); else if (trying) attempt(); });
    w.bind(E.PLAY, () => { if (performance.now() < quiet && !on) { w.pause(); return; } if (trying || performance.now() - held < 800) return; if (!on || muted) { touched = on = true; muted = false; show(); } });
    w.bind(E.PLAY_PROGRESS, (e) => { if (trying && on && e.currentPosition > 0) { trying = muted = false; show(); } if (on && !muted && e.currentPosition > 0) heard = true; });
    w.bind(E.PAUSE, (e) => { if (!heard || muted || !on || e.currentPosition > length - 1500) return; heard = on = false; touched = true; show(); });
    w.bind(E.FINISH, () => { w.seekTo(0); if (on && !muted) w.play(); });
  };
  document.head.append(api);
  const start = () => { if (on) return; on = true; show(); if (!muted) sing(); };
  toggle.addEventListener('click', () => { touched = true; quiet = 0; clearInterval(fading); if (on && !muted) { on = false; stop(); show(); } else if (on) mute(false); else { muted = false; start(); } });
  try { volume.value = localStorage.getItem('rf-volume') ?? 10; } catch { /* storage can be switched off */ }
  volume.addEventListener('input', () => { mute(volume.value === '0'); try { localStorage.setItem('rf-volume', volume.value); } catch { /* same */ } });
  const may = () => navigator.userActivation?.hasBeenActive ?? false, kinds = ['mousedown', 'click', 'keydown', 'touchend'];
  const onTap = (e) => {
    if (e.type === 'keydown' && ['Tab', 'Shift', 'Control', 'Alt', 'Meta', 'Escape'].includes(e.key)) return; if (navigator.userActivation && !navigator.userActivation.isActive) return; if (e.target.closest?.('.song')) return;
    kinds.forEach((k) => removeEventListener(k, onTap, true)); if (muted && on && trying) mute(false);
  };
  const invite = () => { trying = true; kinds.forEach((k) => addEventListener(k, onTap, { capture: true })); show(); };
  const auto = () => { if (touched || on || document.hidden) return; muted = !may() || volume.value === '0'; if (muted && volume.value !== '0') invite(); start(); if (trying) attempt(); };
  setTimeout(() => { auto(); document.addEventListener('visibilitychange', auto); }, START * 1000); show();
  return {
    rest() {
      if (on || !touched) rested = true; touched = true; clearInterval(fading); quiet = performance.now() + 5000; if (!on) return; const end = () => { clearInterval(fading); on = false; stop(); show(); }; if (!heard || muted) { end(); return; }
      let k = 1; fading = setInterval(() => { k -= 0.07; if (k > 0) widget?.setVolume(Number(volume.value) * k); else end(); }, 110);
    },
    wake() { clearInterval(fading); quiet = 0; if (on) { widget?.setVolume(Number(volume.value)); return; } if (rested) { rested = touched = false; auto(); } },
    get playing() { return on && (muted || heard); },
  };
})();
