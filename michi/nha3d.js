// File gộp tự động từ van-phong/nha-nau (ghep.sh). Sửa ở đó, đừng sửa ở đây.
window.NHA3D = (() => {
// Năm nhân vật MiChi vẽ lại 29/12/2026 (kiểu trẻ trung, dáng cao, đi đứng ngồi được). Bản cũ nằm ở ../nguoi.js.
const lin = h => new THREE.Color(h).convertSRGBToLinear(), khoVL = new Map();
function vl(h, ro = .62, them) { const k = h + ro + JSON.stringify(them || 0); if (!khoVL.has(k)) khoVL.set(k, new THREE.MeshStandardMaterial(Object.assign({ color: lin(h), roughness: ro, metalness: 0 }, them, them && them.emissive ? { emissive: lin(them.emissive) } : null))); return khoVL.get(k); }
const toi = (h, l = -.1) => '#' + new THREE.Color(h).offsetHSL(0, 0, l).getHexString();
function M(g, m, x = 0, y = 0, z = 0, cha) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; cha && cha.add(o); return o; }
function E(m, x, y, z, a, b, c, cha, n = 22) { const o = M(new THREE.SphereGeometry(1, n, Math.round(n * .72)), m, x, y, z, cha); o.scale.set(a, b, c); return o; }
const V2 = (x, y) => new THREE.Vector2(x, y), V3 = (x, y, z) => new THREE.Vector3(x, y, z);
function tien(pts, m, cha, p0 = 0, p1 = Math.PI * 2) { return M(new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(p => V2(p[0], p[1]))).getPoints(24), 36, p0, p1), m, 0, 0, 0, cha); }
// Ống tròn hai đầu, treo từ gốc xuống
function nhong(r0, r1, l, m, cha) { const p = []; for (let i = 0; i <= 7; i++) { const a = i / 7 * Math.PI / 2; p.push(V2(Math.sin(a) * r1, -l - Math.cos(a) * r1)); } for (let i = 0; i <= 7; i++) { const a = i / 7 * Math.PI / 2; p.push(V2(Math.cos(a) * r0, Math.sin(a) * r0)); } return M(new THREE.LatheGeometry(p, 20), m, 0, 0, 0, cha); }
function ong(pts, r, m, cha) { return M(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V3(...p))), 20, r, 8), m, 0, 0, 0, cha); }
function vong(R, r, m, x, y, z, cha, goc = Math.PI * 2) { return M(new THREE.TorusGeometry(R, r, 10, 40, goc), m, x, y, z, cha); }
function hop(w, h, d, b, m, x, y, z, cha) { const s = new THREE.Shape(), a = w / 2, c = h / 2; s.moveTo(-a + b, -c); s.lineTo(a - b, -c); s.quadraticCurveTo(a, -c, a, -c + b); s.lineTo(a, c - b); s.quadraticCurveTo(a, c, a - b, c); s.lineTo(-a + b, c); s.quadraticCurveTo(-a, c, -a, c - b); s.lineTo(-a, -c + b); s.quadraticCurveTo(-a, -c, -a + b, -c); const v = Math.min(.02, d / 3), g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * v, bevelThickness: v, bevelSize: v * .6, bevelSegments: 2, curveSegments: 6 }); g.translate(0, 0, -d / 2 + v); return M(g, m, x, y, z, cha); }

