// Nhà MiChi 3D ở trang chủ. Giữ một khung duy nhất, mỗi lần vẽ lại trang chủ thì gắn khung đó vào chỗ cũ.
// Tải sau khi trang đã hiện; máy không mở được 3D thì vẫn thấy hình 5 bạn.
let nha3d = null, khungNha = null, taiNha = null, nhaXong = false;
const themJs = u => new Promise((ok, loi) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = loi; document.head.append(s); });
function ganNha() {
  const o = $('#o3d');
  if (!o) { if (nha3d) nha3d.nghi(true); return; }
  if (khungNha) { o.append(khungNha); if (nhaXong) o.classList.add('co'); if (nha3d) { nha3d.nghi(false); xemNha.disconnect(); xemNha.observe(o); } return; }
  if (taiNha) return;
  taiNha = new Promise(r => setTimeout(r, 300)).then(() => themJs('three.min.js')).then(() => themJs('nha3d.js')).then(() => document.fonts.load('600 40px Lexend', 'MiChi Tuần').catch(() => { })).then(() => {
    const k = document.createElement('div'), cho = $('#o3d') || document.body.appendChild(Object.assign(document.createElement('div'), { hidden: true }));
    cho.append(k);
    nha3d = NHA3D.dungCanh(k, { nho: true, dem: matchMedia('(prefers-color-scheme:dark)').matches, moPhong: i => moPhong(i), dong: dongNha, xong: () => { nhaXong = true; k.classList.add('hien'); $('#o3d')?.classList.add('co'); } });
    if (!nha3d) { k.remove(); return; }
    khungNha = k; ganNha();
  }).catch(() => { });
}
const xemNha = new IntersectionObserver(e => { if (nha3d && !document.body.classList.contains('to')) nha3d.nghi(!e[e.length - 1].isIntersecting); });
function moRongNha() { if (!nha3d) return; document.body.classList.add('to'); nha3d.thuGon(false); nha3d.nghi(false); try { history.pushState({ nha: 1 }, ''); } catch (e) { } khungNha.querySelector('.n-dong').focus(); }
function thuNha() { if (!document.body.classList.contains('to')) return; document.body.classList.remove('to'); nha3d.thuGon(true); veLaiNen(); }
function dongNha() { thuNha(); if (history.state && history.state.nha) history.back(); }
addEventListener('popstate', thuNha);
