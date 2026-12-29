// Phòng Tài chính (Minh). Mục 1: ghi khoản chi, đọc ghi trang "Chi phí" của Sổ thu chi qua cổng booking (chung mã với mục Booking).
// Số tiền chỉ giữ trong lúc mở app, không lưu vào máy.
const TEN_PHAN = { 'Căn đối tác': 'MiChi in Đà Lạt', 'Chung': 'Chung' }; // tên trong sổ -> tên anh Phước đặt
const PHAN_CHI = ['MiChi Cottage', 'MiChi Maison', 'Căn đối tác', 'Chung'];
const tenPhan = p => TEN_PHAN[p] || p || 'Chưa chọn';
let mc = null, mcLuc = null, mcDang = false, mcLoi = '', mcThang = '', mcPhan = '', mcForm = null, mcLuu = false, mcTrung = null;

async function goiChi(lenh, d) {
  try { return await goiBK(lenh, d); }
  catch (e) {
    if (e.message === 'Lệnh không hợp lệ') throw new Error('Sổ chưa được gắn phần khoản chi.');
    if (lenh === 'taiChi' && /^Mất mạng/.test(e.message)) throw new Error('Không kết nối được sổ, kiểm tra mạng rồi thử lại.');
    throw e;
  }
}
async function taiChi() {
  if (mcDang || !maBK()) return;
  mcDang = true; mcLoi = ''; veChiNen();
  try { mc = await goiChi('taiChi'); mcLuc = new Date(); } catch (e) { mcLoi = e.message; if (!maBK()) mc = null; }
  mcDang = false; veChiNen();
}
function veChiNen() { if (man === 'minh') veLaiNen(); }
function moMinh() {
  mcThang = mcThang || iso(homNay()).slice(0, 7);
  if (!mc || Date.now() - mcLuc > 5 * 60e3) taiChi();
  moMan('minh');
}
async function nhapMaChi() { const m = $('#oMaChi').value.trim(); if (!m) return; localStorage.setItem('bk-ma', m); $('#oMaChi').blur(); await taiChi(); veLai(); }

// ====================== TÍNH ======================
const soThang = s => { const [y, m] = s.split('-').map(Number); return y * 12 + m; };
const lechThang = (s, n) => { const t = soThang(s) - 1 + n; return `${Math.floor(t / 12)}-${pad(t % 12 + 1)}`; };
const nhanThang = s => { const [y, m] = s.split('-').map(Number); return `Tháng ${m}/${y}`; };
const chiaMay = d => Math.max(1, Number(d.thang) || 1);
const chiThang = t => mc.ds.filter(d => d.ngay.slice(0, 7) === t);
const chiLoi = d => d.kiemTra && d.kiemTra !== 'OK';
const cong = ds => ds.reduce((a, d) => a + (Number(d.tien) || 0), 0);
// Phần tính vào lãi lỗ của tháng: khoản trả trước được chia đều từ tháng chi trở đi, giống công thức trong sổ
function vaoLaiLo(t) {
  const m = soThang(t);
  return Math.round(mc.ds.reduce((a, d) => {
    if (!d.ngay || typeof d.tien !== 'number') return a;
    const dau = soThang(d.ngay.slice(0, 7)), n = chiaMay(d);
    return m >= dau && m < dau + n ? a + d.tien / n : a;
  }, 0));
}

