// Trạm Fanpage, ghép từ tram-fanpage/app/index.html ngày 28/12/2026. App cũ vẫn chạy riêng, dùng chung dữ liệu Google.
// ====================== DỮ LIỆU & TIỆN ÍCH ======================
const TT = {
  'nhap':    { ten: 'Nháp',        mau: '#8a948e' },
  'duyet':   { ten: 'Đã duyệt', mau: '#d9822b' },
  'hen':     { ten: 'Đã hẹn',  mau: '#2f6fdb' },
  'da-dang': { ten: 'Đã đăng',     mau: '#2e8b57' },
  'loi':     { ten: 'Lỗi',         mau: '#c0392b' }
};
const LOAI = { 'gioi-thieu': 'Giới thiệu căn', 'can-trong': 'Căn trống / Sale', 'uu-dai': 'Ưu đãi', 'khac': 'Khác' };
const MAC_DINH = {
  gatewayUrl: '',
  gatewayKey: '',
  tenThuongHieu: 'MiChi in Đà Lạt',
  chuKy: '📩 Inbox page để check lịch trống & nhận giá tốt nhất!\n📞 Hotline/Zalo: (điền số của page)',
  hashtag: '#DaLat #HomestayDaLat #NhaNguyenCanDaLat #DuLichDaLat #MiChiinDaLat',
  gioMacDinh: '19:30',
  thuSale: 4,
  pageId: '', pageName: '', daKetNoi: false
};
// Link cổng dữ liệu Google (Apps Script của Sheet "Trạm Fanpage MiChi")
const API = 'https://script.google.com/macros/s/AKfycby75J81VM84DG6085MfVWIeIN9p6k_peBdVY_aj9thwtAy7V2yRdUeax2MisBouFGA_/exec';
const THU = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const THU_DAI = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
const SO = ['0️⃣','1️⃣','2️⃣','3️⃣','4️⃣','5️⃣','6️⃣','7️⃣','8️⃣','9️⃣','🔟'];

let caiDat = { ...MAC_DINH }, baiViet = [], kho = { cans: [] };
let trang = 'lich', thang = dauThang(new Date()), locTT = 'tat-ca';
let phienBan = '', dangSua = null, dangSuaBan = false;
let sale = null;

const $ = s => document.querySelector(s);
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const tuIso = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const congNgay = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const homNay = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
function dauThang(d) { return new Date(d.getFullYear(), d.getMonth(), 1); }
const dm = d => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
const tien = v => v ? Number(v).toLocaleString('vi-VN') + 'đ' : '';
const taoId = () => 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const ngauNhien = a => a[Math.floor(Math.random() * a.length)];
const timCan = ma => kho.cans.find(c => c.ma === ma);

function toast(msg, kieu = '') {
  const t = document.createElement('div');
  t.className = 'toast ' + kieu; t.textContent = msg;
  $('#toasts').replaceChildren(t);
  setTimeout(() => t.remove(), kieu === 'loi' ? 9000 : 4500);
}

// ====================== KẾT NỐI MÁY CHỦ GOOGLE ======================
const maTruyCap = () => localStorage.getItem('tf-ma') || '';
async function goi(lenh, d = {}) {
  let r;
  try { r = await fetch(API, { method: 'POST', body: JSON.stringify({ ma: maTruyCap(), lenh, ...d }) }); }
  catch (e) { throw new Error('Không kết nối được máy chủ — kiểm tra mạng rồi thử lại.'); }
  const j = await r.json().catch(() => ({ loi: 'Máy chủ trả lời không đúng (thử lại sau ít phút)' }));
  if (j.loiMa) { localStorage.removeItem('tf-ma'); manHinhMa('Mã truy cập không đúng hoặc đã đổi.'); throw new Error('Sai mã truy cập'); }
  if (j.loi && !j.bai) throw new Error(j.loi);
  return j;
}
function ganBai(b) {
  const i = baiViet.findIndex(x => x.id === b.id);
  i >= 0 ? baiViet[i] = b : baiViet.push(b);
  luuTam();
}
function luuTam() { try { localStorage.setItem('tf-bai', JSON.stringify(baiViet)); localStorage.setItem('tf-caidat', JSON.stringify(caiDat)); } catch (e) { } }
async function luuBaiMay(b) { const j = await goi('luuBai', { bai: b }); ganBai(j.bai); return j.bai; }
const anhUrl = (id, w = 800) => `https://lh3.googleusercontent.com/d/${encodeURIComponent(id)}=w${w}`;
// Thu nhỏ ảnh trước khi gửi (nhanh hơn trên 4G, Facebook vẫn nét)
async function thuNhoAnh(file, max = 1600) {
  const url = URL.createObjectURL(file), img = new Image();
  img.src = url; await img.decode();
  const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const cv = document.createElement('canvas');
  cv.width = Math.round(img.naturalWidth * k); cv.height = Math.round(img.naturalHeight * k);
  cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
  URL.revokeObjectURL(url);
  return cv.toDataURL('image/jpeg', 0.86).split(',')[1];
}

// ====================== CĂN & GIÁ ======================
function canThat(c) { return c && c.ten && !(c.ten === c.ma && !c.host); }
function giaDem(c, ngayIso) {
  const x = c.ngay && c.ngay[ngayIso];
  if (x && x.g && x.g.length) { const g = Math.min(...x.g.filter(Boolean)); return g < 100000 ? g * 1000 : g; }
  const t = tuIso(ngayIso).getDay();
  return (t === 5 || t === 6) ? (c.giaCuoiTuan || c.giaTuan) : (c.giaTuan || c.giaCuoiTuan);
}
function canTrong(nhan, soDem, khach) {
  const kq = [];
  for (const c of kho.cans) {
    if (!c.coLich || !c.ngay) continue;
    if (khach && (c.sucChua || 0) < khach) continue;
    let ok = true, gia = [];
    for (let i = 0; i < soDem; i++) {
      const k = iso(congNgay(tuIso(nhan), i));
      if (!c.ngay[k] || c.ngay[k].s !== 'trong') { ok = false; break; }
      gia.push(giaDem(c, k));
    }
    if (ok) kq.push({ ...c, giaTu: Math.min(...gia), tongGia: gia.reduce((a, b) => a + (b || 0), 0) });
  }
  return kq.sort((a, b) => (a.giaTu || 0) - (b.giaTu || 0));
}
function thongKeCan(ma) {
  const ds = baiViet.filter(b => (b.can || []).includes(ma));
  const cuoi = ds.map(b => b.ngay).filter(Boolean).sort().pop();
  return { so: ds.length, cuoi };
}
function canTheoLuot() {
  return kho.cans.slice().sort((a, b) => {
    const x = thongKeCan(a.ma), y = thongKeCan(b.ma);
    return (x.cuoi || '') < (y.cuoi || '') ? -1 : (x.cuoi || '') > (y.cuoi || '') ? 1 : x.so - y.so;
  });
}
function duongNgan(c) {
  const d = String(c.diaChi || '').replace(/^[\d\/\s,.\-a-zA-Z]{0,8}(?=\p{Lu})/u, '').split(',')[0].trim();
  return d + (c.km ? ` (cách trung tâm ~${c.km} km)` : '');
}
function sucChuaChu(c) {
  if (c.sucChuaMin && c.sucChua) return `${c.sucChuaMin}–${c.sucChua} khách`;
  if (c.sucChuaTC && c.sucChua && c.sucChuaTC !== c.sucChua) return `${c.sucChuaTC}–${c.sucChua} khách`;
  return c.sucChua ? `tối đa ${c.sucChua} khách` : '';
}
// Bỏ các dòng có số điện thoại (không lộ số của host lên page)
function boSdt(s) { return String(s || '').split('\n').filter(l => !/(\+?84|0)[\s.]?\d([\s.\-]?\d){7,10}/.test(l)).join('\n').trim(); }
// Bỏ dòng có giá tiền trong nội dung gốc của căn đối tác
function boGia(s) { return s.split('\n').filter(l => !/💰|giá|\d[\d.,]*\s*(k|tr|triệu|nghìn|đ|vnđ|vnd)(?![\p{L}])/iu.test(l)).join('\n').trim(); }
function cuoiBai() { return [caiDat.chuKy, caiDat.hashtag].filter(x => x && x.trim()).join('\n\n'); }