// Đầu hình vuông bo tròn, tóc là một khối liền ôm theo đầu
const HX = .57, HY = .56, HZ = .54, MU = .84, sq = v => Math.sign(v) * Math.abs(v) ** MU, muot = (x, a, b) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const matZ = (x, y, t = 0) => HZ * Math.max(0, 1 - Math.abs(x / HX) ** (2 / MU) - Math.abs(y / HY) ** (2 / MU)) ** (MU / 2) + t;
function vo(m, cha, { L, k = 1.1, thang = 0, dai = .75, song = 0, kf }) {
  const A = 84, B = 22, p = [], f = [];
  for (let a = 0; a <= A; a++) { const u = -Math.PI + 2 * Math.PI * a / A, l = L(u); for (let b = 0; b <= B + 1; b++) { const t = Math.min(b, B) / B, q = Math.max(1e-4, t * l); let kk = b > B ? .97 : k + (kf ? kf(u, t) : 0) + song * Math.sin(u * 19) * muot(t, .15, .9) - (t > .95 ? .02 : 0), s, c; if (thang && q > Math.PI / 2) { s = 1; c = -(q - Math.PI / 2) * dai; } else { s = sq(Math.sin(q)); c = sq(Math.cos(q)); } p.push(sq(Math.sin(u)) * s * HX * kk, c * HY * kk, sq(Math.cos(u)) * s * HZ * kk); if (a < A && b <= B) { const i = a * (B + 2) + b; f.push(i, i + 1, i + B + 2, i + 1, i + B + 3, i + B + 2); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setIndex(f); g.computeVertexNormals(); return M(g, m, 0, 0, 0, cha);
}
const NGUOI = [
  { ten: 'Mai', vai: 'Trợ lý', mau: '#a66b40', da: '#ffd9bf', toc: '#3a1f16', quan: '#f7e8d5', giay: '#a66b40' },
  { ten: 'Khoa', vai: 'Marketing', mau: '#d98f68', da: '#f3bd95', toc: '#6b3a1e', quan: '#7a5742', giay: '#ffffff' },
  { ten: 'Linh', vai: 'Sale', mau: '#97a077', da: '#f7c8a4', toc: '#1b1518', quan: '#9fabc9', giay: '#ffffff' },
  { ten: 'Minh', vai: 'Tài chính', mau: '#9b8bb8', da: '#ffd3b5', toc: '#1d1a24', quan: '#5b3d2c', giay: '#4b2f22' },
  { ten: 'Thảo', vai: 'CSKH', mau: '#dfa394', da: '#ffdcc6', toc: '#54281a', quan: '#dfa394', giay: '#ffffff' }];
const CHANH = '#f4d3a0';

function lamDau(i, cha) {
  const o = NGUOI[i], d = new THREE.Group(), da = vl(o.da, .6), toc = vl(o.toc, .5, { side: 2 }), den = vl('#1b1420', .2), trang = vl('#ffffff', .3, { emissive: '#777777' }), nu = i !== 1 && i !== 3;
  d.userData.dong = 1; d.position.y = 1.5; cha.add(d);
  vo(da, d, { L: () => Math.PI, k: 1 }); 
  for (const s of [-1, 1]) {
    E(da, s * .59, -.06, -.02, .075, .115, .08, d);
    const m = new THREE.Group(); m.position.set(s * .205, -.05, matZ(.205, -.05, -.012)); m.rotation.y = s * .22; m.userData.mat = m.userData.dong = 1; d.add(m);
    E(den, 0, 0, 0, .066, .1, .035, m); E(trang, .022, .04, .03, .023, .029, .01, m); E(trang, -.022, -.035, .031, .011, .014, .008, m);
    if (nu) ong([[s * -.05, .085, .02], [s * .03, .108, .02], [s * .1, .08, 0]], .012, den, m);
    const b = ong([[s * .13, .163, matZ(.13, .163, .006)], [s * .2, .176, matZ(.2, .176, .006)], [s * .27, .146, matZ(.27, .146, .006)]], .013, vl(toi(o.toc, .02), .7), d); if (i === 3) b.position.y = .03;
    const c = E(vl('#ff6f78', .9, { transparent: true, opacity: .38 }), s * .35, -.215, matZ(.35, -.215, -.004), .085, .055, .016, d); c.rotation.y = s * .5; c.castShadow = false;
  }
  E(vl(toi(o.da, -.07), .6), 0, -.15, matZ(0, -.15), .034, .026, .026, d);
  if (i === 0 || i === 3) ong([[-.085, -.262, matZ(.085, -.262, .004)], [0, -.3, matZ(0, -.3, .006)], [.085, -.262, matZ(.085, -.262, .004)]], .0135, vl('#8a2f35', .6), d);
  else { const g = new THREE.Group(); g.position.set(0, -.25, matZ(0, -.27, -.012)); g.rotation.x = .25; d.add(g); M(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), vl('#7d1d2c', .6, { side: 2 }), 0, 0, 0, g).scale.set(.105, .11, .032); E(vl('#fff', .4), 0, -.012, .01, .085, .015, .022, g); E(vl('#ff8593', .6), 0, -.075, .01, .05, .024, .018, g); }
  const truoc = u => 1 - muot(Math.abs(u), .8, 1.02); // 1 ở trước trán, 0 ở hai bên và sau gáy
  if (i === 0) { // tóc bob mái bằng, tai nghe
    vo(toc, d, { L: u => 1.2 * truoc(u) + 2.42 * (1 - truoc(u)), k: 1.12, thang: 1, dai: .78, song: .011, kf: (u, t) => .05 * (1 - truoc(u)) * muot(t, .5, 1) });
    hop(.16, .055, .04, .02, vl(CHANH, .4), .45, .16, .44, d).rotation.set(0, .75, -.35);
    vong(.7, .032, vl('#fff', .35), 0, .0, -.04, d, Math.PI); for (const s of [-1, 1]) { const c = M(new THREE.CylinderGeometry(.135, .135, .1, 24), vl('#fff', .35), s * .715, -.06, -.04, d); c.rotation.z = Math.PI / 2; }
    ong([[-.72, -.12, .02], [-.62, -.31, .36], [-.27, -.35, .57]], .016, vl('#fff', .35), d); E(vl('#4a2a18', .5), -.25, -.35, .58, .05, .035, .035, d);
  }
  if (i === 1) { // tóc xoăn, nón đội ngược
    vo(toc, d, { L: u => 1.02 * truoc(u) + 1.85 * (1 - truoc(u)), k: 1.07 });
    for (let k = 0; k < 46; k++) { const u = k * 2.39996, w = Math.atan2(Math.sin(u), Math.cos(u)), f = truoc(w), q = f > .5 ? 1.08 + .09 * (k % 3) : 1.22 + (Math.abs(w) < 1.5 ? .12 : .24) * (k % 4), r = .1 + .02 * (k % 3); E(toc, sq(Math.sin(w)) * sq(Math.sin(q)) * HX * 1.08, sq(Math.cos(q)) * HY * 1.08, sq(Math.cos(w)) * sq(Math.sin(q)) * HZ * 1.08, r, r, r, d); }
    const n = new THREE.Group(); n.rotation.x = -.16; d.add(n); vo(vl('#a66b40', .75, { side: 2 }), n, { L: () => 1.06, k: 1.17 }); E(vl(CHANH, .5), 0, .645, 0, .05, .03, .05, n);
    const b = hop(.62, .5, .045, .2, vl('#a66b40', .75), 0, .3, -.78, n); b.rotation.x = 1.35; const v = vong(.625, .035, vl(CHANH, .6), 0, .36, 0, n); v.rotation.x = Math.PI / 2; v.scale.set(1, .93, 1);
  }
  if (i === 2) { // đuôi ngựa cao
    vo(toc, d, { L: u => (.93 + .3 * muot(Math.abs(u + .28), .05, .95)) * truoc(u) + (1.72 + .45 * muot(Math.abs(u), 1.7, 2.1)) * (1 - truoc(u)), k: 1.09, song: .008, kf: (u, t) => .05 * truoc(u) * (1 - Math.abs(t - .55)) });
    for (const s of [-1, 1]) { const k = E(toc, s * .57, -.12, .25, .045, .24, .06, d); k.rotation.set(-.1, 0, s * .1); }
    const c = new THREE.Group(); c.position.set(0, .44, -.52); c.rotation.set(.8, 0, .15); c.userData.dong = c.userData.duoi = 1; d.add(c); const v = vong(.1, .045, vl(CHANH, .5), 0, 0, 0, c); v.rotation.x = Math.PI / 2; tien([[.03, .1], [.13, 0], [.22, -.26], [.2, -.6], [.1, -.88], [.01, -1]], toc, c);
  }
  if (i === 3) { // tóc ngắn vuốt lệch, kính tròn
    vo(toc, d, { L: u => (1.02 - .12 * Math.sin(u)) * truoc(u) + (1.5 + .62 * muot(Math.abs(u), 1.75, 2.1)) * (1 - truoc(u)), k: 1.08, song: .009, kf: (u, t) => .1 * truoc(u) * muot(t, .15, .7) });
    for (let k = 0; k < 6; k++) { const e = E(toc, -.3 + k * .115, .47 + .035 * Math.sin(k), .37 - .02 * k, .15, .1, .15, d); e.rotation.set(-.5, .25, .55 - k * .05); }
    const kin = vl('#43281a', .3); for (const s of [-1, 1]) { vong(.128, .016, kin, s * .205, -.05, matZ(.205, -.05, .055), d).rotation.y = s * .16; ong([[s * .325, -.03, matZ(.325, -.03, .035)], [s * .56, -.01, .22], [s * .6, -.01, -.02]], .012, kin, d); } ong([[-.08, -.04, matZ(.08, -.04, .06)], [0, -.022, matZ(0, -.02, .068)], [.08, -.04, matZ(.08, -.04, .06)]], .013, kin, d);
  }
  if (i === 4) { // hai búi, cài hoa
    vo(toc, d, { L: u => (.72 + .52 * muot(Math.abs(u), 0, .85)) * truoc(u) + (1.7 + .45 * muot(Math.abs(u), 1.7, 2.1)) * (1 - truoc(u)), k: 1.085, song: .008 });
    for (const s of [-1, 1]) { E(toc, s * .42, .55, -.08, .235, .22, .225, d); const v = vong(.145, .035, vl(CHANH, .5), s * .345, .43, -.06, d); v.rotation.set(1.35, s * -.55, 0); const k = E(toc, s * .56, -.1, .27, .04, .2, .05, d); k.rotation.z = s * .1; }
    const h = new THREE.Group(); h.position.set(.44, .27, .4); h.rotation.set(-.3, .75, 0); d.add(h); for (let k = 0; k < 5; k++) { const a = k * Math.PI * .4; E(vl('#fff', .6), Math.cos(a) * .075, Math.sin(a) * .075, .02, .062, .062, .026, h); } E(vl('#ffc21f', .6), 0, 0, .04, .045, .045, .034, h);
  }
  return d;
}

function lamNguoi(i) {
  const o = NGUOI[i], g = new THREE.Group(), than = new THREE.Group(), tay = [], chan = [], da = vl(o.da, .6), ao = vl(o.mau, .75), dam = vl(toi(o.mau, -.08), .75), trang = vl('#ffffff', .75), chanh = vl(CHANH, .6), quan = vl(o.quan, .8);
  than.userData.dong = 1; than.position.y = 1.05; g.add(than);
  // chân: hông, gối, giày
  for (const s of [-1, 1]) {
    const c = new THREE.Group(), k = new THREE.Group(); c.position.set(s * .165, 0, 0); k.position.y = -.47; c.userData.dong = k.userData.dong = 1; than.add(c); c.add(k); chan.push({ c, k });
    const r = i === 0 ? .185 : .165; nhong(r, r * .95, .47, quan, c); if (i === 4) { nhong(.115, .1, .36, da, k); nhong(.15, .15, .03, vl(toi(o.quan, -.06), .8), k); const v = nhong(.108, .108, .08, trang, k); v.position.y = -.28; } else { nhong(r * .95, i === 0 ? .19 : .135, .34, quan, k); if (i === 2) { const v = vong(.14, .03, vl('#eee6da', .8), 0, -.36, 0, k); v.rotation.x = Math.PI / 2; } if (i === 1) hop(.05, .2, .2, .04, vl(toi(o.quan, -.05), .8), s * .16, -.12, 0, k); }
    E(vl(o.giay, .5), 0, -.485, .06, .135, .1, .215, k); E(i === 3 ? vl('#2b1a12', .6) : i === 0 ? trang : i === 1 ? chanh : i === 2 ? vl(o.mau, .6) : vl('#dfa394', .6), 0, -.54, .06, .145, .045, .23, k);
  }
  // thân
  const co = M(new THREE.CylinderGeometry(.12, .13, .2, 18), da, 0, 1.0, 0, than), hinh = [[.02, -.08], [.3, -.06], [.365, .08], [.37, .35], [.375, .6], [.33, .82], [.2, .95], [.02, .98]], no = k => hinh.map(p => [p[0] + k * (p[0] > .1), p[1]]), sau = (q, y, r = .372) => Math.sqrt(Math.max(0, r * r - q * q)) * .86;
  const T = new THREE.Group(); T.scale.z = .86; than.add(T);
  const nua = (m, r, khe) => tien([[r, -.1], [r + .03, .05], [r + .02, .4], [r + .015, .62], [r - .03, .82], [r - .17, .95]], m, T, khe, Math.PI * 2 - khe * 2);
  if (i === 0) { tien(hinh, chanh, T); nua(vl(o.mau, .75, { side: 2 }), .385, .42); for (const s of [-1, 1]) { const l = E(dam, s * .175, .66, .315, .05, .24, .022, than); l.rotation.set(-.12, s * .45, s * .3); hop(.13, .025, .02, .01, trang, s * .3, .16, .255, than).rotation.y = s * .75; } }
  if (i === 1) { tien(no(.03), ao, T); const v = vong(.375, .045, dam, 0, -.02, 0, T); v.rotation.x = Math.PI / 2; const h = vong(.235, .115, ao, 0, .95, -.06, than); h.rotation.x = 1.2; h.scale.set(1.1, 1, .85); tien([[.415, .06], [.425, .2], [.41, .34]], vl(toi(o.mau, -.08), .75, { side: 2 }), T, -.55, 1.1); for (const s of [-1, 1]) ong([[s * .08, .86, .28], [s * .09, .76, .345], [s * .085, .64, .36]], .013, trang, than);
    ong([[-.3, .92, .06], [-.22, .72, .34], [-.09, .56, .4]], .018, vl('#43281a', .6), than); ong([[.3, .92, .06], [.22, .72, .34], [.09, .56, .4]], .018, vl('#43281a', .6), than);
    const m = new THREE.Group(); m.position.set(0, .5, .44); than.add(m); hop(.32, .21, .12, .045, vl('#43281a', .45), 0, 0, 0, m); hop(.32, .06, .125, .02, vl('#f3e6d6', .5), 0, .065, 0, m); hop(.11, .06, .08, .02, vl('#43281a', .45), 0, .13, 0, m); const ong1 = M(new THREE.CylinderGeometry(.075, .085, .12, 24), vl('#15131f', .35), 0, -.01, .1, m); ong1.rotation.x = Math.PI / 2; E(vl('#6d8bff', .12), 0, -.01, .155, .055, .055, .02, m); }
  if (i === 2) { tien(hinh, trang, T); nua(vl(o.mau, .75, { side: 2 }), .385, .3); for (const y of [-.07, -.02]) { const v = vong(.4, .024, y < -.05 ? chanh : ao, 0, y, 0, T); v.rotation.x = Math.PI / 2; } const c = vong(.19, .04, chanh, 0, .945, 0, than); c.rotation.x = 1.45; hop(.13, .13, .02, .03, chanh, .235, .62, .3, than).rotation.y = .7; const v = vong(.06, .012, vl('#d9a552', .3, { metalness: .5 }), -.36, .0, .2, than); hop(.03, .15, .02, .008, vl('#d9a552', .3, { metalness: .5 }), -.36, -.13, .2, than); hop(.03, .13, .02, .008, vl('#ecdfcf', .3, { metalness: .5 }), -.32, -.12, .22, than).rotation.z = .35; }
  if (i === 3) { tien(hinh, trang, T); tien([[.38, -.1], [.405, .02], [.4, .35], [.4, .6], [.365, .78], [.31, .87]], vl(o.mau, .85, { side: 2 }), T); for (const y of [.02, .2, .38]) { const v = vong(.408, .014, vl(CHANH, .7), 0, y, 0, T); v.rotation.x = Math.PI / 2; } for (const s of [-1, 1]) { const c = E(trang, s * .09, .93, .14, .1, .04, .055, than); c.rotation.set(.35, s * .3, s * -.4); } const c = hop(.085, .17, .03, .02, vl('#5b3d2c', .7), 0, .82, .325, than); c.rotation.x = -.3; E(vl('#5b3d2c', .7), 0, .905, .27, .05, .04, .035, than); }
  if (i === 4) { tien(hinh, vl('#fff6e6', .8), T); for (const y of [.5, .62, .74]) { const v = vong([.378, .372, .352][(y - .5) / .12 | 0], .016, vl('#a66b40', .7), 0, y, 0, T); v.rotation.x = Math.PI / 2; } tien([[.02, -.1], [.33, -.09], [.395, .06], [.4, .3], [.392, .38]], vl(o.mau, .8, { side: 2 }), T); hop(.4, .34, .04, .06, ao, 0, .52, .335, than).rotation.x = -.02; hop(.22, .15, .03, .04, dam, 0, .5, .362, than); for (const s of [-1, 1]) { ong([[s * .16, .66, .345], [s * .2, .86, .2], [s * .19, .96, 0], [s * .18, .8, -.28], [s * .16, .4, -.35]], .032, ao, than); E(chanh, s * .155, .65, .365, .033, .033, .02, than); } }
  // tay: vai, khuỷu, bàn tay
  for (const s of [-1, 1]) {
    const v = new THREE.Group(), k = new THREE.Group(); v.position.set(s * .395, .8, 0); k.position.y = -.33; v.userData.dong = k.userData.dong = 1; than.add(v); v.add(k); tay.push({ v, k, s });
    const m = i === 2 || i === 3 ? trang : i === 4 ? vl('#fff6e6', .8) : ao, r = i === 1 ? .128 : .112; nhong(r, r * .92, .33, m, v);
    if (i === 4) nhong(.08, .072, .28, da, k); else { nhong(r * .92, r * .92, .2, m, k); const c = vong(r * .8, .026, i === 2 ? ao : i === 1 ? dam : i === 0 ? chanh : trang, 0, -.25, 0, k); c.rotation.x = Math.PI / 2; }
    E(da, 0, -.36, .01, .088, .1, .085, k); E(da, s * -.06, -.33, .055, .032, .05, .034, k);
  }
  const dau = lamDau(i, than), mat = []; let duoi; dau.traverse(x => { if (x.userData.mat) mat.push(x); if (x.userData.duoi) duoi = x; });
  gopHinh(g); return { g, than, dau, tay, chan, mat, duoi };
}

// Gộp các mảnh cùng chất liệu thành một để máy chạy nhẹ; phần có userData.dong giữ riêng để cử động
function gopHinh(goc) {
  goc.updateMatrixWorld(true); const nguoc = goc.matrixWorld.clone().invert(), kho = new Map(), bo = [], con = [];
  (function di(o) { for (const c of o.children) { if (c.userData.dong) { con.push(c); continue; } if (c.isMesh && !c.userData.rieng) { const k = c.material.uuid + c.castShadow; if (!kho.has(k)) kho.set(k, []); kho.get(k).push(c); bo.push(c); } di(c); } })(goc);
  con.forEach(gopHinh);
  for (const ds of kho.values()) {
    let n = 0; const gs = ds.map(m => { const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(nguoc, m.matrixWorld)); n += g.attributes.position.count; return g; });
    const p = new Float32Array(n * 3), q = new Float32Array(n * 3); let i = 0; for (const g of gs) { p.set(g.attributes.position.array, i * 3); q.set(g.attributes.normal.array, i * 3); i += g.attributes.position.count; g.dispose(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q, 3)); const m = new THREE.Mesh(g, ds[0].material); m.castShadow = ds[0].castShadow; m.receiveShadow = true; goc.add(m);
  }
  for (const m of bo) { if (!m.children.length) m.parent.remove(m); m.geometry.dispose(); }
}

// Ngôi nhà MiChi: tầng trệt Linh, Sảnh, Thảo. Lầu Khoa, Phòng họp, Minh. Gác mái Mai. Sân vườn phía trước.
const TANG = 3.9, XP = 5.2, SAU = -2.4, TRUOC = 2.3;
const PHONG = [[0, 2 * TANG, '#f8e6d0'], [-XP, TANG, '#f6d9bf'], [-XP, 0, '#e8e5cd'], [XP, TANG, '#ebe0df'], [XP, 0, '#f6dacd'], [0, 0, '#fcebd2'], [0, TANG, '#f0dfca']];
const mo = [], dungDua = [], lua = []; // vật sáng ban đêm, vật đung đưa, ngọn lửa
const sangDem = (h, ro = .5) => { const k = 'dem' + h; if (!khoVL.has(k)) { const m = new THREE.MeshStandardMaterial({ color: lin(h), roughness: ro, emissive: lin(h), emissiveIntensity: .25 }); khoVL.set(k, m); mo.push(m); } return khoVL.get(k); };
const K = (w, h, d, c, x, y, z, cha, bong = true) => { const o = M(new THREE.BoxGeometry(w, h, d), typeof c === 'string' ? vl(c, .8) : c, x, y, z, cha); o.castShadow = bong; return o; };
const tru = (r0, r1, h, c, x, y, z, cha, n = 28) => M(new THREE.CylinderGeometry(r0, r1, h, n), typeof c === 'string' ? vl(c, .7) : c, x, y, z, cha);
const GO = '#dcb086', GODAM = '#935f3a', XANH = '#a66b40', TRANG = '#fffaf2', DEM = '#522b16';

function tranhChu(w, h, ve) { const c = document.createElement('canvas'); c.width = w * 200; c.height = h * 200; const x = c.getContext('2d'); x.scale(200, 200); ve(x, w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: .8 })); m.userData.rieng = 1; m.receiveShadow = true; return m; }
function ghe(mau, x, y, z, cha) { const g = new THREE.Group(); g.position.set(x, y, z); cha.add(g); hop(.78, .72, .12, .16, vl(mau, .8), 0, .5, 0, g).rotation.x = Math.PI / 2; const l = hop(.74, .75, .12, .18, vl(mau, .8), 0, .98, -.38, g); l.rotation.x = -.1; tru(.05, .05, .4, '#cfbaa4', 0, .25, 0, g); for (let i = 0; i < 5; i++) { const a = i * Math.PI * .4, o = hop(.36, .06, .07, .02, vl('#cfbaa4', .5), Math.sin(a) * .18, .05, Math.cos(a) * .18, g); o.rotation.y = a + Math.PI / 2; } return g; }
function ban(mau, cha, z = .05) { const g = new THREE.Group(); g.position.set(0, 0, z); cha.add(g); hop(2.3, .95, .09, .1, vl('#fffaf2', .5), 0, .95, 0, g).rotation.x = Math.PI / 2; hop(2.0, .5, .06, .06, vl(mau, .7), 0, .66, .3, g); for (const s of [-1, 1]) for (const k of [-1, 1]) tru(.045, .035, .92, GODAM, s * 1.02, .46, k * .34, g, 12); const l = new THREE.Group(); l.position.set(0, 1, -.05); g.add(l); hop(.66, .42, .03, .04, vl('#ecdfcf', .4), 0, .01, -.1, l).rotation.x = Math.PI / 2; const m = hop(.66, .42, .03, .04, vl('#ecdfcf', .4), 0, .2, .15, l); m.rotation.x = .28; E(vl(CHANH, .5), 0, .2, .175, .045, .045, .012, l); return g; }
function cayLa(x, y, z, k, cha, chau = '#fffaf2') { const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(k); cha.add(g); tien([[.02, 0], [.22, 0], [.28, .3], [.3, .42], [.24, .42]], vl(chau, .6), g); for (let i = 0; i < 9; i++) { const a = i * 2.4, n = .4 + .5 * (i % 3) / 2, l = E(vl(i % 2 ? '#76875d' : '#91a071', .7), Math.sin(a) * n * .55, .75 + .13 * (i % 4), Math.cos(a) * n * .55, .15, .36, .022, g, 14); l.rotation.set(Math.cos(a) * n, a, -Math.sin(a) * n); } return g; }
function camTu(x, z, k, mau, cha) { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(k); cha.add(g); for (let i = 0; i < 7; i++) { const a = i * .9; E(vl(i % 2 ? '#7d8d61' : '#6c7c55', .8), Math.sin(a) * .34, .22, Math.cos(a) * .34, .27, .2, .27, g, 14); } for (let i = 0; i < 6; i++) { const a = i * 1.05 + x, r = i ? .33 : 0, y = i ? .5 : .68; for (let j = 0; j < 9; j++) { const q = j * 2.4, v = 1 - j / 5; const w = Math.sqrt(Math.max(0, 1 - v * v)); E(vl(j % 3 ? mau : toi(mau, .07), .8), Math.sin(a) * r + Math.cos(q) * w * .17, y + v * .14, Math.cos(a) * r + Math.sin(q) * w * .17, .085, .075, .085, g, 9).castShadow = j % 2 === 0; } } return g; }
function thong(x, y, z, k, cha, m = '#7b8762') { const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(k); cha.add(g); tru(.14, .2, 1, GODAM, 0, .5, 0, g, 10); for (let i = 0; i < 4; i++) { const o = M(new THREE.ConeGeometry(1.15 - i * .22, 1.35, 14), vl(i % 2 ? m : toi(m, .035), .85), 0, 1.35 + i * .72, 0, g); o.rotation.y = i; } return g; }
function cuaSo(x, y, w, h, cha) { const g = new THREE.Group(); g.position.set(x, y, SAU + .15); cha.add(g); hop(w + .2, h + .2, .1, .08, vl(TRANG, .6), 0, 0, 0, g); hop(w, h, .06, .05, troi, 0, 0, .04, g); E(vl('#b0b486', .9), -w * .16, -h * .5 + .12, .07, w * .3, .3, .02, g).castShadow = false; E(vl('#98a273', .9), w * .22, -h * .5 + .1, .075, w * .26, .24, .02, g).castShadow = false; hop(w + .2, .16, .16, .03, vl(TRANG, .6), 0, -h / 2 - .09, .06, g); hop(.06, h, .05, .01, vl(TRANG, .6), 0, 0, .085, g); }
const troi = new THREE.MeshBasicMaterial({ color: lin('#d3e0e4') });
function denTha(x, y, dai, mau, cha) { dai *= .42; const g = new THREE.Group(); g.position.set(x, y, .3); g.userData.dong = 1; cha.add(g); dungDua.push(g); tru(.012, .012, dai, '#4a2a18', 0, -dai / 2, 0, g, 6); tien([[.05, -dai + .12], [.15, -dai + .05], [.3, -dai - .2]], vl(mau, .5, { side: 2 }), g); E(sangDem('#fff3b8'), 0, -dai - .13, 0, .12, .12, .12, g).castShadow = false; }
function tham(w, d, mau, cha, z = .2) { const o = hop(w, d, .03, .4, vl(mau, .95), 0, .025, z, cha); o.rotation.x = Math.PI / 2; o.castShadow = false; }