// ====================== DANH SÁCH ======================
function theChi(d) {
  const n = chiaMay(d);
  return `<button class="mucdong" onclick="moChi(${d.dong})"><span class="g"><b>${h(d.noiDung || d.nhom || '(chưa ghi nội dung)')}</b><small>${d.ngay ? dm(tuIso(d.ngay)) : 'Chưa có ngày'}, ${h(tenPhan(d.cho))}${d.noiDung && d.nhom ? ', ' + h(d.nhom) : ''}</small>
    ${n > 1 ? `<small>Chia ${n} tháng, mỗi tháng ${vnd(Math.round(d.tien / n))}</small>` : ''}${chiLoi(d) ? `<small class="thieu">${h(d.kiemTra)}</small>` : ''}</span><b class="sotien">${typeof d.tien === 'number' ? vnd(d.tien) : '?'}</b></button>`;
}
function veDsChi() {
  const dau = `<div class="hang"><button class="nut chinh" onclick="moChi(0)" ${mc ? '' : 'disabled'}>Thêm khoản chi</button><button class="nut" onclick="taiChi()" ${mcDang ? 'disabled' : ''}>${mcDang ? 'Đang tải…' : 'Tải lại'}</button>${mcLuc ? `<span class="mo nho">Lúc ${pad(mcLuc.getHours())}:${pad(mcLuc.getMinutes())}</span>` : ''}</div>${mcLoi ? `<p class="baoloi" style="margin-top:12px">${h(mcLoi)}</p>` : ''}`;
  if (!mc) return dau + (mcDang ? '<p class="mo" style="margin-top:20px">Đang mở sổ, chờ vài giây.</p>' : '');
  const ds = chiThang(mcThang), lo = vaoLaiLo(mcThang), tong = cong(ds);
  const xem = ds.filter(d => !mcPhan || d.cho === mcPhan).sort((a, b) => b.ngay.localeCompare(a.ngay) || b.dong - a.dong);
  const khongNgay = mc.ds.filter(d => !d.ngay);
  return `${dau}<div class="chonthang"><button class="nut" aria-label="Tháng trước" onclick="mcThang=lechThang(mcThang,-1);veLai()">‹</button><h3>${nhanThang(mcThang)}</h3><button class="nut" aria-label="Tháng sau" onclick="mcThang=lechThang(mcThang,1);veLai()">›</button></div>
    <p class="tongchi"><b>${vnd(tong)}</b>đã chi trong tháng</p>
    ${lo !== tong ? `<p class="mo nho">Tính vào lãi lỗ tháng này: ${vnd(lo)}, vì có khoản trả trước được chia đều nhiều tháng.</p>` : ''}
    <div class="phanchi" role="group" aria-label="Xem theo phần">${PHAN_CHI.map(p => `<button aria-pressed="${mcPhan === p}" onclick="mcPhan=mcPhan==='${p}'?'':'${p}';veLai()">${h(tenPhan(p))}<b>${vnd(cong(ds.filter(d => d.cho === p)))}</b></button>`).join('')}</div>
    ${mcPhan ? `<p class="mo nho" style="margin-top:10px">Đang xem riêng ${h(tenPhan(mcPhan))}. Bấm lại ô đó để xem tất cả.</p>` : ''}
    <div class="dsphong" style="margin-top:10px">${xem.map(theChi).join('') || '<p class="mo" style="margin-top:14px">Chưa có khoản chi nào.</p>'}</div>
    ${khongNgay.length ? `<h3>Chưa có ngày chi</h3>${khongNgay.map(theChi).join('')}` : ''}`;
}

