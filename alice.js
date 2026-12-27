/* Alice on the page. She is drawn from pictures rendered in Blender: 25 turns of the head and 73 steps of a camera walk.
   Every picture comes with a map of how each point moves to the next one, so the page can draw any moment in between and she moves without steps.
   Each step has two pictures, her in studio light and the light of her three lamps alone, so the lamps can follow her voice live,
   and a small sheet with her mouth opening and her lids closing in four steps, so she can talk and blink from every side. */
const Alice = (() => {
  const canvas = document.getElementById('stage'), still = document.getElementById('still'), root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (t) => t * t * (3 - 2 * t);
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
  const out = { level: 0, speaking: false, bands: [0, 0, 0], ok: !!gl, awake: false };
  if (!gl) { canvas.hidden = true; still.hidden = false; return out; }

  /* ---- pictures: one file per set, the most needed pictures first ---- */
  const need = innerHeight * Math.min(devicePixelRatio || 1, 2) * (innerWidth < 800 ? 0.6 : 1), size = need > 1150 && innerWidth >= 800 && (navigator.deviceMemory ?? 8) >= 4 ? 'l' : 'm', SLOTS = size === 'l' ? 14 : 13;
  class Reel {
    constructor(name, n, first) { this.name = name; this.n = n; this.blobs = new Array(n); this.crop = []; this.face = []; this.busy = new Set(); this.maps = new Map(); const go = () => { if (first && !first.full) { setTimeout(go, 150); return; } this.load(`human/${name}-${size}.bin`); this.moves(`human/${name}-flow.bin`); }; go(); }
    async load(url, tries = 3) {
      try {
        const r = await fetch(url); if (!r.ok) throw new Error(r.status);
        const rd = r.body.getReader(); let parts = [], have = 0, at = 0, head = null, k = 0;
        const take = (len) => { const o = new Uint8Array(len); let f = 0; while (f < len) { const p = parts[0], m = Math.min(p.length, len - f); o.set(p.subarray(0, m), f); f += m; if (m === p.length) parts.shift(); else parts[0] = p.subarray(m); } have -= len; return o; };
        for (;;) {
          const { done, value } = await rd.read(); if (done) break; parts.push(value); have += value.length;
          if (!head) { if (!at && have >= 4) at = new DataView(take(4).buffer).getUint32(0, true); if (at && have >= at) head = JSON.parse(new TextDecoder().decode(take(at))); }
          while (head && k < head.order.length && have >= head.sizes[3 * k] + head.sizes[3 * k + 1] + head.sizes[3 * k + 2]) {
            const i = head.order[k], b = [0, 1, 2].map((q) => new Blob([take(head.sizes[3 * k + q])], { type: 'image/webp' })); this.crop[i] = [head.crop[2 * k], head.crop[2 * k + 1]]; this.face[i] = new Float32Array([...head.face[k], 0]); this.blobs[i] = b; k++;
          }
        }
        if (!head || k < head.order.length) throw new Error('short'); this.full = true;
      } catch (e) { if (tries > 0) setTimeout(() => this.load(url, tries - 1), 1500); else { this.full = true; if (this.name === 'turn' && !this.blobs.some(Boolean)) out.fail?.(); } }
    }
    async moves(url) {                                         // the maps of movement, one layer for each picture
      try {
        const r = await fetch(url); if (!r.ok) throw new Error(r.status);
        const b = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), W = 132, H = 165, C = W * H * 4; this.scale = new Float32Array(b, 0, this.n); const d = new Int8Array(b, this.n * 4); this.tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.tex);
        for (const [a, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, a, v); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8_SNORM, W, H, this.n);
        const q = new Int8Array(C); let o = 0;
        for (let i = 0; i < this.n; i++) { for (let c = 0; c < 4; c++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = (y * W + x) * 4 + c; q[k] = d[o++] + (x ? q[k - 4] : y ? q[k - W * 4] : 0); } gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.tex); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, W, H, 1, gl.RGBA, gl.BYTE, q); if (i % 12 === 11) await new Promise((k) => setTimeout(k)); }
        this.flow = true;
      } catch { this.flow = false; }
    }
  }
  const turn = new Reel('turn', 25), walk = new Reel('walk', 73, turn);   // the camera walk comes after the pictures she needs at once

  /* ---- drawing ---- */
  const VS = '#version 300 es\nin vec2 p;out vec2 q;void main(){q=p*.5+.5;gl_Position=vec4(p,0,1);}';
  const FS = `#version 300 es
precision highp float;precision highp sampler2DArray;in vec2 q;out vec4 o;uniform sampler2D A0,A1,L0,L1,P0,P1;uniform vec4 f0[3],f1[3];uniform vec2 say;uniform sampler2DArray F;uniform vec4 cA0,cA1,cL0,cL1;uniform vec4 mv;uniform float mixv,studio,power,t;uniform vec3 lev;uniform vec4 box;uniform vec2 res;
const vec3 C1=vec3(.361,.070,.745),C2=vec3(1.,.078,.112),C3=vec3(1.,.407,.027);
vec3 srgb(vec3 c){c=max(c,0.);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec4 pic(sampler2D s,vec4 c,vec2 u){vec2 k=(u-c.xy)/c.zw,e=step(vec2(0.),k)*step(k,vec2(1.));return texture(s,k,-.6)*e.x*e.y;}
// her mouth or her lids from the small sheet, laid over the picture with a soft edge
vec4 over(sampler2D s,vec4 b,vec4 place,float v,vec2 u,vec4 was){
  vec2 k=(u-b.xy)/b.zw;if(v<=0.||k.x<=0.||k.y<=0.||k.x>=1.||k.y>=1.)return was;
  vec2 e=smoothstep(vec2(0.),vec2(.09),k)*smoothstep(vec2(0.),vec2(.09),1.-k);k=clamp(k,.006,.994);float i=min(floor(v),3.);
  vec4 hi=textureLod(s,vec2((i+k.x)*place.x,place.y+k.y*place.z),0.),lo=i<1.?was:textureLod(s,vec2((i-1.+k.x)*place.x,place.y+k.y*place.z),0.);
  return mix(was,mix(lo,hi,v-i),e.x*e.y);
}
vec4 her(sampler2D s,vec4 c,sampler2D p,vec4 f[3],vec2 u){
  vec4 v=pic(s,c,u);v=over(p,f[0],vec4(f[2].x,0.,f[2].y,0.),say.x,u,v);return over(p,f[1],vec4(f[2].z,f[2].y,1.-f[2].y,0.),say.y,u,v);
}
void main(){
  vec2 px=vec2(q.x,1.-q.y)*res,uv=(px-box.xy)/box.zw;vec3 col=vec3(0.);
  vec2 g=(uv-vec2(.5,.36))*vec2(1.,1.25);float d=length(g);float hot=dot(lev,vec3(.34));
  vec3 tone=(vec3(.24,.10,.75)*(.6+lev.x)+C2*lev.y*.35+C3*lev.z*.25);
  col+=tone*(.013*studio+.026*hot)*exp(-d*d*3.2);
  // where this point of her was in the picture before, and where it will be in the one after
  vec2 a=uv,b=uv;if(mixv>0.)for(int i=0;i<4;i++){a=uv-mixv*mv.x*texture(F,vec3(a,mv.z)).zw;b=uv-(1.-mixv)*mv.y*texture(F,vec3(b,mv.w)).xy;}
  vec4 s=mix(her(A0,cA0,P0,f0,a),her(A1,cA1,P1,f1,b),mixv);vec3 l=mix(pic(L0,cL0,a).rgb,pic(L1,cL1,b).rgb,mixv);
  float m=smoothstep(1.,.80,uv.y)*smoothstep(0.,.03,uv.x)*smoothstep(1.,.97,uv.x)*step(0.,uv.y);
  vec3 e=C1*l.r*lev.x+C2*l.g*lev.y+C3*l.b*lev.z;float w=max(max(e.r,e.g),e.b);e+=max(0.,w-.55)*.28;
  col=col*(1.-s.a*m)+(s.rgb*studio*1.12+e)*m;
  col*=power;o=vec4(srgb(col)+(hash(px+t)-.5)/200.,1.);
}`;
  const prog = gl.createProgram();
  for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); gl.attachShader(prog, x); }
  gl.linkProgram(prog); gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(prog, 'p'), 2, gl.FLOAT, false, 0, 0);
  const U = Object.fromEntries(['A0', 'A1', 'L0', 'L1', 'F', 'cA0', 'cA1', 'cL0', 'cL1', 'mv', 'mixv', 'studio', 'power', 't', 'lev', 'box', 'res', 'P0', 'P1', 'f0', 'f1', 'say'].map((n) => [n, gl.getUniformLocation(prog, n)]));
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  /* pictures wait on the card before they are needed; at most one is sent there per frame, so a frame is never held up */
  const slots = Array.from({ length: SLOTS }, () => ({ reel: null, i: -1, used: 0, tex: [0, 1, 2].map((k) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, k ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); return t; }) }));
  const has = (reel, i) => slots.find((s) => s.reel === reel && s.i === i);
  let list = [], tick = 0;
  const plan = (reel, x, dir) => {                             // what is needed now, then what comes next, then a little behind
    const a = Math.floor(x), w = [], add = (r, i) => { if (i >= 0 && i < r.n && r.blobs[i] && !w.some((q) => q[0] === r && q[1] === i)) w.push([r, i]); }; add(reel, a); add(reel, a + 1); const near = (r, i) => { for (let d = 1; d < 5; d++) { if (r.blobs[i - d]) { add(r, i - d); break; } } for (let d = 1; d < 5; d++) if (r.blobs[i + d]) { add(r, i + d); break; } };
    if (!reel.blobs[a]) near(reel, a); if (a + 1 < reel.n && !reel.blobs[a + 1]) near(reel, a + 1);
    for (let d = 1; d <= 6; d++) { add(reel, dir >= 0 ? a + 1 + d : a - d); if (d < 3) add(reel, dir >= 0 ? a - d : a + 1 + d); if (d === 3) { if (reel === turn) { add(walk, 0); add(walk, 1); add(turn, 12); } else if (a < 6) add(turn, 12); } }
    list = w.slice(0, SLOTS); tick++; let ready = null;
    for (const [r, i] of list) { const s = has(r, i); if (s) { s.used = tick; continue; } if (r.maps.has(i)) { ready ??= [r, i]; continue; }
      if (r.busy.has(i) || turn.busy.size + walk.busy.size > 3) continue; r.busy.add(i); const o = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
      Promise.all(r.blobs[i].map((b) => createImageBitmap(b, o))).then((m) => r.maps.set(i, m)).catch(() => {}).finally(() => r.busy.delete(i)); }
    if (ready) { const [r, i] = ready, s = slots.reduce((p, q) => (q.used < p.used ? q : p)), m = r.maps.get(i); if (s.used < tick || !s.reel) { gl.activeTexture(gl.TEXTURE6);
      m.forEach((bmp, k) => { gl.bindTexture(gl.TEXTURE_2D, s.tex[k]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, bmp); if (!k) gl.generateMipmap(gl.TEXTURE_2D); bmp.close(); }); r.maps.delete(i); s.reel = r; s.i = i; s.used = tick; } }
    for (const r of [turn, walk]) if (r.maps.size > 5) for (const [i, m] of r.maps) if (!list.some((q) => q[0] === r && q[1] === i)) { m.forEach((b) => b.close()); r.maps.delete(i); }
  };
  const pair = (reel, x) => {                                  // the two pictures on the card around this moment; null while they are still on their way
    let lo = null, hi = null; for (const s of slots) if (s.reel === reel) { if (s.i <= x && (!lo || s.i > lo.i)) lo = s; if (s.i >= x && (!hi || s.i < hi.i)) hi = s; }
    if (lo && hi && hi.i - lo.i <= (reel.flow ? 4 : 1)) return [lo, hi, hi === lo ? 0 : (x - lo.i) / (hi.i - lo.i)]; return null;
  };

  /* ---- where she stands: the page asks for a place (p: how far along the camera walk, x and y: moved by this share of the page), and she goes there ---- */
  let narrow = false; const goal = { p: 0, x: 0.1, y: 0, dim: 1 }; out.go = (to) => Object.assign(goal, to); out.look = (x) => { out.eye = x; }; out.charge = 0;
  const measure = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight, r = Math.min(devicePixelRatio || 1, 2, Math.sqrt(4.2e6 / (w * h))); canvas.width = Math.round(w * r); canvas.height = Math.round(h * r); gl.viewport(0, 0, canvas.width, canvas.height);
    narrow = matchMedia('(max-width: 800px), (max-aspect-ratio: 1/1)').matches;
  };
  new ResizeObserver(measure).observe(canvas); addEventListener('resize', measure);

  let aim = null; const seen = { p: 0, x: 0.1, y: 0, dim: 1, yaw: 20, wait: 0, v: 0 }, lev = [0, 0, 0], woke = { from: 0 }, lips = { v: 0, at: 0, lid: 0, twice: false }; let last = 0, dir = 1, shown = null, dark = false;
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') aim = e.clientX / innerWidth; }, { passive: true }); document.addEventListener('pointerleave', () => { aim = null; });
  addEventListener('touchstart', (e) => { aim = e.touches[0].clientX / innerWidth; clearTimeout(woke.t); woke.t = setTimeout(() => { aim = null; }, 2600); }, { passive: true });
  const bump = (t, a, w) => { const x = (t - a) / w; return x < 0 ? 0 : x < 0.18 ? ease(x / 0.18) : Math.exp(-(x - 0.18) * 2.4); };

  const frame = (now) => {
    requestAnimationFrame(frame); if (document.hidden) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; const T = now / 1000, k = (r) => 1 - Math.exp(-dt * r), still_ = calm.matches, wasYaw = seen.yaw; if (scrollY > canvas.clientHeight) return;   // she is above the page now
    const quick = still_ ? 1 : k(3.4), was = seen.p; const inTurn = seen.p < 0.0035 && (goal.p < 0.0035 || Math.abs(seen.yaw - 20) > 0.15);
    // the head comes back to the middle before the walk begins
    let yaw = 20; if (goal.p < 0.0035 && seen.p < 0.0035 && !still_) yaw = 20 + (out.eye != null ? clamp(out.eye, -1, 1) * 17 : aim === null ? Math.sin(T * 0.55) * 5 + Math.sin(T * 0.23) * 3 : clamp(((aim - 0.5 - (narrow ? 0 : seen.x)) * (narrow ? 1.2 : 1.05)), -0.62, 0.62) * 30) + (out.speaking ? Math.sin(T * 2.1) * 2.2 + (lev[0] - 0.4) * 1.5 : 0);
    seen.yaw += (clamp(yaw, 0, 40) - seen.yaw) * (still_ ? 1 : k(goal.p < 0.0035 ? 3.6 : 16)); const centred = Math.abs(seen.yaw - 20) <= 0.15; if (!inTurn) seen.yaw = 20;
    if (goal.p < 0.0035 || seen.p > 0.0035 || centred) { const want = clamp((goal.p - seen.p) * 3.6, -0.5, 0.5); seen.v += (want - seen.v) * k(6); if (still_) seen.p = goal.p; else seen.p = clamp(seen.p + seen.v * dt); } else seen.v = 0; if (Math.abs(goal.p - seen.p) < 0.0004) { seen.p = goal.p; seen.v = 0; }
    seen.x += (goal.x - seen.x) * quick; seen.y += (goal.y - seen.y) * quick; seen.dim += (goal.dim - seen.dim) * quick; if (Math.abs(seen.p - was) > 1e-5) dir = Math.sign(seen.p - was);
    const reel = inTurn ? turn : walk, x = inTurn ? (seen.yaw / 40) * 24 : seen.p * 72; plan(reel, x, inTurn ? Math.sign(yaw - seen.yaw) : dir);
    let got = pair(reel, x); if (got) { shown = [reel, got]; seen.wait = 0; } else { seen.wait += dt; if (!inTurn) seen.p = was; else seen.yaw = wasYaw; if (seen.wait > 0.9) { const s = slots.filter((q) => q.reel === reel).sort((p, q) => Math.abs(p.i - x) - Math.abs(q.i - x))[0]; if (s) shown = [reel, [s, s, 0]]; if (!inTurn) seen.p = goal.p; } }   // she waits a moment for a late picture, she never jumps
    if (!shown || shown[1][0].reel !== shown[0] || shown[1][1].reel !== shown[0]) return; const [from, [a, b, f]] = shown; a.used = b.used = tick; if (!woke.from) { woke.from = T; if (still_) woke.from = T - 9; }
    // waking: one lamp after another in the dark, then the studio light comes up
    const w = T - woke.from, light = ease(clamp((w - 1.55) / 1.7)); if (w > 1.9 && !out.awake) { out.awake = true; root.classList.remove('waking'); }
    const rest = 0.40 + 0.05 * Math.sin(T * 1.3) * (still_ ? 0 : 1);
    for (let i = 0; i < 3; i++) { const calmv = rest * ease(clamp((w - 1.2) / 1.2)), g = out.speaking ? 0.08 + out.bands[i] * 1.75 : Math.max(calmv, w < 2.6 ? 1.15 * bump(w, 0.25 + i * 0.42, 1.0) : 0) + out.charge * (1 + 0.35 * Math.sin(T * 21 + i * 2.1)); lev[i] += (g - lev[i]) * (still_ && !out.speaking ? 1 : k(g > lev[i] ? 38 : 13)); }
    if (seen.dim < 0.004) { if (!dark) { gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); dark = true; } return; } dark = false;   // nothing to draw behind the films
    // she opens her mouth with the vowels, nearly shuts it for s and sh, and blinks every few seconds
    const [lo, mid, hi] = out.bands, open = out.speaking && !still_ ? clamp(0.38 * lo + 0.95 * mid - 0.30 * Math.max(0, hi - mid) - 0.10) ** 1.15 * 3.5 : 0; lips.v += (open - lips.v) * k(open > lips.v ? 34 : 27); if (lips.v < 0.01) lips.v = 0;
    if (!lips.at) lips.at = T + 2.4; let lid = 0; if (!still_ && T > lips.at) { const q = T - lips.at; lid = q < 0.085 ? ease(q / 0.085) : q < 0.12 ? 1 : 1 - ease(clamp((q - 0.12) / 0.16)); if (q > 0.29) { lips.twice = !lips.twice && Math.random() < 0.16; lips.at = T + (lips.twice ? 0.1 : 2.1 + Math.random() * 3.6); lid = 0; } } if (out.pose) [lips.v, lid] = out.pose;
    const W = canvas.width, H = canvas.height, r = W / canvas.clientWidth, bob = still_ ? 0 : Math.sin(T * 0.9) * H * 0.0025; let bh, bx, by;
    if (narrow) { bh = Math.min(W * 1.12 / 0.8, H * 0.62); bx = W * (0.5 + seen.x * 0.3) - bh * 0.4; by = 44 * r + bob; } else { bh = H * 1.02; bx = W * (0.5 + seen.x) - bh * 0.4; by = H * (0.02 + seen.y) + bob; }
    out.face = [(bx + bh * 0.381) / r, (by + bh * 0.606) / r];                  // the logo on her chest, in the page's own pixels
    [a.tex[0], a.tex[1], b.tex[0], b.tex[1]].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); }); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D_ARRAY, from.tex ?? null);
    [a, b].forEach((q, i) => { gl.activeTexture(i ? gl.TEXTURE8 : gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, q.tex[2]); gl.uniform4fv(i ? U.f1 : U.f0, from.face[q.i]); }); gl.uniform1i(U.P0, 5); gl.uniform1i(U.P1, 8); gl.uniform2f(U.say, lips.v, lid * 4); out.lips = lips.v;
    gl.uniform1i(U.A0, 0); gl.uniform1i(U.L0, 1); gl.uniform1i(U.A1, 2); gl.uniform1i(U.L1, 3); gl.uniform1i(U.F, 4); gl.uniform4fv(U.cA0, from.crop[a.i][0]); gl.uniform4fv(U.cL0, from.crop[a.i][1]); gl.uniform4fv(U.cA1, from.crop[b.i][0]); gl.uniform4fv(U.cL1, from.crop[b.i][1]);
    const gap = from.flow ? b.i - a.i : 0; gl.uniform4f(U.mv, gap * (from.scale?.[a.i] ?? 0), gap * (from.scale?.[b.i] ?? 0), a.i, b.i); gl.uniform1f(U.mixv, f);
gl.uniform1f(U.studio, light); gl.uniform1f(U.power, seen.dim); gl.uniform1f(U.t, still_ ? 0 : T % 7); gl.uniform3fv(U.lev, lev); gl.uniform4f(U.box, bx, by, bh * 0.8, bh); gl.uniform2f(U.res, W, H); gl.drawArrays(gl.TRIANGLES, 0, 3); out.lev = lev; out.shown = (from === turn ? 't' : 'w') + (a.i + f * (b.i - a.i)).toFixed(2); out.drawn = (out.drawn ?? 0) + 1;
  };
  root.classList.add('waking'); setTimeout(() => root.classList.remove('waking'), 6000); measure(); requestAnimationFrame(frame);
  out.fail = () => { canvas.hidden = true; still.hidden = false; root.classList.remove('waking'); };
  canvas.addEventListener('webglcontextlost', out.fail); return out;
})();
