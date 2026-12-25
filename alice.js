/* Alice on the page. She is drawn from pictures rendered in Blender: 81 turns of the head and 121 steps of a camera walk.
   Each step has two pictures, her in studio light and the light of her three lamps alone, so the lamps can follow her voice live. */
const Alice = (() => {
  const canvas = document.getElementById('stage'), still = document.getElementById('still'), root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (t) => t * t * (3 - 2 * t);
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
  const out = { level: 0, speaking: false, bands: [0, 0, 0], ok: !!gl, awake: false };
  if (!gl) { canvas.hidden = true; still.hidden = false; return out; }

  /* ---- pictures: one file per set, the most needed pictures first ---- */
  const small = Math.min(innerWidth, innerHeight) * Math.min(devicePixelRatio, 2) < 900 && innerWidth < 900, size = small ? 's' : 'l', KEEP = small ? 26 : 22;
  class Reel {
    constructor(name, n) { this.n = n; this.blobs = new Array(n); this.maps = new Map(); this.busy = new Set(); this.load(`alice/${name}-${size}.bin`); }
    async load(url, tries = 3) {
      try {
        const r = await fetch(url); if (!r.ok) throw new Error(r.status);
        const rd = r.body.getReader(); let buf = new Uint8Array(1 << 20), have = 0, at = 0, head = null, k = 0;
        for (;;) {
          const { done, value } = await rd.read(); if (done) break;
          if (have + value.length > buf.length) { const b = new Uint8Array(Math.max(buf.length * 2, have + value.length)); b.set(buf.subarray(0, have)); buf = b; }
          buf.set(value, have); have += value.length;
          if (!head && have > 4) { const len = new DataView(buf.buffer).getUint32(0, true); if (have >= 4 + len) { head = JSON.parse(new TextDecoder().decode(buf.subarray(4, 4 + len))); at = 4 + len; this.w = head.w; this.h = head.h; } }
          while (head && k < head.order.length && have >= at + head.sizes[2 * k] + head.sizes[2 * k + 1]) {
            const a = head.sizes[2 * k], b = head.sizes[2 * k + 1], cut = (from, len) => new Blob([buf.slice(from, from + len)], { type: 'image/webp' });
            this.blobs[head.order[k++]] = [cut(at, a), cut(at + a, b)]; at += a + b;
          }
        }
        if (!head || k < head.order.length) throw new Error('short');
      } catch (e) { if (tries > 0) setTimeout(() => this.load(url, tries - 1), 1500); else if (!this.blobs.some(Boolean)) out.fail?.(); }
    }
    near(i) { if (this.blobs[i]) return i; for (let d = 1; d < this.n; d++) { if (this.blobs[i - d]) return i - d; if (this.blobs[i + d]) return i + d; } return -1; }
    want(i) {                                                  // unpack a picture ahead of time, off the main thread
      i = this.near(i); if (i < 0 || this.maps.has(i) || this.busy.has(i) || this.busy.size > 5) return;
      this.busy.add(i); const o = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
      Promise.all(this.blobs[i].map((b) => createImageBitmap(b, o))).then((m) => {
        this.maps.set(i, m); if (this.maps.size > KEEP) { let far = -1, d = -1; for (const j of this.maps.keys()) if (Math.abs(j - this.now) > d) { d = Math.abs(j - this.now); far = j; } this.maps.get(far).forEach((x) => x.close()); this.maps.delete(far); }
      }).catch(() => {}).finally(() => this.busy.delete(i));
    }
    pair(x, dir) {                                             // the two pictures around x that are ready, and how far between them
      this.now = x; const a = Math.floor(x), b = Math.min(this.n - 1, a + 1); this.want(a); this.want(b);
      for (let d = 1; d <= KEEP * 0.4; d++) { this.want(clamp(a + (dir >= 0 ? d + 1 : -d), 0, this.n - 1)); if (d < 5) this.want(clamp(a + (dir >= 0 ? -d : d + 1), 0, this.n - 1)); }
      let lo = -1, hi = 1e9; for (const j of this.maps.keys()) { if (j <= x && j > lo) lo = j; if (j > x && j < hi) hi = j; }
      if (lo < 0 && hi > 1e8) return null; if (lo < 0) return [hi, hi, 0]; if (hi > 1e8 || x === lo) return [lo, lo, 0];
      return hi - lo > 2 ? (x - lo < hi - x ? [lo, lo, 0] : [hi, hi, 0]) : [lo, hi, (x - lo) / (hi - lo)];
    }
  }
  const turn = new Reel('turn', 81), walk = new Reel('walk', 121);

  /* ---- drawing ---- */
  const VS = '#version 300 es\nin vec2 p;out vec2 q;void main(){q=p*.5+.5;gl_Position=vec4(p,0,1);}';
  const FS = `#version 300 es
precision highp float;in vec2 q;out vec4 o;uniform sampler2D A0,A1,L0,L1;uniform float mixv,studio,power,t;uniform vec3 lev;uniform vec4 box;uniform vec2 res;
const vec3 C1=vec3(.361,.070,.745),C2=vec3(1.,.078,.112),C3=vec3(1.,.407,.027);
vec3 lin(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}
vec3 srgb(vec3 c){c=max(c,0.);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){
  vec2 px=vec2(q.x,1.-q.y)*res,uv=(px-box.xy)/box.zw;vec3 col=vec3(0.);
  vec2 g=(uv-vec2(.5,.36))*vec2(1.,1.25);float d=length(g);float hot=dot(lev,vec3(.34));
  vec3 tone=(vec3(.24,.10,.75)*(.6+lev.x)+C2*lev.y*.35+C3*lev.z*.25);
  col+=tone*(.013*studio+.026*hot)*exp(-d*d*3.2);
  if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.){
    vec4 a=texture(A0,uv),b=texture(A1,uv);a.rgb=lin(a.rgb)*a.a;b.rgb=lin(b.rgb)*b.a;vec4 s=mix(a,b,mixv);
    vec3 l=mix(lin(texture(L0,uv).rgb),lin(texture(L1,uv).rgb),mixv);
    float m=smoothstep(1.,.80,uv.y)*smoothstep(0.,.03,uv.x)*smoothstep(1.,.97,uv.x);
    vec3 e=C1*l.r*lev.x+C2*l.g*lev.y+C3*l.b*lev.z;float w=max(max(e.r,e.g),e.b);e+=max(0.,w-.55)*.28;
    col=col*(1.-s.a*m)+(s.rgb*studio*1.12+e)*m;
  }
  col*=power;o=vec4(srgb(col)+(hash(px+t)-.5)/200.,1.);
}`;
  const prog = gl.createProgram();
  for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); gl.attachShader(prog, x); }
  gl.linkProgram(prog); gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(prog, 'p'), 2, gl.FLOAT, false, 0, 0);
  const U = Object.fromEntries(['A0', 'A1', 'L0', 'L1', 'mixv', 'studio', 'power', 't', 'lev', 'box', 'res'].map((n) => [n, gl.getUniformLocation(prog, n)]));
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  const slots = [0, 1].map(() => ({ key: '', tex: [0, 1].map(() => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); return t; }) }));
  const fit = (reel, name, i, other) => {                      // put a picture on the card unless it is there already
    const key = name + i, had = slots.find((s) => s.key === key); if (had) return had;
    const s = slots.find((x) => x !== other && x.key !== fit.hold) ?? slots.find((x) => x !== other), m = reel.maps.get(i);
    m.forEach((bmp, k) => { gl.bindTexture(gl.TEXTURE_2D, s.tex[k]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bmp); }); s.key = key; return s;
  };

  /* ---- where the visitor is: each section says how far the walk has come and where she stands ---- */
  const spots = [...document.querySelectorAll('[data-p]')].map((el) => ({ el, p: +el.dataset.p, x: +el.dataset.x, dim: +(el.dataset.dim ?? 1), span: "span" in el.dataset })); let keys = [], narrow = false;
  const measure = () => {
    const r = Math.min(devicePixelRatio || 1, 2, Math.sqrt(4.2e6 / (innerWidth * innerHeight))), h = canvas.clientHeight, w = canvas.clientWidth; canvas.width = Math.round(w * r); canvas.height = Math.round(h * r); gl.viewport(0, 0, canvas.width, canvas.height);
    narrow = matchMedia('(max-width: 800px), (max-aspect-ratio: 1/1)').matches; const max = document.documentElement.scrollHeight - innerHeight;
    keys = spots.flatMap((s) => { const b = s.el.getBoundingClientRect(), top = b.top + scrollY; if (s.span) return [{ ...s, y: top - innerHeight * 0.45 }, { ...s, y: top + b.height - innerHeight * 0.75 }]; if (s.p === 0) return [{ ...s, y: 0 }]; if (s.p === 1) return [{ ...s, y: Math.min(max, top - innerHeight * 0.12) }];
      const mid = top + b.height / 2 - innerHeight / 2; return [{ ...s, y: mid - innerHeight * 0.24 }, { ...s, y: mid + innerHeight * 0.12 }]; /* she is in place before the words arrive, and waits while they are read */ });
  };
  const at = (y) => { let a = keys[0], b = a; for (const k of keys) { if (k.y <= y) a = b = k; else { b = k; break; } } const f = a === b ? 0 : ease(clamp((y - a.y) / (b.y - a.y))); const m = (n) => a[n] + (b[n] - a[n]) * f; return { p: m('p'), x: m('x'), dim: m('dim') }; };
  new ResizeObserver(measure).observe(document.body); addEventListener('resize', measure);

  let aim = null; const seen = { p: 0, x: 0.2, dim: 1, yaw: 20, up: 0 }, lev = [0, 0, 0], woke = { from: 0 }; let last = 0, dir = 1;
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') aim = e.clientX / innerWidth; }, { passive: true }); document.addEventListener('pointerleave', () => { aim = null; });
  addEventListener('touchstart', (e) => { aim = e.touches[0].clientX / innerWidth; clearTimeout(woke.t); woke.t = setTimeout(() => { aim = null; }, 2600); }, { passive: true });
  const bump = (t, a, w) => { const x = (t - a) / w; return x < 0 ? 0 : x < 0.18 ? ease(x / 0.18) : Math.exp(-(x - 0.18) * 2.4); };

  const frame = (now) => {
    requestAnimationFrame(frame); if (document.hidden) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; const T = now / 1000, k = (r) => 1 - Math.exp(-dt * r), still_ = calm.matches, y = scrollY, goal = at(y);
    const quick = still_ ? 1 : k(7), was = seen.p; const inTurn = seen.p < 0.0035 && goal.p < 0.0035;
    // the head comes back to the middle before the walk begins
    let yaw = 20; if (goal.p < 0.0035 && !still_) yaw = 20 + (aim === null ? Math.sin(T * 0.55) * 5 + Math.sin(T * 0.23) * 3 : clamp(((aim - 0.5 - (narrow ? 0 : seen.x)) * (narrow ? 1.2 : 1.05)), -0.62, 0.62) * 30) + (out.speaking ? Math.sin(T * 2.1) * 2.2 + (lev[0] - 0.4) * 1.5 : 0);
    seen.yaw += (clamp(yaw, 0, 40) - seen.yaw) * (still_ ? 1 : k(goal.p < 0.0035 ? 3.6 : 16)); const centred = Math.abs(seen.yaw - 20) < 0.5;
    if (goal.p < 0.0035 || seen.p > 0.0035 || centred) seen.p += (goal.p - seen.p) * quick; if (Math.abs(goal.p - seen.p) < 0.0004) seen.p = goal.p;
    seen.x += (goal.x - seen.x) * quick; seen.dim += (goal.dim - seen.dim) * quick; if (Math.abs(seen.p - was) > 1e-5) dir = Math.sign(seen.p - was);
    let x = inTurn ? seen.yaw * 2 : seen.p * 120; const fast = Math.abs(x - (seen.at ?? x)) / dt; seen.at = x; seen.rest = (seen.rest ?? 0) + (clamp(1 - fast / (inTurn ? 0.4 : 9)) - (seen.rest ?? 0)) * k(9); x += (Math.round(x) - x) * seen.rest;   // at rest one sharp picture is shown, in motion two are blended
    const reel = inTurn ? turn : walk, name = inTurn ? 't' : 'w'; if (inTurn) { walk.want(0); walk.want(1); walk.want(2); }
    let got = reel.pair(x, inTurn ? Math.sign(yaw - seen.yaw) : dir), used = reel, nm = name; if (!got) { used = inTurn ? walk : turn; nm = inTurn ? 'w' : 't'; got = used.maps.size ? used.pair(inTurn ? 0 : 40, 1) : null; }
    if (!got) return; if (!woke.from) { woke.from = T; if (still_) woke.from = T - 9; }
    const a = fit(used, nm, got[0]); fit.hold = nm + got[0]; const b = got[1] === got[0] ? a : fit(used, nm, got[1], a); fit.hold = '';
    // waking: one lamp after another in the dark, then the studio light comes up
    const w = T - woke.from, light = ease(clamp((w - 1.55) / 1.7)); if (w > 1.9 && !out.awake) { out.awake = true; root.classList.remove('waking'); }
    const rest = 0.40 + 0.05 * Math.sin(T * 1.3) * (still_ ? 0 : 1);
    for (let i = 0; i < 3; i++) { const calmv = rest * ease(clamp((w - 1.2) / 1.2)), g = out.speaking ? 0.08 + out.bands[i] * 1.75 : Math.max(calmv, w < 2.6 ? 1.15 * bump(w, 0.25 + i * 0.42, 1.0) : 0); lev[i] += (g - lev[i]) * (still_ && !out.speaking ? 1 : k(g > lev[i] ? 38 : 13)); }
    const W = canvas.width, H = canvas.height, r = W / canvas.clientWidth, bob = still_ ? 0 : Math.sin(T * 0.9) * H * 0.0025; let bh, bx, by;
    if (narrow) { bh = Math.min(W * 1.12 / 0.8, H * 0.74); bx = W / 2 - bh * 0.4; by = 54 * r + bob; } else { bh = H * 1.02; bx = W * (0.5 + seen.x) - bh * 0.4; by = H * 0.02 + bob; }
    gl.uniform1i(U.A0, 0); gl.uniform1i(U.L0, 1); gl.uniform1i(U.A1, 2); gl.uniform1i(U.L1, 3); [a.tex[0], a.tex[1], b.tex[0], b.tex[1]].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); }); gl.activeTexture(gl.TEXTURE0);
    gl.uniform1f(U.mixv, got[2]); gl.uniform1f(U.studio, light); gl.uniform1f(U.power, seen.dim); gl.uniform1f(U.t, still_ ? 0 : T % 7); gl.uniform3fv(U.lev, lev); gl.uniform4f(U.box, bx, by, bh * 0.8, bh); gl.uniform2f(U.res, W, H); gl.drawArrays(gl.TRIANGLES, 0, 3); out.lev = lev; out.shown = nm + got[0]; out.drawn = (out.drawn ?? 0) + 1;
  };
  root.classList.add('waking'); setTimeout(() => root.classList.remove('waking'), 6000); measure(); requestAnimationFrame(frame);
  out.fail = () => { canvas.hidden = true; still.hidden = false; root.classList.remove('waking'); };
  canvas.addEventListener('webglcontextlost', out.fail); return out;
})();