// ====================== MẪU BÀI VIẾT ======================
function mauGioiThieu(c) {
  let than;
  if (c.noiDung) than = CAN_NHA.includes(c.ma) ? boSdt(c.noiDung) : boGia(boSdt(c.noiDung));
  else {
    const moc = ngauNhien([
      `Nhóm ${c.sucChua || ''} người đi Đà Lạt ở đâu vừa rộng vừa chill? 👇`,
      `Nguyên căn riêng tư cho cả nhóm – không chung đụng ai 🌲`,
      `Săn được căn xinh ngay ${duongNgan(c).split(' (')[0] || 'Đà Lạt'} 😍`
    ]);
    than = [
      `🏡 ${c.ten.toUpperCase()}`, moc, '',
      c.diaChi ? `📍 ${duongNgan(c)}` : '',
      sucChuaChu(c) ? `👥 Phù hợp nhóm ${sucChuaChu(c)}` : '',
      c.soPhong ? `🛏 ${c.soPhong} phòng ngủ${c.wcRieng || c.wcChung ? ` · ${(c.wcRieng || 0) + (c.wcChung || 0)} WC` : ''}` : '',
      (c.tags || []).length ? `✨ Tiện ích: ${c.tags.join(' · ')}` : '',
      c.uuDiem ? `💚 ${c.uuDiem}` : ''
    ].filter((x, i) => x || i === 2).join('\n');
  }
  const gia = !CAN_NHA.includes(c.ma) ? `🔖 Mã căn: ${c.ma}\n💰 Nhắn page mã căn, ngày đi và số người để nhận giá` : c.giaTuan ? `💰 Giá chỉ từ ${tien(c.giaTuan)}/đêm${c.giaCuoiTuan && c.giaCuoiTuan !== c.giaTuan ? ` (cuối tuần ${tien(c.giaCuoiTuan)})` : ''}` : '';
  return [than, gia, cuoiBai()].filter(Boolean).join('\n\n');
}
// Chỉ Cottage và Maison được ghi giá trong bài. Giá lịch của căn khác là giá thu về, không đăng.
const CAN_NHA = ['MC 01', 'MC 02'];
function nhanDip(d) {
  const md = dm(d);
  if (md === '24/12') return 'ĐÊM GIÁNG SINH 🎄';
  if (md === '31/12') return 'ĐÊM GIAO THỪA DƯƠNG LỊCH 🎆';
  if (d.getDay() === 6) return 'CUỐI TUẦN NÀY';
  return `${THU_DAI[d.getDay()].toUpperCase()} ${md}`;
}
function mauCanTrong(ds, nhan, soDem) {
  const d = tuIso(nhan);
  let s = `🔥 CĂN TRỐNG ${nhanDip(d)} – CHỐT NHANH KẺO LỠ 🔥\n`;
  s += `📅 Nhận phòng ${THU_DAI[d.getDay()]}, ${dm(d)} → trả phòng ${dm(congNgay(d, soDem))} (${soDem} đêm)\n\n`;
  ds.forEach((c, i) => {
    s += `${SO[i + 1] || '▪️'} ${c.ten.toUpperCase()}\n`;
    const sc = sucChuaChu(c);
    s += `👥 ${sc ? sc.charAt(0).toUpperCase() + sc.slice(1) : ''}${c.diaChi ? ' · 📍 ' + duongNgan(c) : ''}\n`;
    if ((c.tags || []).length) s += `✨ ${c.tags.slice(0, 4).join(' · ')}\n`;
    s += `🔖 Mã căn: ${c.ma}\n` + (c.giaTu && CAN_NHA.includes(c.ma) ? `💰 Chỉ từ ${tien(c.giaTu)}/đêm\n` : '💰 Nhắn page mã căn để nhận giá\n');
    s += '\n';
  });
  s += `⏳ Lịch trống thay đổi từng giờ – giữ căn sớm kẻo lỡ nhé!`;
  return s + '\n\n' + cuoiBai();
}
function baiMoi(o) {
  return Object.assign({
    id: taoId(), ngay: iso(congNgay(homNay(), 1)), gio: caiDat.gioMacDinh || '19:30', loai: 'gioi-thieu',
    can: [], noiDung: '', anh: [], trangThai: 'nhap', nguon: 'tay', taoLuc: new Date().toISOString()
  }, o);
}

// ====================== FACEBOOK (máy chủ Google lo phần đăng) ======================
const daKetNoi = () => !!caiDat.daKetNoi;
function thoiDiem(b) { const [y, m, d] = b.ngay.split('-').map(Number); const [hh, mm] = (b.gio || '19:30').split(':').map(Number); return new Date(y, m - 1, d, hh, mm); }
// Bài đã hẹn mà quá giờ → nhờ máy chủ hỏi Facebook xem đã lên chưa
async function kiemTraBaiHen() {
  if (!daKetNoi()) return;
  if (!baiViet.some(b => b.trangThai === 'hen' && thoiDiem(b) < new Date())) return;
  try {
    const j = await goi('kiemTraHen');
    if (j.so) { await taiLaiBai(); toast(`Đã cập nhật ${j.so} bài đã lên Facebook`, 'tot'); }
  } catch (e) { }
}

// ====================== KHO CĂN ======================
async function taiKhoCan(lamMoi) {
  if (!caiDat.gatewayUrl) return toast('Chưa có link nguồn căn trong Cài đặt', 'loi');
  if (lamMoi) toast('Đang lấy dữ liệu căn và lịch trống, khoảng 10–30 giây');
  try {
    const r = await fetch(`${caiDat.gatewayUrl}?api=1&key=${encodeURIComponent(caiDat.gatewayKey)}${lamMoi ? '&lamMoi=1' : ''}&t=${Date.now()}`);
    const d = await r.json();
    if (d.loiMa) throw new Error('Mã nhóm không đúng (xem Cài đặt)');
    if (d.loiHeThong) throw new Error(d.loiHeThong);
    kho = { capNhat: new Date().toISOString(), cans: (d.cans || []).filter(canThat) };
    try { localStorage.setItem('tf-kho', JSON.stringify(kho)); } catch (e) { }
    if (lamMoi) toast(`Đã cập nhật ${kho.cans.length} căn`, 'tot');
    if (!dangSua) veLaiNen();
  } catch (e) { toast('Không lấy được dữ liệu căn: ' + e.message, 'loi'); }
}
async function taiLaiBai() {
  const j = await goi('tai');
  baiViet = j.baiViet || []; caiDat = { ...MAC_DINH, ...j.caiDat }; phienBan = j.phienBan;
  luuTam();
  if (!dangSua) veLaiNen();
}
// ====================== VẼ GIAO DIỆN ======================
// Nhắc bài đã duyệt mà chưa bấm Hẹn đăng (Facebook chưa nhận bài)
function canhBaoChuaHen() {
  const ds = baiViet.filter(b => b.trangThai === 'duyet').sort((a, b) => thoiDiem(a) - thoiDiem(b));
  if (!ds.length) return '';
  const qua = ds.filter(b => thoiDiem(b) < new Date()).length;
  return `<div class="baoloi" style="margin-bottom:12px;cursor:pointer" onclick="moSoan('${ds[0].id}')"><b>${ds.length} bài đã duyệt nhưng CHƯA hẹn lên Facebook</b>${qua ? ` (${qua} bài đã quá giờ – đổi ngày giờ trước)` : ''}. Mở bài → bấm <b>Hẹn đăng</b>. <u>Mở bài gần nhất</u></div>`;
}
function badge(tt) { const x = TT[tt] || TT.nhap; return `<span class="badge ${h(tt)}">${x.ten}</span>`; }
// Tiêu đề ngắn của bài: bỏ dòng tên series, mã căn, cảnh báo để các bài không trùng tên
function dongDau(b) { const ds = (b.noiDung || '').split('\n').filter(l => l.trim()); return ds.find(l => !/SERIES 1000|Mã căn:|CHƯA ĐĂNG ĐƯỢC/.test(l)) || ds[0] || '(chưa có nội dung)'; }