// ====================== THÊM, SỬA ======================
function moChi(dong) {
  const d = dong ? mc.ds.find(x => x.dong === dong) : null; mcTrung = null;
  const nay = iso(homNay());
  mcForm = { dong: 0, dauVan: '', ngay: mcThang === nay.slice(0, 7) ? nay : mcThang + '-01', cho: mcPhan, nhom: '', noiDung: '', tien: '', thang: '', cach: '', ghiChu: '', ...(d || {}) };
  if (typeof mcForm.tien === 'number') mcForm.tien = mcForm.tien.toLocaleString('vi-VN');
  mcForm.thang = String(mcForm.thang);
  veLai(); scrollTo(0, 0);
}
function tinhChi(f) {
  const sai = [], s = String(f.tien).trim(), so = s === '0' ? 0 : docTien(s), th = f.thang.trim();
  if (!s) sai.push('Chưa có số tiền.');
  else if (so === null) sai.push('Số tiền chưa rõ, gõ kiểu 850.000, 500k hoặc 2tr5.');
  if (!f.cho) sai.push('Chưa chọn tính cho phần nào.');
  if (!f.nhom) sai.push('Chưa chọn nhóm chi.');
  if (!f.ngay) sai.push('Chưa có ngày chi.');
  if (th && (!/^\d+$/.test(th) || +th < 1 || +th > 60)) sai.push('Số tháng chia đều từ 1 đến 60.');
  return { sai, so, thang: th && /^\d+$/.test(th) ? +th : '' };
}
function xemFormChi() {
  const f = mcForm, t = tinhChi(f), n = t.thang || 1;
  return `${t.so !== null ? `<p class="tongchi"><b>${vnd(t.so)}</b>${n > 1 && n <= 60 && f.ngay ? `chia ${n} tháng, mỗi tháng ${vnd(Math.round(t.so / n))}, từ ${nhanThang(f.ngay.slice(0, 7)).toLowerCase()} đến ${nhanThang(lechThang(f.ngay.slice(0, 7), n - 1)).toLowerCase()}` : ''}</p>` : ''}
    ${f.cho === 'Căn đối tác' ? '<p class="luuy">Tiền trả chủ nhà và hoa hồng ghi trong đơn ở mục Booking của Linh, không ghi lại ở đây kẻo trừ hai lần.</p>' : ''}
    ${mcTrung ? `<div class="baoloi" style="margin-top:12px">Sổ đã có khoản giống vậy: ${mcTrung.map(x => `${dm(tuIso(x.ngay))}, ${h(x.noiDung || x.nhom)}, ${vnd(x.tien)}`).join('; ')}. Nếu đúng là hai khoản khác nhau thì bấm Vẫn lưu.</div>` : ''}
    ${t.sai.length ? `<p class="mo" style="margin-top:14px">${t.sai.map(h).join(' ')}</p>` : ''}
    <div class="nuts"><button class="chinhto" onclick="dongChi()" ${mcLuu ? 'disabled' : ''}>Quay lại</button><button class="chinhto c" onclick="luuChi(${!!mcTrung})" ${t.sai.length || mcLuu ? 'disabled' : ''}>${mcLuu ? 'Đang lưu…' : mcTrung ? 'Vẫn lưu' : 'Lưu vào sổ'}</button></div>`;
}
function veFormChi() {
  const f = mcForm, c = mc.chon;
  const o = (k, n, them = '') => `<label class="tr">${n}<input type="text" autocomplete="off" value="${h(f[k])}" oninput="suaChi('${k}',this.value)" ${them}></label>`;
  const ch = (k, n, ds, trong) => `<label class="tr">${n}<select onchange="suaChi('${k}',this.value)"><option value="">${trong}</option>${(f[k] && !ds.includes(f[k]) ? [f[k], ...ds] : ds).map(x => `<option ${f[k] === x ? 'selected' : ''}>${h(x)}</option>`).join('')}</select></label>`;
  return `<h3 style="margin-top:0">${f.dong ? 'Sửa khoản chi' : 'Thêm khoản chi'}</h3>
    <div class="oxn"><div class="ca">${o('tien', 'Số tiền', 'placeholder="Ví dụ 850.000 hoặc 2tr5"')}</div>
    <div class="ca"><span class="mo nho">Tính cho</span><div class="phanchi chon" role="group" aria-label="Tính cho">${PHAN_CHI.map(p => `<button aria-pressed="${f.cho === p}" onclick="chonPhan(this,'${p}')">${h(tenPhan(p))}</button>`).join('')}</div></div>
    ${ch('nhom', 'Nhóm chi', c.nhom, 'Chọn')}<label class="tr">Ngày chi<input type="date" value="${h(f.ngay)}" onchange="suaChi('ngay',this.value)"></label>
    <div class="ca">${o('noiDung', 'Nội dung')}</div>
    ${o('thang', 'Chia đều mấy tháng', 'inputmode="numeric" placeholder="Để trống nếu 1"')}${ch('cach', 'Cách trả', c.cach, 'Chưa ghi')}
    <div class="ca">${o('ghiChu', 'Ghi chú')}</div></div>
    <p class="mo nho" style="margin-top:8px">Chọn Chung khi khoản này dùng cho nhiều phần. Tiền trả trước, như tiền nhà 6 tháng, thì điền 6 ở ô chia đều.${f.dong ? ' Ghi nhầm khoản này thì sửa số tiền về 0.' : ''}</p>
    <div id="xemChi">${xemFormChi()}</div>`;
}
function chonPhan(nut, p) { nut.parentElement.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === nut)); suaChi('cho', p); }
function suaChi(k, v) { mcForm[k] = v; mcTrung = null; veTomChi(); }
function veTomChi() { const e = $('#xemChi'); if (e) e.innerHTML = xemFormChi(); }
function dongChi() { mcForm = null; mcTrung = null; veLai(); scrollTo(0, 0); }
async function luuChi(boQua) {
  const t = tinhChi(mcForm); if (t.sai.length || mcLuu) return;
  mcLuu = true; veTomChi();
  const { dong, dauVan } = mcForm, chi = { ...mcForm, tien: t.so, thang: t.thang };
  try {
    const j = await goiChi(dong ? 'suaChi' : 'themChi', { chi, dong, dauVan, boQuaTrung: boQua });
    mcLuu = false;
    if (j.trung) { mcTrung = j.trung; return veTomChi(); }
    if (mc) { const i = mc.ds.findIndex(x => x.dong === j.chi.dong); i >= 0 ? mc.ds[i] = j.chi : mc.ds.push(j.chi); }
    if (j.chi.ngay) mcThang = j.chi.ngay.slice(0, 7);
    if (mcPhan && mcPhan !== j.chi.cho) mcPhan = '';
    mcForm = null; mcTrung = null; if (man === 'minh') { veLai(); scrollTo(0, 0); }
    toast('Đã lưu vào sổ', 'tot');
  } catch (e) { mcLuu = false; if (man === 'minh') { if (maBK()) veTomChi(); else veLai(); } toast(e.message, 'loi'); }
}

function veMinh() {
  const than = !maBK() ? `<h3 style="margin-top:0">Nhập mã booking</h3><p class="mo">Dùng chung mã với mục Booking của Linh. Anh lấy trong Sổ thu chi, menu App MiChi.</p>${mcLoi ? `<p class="baoloi" style="margin-top:12px">${h(mcLoi)}</p>` : ''}
    <input type="password" id="oMaChi" aria-label="Mã booking" autocomplete="off" autocapitalize="off" spellcheck="false" style="width:100%;margin-top:12px"><button class="chinhto c" style="margin-top:12px" onclick="nhapMaChi()">Mở sổ chi</button>`
    : mcForm && mc ? veFormChi() : veDsChi();
  return `<button class="lui" onclick="moMan('cac')">‹ Các phòng</button><div class="phong" style="padding-top:14px">${av(3)}<div><h2>Minh</h2><p>Tài chính, ghi khoản chi</p></div></div><div class="than doc">${than}</div>`;
}