function dungNha(canh) {
  const N = new THREE.Group(); canh.add(N);
  const san = vl(GO, .7), tuongNgoai = '#fcf2e5';
  // sàn từng tầng; giữa nhà chừa lỗ cầu thang
  const sanP = (x, y, w) => { K(w, .25, TRUOC - SAU, san, x, y - .125, (TRUOC + SAU) / 2, N, false); };
  const sanTrong = y => { K(5.2, .25, TRUOC + .95, san, 0, y - .125, (TRUOC - .95) / 2, N, false); K(5.2, .25, .3, san, 0, y - .125, SAU + .15, N, false); K(1.55, .25, 1.2, san, -1.825, y - .125, -1.5, N, false); K(1.1, .25, 1.2, san, 2.05, y - .125, -1.5, N, false); };
  K(15.9, .5, 5.1, '#ead8c1', 0, -.27, -.05, N); for (const x of [-XP, 0, XP]) sanP(x, .02, 5.2);
  sanP(-XP, TANG, 5.2); sanP(XP, TANG, 5.2); sanTrong(TANG); sanTrong(2 * TANG); for (const s of [-1, 1]) K(1.6, .25, TRUOC - SAU, san, s * 3.4, 2 * TANG - .125, (TRUOC + SAU) / 2, N, false);
  // vệt ván sàn
  for (const y of [.03, TANG, 2 * TANG]) for (let i = 0; i < 6; i++) { const w = y > 7 ? 8.3 : 15.5, z = -.75 + i * .52; K(w, .012, .018, '#c4946a', 0, y + .004, z, N, false); }
  // mép sàn trắng phía trước
  for (const [y, w] of [[TANG, 15.9], [2 * TANG, 15.9]]) K(w, .32, .14, TRANG, 0, y - .13, TRUOC + .05, N, false);
  // tường sau và tường ngăn
  PHONG.forEach(([x, y, c], i) => { if (i) { K(5.2, TANG - .25, .14, c, x, y + TANG / 2 - .12, SAU, N, false); K(5.1, .16, .05, TRANG, x, y + .1, SAU + .1, N, false); } });
  for (const y of [0, TANG]) { for (const s of [-1, 1]) { const [c1, c2] = [PHONG.find(p => p[0] === s * XP && p[1] === y)[2], PHONG.find(p => p[0] === 0 && p[1] === y)[2]]; K(.07, TANG - .25, 2.9, c1, s * 2.635, y + 1.82, SAU + 1.45, N, false); K(.07, TANG - .25, 2.9, c2, s * 2.565, y + 1.82, SAU + 1.45, N, false); K(.16, .5, 1.8, TRANG, s * 2.6, y + 3.4, 1.4, N, false); K(.18, TANG - .25, .12, TRANG, s * 2.6, y + 1.82, .5, N, false); K(.12, TANG - .25, TRUOC - SAU, c1, s * 7.76, y + 1.82, -.05, N, false); K(.12, TANG, TRUOC - SAU + .1, tuongNgoai, s * 7.88, y + 1.92, -.05, N, false); K(.24, TANG - .3, .14, TRANG, s * 7.82, y + 1.8, TRUOC, N, false); } }
  // gác mái
  const Y2 = 2 * TANG, dinh = Y2 + 5.1, mep = Y2 + 1.35, s2 = new THREE.Shape(); s2.moveTo(-4.15, Y2); s2.lineTo(4.15, Y2); s2.lineTo(4.15, mep); s2.lineTo(0, dinh); s2.lineTo(-4.15, mep); s2.closePath(); const tg = M(new THREE.ExtrudeGeometry(s2, { depth: .12, bevelEnabled: false }), vl(PHONG[0][2], .85), 0, 0, SAU - .06, N); tg.castShadow = false;
  const goc = Math.atan2(dinh - mep, 4.15), doc = Math.hypot(dinh - mep, 4.15) + 1.25;
  for (const s of [-1, 1]) { K(.14, mep - Y2, TRUOC - SAU, tuongNgoai, s * 4.2, (Y2 + mep) / 2, -.05, N, false); const m = new THREE.Group(); m.position.set(s * 4.15, mep, 0); m.rotation.z = -s * goc; N.add(m); const x = -s * (doc / 2 - 1.05); hop(doc, .26, 5.6, .06, vl(XANH, .6), x, .2, -.05, m).castShadow = false; hop(doc - .1, .08, 4.9, .02, vl('#f7e8d5', .8), x, .03, -.05, m).castShadow = false; hop(doc, .16, .1, .04, vl(CHANH, .5), x, .2, 2.78, m).castShadow = false; for (let i = 0; i < 6; i++) K(.05, .06, 5.55, '#8f5a34', x - doc / 2 + .7 + i * .95, .35, -.05, m, false); }
  hop(.7, 1.9, .7, .05, vl(TRANG, .8), 2.5, dinh - .95, -1.5, N); hop(.9, .2, .9, .05, vl(XANH, .6), 2.5, dinh + .05, -1.5, N);
  // sân thượng hai bên
  for (const s of [-1, 1]) { K(3.65, .31, 4.7, '#ead0ad', s * 6.05, Y2 - .1, -.05, N, false); for (let i = 0; i < 5; i++) tru(.035, .035, .95, TRANG, s * (4.4 + i * .86), Y2 + .47, TRUOC - .05, N, 8); K(3.6, .07, .09, TRANG, s * 6.1, Y2 + .95, TRUOC - .05, N); K(3.6, .04, .05, TRANG, s * 6.1, Y2 + .5, TRUOC - .05, N); for (let i = 0; i < 5; i++) tru(.035, .035, .95, TRANG, s * 7.8, Y2 + .47, SAU + .1 + i * 1.12, N, 8); K(.09, .07, 4.7, TRANG, s * 7.8, Y2 + .95, -.05, N); }
  cayLa(-7.2, Y2, 1.5, 1.1, N, CHANH); cayLa(-4.9, Y2, -1.6, 1.3, N, XANH); camTu(-6.3, 1.7, .8, '#a3b3e2', { add: g => { g.position.y = Y2 + .05; N.add(g); } });
  hop(1.7, .5, .3, .1, vl('#dfa394', .8), -6.2, Y2 + .35, -.7, N); hop(1.7, .6, .16, .1, vl('#dfa394', .8), -6.2, Y2 + .75, -1, N);
  tru(.05, .05, 2.6, TRANG, 6.2, Y2 + 1.3, -.3, N, 10); const du = M(new THREE.ConeGeometry(1.5, .75, 8), vl(CHANH, .7), 6.2, Y2 + 2.75, -.3, N); du.rotation.y = .39; tru(.62, .62, .07, TRANG, 6.2, Y2 + .85, -.3, N); tru(.06, .06, .8, TRANG, 6.2, Y2 + .42, -.3, N, 10); for (const s of [-1, 1]) { tru(.3, .26, .5, s > 0 ? XANH : '#d98f68', 6.2 + s * .95, Y2 + .3, .1, N); } cayLa(7.3, Y2, 1.5, 1, N);
  // dây đèn
  const day = (a, b, vong2, n) => { const p = []; for (let i = 0; i <= n; i++) { const t = i / n; p.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * vong2, a[2] + (b[2] - a[2]) * t]); } ong(p, .015, vl('#4a2a18', .7), N).castShadow = false; p.slice(1, -1).forEach((q, i) => { E(sangDem(['#fff3b8', '#f6d3bd', CHANH][i % 3]), q[0], q[1] - .09, q[2], .075, .095, .075, N).castShadow = false; }); };
  tru(.05, .05, 2.6, TRANG, -7.75, Y2 + 1.3, 2.2, N, 10); day([-7.75, Y2 + 2.55, 2.2], [-3.4, Y2 + 2.5, 2.3], .5, 9); tru(.05, .05, 2.6, TRANG, 7.75, Y2 + 1.3, 2.2, N, 10); day([7.75, Y2 + 2.55, 2.2], [3.4, Y2 + 2.5, 2.3], .5, 9);
  // cầu thang
  for (const y of [0, TANG]) { for (let i = 0; i < 12; i++) { const t = (i + .5) / 12; hop(.36, .95, .09, .03, vl(TRANG, .6), -1.9 + 3.8 * t, y + TANG * (i + 1) / 12 - .05, -1.5, N).rotation.x = Math.PI / 2; } const g = Math.atan2(TANG, 3.8); for (const z of [-1.97, -1.03]) { const o = K(Math.hypot(TANG, 3.8), .16, .07, XANH, 0, y + TANG / 2 - .1, z, N); o.rotation.z = g; } }

  const P = PHONG.map(([x, y]) => { const g = new THREE.Group(); g.position.set(x, y + .03, 0); N.add(g); return g; });
  // Mai: gác mái, bảng màn hình theo dõi cả nhà
  { const g = P[0]; tham(3.6, 2.2, '#a66b40', g, .3); ghe('#fffaf2', 0, 0, -.35, g); ban('#a66b40', g, .48); for (const [x, y, w, h, c] of [[-2.55, 1.75, 1.5, 1.0, 0], [2.55, 1.75, 1.5, 1.0, 1], [0, 3.35, 1.7, .95, 2]]) { hop(w + .14, h + .14, .1, .08, vl('#522b16', .5), x, y, SAU + .18, g); hop(w, h, .03, .04, sangDem('#b78561', .4), x, y, SAU + .24, g); for (let i = 0; i < 4; i++) { if (c === 0) hop(.16, .2 + .14 * i, .02, .02, sangDem(CHANH), x - .45 + i * .3, y - .32 + .07 * i, SAU + .27, g); if (c === 1) { hop(.14, .14, .02, .03, sangDem(i < 3 ? CHANH : '#dfa394'), x - .5, y + .32 - i * .21, SAU + .27, g); hop(.75, .06, .02, .02, sangDem('#fffaf2'), x + .1, y + .32 - i * .21, SAU + .27, g); } if (c === 2) vong(.1 + i * .085, .018, sangDem(i % 2 ? '#fffaf2' : CHANH), x, y, SAU + .27, g); } }
    cayLa(-3.5, 0, .9, 1.1, g, CHANH); E(vl('#d98f68', .85), 3.25, .32, .7, .55, .36, .5, g); E(vl('#d98f68', .85), 3.3, .68, .5, .42, .36, .3, g); hop(.3, .4, .05, .03, vl('#fffaf2', .6), .82, 1.05, .45, g).rotation.x = -1.4; tru(.07, .06, .15, CHANH, -.85, 1.07, .45, g); }
  // Khoa: phòng quay chụp
  { const g = P[1]; cuaSo(-1.55, 2.15, 1.3, 1.25, g); tham(4, 2.4, '#efc9ad', g, .3); ghe('#d98f68', -.55, 0, -.75, g); ban('#d98f68', g, .05).position.x = -.55;
    hop(1.75, 2.5, .05, .05, vl(CHANH, .9), 1.55, 1.75, SAU + .22, g); K(1.75, .5, .05, vl(CHANH, .9), 1.55, .27, SAU + .22, g, false); K(1.75, .03, 1.25, vl(CHANH, .9), 1.55, .04, -1.55, g, false); tru(.32, .32, .5, '#fffaf2', 1.55, .3, -1.5, g); const nm = new THREE.Group(); nm.position.set(1.55, .55, -1.5); g.add(nm); hop(.42, .32, .3, .02, vl('#fffaf2', .7), 0, .17, 0, nm); M(new THREE.ConeGeometry(.36, .26, 4), vl(XANH, .6), 0, .45, 0, nm).rotation.y = Math.PI / 4;
    for (let i = 0; i < 6; i++) { const x = -.5 + (i % 2) * .52, y = 2.85 - (i / 2 | 0) * .58; hop(.44, .5, .03, .02, vl('#fffaf2', .7), x, y, SAU + .1, g).rotation.z = (i % 3 - 1) * .07; hop(.35, .33, .02, .02, vl(['#a66b40', '#dfa394', '#e8bd80', '#97a077', '#9b8bb8', '#d98f68'][i], .7), x, y + .05, SAU + .125, g).rotation.z = (i % 3 - 1) * .07; }
    tru(.035, .035, 2.1, DEM, 2.1, 1.05, .35, g, 8); const v = vong(.36, .05, sangDem('#fffaf2'), 2.1, 2.35, .35, g); v.rotation.y = -.9; for (let i = 0; i < 3; i++) { const a = i * 2.1; const o = tru(.025, .025, 1.3, DEM, 1.35 + Math.sin(a) * .2, .6, .6 + Math.cos(a) * .2, g, 8); o.rotation.set(-Math.cos(a) * .3, 0, Math.sin(a) * .3); } hop(.42, .3, .26, .06, vl(DEM, .5), 1.35, 1.36, .6, g).rotation.y = .1; const l = tru(.1, .12, .2, '#6b4630', 1.33, 1.36, .4, g); l.rotation.x = Math.PI / 2; denTha(-.55, 3.55, .7, XANH, g); cayLa(-2.2, 0, -1.6, 1.15, g); tru(.07, .06, .15, XANH, .25, 1.07, .0, g); }
  // Linh: quầy đón khách
  { const g = P[2]; tham(4, 2.4, '#d3d5b6', g, .3); ghe('#97a077', 0, 0, -.75, g); ban('#97a077', g, .05); cuaSo(1.65, 2.15, 1.2, 1.25, g); hop(1.45, 1.15, .08, .08, vl(GODAM, .7), -1.6, 2.2, SAU + .13, g); for (let i = 0; i < 8; i++) { const x = -2.1 + (i % 4) * .33, y = 2.5 - (i / 4 | 0) * .52; vong(.055, .014, vl('#d9a552', .3, { metalness: .4 }), x, y, SAU + .2, g); hop(.05, .2, .02, .01, vl('#d9a552', .3, { metalness: .4 }), x, y - .15, SAU + .2, g); hop(.13, .12, .03, .03, vl(['#a66b40', '#dfa394', CHANH, '#d98f68'][i % 4], .6), x, y - .3, SAU + .2, g); }
    const h = new THREE.Group(); h.position.set(.05, 2.25, SAU + .13); g.add(h); hop(1.25, 1.35, .06, .08, vl('#fffaf2', .7), 0, 0, 0, h); hop(1.25, .3, .07, .06, vl('#97a077', .7), 0, .53, 0, h); for (let i = 0; i < 20; i++) hop(.17, .14, .03, .03, vl([1, 4, 5, 11, 12, 18].includes(i) ? CHANH : '#eee0cf', .7), -.44 + (i % 5) * .22, .25 - (i / 5 | 0) * .2, .03, h);
    const n = new THREE.Group(); n.position.set(.78, 1, .1); g.add(n); hop(.3, .24, .24, .02, vl('#fffaf2', .7), 0, .12, 0, n); const m = M(new THREE.ConeGeometry(.27, .2, 4), vl(XANH, .6), 0, .34, 0, n); m.rotation.y = Math.PI / 4; E(vl('#d9a552', .25, { metalness: .4 }), -.82, 1.04, .15, .11, .09, .11, g); cayLa(-2.15, 0, -1.55, 1.2, g, '#d98f68'); denTha(0, 3.55, .75, CHANH, g); }
  // Minh: két sắt, biểu đồ, sổ sách
  { const g = P[3]; tham(4, 2.4, '#c3b5e0', g, .3); ghe('#9b8bb8', 0, 0, -.75, g); ban('#9b8bb8', g, .05); hop(1.9, 1.35, .08, .08, vl('#fffaf2', .6), .1, 2.35, SAU + .13, g); [.3, .5, .42, .72, .95].forEach((h, i) => hop(.21, h, .04, .03, vl(['#a66b40', '#d98f68', '#97a077', '#dfa394', '#9b8bb8'][i], .6), -.55 + i * .33, 1.85 + h / 2, SAU + .19, g)); ong([[-.6, 2.35, SAU + .24], [-.2, 2.5, SAU + .24], [.1, 2.45, SAU + .24], [.45, 2.75, SAU + .24], [.85, 2.92, SAU + .24]], .02, vl(DEM, .5), g);
    hop(1.05, 1.15, .9, .08, vl('#80573c', .5), 1.9, .62, -1.6, g); hop(.86, .95, .06, .06, vl('#97694a', .45), 1.9, .62, -1.13, g); vong(.17, .03, vl('#d9a552', .3, { metalness: .4 }), 1.9, .65, -1.08, g); E(vl('#ff9ab8', .6), 1.9, 1.46, -1.55, .3, .24, .22, g); E(vl('#ff7fa4', .6), 1.9, 1.45, -1.32, .09, .07, .05, g); for (const s of [-1, 1]) E(vl('#ff7fa4', .6), 1.9 + s * .14, 1.68, -1.48, .06, .08, .04, g); for (let i = 0; i < 2; i++) { hop(1.15, .07, .4, .02, vl(GODAM, .7), -1.8, 1.7 + i * .85, SAU + .3, g); for (let k = 0; k < 7; k++) hop(.11, .42 + .08 * (k % 3), .28, .02, vl(['#a66b40', CHANH, '#9b8bb8', '#d98f68', '#fffaf2'][(k + i) % 5], .7), -2.22 + k * .14, 1.96 + i * .85 + .04 * (k % 3), SAU + .3, g); }
    for (let k = 0; k < 3; k++) for (let j = 0; j <= k + 1; j++) tru(.09, .09, .045, vl('#d9a552', .3, { metalness: .4 }), .62 + k * .2, 1.03 + j * .05, .15, g, 18); hop(.3, .4, .06, .04, vl('#5b3d2c', .6), -.75, 1.04, .1, g).rotation.x = -1.45; denTha(0, 3.55, .7, '#9b8bb8', g); cayLa(-2.15, 0, -1.55, 1, g); }
  // Thảo: quầy trà và đồ cho khách
  { const g = P[4]; tham(4, 2.4, '#f0cdc0', g, .3); ghe('#dfa394', -.45, 0, -.75, g); ban('#dfa394', g, .05).position.x = -.45; cuaSo(-1.65, 2.2, 1.2, 1.2, g); hop(1.75, .95, .75, .05, vl('#fffaf2', .7), 1.55, .48, -1.75, g); hop(1.85, .85, .07, .05, vl(GODAM, .6), 1.55, .98, -1.75, g).rotation.x = Math.PI / 2; hop(.5, .6, .42, .06, vl(XANH, .4), 1.05, 1.32, -1.8, g); hop(.3, .16, .1, .03, sangDem('#fff3b8'), 1.05, 1.43, -1.57, g); tru(.09, .07, .12, '#fffaf2', 1.05, 1.08, -1.52, g); tien([[.02, 0], [.17, .02], [.2, .13], [.15, .25], [.02, .29]], vl('#fffaf2', .3), g).position.set(1.65, 1.02, -1.7); for (let i = 0; i < 2; i++) hop(1.7, .06, .36, .02, vl(GODAM, .7), 1.55, 2.05 + i * .6, SAU + .28, g); for (let i = 0; i < 6; i++) { tru(.09, .075, .17, ['#dfa394', CHANH, '#fffaf2', '#a66b40'][i % 4], .85 + i * .27, 2.17, SAU + .3, g, 16); if (i < 5) hop(.26, .2, .28, .06, vl(i % 2 ? '#fffaf2' : '#f1d3c8', .9), .95 + i * .3, 2.78, SAU + .3, g); }
    const v = new THREE.Group(); v.position.set(1.85, 0, .35); v.rotation.y = -.4; g.add(v); hop(.62, .85, .34, .1, vl('#d98f68', .6), 0, .52, 0, v); for (const y of [.35, .52, .69]) hop(.5, .03, .36, .01, vl('#c47a53', .6), 0, y, 0, v); for (const s of [-1, 1]) { tru(.02, .02, .35, '#cfbaa4', s * .13, 1.08, 0, v, 8); E(vl(DEM, .5), s * .22, .07, 0, .07, .07, .06, v); } hop(.32, .05, .05, .02, vl(DEM, .5), 0, 1.26, 0, v); tru(.12, .09, .24, '#fffaf2', .4, 1.12, .05, g); for (let i = 0; i < 6; i++) { const a = i * 1.05; E(vl(i % 2 ? '#e8bd80' : '#fffaf2', .7), .4 + Math.sin(a) * .11, 1.4 + .05 * (i % 3), .05 + Math.cos(a) * .11, .075, .07, .075, g); } denTha(-.45, 3.55, .75, '#dfa394', g); }
  // Sảnh
  { const g = P[5]; const t = tranhChu(1.7, .62, (x, w, h) => { x.fillStyle = XANH; x.beginPath(); x.moveTo(.2, 0); x.arcTo(w, 0, w, h, .2); x.arcTo(w, h, 0, h, .2); x.arcTo(0, h, 0, 0, .2); x.arcTo(0, 0, w, 0, .2); x.fill(); x.fillStyle = CHANH; x.font = '600 .4px Lexend, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('MiChi', w / 2, h / 2 + .02); }); t.material.transparent = true; t.position.set(-1.4, 1.95, SAU + .1); g.add(t); tham(2.6, 1.3, '#e8bd80', g, 1.1); hop(1.1, .42, .5, .08, vl(GODAM, .7), .9, .25, -.35, g).castShadow = true; for (let i = 0; i < 3; i++) for (const s of [0, 1]) E(vl(['#a66b40', '#dfa394', '#fffaf2'][i], .6), .55 + i * .35 + s * .13, .52, -.3, .055, .05, .12, g); cayLa(2.1, 0, .1, .95, g, XANH); denTha(0, 3.55, .5, CHANH, g); }
  // Phòng họp
  { const g = P[6]; tru(.72, .72, .09, '#fffaf2', 0, .9, .5, g, 40); tru(.09, .09, .85, '#cfbaa4', 0, .45, .5, g); tru(.42, .46, .06, '#cfbaa4', 0, .04, .5, g); const b = tranhChu(1.6, 1, (x, w, h) => { x.fillStyle = '#fffaf2'; x.fillRect(0, 0, w, h); x.fillStyle = DEM; x.font = '600 .19px Lexend, sans-serif'; x.fillText('Tuần này', .14, .28); [XANH, '#d98f68', '#97a077'].forEach((c, i) => { x.fillStyle = c; x.fillRect(.14, .42 + i * .17, .1, .1); x.fillStyle = '#d6c2ac'; x.fillRect(.32, .445 + i * .17, [1, .75, .88][i], .05); }); }); b.position.set(-1.25, 2.55, SAU + .13); g.add(b); hop(1.75, 1.15, .06, .06, vl(XANH, .6), -1.25, 2.55, SAU + .08, g); tru(.1, .08, .14, CHANH, .3, 1.02, .6, g, 18); hop(.34, .26, .03, .03, vl('#e8bd80', .7), -.25, .96, .45, g).rotation.x = -1.5; denTha(0, 3.6, .3, '#d98f68', g); }
  gopHinh(N); dungSan(canh);
}

function dungSan(canh) {
  const G = new THREE.Group(); G.position.y = -.5; canh.add(G);
  const co = '#c3c496', dat = M(new THREE.CylinderGeometry(1, .93, 1.5, 72), vl('#b58a68', .9), 0, -1.05, 1.2, G); dat.scale.set(14.6, 1, 9.3); dat.castShadow = false; const c = M(new THREE.CylinderGeometry(1, 1, .45, 72), vl(co, .95), 0, -.2, 1.2, G); c.scale.set(14.8, 1, 9.5); c.castShadow = false;
  // đồi phía sau
  [[-9.6, -3.6, 4.4, 3.5, '#b0b486'], [9.8, -3.6, 4.2, 3, '#babd90'], [0, -5.2, 8, 3.4, '#a5aa7c']].forEach(([x, z, r, h, m]) => { const o = E(vl(m, .95), x, 0, z, r, h, 2.2, G); o.castShadow = false; });
  [[-12, -1.2, 1.15], [-10.4, -2.7, 1.5], [-8.9, -4, 1.9, '#6c7957'], [-13, .8, .85], [11.9, -1.3, 1.2], [10.3, -2.9, 1.6], [9, -4.1, 1.95, '#6c7957'], [13, .7, .9], [-10.6, 1.4, .8], [11, 1.8, .75]].forEach(([x, z, k, m]) => thong(x, z < -2 ? Math.min(2.4, (-z - 1.4) * .8) : 0, z, k, G, m));
  // lối đi, bậc cửa
  for (let i = 0; i < 6; i++) { const o = tru(.62 - .03 * (i % 2), .62, .1, '#f8ecdc', Math.sin(i * .9) * .25, .07, 3.6 + i * 1.02, G, 24); o.scale.set(1.25, 1, .62); } K(3.2, .22, .8, '#f5e6d2', 0, .14, 2.85, G);
  [[-7.2, 3.1, 1.15, '#a3b3e2'], [-5.7, 3.2, 1, '#f7e3cb'], [-4.2, 3.05, .95, '#c3b5e0'], [-2.6, 3.2, .9, '#a3b3e2'], [2.6, 3.2, .9, '#f7e3cb'], [4.2, 3.05, 1, '#a3b3e2'], [5.8, 3.2, 1.05, '#c3b5e0'], [7.3, 3.1, 1.15, '#f7e3cb'], [-10.8, 4.6, 1.1, '#f7e3cb'], [11, 4.6, 1.1, '#a3b3e2'], [-1.9, 9, .8, '#c3b5e0'], [2, 9, .8, '#f7e3cb']].forEach(([x, z, k, m]) => camTu(x, z, k, m, G));
  // bếp lửa ngoài vườn
  const f = new THREE.Group(); f.position.set(-5.2, .03, 6.3); G.add(f); for (let i = 0; i < 9; i++) { const a = i * Math.PI * 2 / 9; E(vl('#b9a694', .9), Math.sin(a) * .5, .1, Math.cos(a) * .5, .18, .14, .15, f); } for (let i = 0; i < 3; i++) { const o = tru(.07, .07, .75, GODAM, 0, .13, 0, f, 10); o.rotation.set(Math.PI / 2, i * 1.05, 0, 'YXZ'); }
  for (let i = 0; i < 3; i++) { const o = M(new THREE.ConeGeometry(.24 - i * .06, .75 - i * .18, 12), new THREE.MeshBasicMaterial({ color: lin(['#d98f68', '#ffb02e', '#fff3b8'][i]) }), 0, .5 - i * .06, i * .04, f); o.castShadow = false; o.userData.dong = 1; lua.push(o); }
  // xe máy và hòm thư
  const x = new THREE.Group(); x.position.set(6.4, .03, 6); x.rotation.y = -.45; G.add(x); for (const s of [-1, 1]) { const b = vong(.3, .1, vl(DEM, .7), s * .75, .36, 0, x); tru(.12, .12, .14, '#ecdfcf', s * .75, .36, 0, x, 16).rotation.x = Math.PI / 2; } hop(.95, .3, .36, .12, vl(CHANH, .5), -.35, .72, 0, x); hop(.75, .16, .38, .07, vl(DEM, .7), -.35, .94, 0, x); hop(.8, .1, .34, .04, vl(CHANH, .5), .2, .42, 0, x); const cx = hop(.16, .95, .4, .06, vl(CHANH, .5), .66, .8, 0, x); cx.rotation.z = .25; hop(.08, .07, .85, .03, vl(DEM, .6), .52, 1.32, 0, x); E(sangDem('#fff3b8'), .7, 1.15, 0, .1, .1, .1, x); hop(.45, .4, .45, .06, vl(XANH, .6), -.95, 1.12, 0, x);
  tru(.05, .05, 1.1, TRANG, 2.5, .55, 6.4, G, 10); hop(.62, .42, .4, .12, vl(XANH, .6), 2.5, 1.25, 6.4, G); hop(.05, .26, .04, .01, vl(CHANH, .6), 2.85, 1.45, 6.4, G);
  for (const s of [-1, 1]) { tru(.04, .05, 1.7, DEM, s * 1.6, .85, 5.2, G, 10); E(sangDem('#fff3b8'), s * 1.6, 1.8, 5.2, .17, .2, .17, G); }
  gopHinh(G);
}

// Chuyển động: đi lại theo lối trong nhà, lên xuống cầu thang, việc của từng người.
const F = TANG, NUT = { L0: [-XP, 0, 1.5], C0: [0, 0, 1.5], R0: [XP, 0, 1.5], A0: [-2.1, 0, .7], a0: [-2.1, 0, -1.5], b1: [2, F, -1.5], B1: [2.1, F, .9], L1: [-XP, F, 1.5], C1: [0, F, 1.6], R1: [XP, F, 1.5], A1: [-2.1, F, .7], a1: [-2.1, F, -1.5], b2: [2, 2 * F, -1.5], B2: [2.1, 2 * F, 1.2], C2: [0, 2 * F, 1.6], V: [0, 0, 2.8], V1: [0, -.4, 4.6], VL: [-3.2, -.45, 5.2], VR: [3.6, -.45, 5] };
const NOI = 'L0-C0 C0-R0 C0-A0 A0-a0 a0-b1 b1-B1 B1-C1 L1-C1 C1-R1 C1-A1 A1-a1 a1-b2 b2-B2 B2-C2 C0-V V-V1 V1-VL V1-VR'.split(' ').map(x => x.split('-'));
function timDuong(a, b) { const q = [[a]], qua = { [a]: 1 }; while (q.length) { const p = q.shift(), n = p[p.length - 1]; if (n === b) return p; for (const [x, y] of NOI) { const k = x === n ? y : y === n ? x : 0; if (k && !qua[k]) { qua[k] = 1; q.push([...p, k]); } } } return [a]; }
// Chỗ đứng, ngồi: n nút gần nhất, via các điểm đi vòng, p vị trí, q hướng nhìn, tt tư thế, c chữ hiện ra
const banLam = (n, x, y, z, c) => ({ n, via: [[x + 1.5, y, z + 1.9], [x + 1.5, y, z]], p: [x, y, z + .02], q: 0, tt: 'ngoi', c, t: [16, 34] });
const BAN = [banLam('C2', 0, 2 * F, -.35, 'Đang gom việc'), banLam('L1', -XP - .55, F, -.75, 'Đang viết bài'), banLam('L0', -XP, 0, -.75, 'Đang trả lời khách'), banLam('R1', XP, F, -.75, 'Đang ghi sổ'), banLam('R0', XP - .45, 0, -.75, 'Đang soạn tin')];
const VIEC = [
  [{ n: 'C1', p: [-1.35, F, -.55], q: Math.PI, tt: 'chi', c: 'Xem bảng tuần này', t: [6, 9] }, { n: 'L1', p: [-XP + 1, F, 1.35], q: -1.9, tt: 'noi', c: 'Hỏi thăm Khoa', t: [6, 9] }, { n: 'R0', p: [XP - 1.7, 0, 1.4], q: .9, tt: 'noi', c: 'Nhắc Thảo gửi tin', t: [6, 9] }, { n: 'VR', p: [4.3, -.45, 4.4], q: Math.PI, tt: 'tuoi', c: 'Tưới cẩm tú cầu', t: [7, 10] }],
  [{ n: 'L1', via: [[-XP + 1.55, F, 1.4]], p: [-XP + 1.45, F, .95], q: Math.PI, tt: 'chup', c: 'Căn góc máy', t: [7, 11] }, { n: 'V1', p: [.9, -.45, 6.6], q: 2.8, tt: 'chup', c: 'Chụp ngôi nhà', t: [7, 11] }, { n: 'VR', p: [5.4, -.45, 4.5], q: 2.7, tt: 'chup', c: 'Chụp hoa', t: [6, 9] }, { n: 'C2', p: [1.2, 2 * F, 1.5], q: -2.3, tt: 'noi', c: 'Khoe bài mới', t: [6, 9] }],
  [{ n: 'L0', p: [-XP - 1.5, 0, .3], q: Math.PI, tt: 'chi', c: 'Lấy chìa khóa', t: [6, 9] }, { n: 'V', p: [.5, 0, 2.75], q: 0, tt: 'vay', c: 'Đón khách', t: [7, 10] }, { n: 'V1', p: [-.8, -.45, 5.6], q: .4, tt: 'goi', c: 'Gọi điện cho khách', t: [7, 11] }, { n: 'R1', p: [XP - 1.7, F, 1.4], q: .9, tt: 'noi', c: 'Báo đơn cho Minh', t: [6, 9] }],
  [{ n: 'R1', p: [XP + 1.8, F, .1], q: Math.PI, tt: 'chi', c: 'Mở két sắt', t: [6, 9] }, { n: 'R0', p: [XP + .7, 0, -.35], q: 2.6, tt: 'uong', c: 'Uống cà phê', t: [7, 11] }, { n: 'C1', p: [.3, F, 1.75], q: Math.PI, tt: 'noi', c: 'Tính lại số tháng này', t: [6, 9] }, { n: 'L0', p: [-XP + 1.7, 0, 1.4], q: -.9, tt: 'noi', c: 'Hỏi Linh tiền cọc', t: [6, 9] }],
  [{ n: 'R0', p: [XP + 1.3, 0, -.5], q: Math.PI, tt: 'chi', c: 'Pha trà', t: [7, 10] }, { n: 'VL', p: [-4.2, -.45, 4.4], q: Math.PI, tt: 'tuoi', c: 'Tưới cẩm tú cầu', t: [7, 10] }, { n: 'R1', p: [XP + 1.65, F, 1.3], q: -.9, tt: 'noi', c: 'Mang trà cho Minh', t: [6, 9] }, { n: 'V', p: [-.7, 0, 2.75], q: 0, tt: 'vay', c: 'Tiễn khách', t: [6, 9] }]];
// đứng vòng cung mở về phía người xem để không ai che ai
const vongTron = (n, x, y, z, r, tt, c, k) => [0, 1, 2, 3, 4].map(i => { const a = Math.PI + (2 - i) * k; return { n, p: [x + Math.sin(a) * r, y, z + Math.cos(a) * r], q: a + Math.PI, tt: tt[i % tt.length], c, t: [1e9, 1e9] }; });
const HOP = vongTron('C1', 0, F, .6, 1.4, ['noi', 'nghe'], 'Đang họp', .86), VUON = vongTron('VL', -5.2, -.45, 6.3, 1.95, ['vay', 'uong', 'noi'], 'Quây quần bên bếp lửa', .68);

const ds = NGUOI.map((o, i) => ({ i, cho: BAN[i], x: V3(...BAN[i].p), q: 0, trang: 'o', duong: [], het: 5 + i * 4.3, nhip: i * 1.7, chop: 1 + i, chao: 0, tt: 'ngoi' }));
let cheDo = 'tu do', gio = 0;
function denCho(p, cho) {
  let duong = [], tu = p.cho.n;
  if (p.trang === 'di') { const k = p.duong.findIndex(d => d.n); if (k >= 0) { duong = p.duong.slice(0, k + 1); tu = p.duong[k].n; } else duong = (p.cho.via || []).slice().reverse().map(v => ({ v })); }
  else duong = (p.cho.via || []).slice().reverse().map(v => ({ v }));
  timDuong(tu, cho.n).forEach((n, j) => { if (duong.length && duong[duong.length - 1].n === n) return; const v = NUT[n].slice(); if (/^[LCR]\d$/.test(n)) v[2] += (p.i - 2) * .11; duong.push({ v, n }); });
  (cho.via || []).forEach(v => duong.push({ v })); duong.push({ v: cho.p }); p.duong = duong; p.cho = cho; p.trang = 'di';
}
function chonViec(p) { if (p.cho !== BAN[p.i]) return denCho(p, BAN[p.i]); const l = VIEC[p.i]; p.k = ((p.k ?? p.i) + 1 + Math.floor(Math.random() * 2)) % l.length; denCho(p, l[p.k]); }
function ra(lenh) { cheDo = lenh; ds.forEach(p => { p.cho0 = 0; denCho(p, lenh === 'hop' ? HOP[p.i] : lenh === 'vuon' ? VUON[p.i] : BAN[p.i]); }); }
const dan = (a, b, t) => a + (b - a) * t, xoay = (o, x, y, z, t) => { o.rotation.x = dan(o.rotation.x, x, t); o.rotation.y = dan(o.rotation.y, y, t); o.rotation.z = dan(o.rotation.z, z, t); };
function buocNguoi(p, dt, yen) {
  const n = p.ng; p.nhip += dt; const t = p.nhip, e = Math.min(1, dt * 9); let di = false;
  if (p.trang === 'di') {
    let con = dt * 1.95; di = true;
    while (con > 0 && p.duong.length) { const d = V3(...p.duong[0].v).sub(p.x), l = d.length(); if (Math.hypot(d.x, d.z) > .02) p.dich = Math.atan2(d.x, d.z); if (l <= con) { p.x.set(...p.duong[0].v); p.duong.shift(); con -= l; } else { p.x.addScaledVector(d, con / l); con = 0; } }
    if (!p.duong.length) { p.trang = 'o'; p.dich = p.cho.q; const [a, b] = p.cho.t; p.het = gio + a + Math.random() * (b - a); }
  } else { p.dich = p.cho.q; if (cheDo === 'tu do' && !yen && gio > p.het) chonViec(p); }
  let lech = ((p.dich - p.q + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; p.q += lech * Math.min(1, dt * 8);
  const tt = di ? 'di' : p.cho.tt, ngoi = tt === 'ngoi'; p.ngoi = dan(p.ngoi ?? (ngoi ? 1 : 0), ngoi ? 1 : 0, Math.min(1, dt * 7));
  n.g.position.set(p.x.x, p.x.y + .03, p.x.z); n.g.rotation.y = p.q;
  const s = Math.sin(t * 9), tho = Math.sin(t * 2.2); n.than.position.y = 1.05 - p.ngoi * .37 + (di ? Math.abs(Math.cos(t * 9)) * .05 : tho * .008); n.than.rotation.z = di ? s * .035 : 0; n.than.rotation.x = dan(n.than.rotation.x, tt === 'nghe' ? .05 : di ? .06 : 0, e);
  n.chan.forEach(({ c, k }, j) => { const g = j ? s : -s; xoay(c, di ? g * .62 : -p.ngoi * 1.5, 0, 0, di ? 1 : e); xoay(k, di ? Math.max(0, -Math.cos(t * 9) * (j ? 1 : -1)) * .85 + .08 : p.ngoi * 1.5, 0, 0, di ? 1 : e); });
  const T = n.tay, go = Math.sin(t * 13 + p.i) * .07; let a = [[.03, 0, -.14, -.22], [.03, 0, .14, -.22]]; // trái, phải: vai x,y,z và khuỷu
  if (di) a = [[s * .6, 0, -.12, -.45], [-s * .6, 0, .12, -.45]];
  if (ngoi) a = [[-.72 + go, 0, .12, -.95], [-.72 - go, 0, -.12, -.95]];
  if (tt === 'chi') a = [[.03, 0, -.14, -.22], [-2 + Math.sin(t * 2.4) * .22, 0, .1, -.35]];
  if (tt === 'noi') a = [[-.35 + Math.sin(t * 3.1) * .22, 0, -.2, -1.2], [-.35 + Math.sin(t * 2.6 + 1) * .25, 0, .2, -1.15]];
  if (tt === 'nghe') a = [[-.55, 0, .35, -1.45], [-.55, 0, -.35, -1.45]];
  if (tt === 'chup') a = [[-1.05, 0, .28, -1.25], [-1.05, 0, -.28, -1.25]];
  if (tt === 'goi') a = [[.05, 0, -.2, -.5], [-.95, 0, .45, -2.15]];
  if (tt === 'uong') a = [[.03, 0, -.14, -.22], [-.75 - .35 * Math.max(0, Math.sin(t * .9)), 0, -.05, -1.35]];
  if (tt === 'tuoi') a = [[.03, 0, -.14, -.22], [-.8 + Math.sin(t * 1.6) * .1, Math.sin(t * .8) * .3, 0, -.55]];
  if (tt === 'vay' || p.chao > 0) a = [a[0], [.1, 0, 2.55 + Math.sin(t * 9) * .22, -.35]];
  T.forEach(({ v, k }, j) => { xoay(v, a[j][0], a[j][1], a[j][2], e); k.rotation.x = dan(k.rotation.x, a[j][3], e); });
  p.chao -= dt; const nhay = p.chao > 1.2 && !ngoi ? Math.abs(Math.sin((p.chao - 1.2) * 7)) * .3 : 0; n.g.position.y += nhay;
  xoay(n.dau, ngoi && p.chao <= 0 ? .1 + tho * .02 : tt === 'tuoi' ? .25 : tt === 'chup' ? .06 : tho * .025, di ? 0 : Math.sin(t * .55) * (p.chao > 0 ? 0 : .22), Math.sin(t * .8) * .03, e);
  p.chop -= dt; const m = p.chop < .12 ? .12 : 1; if (p.chop < 0) p.chop = 2.2 + Math.random() * 3; n.mat.forEach(x => x.scale.y = m); if (n.duoi) n.duoi.rotation.z = .15 + (di ? s * .22 : tho * .05);
  n.do && Object.entries(n.do).forEach(([k, o]) => o.visible = k === tt);
}

// Khung cảnh: máy quay, ánh sáng ngày đêm, nhãn tên, bấm chọn.
const LAM = [
  ['Gom báo cáo cả nhà', 'Báo việc gấp, việc quên', 'Xem lịch 7 ngày tới'], ['Viết bài fanpage', 'Chụp và chọn ảnh', 'Lên lịch đăng'], ['Tìm phòng cho khách', 'Báo căn còn trống', 'Xác nhận và ghi booking'], ['Ghi doanh thu, chi phí', 'Tính lợi nhuận từng nhà', 'Theo dõi khách còn nợ'], ['Nhắn khách sắp đến', 'Hỏi thăm khách đang ở', 'Xin đánh giá sau khi về']];
const TENP = ['Gác mái', 'Lầu, bên trái', 'Tầng trệt, bên trái', 'Lầu, bên phải', 'Tầng trệt, bên phải'];
// goc: khung chứa nhà. o.nho: nằm gọn trong trang app, chạm người thì gọi o.moPhong(i), vuốt trang vẫn cuộn được.
function dungCanh(goc, o0 = {}) {
  goc.classList.add('nha3d'); goc.classList.toggle('nho', !!o0.nho); let nho = !!o0.nho, nghi = false;
  goc.innerHTML = `<div class="n-nhans"></div><div class="n-tren"><button data-l="hop" aria-pressed="false">Cả nhà họp</button><button data-l="vuon" aria-pressed="false">Ra vườn</button><button class="n-dem" aria-pressed="false">Ban đêm</button>${o0.moPhong ? '<button class="n-dong">Đóng</button>' : ''}</div><section class="n-the" hidden aria-live="polite"></section><div class="n-duoi" role="group" aria-label="Chọn phòng"></div>`;
  const $ = s => goc.querySelector(s), $$ = s => goc.querySelectorAll(s);
  const yen = matchMedia('(prefers-reduced-motion:reduce)').matches; let r;
  try { r = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { goc.innerHTML = ''; return null; }
  r.setPixelRatio(Math.min(devicePixelRatio || 1, nho ? 1.5 : 1.75)); r.outputEncoding = THREE.sRGBEncoding; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; goc.prepend(r.domElement);
  const canh = new THREE.Scene(), cam = new THREE.PerspectiveCamera(22, 1, 1, 160), troiS = new THREE.HemisphereLight(0xffffff, 0xd9c7b0, .74), nang = new THREE.DirectionalLight(0xfff2dc, .62), phu = new THREE.DirectionalLight(0xdfe8ff, .16);
  nang.position.set(-9, 15, 22); nang.castShadow = true; nang.shadow.mapSize.set(...(innerWidth <= 760 ? [1024, 1024] : [2048, 2048])); Object.assign(nang.shadow.camera, { left: -16, right: 16, top: 15, bottom: -13, near: 4, far: 60 }); nang.shadow.bias = -.0004; nang.shadow.normalBias = .035; nang.shadow.radius = 3; phu.position.set(12, 6, 10); canh.add(troiS, nang, phu);
  dungNha(canh);
  const den = PHONG.map(([x, y]) => { const l = new THREE.PointLight(0xffdf9e, 0, 7.5, 1.6); l.position.set(x, y + 2.5, 1.2); l.visible = false; canh.add(l); return l; }), denLua = new THREE.PointLight(0xff8a3d, 0, 9, 1.6); denLua.position.set(-5.2, .7, 6.3); denLua.visible = false; canh.add(denLua);
  // mây, khói, trăng sao
  const may = new THREE.Group(); canh.add(may); const mMay = new THREE.MeshBasicMaterial({ color: 0xfffaf2 }); for (const [x, y, k] of [[-15, 11.5, 1.2], [14, 12.5, 1], [4, 16.5, .8], [-6, 18, .7]]) { const g = new THREE.Group(); g.position.set(x, y, -9); g.scale.setScalar(k); [[0, 0, 1], [1.1, -.1, .75], [-1.1, -.12, .7], [.45, .45, .7]].forEach(([a, b, c]) => { const o = new THREE.Mesh(new THREE.SphereGeometry(c, 20, 14), mMay); o.position.set(a, b, 0); o.scale.y = .72; g.add(o); }); may.add(g); }
  const sao = new THREE.Group(); sao.visible = false; canh.add(sao); const mSao = new THREE.MeshBasicMaterial({ color: 0xfff6cf }); for (let i = 0; i < 46; i++) { const o = new THREE.Mesh(new THREE.SphereGeometry(.045 + .04 * (i % 3) / 2, 8, 6), mSao); o.position.set(-24 + (i * 7.31) % 48, 5 + (i * 3.77) % 16, -13); sao.add(o); } const trang = new THREE.Mesh(new THREE.SphereGeometry(1.15, 30, 20), mSao); trang.position.set(14, 11.5, -12); sao.add(trang);
  const khoi = [0, 1, 2, 3].map(i => { const o = new THREE.Mesh(new THREE.SphereGeometry(.3, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true })); canh.add(o); o.userData.t = i / 4; return o; });
  // người và đồ cầm tay theo tư thế
  const bam = []; ds.forEach(p => {
    const n = p.ng = lamNguoi(p.i); canh.add(n.g); n.do = {}; const them = (k, f) => { const g = new THREE.Group(); g.position.set(0, -.4, .04); f(g); g.visible = false; g.traverse(o => o.castShadow = true); n.tay[1].k.add(g); n.do[k] = g; };
    them('uong', g => { tru(.09, .075, .17, '#ffffff', 0, -.02, .08, g, 18).rotation.x = 1.6; }); them('goi', g => { hop(.13, .27, .035, .03, vl('#522b16', .4), 0, -.02, .07, g); }); them('tuoi', g => { g.rotation.x = 1.3; const m = vl(CHANH, .5); tru(.15, .17, .27, m, 0, -.1, .1, g); const v = tru(.025, .035, .42, m, 0, -.02, .38, g, 10); v.rotation.x = 1; });
    const h = new THREE.Mesh(new THREE.CylinderGeometry(.6, .6, 3, 8), new THREE.MeshBasicMaterial({ visible: false })); h.position.y = 1.5; h.userData.i = p.i; n.g.add(h); bam.push(h);
    const b = p.nhan = document.createElement('button'); b.className = 'n-nhan'; b.innerHTML = `<b>${NGUOI[p.i].ten}</b><span></span>`; b.onclick = () => cham(p.i); $('.n-nhans').append(b);
  });
  $('.n-duoi').innerHTML = `<button data-i="-1" aria-pressed="true"><b>Cả nhà</b><span>Nhìn hết</span></button>` + NGUOI.map((o, i) => `<button data-i="${i}" aria-pressed="false"><b>${o.ten}</b><span>${o.vai}</span></button>`).join('');
  $('.n-duoi').onclick = e => { const b = e.target.closest('button'); if (b) chon(+b.dataset.i); };
  let ai = -1, dem = 0, demDich = 0, W = 1, H = 1, yaw = 0, pit = .13, yawD = 0, pitD = .13, zoom = 1, zoomD = 1; const nhin = V3(0, 6, 0); let xa = 60;
  function chon(i) { ai = i; zoomD = 1; yawD = 0; pitD = i < 0 ? .13 : .1; $$('.n-duoi button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.i === i)); const t = $('.n-the'); t.hidden = i < 0; if (i < 0) return; const p = ds[i], o = NGUOI[i]; p.chao = 2.2;
    t.innerHTML = `<button class="x" aria-label="Đóng">×</button><h2>${o.ten}</h2><p>${o.vai}, ${TENP[i].toLowerCase()}</p><p class="dang"></p><ul>${LAM[i].map(x => `<li>${x}</li>`).join('')}</ul><div class="hang"><button class="chao">Vẫy chào</button>${o0.moPhong ? '<button class="vao">Vào phòng</button>' : '<a href="https://phuocph279.github.io/michi-lich-trong/michi/" target="_blank" rel="noopener">Mở app</a>'}</div>`; t.querySelector('.x').onclick = () => chon(-1); t.querySelector('.chao').onclick = () => p.chao = 2.2; if (o0.moPhong) t.querySelector('.vao').onclick = () => { o0.dong(); o0.moPhong(i); }; chuThe = ''; }
  const cham = i => nho ? o0.moPhong(i) : chon(i);
  let chuThe = '';
  $$('[data-l]').forEach(b => b.onclick = () => { const bat = cheDo !== b.dataset.l; ra(bat ? b.dataset.l : 'tu do'); $$('[data-l]').forEach(x => x.setAttribute('aria-pressed', x === b && bat)); chon(-1); if (yen) ds.forEach(p => { p.x.set(...p.cho.p); p.duong = []; p.q = p.cho.q; }); });
  function doiDem(b) { demDich = b ? 1 : 0; $('.n-dem').setAttribute('aria-pressed', !!b); goc.classList.toggle('dem', !!b); [...den, denLua].forEach(l => l.visible = !!b); sao.visible = !!b; if (yen) dem = demDich; }
  $('.n-dem').onclick = () => doiDem(!demDich);
  // kéo để xoay, lăn chuột hoặc chụm tay để phóng, chạm để chọn
  const cv = r.domElement, ngon = new Map(); let di = 0, chum = 0;
  cv.onpointerdown = e => { if (nho) { ngon.set(e.pointerId, [e.clientX, e.clientY]); di = 0; return; } cv.setPointerCapture(e.pointerId); ngon.set(e.pointerId, [e.clientX, e.clientY]); di = 0; chum = 0; };
  cv.onpointermove = e => { const o = ngon.get(e.pointerId); if (!o) return; const dx = e.clientX - o[0], dy = e.clientY - o[1]; if (nho) { di = Math.max(di, Math.abs(dx) + Math.abs(dy)); return; } ngon.set(e.pointerId, [e.clientX, e.clientY]); if (ngon.size === 2) { const [a, b] = [...ngon.values()], k = Math.hypot(a[0] - b[0], a[1] - b[1]); if (chum) zoomD = Math.min(2.6, Math.max(.75, zoomD * k / chum)); chum = k; di = 99; return; } di += Math.abs(dx) + Math.abs(dy); yawD = Math.min(.62, Math.max(-.62, yawD - dx * .004)); pitD = Math.min(.5, Math.max(.02, pitD + dy * .003)); };
  cv.onpointerup = cv.onpointercancel = e => { ngon.delete(e.pointerId); chum = 0; if (e.type === 'pointerup' && di < 8) { const c = new THREE.Raycaster(); const k = cv.getBoundingClientRect(); c.setFromCamera(new THREE.Vector2((e.clientX - k.left) / W * 2 - 1, 1 - (e.clientY - k.top) / H * 2), cam); const t = c.intersectObjects(bam)[0]; if (t) cham(t.object.userData.i); } };
  cv.addEventListener('wheel', e => { if (nho) return; e.preventDefault(); zoomD = Math.min(2.6, Math.max(.75, zoomD * Math.exp(-e.deltaY * .001))); }, { passive: false }); addEventListener('keydown', e => { if (e.key === 'Escape' && !nho) { if (ai >= 0) chon(-1); else if (o0.dong) o0.dong(); } });
  const co = () => { const w = goc.clientWidth, h = goc.clientHeight; if (!w || !h || w === W && h === H) return; W = w; H = h; r.setSize(W, H); cam.aspect = W / H; goc.classList.toggle('xa', nho || W <= 760 && ai < 0); dau = true; };
  const M1 = [lin('#ffffff'), lin('#d9b79c')], M2 = [lin('#d9c7b0'), lin('#5c3d2b')], M3 = [lin('#fff2dc'), lin('#e3bb98')], M4 = [lin('#d3e0e4'), lin('#6d4c3a')], M5 = [lin('#ffffff'), lin('#7d5d4a')], v = V3(0, 0, 0); let dau = true; co(); new ResizeObserver(co).observe(goc);
  function ve(dt) {
    gio += dt; ds.forEach(p => buocNguoi(p, dt, yen));
    const e = dau ? 1 : 1 - Math.exp(-dt * 4.2), hep = W <= 760; dau = false; dem = dan(dem, demDich, yen ? 1 : 1 - Math.exp(-dt * 3));
    may.visible = !nho; troiS.color.lerpColors(M1[0], M1[1], dem); troiS.groundColor.lerpColors(M2[0], M2[1], dem); troiS.intensity = dan(.74, .34, dem); nang.color.lerpColors(M3[0], M3[1], dem); nang.intensity = dan(.62, .14, dem); phu.intensity = dan(.16, .05, dem); troi.color.lerpColors(M4[0], M4[1], dem); mMay.color.lerpColors(M5[0], M5[1], dem); mo.forEach(m => m.emissiveIntensity = dan(.25, 1, dem)); den.forEach(l => l.intensity = dem * 1.7); denLua.intensity = dem * (1.3 + .25 * Math.sin(gio * 11));
    if (!yen) { may.children.forEach((g, i) => { g.position.x += dt * (.16 + i * .03); if (g.position.x > 24) g.position.x = -24; }); dungDua.forEach((g, i) => g.rotation.z = Math.sin(gio * 1.1 + i) * .035); lua.forEach((o, i) => { o.scale.set(1 + .1 * Math.sin(gio * 9 + i), 1 + .16 * Math.sin(gio * 12 + i * 2), 1); }); }
    khoi.forEach(o => { if (!yen) o.userData.t = (o.userData.t + dt * .16) % 1; const t = o.userData.t; o.position.set(2.5 + Math.sin(t * 5) * .3 + t * .7, 13.2 + t * 2.8, -1.5); o.scale.setScalar(.5 + t * 1.3); o.material.opacity = (1 - t) * .75 * (1 - dem * .6); });
    // máy quay
    const k = Math.tan(cam.fov * Math.PI / 360); let tx, ty, tz, d;
    if (ai < 0) { const rong = hep ? 18.8 : 25, cao = hep ? 19 : 19.4; tx = 0; tz = 0; if (cheDo === 'vuon') { ty = hep ? 5 : 4.6; } else ty = hep ? 5.6 : 5.5; d = Math.max(rong / 2 / k / cam.aspect, cao / 2 / k); if (nho) { ty = 5.35; d = Math.max(17.6 / 2 / k / cam.aspect, 15.9 / 2 / k); } if (cheDo !== 'tu do' && ds.filter(p => p.trang === 'o').length === 5) { const h = cheDo === 'hop'; tx = h ? 0 : -4.6; ty = h ? F + 1.75 : 1.6; tz = h ? .6 : 5.5; d = Math.max((h ? 5.6 : 6.6) / 2 / k / cam.aspect, (h ? 6 : 8) / 2 / k); } }
    else { const p = ds[ai], px = p.x; tx = px.x; ty = px.y + (hep ? .9 : 1.75); tz = px.z; d = Math.max((hep ? 4.6 : 7.4) / 2 / k / cam.aspect, (hep ? 7 : 5.4) / 2 / k); if (!hep) tx += d * k * cam.aspect * .16; }
    nhin.x = dan(nhin.x, tx, e); nhin.y = dan(nhin.y, ty, e); nhin.z = dan(nhin.z, tz, e); xa = dan(xa, d, e); yaw = dan(yaw, yawD, e); pit = dan(pit, pitD, e); zoom = dan(zoom, zoomD, e); const D = xa / zoom;
    cam.position.set(nhin.x + Math.sin(yaw) * Math.cos(pit) * D, nhin.y + Math.sin(pit) * D, nhin.z + Math.cos(yaw) * Math.cos(pit) * D); cam.lookAt(nhin); cam.near = Math.max(1, D - 25); cam.far = D + 40; cam.updateProjectionMatrix(); r.render(canh, cam);
    goc.classList.toggle('xa', nho || hep && ai < 0);
    ds.forEach(p => { v.set(p.x.x, p.x.y + 3.38 - (p.ngoi || 0) * .37, p.x.z).project(cam); const b = p.nhan, chu = p.trang === 'di' ? 'Đang đi' : p.cho.c; if (p.chu !== chu) { p.chu = chu; b.lastChild.textContent = chu; } b.style.transform = `translate(${(v.x + 1) / 2 * W}px,${(1 - v.y) / 2 * H}px) translate(-50%,-100%)`; b.hidden = ai >= 0 && ai !== p.i || Math.abs(v.x) > 1; b.classList.toggle('on', ai === p.i); b.classList.toggle('gon', cheDo !== 'tu do' && p.trang === 'o'); });
    if (ai >= 0 && ds[ai].chu !== chuThe) $('.n-the .dang').textContent = chuThe = ds[ai].chu;
  }
  let cu = performance.now(), xong = false; function lap(t) { requestAnimationFrame(lap); if (nghi || document.hidden || !W || !goc.isConnected) { cu = t; return; } if (nho && t - cu < 30) return; const dt = Math.min(.05, Math.max(0, (t - cu) / 1000)); cu = t; ve(dt); if (!xong) { xong = true; o0.xong && o0.xong(); } }
  if (o0.dem) { doiDem(true); dem = 1; } if (o0.moPhong) $('.n-dong').onclick = () => o0.dong();
  requestAnimationFrame(lap);
  return { chon, ra, doiDem, tua: s => { for (let i = 0; i < s * 20; i++) { gio += .05; ds.forEach(p => buocNguoi(p, .05, yen)); } dau = true; ve(.05); }, quay: (a, b) => { yawD = a; pitD = b; }, ds, r,
    nghi: b => { nghi = b; }, thuGon: b => { nho = b; goc.classList.toggle('nho', b); chon(-1); if (b) { zoomD = 1; ra('tu do'); $$('[data-l]').forEach(x => x.setAttribute('aria-pressed', false)); } co(); dau = true; } };
}

return { dungCanh };
})();