const laDT = () => matchMedia('(max-width:760px)').matches;
function chipHtml(b) {
  return `<div class="chip" draggable="true" data-id="${b.id}" style="border-left-color:${(TT[b.trangThai] || TT.nhap).mau}" title="${h(TT[b.trangThai]?.ten)} – ${h(dongDau(b))}"><b>${h(b.gio || '')}</b>${h(dongDau(b))}</div>`;
}
// Điện thoại: lịch dạng danh sách từng ngày (dễ bấm hơn lưới tháng)
function veLichDT() {
  let trongTuan = 0;
  for (let i = 0; i < 7; i++) if (!baiViet.some(b => b.ngay === iso(congNgay(homNay(), i)))) trongTuan++;
  const choDuyet = baiViet.filter(b => b.trangThai === 'nhap' && b.ngay >= iso(homNay())).length;
  let o = `<div class="dau"><h1>Lịch đăng</h1>
    <button class="nut" onclick="taoNhap7Ngay()">Nháp 7 ngày</button>
    <button class="nut chinh" onclick="moSoan()">＋ Bài mới</button></div>
  <div class="tk"><div class="o"><b>${choDuyet}</b><span class="mo nho">nháp chờ duyệt</span></div>
    <div class="o"><b>${baiViet.filter(b => b.trangThai === 'hen').length}</b><span class="mo nho">đã hẹn giờ</span></div>
    <div class="o ${trongTuan ? 'canh' : ''}"><b>${trongTuan}</b><span class="mo nho">ngày trống bài</span></div></div>${canhBaoChuaHen()}`;
  const hn = iso(homNay());
  let thangTruoc = -1;
  for (let i = -2; i <= 30; i++) {
    const d = congNgay(homNay(), i), k = iso(d);
    const ds = baiViet.filter(b => b.ngay === k).sort((a, b) => (a.gio || '').localeCompare(b.gio || ''));
    if (i < 0 && !ds.length) continue;
    if (d.getMonth() !== thangTruoc) { o += `<div class="thangDT">Tháng ${d.getMonth() + 1}/${d.getFullYear()}</div>`; thangTruoc = d.getMonth(); }
    o += `<div class="ngayDT ${k === hn ? 'homnay' : ''} ${d.getDay() % 6 === 0 ? 'cuoituan' : ''}">
      <div class="nd"><b>${k === hn ? 'Hôm nay' : THU[d.getDay()]}</b><span>${d.getDate()}</span></div>
      <div class="ds">${ds.map(chipHtml).join('') || `<button class="trongbai" onclick="moSoan(null,'${k}')">＋ Chưa có bài</button>`}</div></div>`;
  }
  return o;
}
function veLich() {
  if (laDT()) return veLichDT();
  const y = thang.getFullYear(), m = thang.getMonth();
  const dau = new Date(y, m, 1), lech = (dau.getDay() + 6) % 7, bd = congNgay(dau, -lech);
  const hn = iso(homNay());
  const trongThang = baiViet.filter(b => b.ngay && tuIso(b.ngay).getMonth() === m && tuIso(b.ngay).getFullYear() === y);
  const dem = tt => trongThang.filter(b => b.trangThai === tt).length;
  let trongTuan = 0;
  for (let i = 0; i < 7; i++) if (!baiViet.some(b => b.ngay === iso(congNgay(homNay(), i)))) trongTuan++;
  let o = `<div class="dau"><h1>Lịch đăng</h1>
    <button class="nut" onclick="doiThang(-1)">‹</button>
    <b style="min-width:120px;text-align:center">Tháng ${m + 1}/${y}</b>
    <button class="nut" onclick="doiThang(1)">›</button>
    <button class="nut" onclick="thang=dauThang(new Date());veLai()">Hôm nay</button>
    <button class="nut" onclick="taoNhap7Ngay()">Tạo nháp 7 ngày tới</button>
    <button class="nut chinh" onclick="moSoan()">＋ Bài mới</button></div>
  <div class="tk">
    ${['nhap', 'duyet', 'hen', 'da-dang'].map(t => `<div class="o"><b>${dem(t)}</b><span class="mo nho">${TT[t].ten} (tháng này)</span></div>`).join('')}
    <div class="o ${trongTuan ? 'canh' : ''}"><b>${trongTuan}</b><span class="mo nho">ngày trống bài (7 ngày tới)</span></div>
  </div>${canhBaoChuaHen()}
  <div class="lich">${['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((t, i) => `<div class="th ${i > 4 ? 'cuoituan' : ''}">${t}</div>`).join('')}`;
  for (let i = 0; i < 42; i++) {
    const d = congNgay(bd, i), k = iso(d);
    if (i === 35 && d.getMonth() !== m) break;
    const ds = baiViet.filter(b => b.ngay === k).sort((a, b) => (a.gio || '').localeCompare(b.gio || ''));
    o += `<div class="ngay ${d.getMonth() !== m ? 'khac' : ''} ${k === hn ? 'homnay' : ''} ${d.getDay() % 6 === 0 ? 'cuoituan' : ''}" data-ngay="${k}">
      <span class="so">${d.getDate()}</span>
      <button class="them" title="Thêm bài ngày này" onclick="moSoan(null,'${k}')">＋</button>
      ${ds.map(chipHtml).join('')}
    </div>`;
  }
  o += `</div><p class="mo nho">Mẹo: kéo thả bài sang ngày khác để đổi lịch. Màu viền: ${Object.values(TT).map(x => `<span style="color:${x.mau}">■</span> ${x.ten}`).join(' · ')}</p>`;
  return o;
}
function doiThang(n) { thang = new Date(thang.getFullYear(), thang.getMonth() + n, 1); veLai(); }
function ganLich() {
  document.querySelectorAll('.chip').forEach(c => {
    c.onclick = () => moSoan(c.dataset.id);
    c.ondragstart = e => e.dataTransfer.setData('text/plain', c.dataset.id);
  });
  document.querySelectorAll('.lich .ngay').forEach(o => {
    o.ondragover = e => { e.preventDefault(); o.classList.add('keo'); };
    o.ondragleave = () => o.classList.remove('keo');
    o.ondrop = async e => {
      e.preventDefault(); o.classList.remove('keo');
      const id = e.dataTransfer.getData('text/plain'), b = baiViet.find(x => x.id === id);
      if (!b || b.ngay === o.dataset.ngay) return;
      if (b.trangThai === 'hen' || b.trangThai === 'da-dang') return toast('Bài đã hẹn/đã đăng trên Facebook. Muốn đổi ngày: mở bài → Hủy hẹn trước.', 'loi');
      const cu = b.ngay; b.ngay = o.dataset.ngay; veLai();
      try { await luuBaiMay({ ...b }); toast('Đã chuyển bài sang ' + dm(tuIso(o.dataset.ngay))); }
      catch (err) { b.ngay = cu; veLai(); toast(err.message, 'loi'); }
    };
  });
}

