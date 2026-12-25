/* The words and the board as points of light: sampled where they stand on the page, then drawn into the lamps on Alice's face */
const Dust = (() => {
  const canvas = document.getElementById('dust'), hero = document.getElementById('top'), LEN = 2.3, aim = [0, 0], calm = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (x) => Math.min(1, Math.max(0, x)), smooth = (x) => x * x * (3 - 2 * x);
  const gl = calm ? null : canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false }); if (!gl) return { aim() {}, start() {}, step: () => 0 };
  const VS = `attribute vec2 at;attribute vec3 tint;attribute vec4 seed;uniform float uT,uPx;uniform vec2 uTo,uSize;varying vec4 vC;
void main(){float u=clamp((uT-seed.x)/seed.y,0.,1.),e=u*u*(3.-2.*u)*mix(u,1.,.35);
vec2 from=at+(seed.zw-.5)*vec2(46.,60.)*smoothstep(0.,.45,u)+vec2(0.,-26.)*sin(u*3.14159);
vec2 d=from-uTo;float turn=e*e*(2.6+seed.z*1.4),c=cos(turn),s=sin(turn);d=mat2(c,s,-s,c)*d*(1.-e);d.y*=mix(1.,.72,sin(u*3.14159));
vec2 p=(uTo+d)/uSize*2.-1.;gl_Position=vec4(p.x,-p.y,0.,1.);gl_PointSize=uPx*mix(1.7,1.1+seed.w*2.2,smoothstep(0.,.3,u));
vec3 hot=seed.z<.45?vec3(.64,.29,.88):seed.z<.75?vec3(1.,.31,.37):vec3(1.,.67,.18);
vC=vec4(mix(tint,hot,smoothstep(0.,.35,u)),smoothstep(0.,.08,uT)*(1.-smoothstep(.93,1.,u))*mix(.85,.6,u));}`;
  const FS = 'precision mediump float;varying vec4 vC;void main(){float r=length(gl_PointCoord-.5),a=vC.a*smoothstep(.5,.2,r);gl_FragColor=vec4(vC.rgb*a,a*.4);}';
  const prog = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); gl.attachShader(prog, x); }
  gl.linkProgram(prog); gl.useProgram(prog); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); const U = (n) => gl.getUniformLocation(prog, n), uT = U('uT'), uPx = U('uPx'), uTo = U('uTo'), uSize = U('uSize');
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); [['at', 2, 0], ['tint', 3, 8], ['seed', 4, 20]].forEach(([n, k, o]) => { const l = gl.getAttribLocation(prog, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, k, gl.FLOAT, false, 36, o); });
  let N = 0, W = 1, H = 1, run = 0, t = 0;
  const sample = () => {
    const box = hero.getBoundingClientRect(); W = Math.ceil(box.width); H = Math.ceil(box.height); const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true });
    for (const el of document.querySelectorAll('.melts')) {
      if (el.id === 'board') { const b = el.getBoundingClientRect(); g.strokeStyle = '#c9a0f0'; g.lineWidth = 3; g.strokeRect(b.left - box.left, b.top - box.top, b.width, b.height); g.fillStyle = 'rgba(162,75,224,.45)'; for (let y = 6; y < b.height; y += 7) g.fillRect(b.left - box.left + 4, b.top - box.top + y, b.width - 8, 1); }
      const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), range = document.createRange();
      for (let n; (n = walk.nextNode());) { const st = getComputedStyle(n.parentNode); g.font = `${st.fontWeight} ${st.fontSize} ${st.fontFamily}`; g.fillStyle = st.color; for (const m of n.data.matchAll(/\S+/g)) { range.setStart(n, m.index); range.setEnd(n, m.index + m[0].length); const r = range.getBoundingClientRect(), k = g.measureText(m[0]); if (r.width) g.fillText(m[0], r.left - box.left, r.top - box.top + r.height * k.fontBoundingBoxAscent / (k.fontBoundingBoxAscent + k.fontBoundingBoxDescent), r.width); } }
    }
    const px = g.getImageData(0, 0, W, H).data, lit = []; for (let i = 3; i < px.length; i += 4) if (px[i] > 70) lit.push(i - 3);
    N = Math.min(lit.length, innerWidth <= 800 ? 9000 : 20000); const a = new Float32Array(N * 9);
    for (let k = 0; k < N; k++) { const i = lit[Math.floor((k + Math.random()) * lit.length / N)], x = (i / 4) % W, y = Math.floor(i / 4 / W); a.set([x, y, px[i] / 255, px[i + 1] / 255, px[i + 2] / 255, 0.12 + 0.42 * Math.min(1, Math.hypot(x - aim[0], y - aim[1]) / W) + Math.random() * 0.3, 0.85 + Math.random() * 0.45, Math.random(), Math.random()], k * 9); }
    gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW); const r = Math.min(devicePixelRatio || 1, 1.5); canvas.width = W * r; canvas.height = H * r; gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform1f(uPx, r); gl.uniform2f(uSize, W, H);
  };
  return {
    aim(x, y) { aim[0] = x; aim[1] = y; },
    start(way) { if (way > 0) sample(); if (!N) return; run = way; t = way > 0 ? 0 : LEN; },
    step(dt) {                                                   // answers how much light is reaching her
      if (!run) return 0; t += dt * run * (run < 0 ? 1.7 : 1); gl.clear(gl.COLOR_BUFFER_BIT); if (t > LEN || t < 0) { run = 0; return 0; }
      gl.uniform1f(uT, t); gl.uniform2f(uTo, aim[0], aim[1]); gl.drawArrays(gl.POINTS, 0, N); return smooth(clamp((t - 0.8) / 0.5)) * smooth(clamp((LEN - t) / 0.5));
    },
  };
})();