function veDanhSach() {
  const ds = baiViet.filter(b => locTT === 'tat-ca' || b.trangThai === locTT)
    .sort((a, b) => (a.ngay + a.gio).localeCompare(b.ngay + b.gio));
  const nut = [['tat-ca', 'Tất cả'], ...Object.entries(TT).map(([k, v]) => [k, v.ten])];
  return `<div class="dau"><h1>Bài viết</h1><button class="nut chinh" onclick="moSoan()">＋ Bài mới</button></div>
  <div class="loc">${nut.map(([k, t]) => `<button class="${locTT === k ? 'on' : ''}" onclick="locTT='${k}';veLai()">${t} (${k === 'tat-ca' ? baiViet.length : baiViet.filter(b => b.trangThai === k).length})</button>`).join('')}</div>
  <div class="the" style="padding:0">${ds.length ? ds.map(b => `<div class="dong" onclick="moSoan('${b.id}')">
      <div class="thumb" style="${b.anh && b.anh[0] ? `background-image:url('${anhUrl(b.anh[0], 200)}')` : ''}">${b.anh && b.anh[0] ? '' : 'Chưa có ảnh'}</div>
      <div style="min-width:0"><div class="hang" style="gap:8px">${badge(b.trangThai)}<b>${THU[tuIso(b.ngay).getDay()]} ${dm(tuIso(b.ngay))} · ${h(b.gio)}</b>
        <span class="mo nho">${h(LOAI[b.loai] || '')}${(b.can || []).length ? ' · ' + h(b.can.map(m => timCan(m)?.ten || m).join(', ')) : ''}${b.nguon === 'claude' ? ' · Claude viết' : ''}</span></div>
        <div class="trich mo">${h(b.noiDung)}</div>${b.loi ? `<div class="nho" style="color:var(--do)">${h(b.loi)}</div>` : ''}</div>
      <div>${b.link ? `<a class="nut nho" href="${h(b.link)}" target="_blank" onclick="event.stopPropagation()">Xem trên FB ↗</a>` : ''}</div>
    </div>`).join('') : '<p class="mo" style="padding:20px;text-align:center">Chưa có bài nào. Bấm “＋ Bài mới” hoặc vào Lịch đăng → “Tạo nháp 7 ngày tới”.</p>'}</div>`;
}

function veKho() {
  const capNhat = kho.capNhat ? new Date(kho.capNhat).toLocaleString('vi-VN') : 'chưa';
  const ds = canTheoLuot();
  return `<p class="mo nho" style="margin-bottom:10px">Giá và tên chủ nhà chỉ để xem nội bộ.</p><div class="dau"><h1>Kho căn <span class="mo" style="font-size:15px;font-weight:400">(${kho.cans.length} căn)</span></h1>
    <span class="mo nho">Cập nhật: ${capNhat}</span>
    <button class="nut" onclick="taiKhoCan(true)">↻ Cập nhật</button></div>
  <p class="mo nho" style="margin-top:-6px">Lấy tự động từ bảng “Thông tin Căn – MiChi in Đà Lạt”. Thêm căn mới = thêm dòng vào bảng đó rồi bấm Cập nhật. Sắp xếp: căn <b>lâu chưa được đăng</b> lên đầu.</p>
  ${kho.cans.length ? `<div class="luoi">${ds.map(c => {
    const t = thongKeCan(c.ma);
    return `<div class="the can">
      <div class="hang" style="justify-content:space-between"><span class="ten">${h(c.ten)}</span><span class="ma">${h(c.ma)}</span></div>
      <div class="mo nho">${h(c.host || '')}${c.khuVuc ? ' · ' + h(c.khuVuc) : ''}${c.km ? ' · ' + c.km + ' km' : ''}</div>
      <div>${h(sucChuaChu(c))}${c.soPhong ? ' · ' + c.soPhong + ' phòng' : ''}</div>
      <div>Giá lịch: ${tien(c.giaTuan)}${c.giaCuoiTuan ? ' · cuối tuần ' + tien(c.giaCuoiTuan) : ''}</div>
      <div class="tags">${(c.tags || []).map(x => `<span>${h(x)}</span>`).join('')}</div>
      <div class="dem ${t.so ? '' : 'canh'}">${t.so ? `${t.so} bài · gần nhất ${dm(tuIso(t.cuoi))}` : 'Chưa có bài nào trên page'}</div>
      <div class="hang" style="margin-top:auto"><button class="nut chinh nho" onclick="lenBaiCan('${h(c.ma)}')">Lên bài</button>
        ${c.noiDung ? `<button class="nut nho" onclick="xemGoc('${h(c.ma)}')">Nội dung gốc</button>` : ''}
        ${c.coLich ? '' : '<span class="mo nho">chưa có lịch</span>'}</div>
    </div>`;
  }).join('')}</div>` : `<div class="the" style="text-align:center;padding:40px"><p>Chưa có dữ liệu căn.</p><button class="nut chinh" onclick="taiKhoCan(true)">↻ Lấy dữ liệu căn</button></div>`}`;
}
function lenBaiCan(ma) { const c = timCan(ma); moSoan(null, null, baiMoi({ can: [ma], loai: 'gioi-thieu', noiDung: mauGioiThieu(c), nguon: 'mau' })); }
function xemGoc(ma) {
  const c = timCan(ma);
  hop(`<div class="hop hep"><div class="hop-dau"><b>Nội dung gốc – ${h(c.ten)}</b><button class="x" onclick="dongHop()">×</button></div>
    <div class="hop-than"><div style="white-space:pre-wrap">${h(c.noiDung)}</div></div>
    <div class="hop-cuoi"><button class="nut" onclick="chep(timCan('${h(ma)}').noiDung);toast('Đã sao chép')">Sao chép</button>
    <button class="nut chinh" onclick="dongHop();lenBaiCan('${h(ma)}')">Lên bài từ nội dung này</button></div></div>`);
}

function moSale() { return sale || (sale = { nhan: iso(congNgay(homNay(), (6 - homNay().getDay() + 7) % 7)), dem: 1, khach: 0, chon: [] }); }
function veSale() {
  const s = moSale();
  const nhanh = [['Tối nay', iso(homNay())], ['Cuối tuần này', iso(congNgay(homNay(), (6 - homNay().getDay() + 7) % 7))], ['Cuối tuần sau', iso(congNgay(homNay(), (6 - homNay().getDay() + 7) % 7 + 7))]];
  const y = homNay().getFullYear();
  [['Đêm Noel', `${y}-12-24`], ['Giao thừa DL', `${y}-12-31`]].forEach(([t, k]) => { const n = (tuIso(k) - homNay()) / 864e5; if (n >= 0 && n < 60) nhanh.push([t, k]); });
  const ds = canTrong(s.nhan, s.dem, s.khach);
  const coLich = kho.cans.filter(c => c.coLich).length;
  s.chon = s.chon.filter(m => ds.some(c => c.ma === m));
  const dem = [];
  for (let i = 0; i < s.dem; i++) dem.push(iso(congNgay(tuIso(s.nhan), i)));
  return `<div class="dau"><h1>Căn trống – Sale</h1><button class="nut" onclick="taiKhoCan(true)">↻ Lấy lịch trống mới nhất</button></div>
  <div class="the" style="margin-bottom:14px"><div class="hang" style="align-items:flex-end">
    <label class="tr">Ngày nhận phòng<input type="date" value="${s.nhan}" onchange="sale.nhan=this.value;veLai()"></label>
    <label class="tr">Số đêm<input type="number" min="1" max="7" value="${s.dem}" style="width:80px" onchange="sale.dem=Math.max(1,Math.min(7,+this.value||1));veLai()"></label>
    <label class="tr">Khách tối thiểu<input type="number" min="0" value="${s.khach || ''}" placeholder="bất kỳ" style="width:110px" onchange="sale.khach=+this.value||0;veLai()"></label>
    <div class="hang">${nhanh.map(([t, k]) => `<button class="nut nho ${s.nhan === k ? 'chinh' : ''}" onclick="sale.nhan='${k}';veLai()">${t}</button>`).join('')}</div>
  </div>
  <p class="mo nho" style="margin:10px 0 0">Lịch cập nhật: ${kho.capNhat ? new Date(kho.capNhat).toLocaleString('vi-VN') : 'chưa'} · Đang xét ${coLich}/${kho.cans.length} căn có lịch host. Giá lịch của căn đối tác là giá thu về, chỉ để xem nội bộ. Lịch thay đổi liên tục → bấm “Lấy lịch trống mới nhất” trước khi đăng.</p></div>
  ${ds.length ? `<div class="the" style="padding:0;overflow:auto"><table class="bang"><tr><th style="width:36px"><input type="checkbox" ${s.chon.length === ds.length ? 'checked' : ''} onchange="sale.chon=this.checked?canTrong(sale.nhan,sale.dem,sale.khach).map(c=>c.ma):[];veLai()"></th><th>Căn</th><th>Sức chứa</th><th class="an-dt">Khu vực</th><th>Giá lịch</th><th class="an-dt">Tổng ${s.dem} đêm</th></tr>
    ${ds.map(c => `<tr><td><input type="checkbox" ${s.chon.includes(c.ma) ? 'checked' : ''} onchange="chonSale('${h(c.ma)}',this.checked)"></td>
      <td><b>${h(c.ten)}</b> <span class="ma">${h(c.ma)}</span><div class="mo nho">${h((c.tags || []).slice(0, 4).join(' · '))}</div></td>
      <td>${h(sucChuaChu(c))}</td><td class="an-dt">${h(c.khuVuc || '')}${c.km ? ` · ${c.km} km` : ''}</td><td><b>${tien(c.giaTu)}</b></td><td class="an-dt">${tien(c.tongGia)}</td></tr>`).join('')}
  </table></div>
  <div class="hang" style="margin-top:14px"><button class="nut chinh" ${s.chon.length ? '' : 'disabled'} onclick="taoBaiSale()">Tạo bài sale từ ${s.chon.length} căn đã chọn</button>
  <span class="mo nho">Gợi ý: chọn 3–5 căn, đủ các mức giá/sức chứa khác nhau.</span></div>`
    : `<div class="the" style="text-align:center;padding:36px">Không có căn nào trống đủ ${s.dem} đêm từ ${dm(tuIso(s.nhan))}${s.khach ? ` cho ${s.khach}+ khách` : ''}.</div>`}`;
}
function chonSale(ma, on) { sale.chon = sale.chon.filter(m => m !== ma); if (on) sale.chon.push(ma); veLai(); }
function taoBaiSale() {
  const ds = canTrong(sale.nhan, sale.dem, sale.khach).filter(c => sale.chon.includes(c.ma));
  const ngay = iso(homNay()) < sale.nhan ? iso(homNay()) : sale.nhan;
  moSoan(null, null, baiMoi({ ngay, loai: 'can-trong', can: ds.map(c => c.ma), noiDung: mauCanTrong(ds, sale.nhan, sale.dem), nguon: 'mau' }));
}

async function taoNhap7Ngay() {
  if (!kho.cans.length) return toast('Chưa có dữ liệu căn – vào Kho căn bấm Cập nhật', 'loi');
  const xoay = canTheoLuot(), moi = [];
  let k = 0;
  for (let i = 1; i <= 7; i++) {
    const d = congNgay(homNay(), i), ngay = iso(d);
    if (baiViet.some(b => b.ngay === ngay)) continue;
    if (d.getDay() === Number(caiDat.thuSale)) {
      const t7 = iso(congNgay(d, (6 - d.getDay() + 7) % 7));
      const ds = canTrong(t7, 1, 0).slice(0, 5);
      if (ds.length) { moi.push(baiMoi({ ngay, loai: 'can-trong', can: ds.map(c => c.ma), noiDung: mauCanTrong(ds, t7, 1), nguon: 'mau' })); continue; }
    }
    const c = xoay[k++ % xoay.length];
    moi.push(baiMoi({ ngay, loai: 'gioi-thieu', can: [c.ma], noiDung: mauGioiThieu(c), nguon: 'mau' }));
  }
  if (!moi.length) return toast('7 ngày tới đã có đủ bài ');
  if (!confirm(`Tạo ${moi.length} bài nháp cho các ngày còn trống?\n\n• Mỗi ngày giới thiệu 1 căn, ưu tiên căn lâu chưa đăng\n• ${THU_DAI[caiDat.thuSale]}: bài “căn trống cuối tuần”\n\nSau đó anh mở từng bài để thêm ảnh, sửa và duyệt.`)) return;
  toast('Đang lưu bài nháp…');
  try { const j = await goi('luuNhieu', { ds: moi }); j.ds.forEach(ganBai); veLai(); toast(`Đã tạo ${moi.length} bài nháp`, 'tot'); }
  catch (e) { toast(e.message, 'loi'); }
}

// ====================== SOẠN BÀI ======================
function hop(html) { $('#phu').innerHTML = `<div class="phu" onclick="if(event.target===this)dongHop()">${html}</div>`; }
function dongHop(epBuoc) {
  if (dangSua && dangSuaBan && !epBuoc && !confirm('Bài đang sửa chưa lưu. Đóng mà không lưu?')) return;
  $('#phu').innerHTML = ''; dangSua = null; dangSuaBan = false;
}
function moSoan(id, ngay, moi) {
  const goc = id ? baiViet.find(b => b.id === id) : null;
  dangSua = JSON.parse(JSON.stringify(goc || moi || baiMoi(ngay ? { ngay } : {})));
  dangSuaBan = !goc && !!moi;
  veSoan();
}
function khoa() { return dangSua.trangThai === 'hen' || dangSua.trangThai === 'da-dang'; }
function veSoan() {
  const b = dangSua, kh = khoa(), dis = kh ? 'disabled' : '';
  const luc = thoiDiem(b), phut = (luc - Date.now()) / 60000;
  const nhanDang = phut > 10 ? `Hẹn đăng ${b.gio} ${THU[luc.getDay()]} ${dm(luc)}` : 'Đăng ngay lên Facebook';
  hop(`<div class="hop"><div class="hop-dau"><b>${baiViet.some(x => x.id === b.id) ? 'Sửa bài' : 'Bài mới'}</b>${badge(b.trangThai)}<button class="x" onclick="dongHop()">×</button></div>
  <div class="hop-than hai"><div>
    ${kh ? `<div class="baotot">${b.trangThai === 'hen' ? `Bài đã được hẹn trên Facebook, sẽ tự lên lúc ${b.gio} ${dm(luc)} (kể cả khi tắt máy). Muốn sửa: bấm “Hủy hẹn” rồi đăng/hẹn lại.` : 'Bài đã đăng trên Facebook.'}</div>` : ''}
    ${b.loi ? `<div class="baoloi">${h(b.loi)}</div>` : ''}
    <div><div class="mo nho" style="margin-bottom:4px">Căn trong bài (bấm để chọn)</div>
      <div class="chonCan">${kho.cans.map(c => `<button ${dis} class="${(b.can || []).includes(c.ma) ? 'on' : ''}" onclick="chonCanSoan('${h(c.ma)}')">${h(c.ten)}</button>`).join('') || '<span class="mo nho">Chưa có dữ liệu căn</span>'}</div></div>
    <div class="hang">
      <label class="tr">Loại bài<select ${dis} onchange="sua('loai',this.value)">${Object.entries(LOAI).map(([k, v]) => `<option value="${k}" ${b.loai === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
      <label class="tr">Ngày đăng<input ${dis} type="date" value="${b.ngay}" onchange="sua('ngay',this.value,true)"></label>
      <label class="tr">Giờ<input ${dis} type="time" value="${b.gio}" onchange="sua('gio',this.value,true)"></label>
    </div>
    ${kh ? '' : `<div class="hang nho"><span class="mo">Viết nhanh:</span>
      <button class="nut nho" onclick="vietMau()">Mẫu giới thiệu căn</button>
      <button class="nut nho" onclick="dongHop(true);moTrang('sale')">Mẫu căn trống</button>
      <button class="nut nho" onclick="themCuoi()">Chữ ký & hashtag</button>
      <button class="nut nho" onclick="nhoClaude()">Nhờ Claude viết lại</button></div>`}
    <textarea id="eND" ${dis} placeholder="Nội dung bài viết…" oninput="sua('noiDung',this.value);demChu()">${h(b.noiDung)}</textarea>
    <div class="mo nho" id="demChu"></div>
    <div><div class="mo nho" style="margin-bottom:6px">Ảnh (${(b.anh || []).length}/10) ${!(b.anh || []).length ? '— <span style="color:var(--vang)">bài có ảnh được nhiều người xem hơn hẳn</span>' : ''}</div>
      <div class="anhs">${(b.anh || []).map((a, i) => `<div class="a" style="background-image:url('${anhUrl(a)}')"><span class="so1">${i + 1}</span>${kh ? '' : `<div class="cn">${i ? `<button title="Đưa lên trước" onclick="doiAnh(${i},-1)">◀</button>` : ''}<button title="Bỏ ảnh" onclick="boAnh(${i})">✕</button></div>`}</div>`).join('')}</div>
      ${kh ? '' : `<div class="hang" style="margin-top:8px"><button class="nut nho" onclick="$('#chonFile').click()">Chọn ảnh từ máy</button>
        <button class="nut nho" id="nutDrive" onclick="anhDrive()">Lấy ảnh căn từ Drive</button>
        <input type="file" id="chonFile" multiple accept="image/*" hidden onchange="themAnh(this.files)"></div>`}
    </div>
  </div>
  <div><div class="mo nho">Xem trước trên Facebook</div><div id="xemTruoc"></div></div></div>
  <div class="hop-cuoi">
    ${baiViet.some(x => x.id === b.id) ? `<button class="nut do" onclick="xoaBai()">Xóa</button>` : ''}
    ${kh ? `<button class="nut" onclick="nhanBan()">Nhân bản thành bài mới</button>` : ''}
    <span style="flex:1"></span>
    ${b.link ? `<a class="nut" href="${h(b.link)}" target="_blank">Xem trên Facebook ↗</a>` : ''}
    ${b.trangThai === 'hen' ? `<button class="nut do" onclick="huyHen()">Hủy hẹn trên Facebook</button>` : ''}
    ${kh ? '' : `<button class="nut" onclick="luu('nhap')">Lưu nháp</button>
      <button class="nut xn" onclick="luu('duyet')">Duyệt (chưa đăng)</button>
      <button class="nut xd" id="nutDang" onclick="dang()">${nhanDang}</button>`}
  </div></div>`);
  veXemTruoc(); demChu();
}
function sua(k, v, veTL) { dangSua[k] = v; dangSuaBan = true; if (veTL) veSoan(); else veXemTruoc(); }
function demChu() { const n = (dangSua.noiDung || '').length; const e = $('#demChu'); if (e) e.textContent = `${n} ký tự${n > 500 ? ' · Facebook sẽ rút gọn, người xem bấm “Xem thêm”' : ''}`; }
function chonCanSoan(ma) { const c = dangSua.can || (dangSua.can = []); const i = c.indexOf(ma); i >= 0 ? c.splice(i, 1) : c.push(ma); dangSuaBan = true; veSoan(); }
function vietMau() {
  const ma = (dangSua.can || [])[0]; const c = timCan(ma);
  if (!c) return toast('Chọn 1 căn ở trên trước', 'loi');
  if (dangSua.noiDung && !confirm('Thay nội dung hiện tại bằng mẫu giới thiệu căn?')) return;
  dangSua.noiDung = mauGioiThieu(c); dangSua.loai = 'gioi-thieu'; dangSua.nguon = 'mau'; dangSuaBan = true; veSoan();
}
function themCuoi() { const c = cuoiBai(); if (!c) return toast('Chưa có chữ ký/hashtag – vào Cài đặt'); if ((dangSua.noiDung || '').includes(caiDat.hashtag)) return toast('Bài đã có chữ ký & hashtag'); dangSua.noiDung = (dangSua.noiDung || '').trimEnd() + '\n\n' + c; dangSuaBan = true; veSoan(); }
async function themAnh(files) {
  const ds = [...files];
  for (let i = 0; i < ds.length; i++) {
    if ((dangSua.anh || []).length >= 10) { toast('Tối đa 10 ảnh mỗi bài'); break; }
    toast(`Đang tải ảnh ${i + 1}/${ds.length}…`);
    try {
      const j = await goi('anh', { b64: await thuNhoAnh(ds[i]), ten: ds[i].name.replace(/\.[^.]+$/, '') + '.jpg', mime: 'image/jpeg' });
      (dangSua.anh = dangSua.anh || []).push(j.id); dangSuaBan = true;
    } catch (e) { toast('Không tải được ảnh: ' + e.message, 'loi'); }
  }
  veSoan();
}
async function anhDrive() {
  const c = timCan((dangSua.can || [])[0]);
  if (!c) return toast('Chọn 1 căn ở trên trước', 'loi');
  const n = $('#nutDrive'); n.disabled = true; n.textContent = 'Đang lấy ảnh… (20–40 giây)';
  try {
    if (!c.anh) throw new Error('Căn này chưa có link thư mục ảnh trong bảng Thông tin Căn');
    const ds = (await goi('anhCan', { thuMuc: c.anh })).ids;
    dangSua.anh = [...(dangSua.anh || []), ...ds].slice(0, 10); dangSuaBan = true;
    toast(`Đã thêm ${ds.length} ảnh của ${c.ten}`, 'tot'); veSoan();
  } catch (e) { toast('Không lấy được ảnh: ' + e.message, 'loi'); n.disabled = false; n.textContent = 'Lấy ảnh căn từ Drive'; }
}
function boAnh(i) { dangSua.anh.splice(i, 1); dangSuaBan = true; veSoan(); }
function doiAnh(i, d) { const a = dangSua.anh; [a[i], a[i + d]] = [a[i + d], a[i]]; dangSuaBan = true; veSoan(); }
function veXemTruoc() {
  const b = dangSua, e = $('#xemTruoc'); if (!e) return;
  const ten = caiDat.pageName || caiDat.tenThuongHieu || 'Fanpage';
  const nd = b.noiDung || '', dai = nd.length > 480 || nd.split('\n').length > 7;
  const ngan = dai ? nd.split('\n').slice(0, 7).join('\n').slice(0, 480) : nd;
  const a = b.anh || [];
  let lg = '';
  if (a.length === 1) lg = `<div class="lg"><div style="aspect-ratio:4/5;background-image:url('${anhUrl(a[0])}')"></div></div>`;
  else if (a.length === 2) lg = `<div class="lg" style="grid-template-columns:1fr 1fr">${a.map(x => `<div style="aspect-ratio:1/1.3;background-image:url('${anhUrl(x)}')"></div>`).join('')}</div>`;
  else if (a.length >= 3) {
    const sau = a.slice(1, 4);
    lg = `<div class="lg" style="grid-template-columns:repeat(${sau.length},1fr)"><div style="grid-column:1/-1;aspect-ratio:16/11;background-image:url('${anhUrl(a[0])}')"></div>
      ${sau.map((x, i) => `<div style="aspect-ratio:1;background-image:url('${anhUrl(x)}')">${i === sau.length - 1 && a.length > 4 ? `<div class="them">+${a.length - 4}</div>` : ''}</div>`).join('')}</div>`;
  }
  const av = caiDat.pageId ? `background-image:url('https://graph.facebook.com/${encodeURIComponent(caiDat.pageId)}/picture?type=normal')` : '';
  e.innerHTML = `<div class="fb"><div class="fbd"><div class="av" style="${av}">${av ? '' : h(ten.charAt(0))}</div>
    <div><div class="tn">${h(ten)}</div><div class="tg">${b.trangThai === 'da-dang' ? 'Đã đăng' : `${THU_DAI[thoiDiem(b).getDay()]}, ${dm(thoiDiem(b))} lúc ${h(b.gio)}`} · 🌎</div></div></div>
    <div class="nd" id="ndFB">${h(ngan)}${dai ? `… <span class="xt" onclick="$('#ndFB').textContent=dangSua.noiDung">Xem thêm</span>` : ''}</div>${lg}
    <div class="tt"><span>👍 Thích</span><span>💬 Bình luận</span><span>↪ Chia sẻ</span></div></div>`;
}
function kiemTraBai(b, chat) {
  if (chat && /CHƯA ĐĂNG ĐƯỢC/.test(b.noiDung || '')) return 'Bài còn chỗ cần điền. Điền xong, xóa dòng cảnh báo rồi mới duyệt.';
  if (!(b.noiDung || '').trim() && !(b.anh || []).length) return 'Bài chưa có nội dung';
  if (!b.ngay) return 'Chưa chọn ngày đăng';
  return '';
}
function dangBan(nut, chu) { const n = $(nut); if (n) { n.disabled = true; n.textContent = chu; } }
async function luu(tt) {
  const loi = kiemTraBai(dangSua, tt === 'duyet'); if (loi) return toast(loi, 'loi');
  const b = { ...dangSua, trangThai: tt, loi: '' };
  document.querySelectorAll('.hop-cuoi .nut').forEach(x => x.disabled = true);
  try {
    await luuBaiMay(b);
    dangSuaBan = false; dongHop(true); veLai();
    toast(tt === 'duyet' ? 'Đã duyệt – bài CHƯA lên Facebook. Muốn đăng: mở bài, bấm Hẹn đăng' : 'Đã lưu nháp', 'tot');
  } catch (e) { toast(e.message, 'loi'); document.querySelectorAll('.hop-cuoi .nut').forEach(x => x.disabled = false); }
}
async function dang() {
  const loi = kiemTraBai(dangSua, true); if (loi) return toast(loi, 'loi');
  if (!daKetNoi()) { toast('Chưa kết nối Facebook – vào Cài đặt', 'loi'); return; }
  const luc = thoiDiem(dangSua), hen = (luc - Date.now()) / 60000 > 10;
  const cau = hen ? `Hẹn bài này tự đăng lên “${caiDat.pageName}” lúc ${dangSua.gio} ${THU_DAI[luc.getDay()]} ${dm(luc)}?\n\n(Facebook giữ bài và tự đăng đúng giờ, kể cả khi anh tắt máy.)`
    : `Đăng bài này lên “${caiDat.pageName}” NGAY BÂY GIỜ?`;
  if (!confirm(cau)) return;
  dangBan('#nutDang', 'Đang gửi lên Facebook…');
  try {
    const b = await luuBaiMay({ ...dangSua, loi: '', trangThai: dangSua.trangThai === 'loi' ? 'duyet' : dangSua.trangThai });
    const j = await goi('dang', { id: b.id });
    ganBai(j.bai);
    if (j.loi) { dangSua = JSON.parse(JSON.stringify(j.bai)); dangSuaBan = false; veSoan(); veLai(); return toast(j.loi, 'loi'); }
    dangSuaBan = false; dongHop(true); veLai();
    toast(hen ? `Đã hẹn giờ trên Facebook (${j.bai.gio} ${dm(luc)})` : 'Đã đăng lên Facebook ', 'tot');
  } catch (e) { toast(e.message, 'loi'); veSoan(); }
}
async function huyHen() {
  if (!confirm('Hủy hẹn bài này trên Facebook? Bài sẽ quay về trạng thái “Đã duyệt” để anh sửa và hẹn lại.')) return;
  try {
    const j = await goi('huyHen', { id: dangSua.id });
    ganBai(j.bai); dangSua = JSON.parse(JSON.stringify(j.bai)); dangSuaBan = false;
    toast('Đã hủy hẹn trên Facebook', 'tot'); veSoan(); veLai();
  } catch (e) { toast(e.message, 'loi'); }
}
async function xoaBai() {
  const b = dangSua;
  const cau = b.trangThai === 'hen' ? 'Bài này đang hẹn trên Facebook. Hãy “Hủy hẹn” trước, nếu không bài vẫn sẽ lên page. Vẫn xóa khỏi công cụ?'
    : b.trangThai === 'da-dang' ? 'Xóa bài khỏi công cụ? (Bài trên Facebook vẫn giữ nguyên.)' : 'Xóa bài này?';
  if (!confirm(cau)) return;
  try {
    await goi('xoaBai', { id: b.id });
    baiViet = baiViet.filter(x => x.id !== b.id); luuTam();
    dongHop(true); veLai(); toast('Đã xóa bài');
  } catch (e) { toast(e.message, 'loi'); }
}
function nhanBan() {
  const b = dangSua;
  moSoan(null, null, baiMoi({ loai: b.loai, can: [...(b.can || [])], noiDung: b.noiDung, anh: [...(b.anh || [])] }));
}
function nhoClaude() {
  const b = dangSua;
  const daCo = baiViet.some(x => x.id === b.id);
  if (daCo && dangSuaBan) return toast('Bấm “Lưu nháp” trước, rồi hãy nhờ Claude viết lại', 'loi');
  const ten = (b.can || []).map(m => timCan(m)?.ten || m).join(', ');
  const cau = daCo ? `Trạm Fanpage: viết lại bài có mã ${b.id} (căn: ${ten || 'không có'}) cho hấp dẫn, tự nhiên hơn, giữ đúng giá và thông tin, để trạng thái Nháp.`
    : `Trạm Fanpage: viết 1 bài ${LOAI[b.loai] || ''} cho căn ${ten || '(anh ghi tên căn)'} đăng ngày ${dm(tuIso(b.ngay))}, để trạng thái Nháp.`;
  chep(cau);
  hop(`<div class="hop hep"><div class="hop-dau"><b>Nhờ Claude viết</b><button class="x" onclick="${daCo ? 'moSoan(dangSua.id)' : 'dongHop(true)'}">×</button></div><div class="hop-than">
    ${daCo ? '' : '<div class="canhbao" style="margin-bottom:10px">Bài này chưa lưu, nên Claude sẽ viết thành <b>một bài nháp mới</b>.</div>'}
    <p>Đã sao chép câu này, anh dán vào ô chat Claude (tab Code) là xong:</p>
    <div class="the">${h(cau)}</div>
    <p class="mo nho">Claude viết xong, bài tự cập nhật ở đây sau vài giây (ở trạng thái Nháp để anh duyệt).</p></div>
    <div class="hop-cuoi"><span style="flex:1"></span><button class="nut chinh" onclick="dongHop(true)">Đã hiểu</button></div></div>`);
  dangSua = daCo ? b : null;
}

// ====================== CÀI ĐẶT ======================
function veCaiDat() {
  const c = caiDat;
  return `<div class="dau"><h1>Cài đặt</h1></div>
  <div class="luoi2">
  <div class="the full"><h3 style="margin-top:0">Kết nối Fanpage Facebook</h3>
    ${daKetNoi() ? `<div class="baotot" style="margin-bottom:12px">Đang kết nối với <b>${h(c.pageName)}</b> (ID ${h(c.pageId)})
      <div class="hang" style="margin-top:8px"><button class="nut nho" onclick="kiemTraKetNoi()">Kiểm tra kết nối</button><button class="nut nho do" onclick="ngatKetNoi()">Ngắt kết nối</button></div></div>` : ''}
    <details ${daKetNoi() ? '' : 'open'}><summary>Các bước kết nối fanpage</summary><ol class="buoc">
      <li>Mở <a href="https://developers.facebook.com/apps" target="_blank">developers.facebook.com/apps</a> → <b>Tạo ứng dụng</b> (đặt tên ví dụ “Tram Fanpage MiChi”), chọn trường hợp sử dụng <b>“Quản lý mọi thứ trên Trang của bạn”</b>. Xong vào <b>Cài đặt ứng dụng → Thông tin cơ bản</b> để lấy <b>ID ứng dụng</b> và <b>Khóa bí mật</b>.</li>
      <li>Mở <a href="https://developers.facebook.com/tools/explorer/" target="_blank">Graph API Explorer</a> → chọn ứng dụng vừa tạo → thêm quyền <code>pages_show_list</code>, <code>pages_read_engagement</code>, <code>pages_manage_posts</code> → bấm <b>Generate Access Token</b> → chọn đúng page muốn dùng → <b>Sao chép mã</b>. Nếu trước đó đã nối page khác, bấm <b>Chỉnh sửa quyền truy cập</b> để tick thêm page.</li>
      <li>Trong trang ứng dụng, chuyển sang <b>chế độ Trực tiếp</b> (mục Xuất bản). Link chính sách quyền riêng tư: <code>https://phuocph279.github.io/michi-lich-trong/app/quyen-rieng-tu.html</code>. <b>Chưa làm bước này thì người ngoài không thấy bài đăng.</b></li>
      <li>Dán 3 thứ vào đây rồi bấm <b>Kết nối</b>. Công cụ tự đổi sang mã <b>không hết hạn</b>. Khóa bí mật chỉ dùng 1 lần, không lưu lại.</li>
    </ol>
    <div class="hang" style="margin-top:12px;align-items:flex-end">
      <label class="tr">ID ứng dụng<input type="text" id="kAppId" style="width:180px"></label>
      <label class="tr">Khóa bí mật ứng dụng<input type="password" id="kSecret" style="width:220px"></label>
      <label class="tr" style="flex:1;min-width:240px">Mã truy cập (từ Graph API Explorer)<input type="password" id="kToken"></label>
      <button class="nut chinh" id="nutKetNoi" onclick="ketNoiFB()">Kết nối</button>
    </div>
    <div id="chonPage"></div>
    <p class="mo nho" style="margin-bottom:0">Mã kết nối được giữ kín trong Google của anh (phần Apps Script), app trên điện thoại không lưu và không ai đọc được.</p></details>
  </div>
  <div class="the"><h3 style="margin-top:0">Nội dung mặc định</h3>
    <label class="tr">Tên page (hiện ở xem trước khi chưa kết nối)<input type="text" id="cTen" value="${h(c.tenThuongHieu)}"></label><br>
    <label class="tr">Chữ ký cuối bài<textarea id="cChuKy" rows="3">${h(c.chuKy)}</textarea></label><br>
    <label class="tr">Hashtag<input type="text" id="cHash" value="${h(c.hashtag)}"></label><br>
    <div class="hang"><label class="tr">Giờ đăng mặc định<input type="time" id="cGio" value="${h(c.gioMacDinh)}"></label>
    <label class="tr">Ngày đăng bài “căn trống cuối tuần”<select id="cThu">${THU_DAI.map((t, i) => `<option value="${i}" ${+c.thuSale === i ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div>
  </div>
  <div class="the"><h3 style="margin-top:0">Nguồn dữ liệu căn</h3>
    <label class="tr">Link cổng dữ liệu (công cụ Tìm căn trống)<input type="text" id="cGw" value="${h(c.gatewayUrl)}"></label><br>
    <label class="tr">Mã nhóm<input type="text" id="cKey" value="${h(c.gatewayKey)}"></label>
  </div>
  <div class="full hang"><button class="nut chinh" onclick="luuCaiDat()">Lưu cài đặt</button>
    <span style="flex:1"></span><button class="nut do" onclick="dangXuat()">Thoát app trên máy này</button></div>
  </div>`;
}
async function luuCaiDat() {
  const moi = {
    tenThuongHieu: $('#cTen').value.trim(), chuKy: $('#cChuKy').value.trim(), hashtag: $('#cHash').value.trim(),
    gioMacDinh: $('#cGio').value || '19:30', thuSale: +$('#cThu').value, gatewayUrl: $('#cGw').value.trim(),
    gatewayKey: $('#cKey').value.trim()
  };
  try { const j = await goi('luuCaiDat', { caiDat: moi }); caiDat = { ...MAC_DINH, ...j.caiDat }; luuTam(); toast('Đã lưu cài đặt', 'tot'); veLai(); }
  catch (e) { toast(e.message, 'loi'); }
}
async function ketNoiFB() {
  const appId = $('#kAppId').value.trim(), secret = $('#kSecret').value.trim(), token = $('#kToken').value.trim();
  if (!token) return toast('Dán mã truy cập trước', 'loi');
  const n = $('#nutKetNoi'); n.disabled = true; n.textContent = 'Đang kết nối…';
  try {
    const j = await goi('ketNoi', { appId, secret, token });
    if (j.chon) {
      $('#chonPage').innerHTML = `<div class="canhbao" style="margin-top:12px">Tài khoản quản lý ${j.chon.length} page – chọn page muốn dùng:<div class="hang" style="margin-top:8px">${j.chon.map(p => `<button class="nut nho" onclick="chonPage('${h(p.id)}',${j.daiHan})">${h(p.name)}</button>`).join('')}</div></div>`;
    } else daKetNoiXong(j, j.daiHan);
  } catch (e) { toast(e.message, 'loi'); }
  n.disabled = false; n.textContent = 'Kết nối';
}
async function chonPage(id, daiHan) {
  try { daKetNoiXong(await goi('chonPage', { id }), daiHan); } catch (e) { toast(e.message, 'loi'); }
}
function daKetNoiXong(j, daiHan) {
  caiDat = { ...MAC_DINH, ...j.caiDat }; luuTam(); veLai();
  toast(`Đã kết nối “${caiDat.pageName}” ${daiHan ? '' : ' — lưu ý: chưa nhập ID ứng dụng/Khóa bí mật nên mã sẽ hết hạn sau vài giờ'}`, daiHan ? 'tot' : 'loi');
}
async function kiemTraKetNoi() {
  try { const x = await goi('kiemTraKetNoi'); toast(`Kết nối tốt: ${x.name} · ${x.theoDoi} người theo dõi`, 'tot'); }
  catch (e) { toast(e.message, 'loi'); }
}
async function ngatKetNoi() {
  if (!confirm('Ngắt kết nối Facebook? (Các bài đã hẹn trên Facebook vẫn sẽ lên bình thường.)')) return;
  try { const j = await goi('ngatKetNoi'); caiDat = { ...MAC_DINH, ...j.caiDat }; luuTam(); veLai(); } catch (e) { toast(e.message, 'loi'); }
}
function dangXuat() {
  if (!confirm('Thoát app trên máy này? App Trạm Fanpage cũ trên máy này cũng thoát theo. Lần sau mở cần nhập lại mã truy cập.')) return;
  ['tf-ma', 'tf-bai', 'tf-caidat'].forEach(k => localStorage.removeItem(k));
  location.reload();
}

