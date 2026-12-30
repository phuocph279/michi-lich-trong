// Khung app chung: trang chủ, chờ duyệt, giao việc, các phòng. Phần fanpage nằm ở fanpage.js.
const NGUOI = [
  { ten: 'Mai', vai: 'Trợ lý', hinh: 'mai', lam: 'Báo cáo, cảnh báo, kiểm tra các phòng', mo: true },
  { ten: 'Khoa', vai: 'Marketing', hinh: 'khoa', lam: 'Fanpage, bài viết, thống kê', mo: true, giao: true },
  { ten: 'Linh', vai: 'Sale', hinh: 'linh', lam: 'Tìm phòng, căn cần bán, xác nhận, booking, căn mới', mo: true },
  { ten: 'Minh', vai: 'Tài chính', hinh: 'minh', lam: 'Doanh thu, chi phí, lợi nhuận', mo: true },
  { ten: 'Thảo', vai: 'CSKH', hinh: 'thao', lam: 'Khách sắp đến, đang ở, sắp trả', mo: true }];
const TAB = [['lich', 'Lịch đăng'], ['bai', 'Bài viết'], ['sale', 'Căn trống'], ['kho', 'Kho căn'], ['caidat', 'Cài đặt']];
const GOI_Y = ['Viết 3 bài về MiChi Cottage', 'Viết 3 bài về MiChi Maison', 'Viết bài cho các ngày còn trống trong 7 ngày tới', 'Đọc lại bài nháp tuần này, viết cho cuốn hơn', 'Lấy lịch trống mới nhất, viết bài căn trống cuối tuần này'];
let man = 'nha', vuaVao = true, phongAi = 1, baiDoc = null, nhapViec = '';
let viec = []; try { viec = JSON.parse(localStorage.getItem('michi-viec') || '[]'); } catch (e) { }
const luuViec = () => { try { localStorage.setItem('michi-viec', JSON.stringify(viec.slice(0, 20))); } catch (e) { } };
const av = i => `<span class="av" style="background-image:url(hinh/${NGUOI[i].hinh}-dau.webp)"></span>`;
const theoGio = (a, b) => (a.ngay + a.gio).localeCompare(b.ngay + b.gio);
const canDien = b => /CHƯA ĐĂNG ĐƯỢC/.test(b.noiDung || '');
const dongTen = b => dongDau(b);
const nhanNgay = b => { const n = Math.round((tuIso(b.ngay) - homNay()) / 864e5); return n === 0 ? 'Hôm nay' : n === 1 ? 'Ngày mai' : `${THU[tuIso(b.ngay).getDay()]} ${dm(tuIso(b.ngay))}`; };
const theBai = b => canDien(b) && b.trangThai === 'nhap' ? '<span class="badge loi">Cần điền</span>' : badge(b.trangThai);
const mucBai = b => `<button class="mucdong" onclick="docBai('${h(b.id)}')">${av(1)}<span class="g"><b>${h(dongTen(b))}</b><small>${nhanNgay(b)}, ${h(b.gio)}${(b.anh || []).length ? '' : ', chưa có ảnh'}</small></span>${theBai(b)}</button>`;

// Gom bài theo mức cần xem
function nhomDuyet() {
  const hn = iso(homNay()), het = iso(congNgay(homNay(), 7));
  const ds = baiViet.filter(b => b.ngay && ['nhap', 'duyet', 'loi'].includes(b.trangThai)).sort(theoGio);
  return {
    loi: ds.filter(b => b.trangThai === 'loi'),
    chuaHen: ds.filter(b => b.trangThai === 'duyet'),
    gan: ds.filter(b => b.trangThai === 'nhap' && b.ngay >= hn && b.ngay <= het),
    qua: ds.filter(b => b.trangThai === 'nhap' && b.ngay < hn),
    sau: ds.filter(b => b.trangThai === 'nhap' && b.ngay > het)
  };
}
const MAN = {
  nha() {
    const n = nhomDuyet(), hn = iso(homNay()), nay = baiViet.filter(b => b.ngay === hn).sort(theoGio), y = [];
    const nhac = (t, p, l) => y.push(`<button class="mucdong" onclick="${l}">${av(1)}<span class="g"><b>${t}</b><small>${p}</small></span></button>`);
    if (!daKetNoi()) nhac('Chưa kết nối fanpage', 'Bấm để vào Cài đặt', "moTab('caidat')");
    if (n.loi.length) nhac(`${n.loi.length} bài gửi lên Facebook bị lỗi`, 'Mở để xem lý do và gửi lại', "moMan('duyet')");
    if (n.chuaHen.length) nhac(`${n.chuaHen.length} bài đã duyệt nhưng chưa hẹn đăng`, 'Facebook chưa nhận các bài này', "moMan('duyet')");
    const nhapNay = nay.filter(b => b.trangThai === 'nhap').length;
    if (nhapNay) nhac(`${nhapNay} bài hôm nay còn là nháp`, 'Chưa duyệt thì bài không tự lên', "moMan('duyet')");
    const thieu = n.gan.concat(n.chuaHen).filter(b => !(b.anh || []).length).length;
    if (thieu) nhac(`${thieu} bài sắp tới chưa có ảnh`, 'Mở bài để thêm ảnh từ máy hoặc Drive', "moMan('duyet')");
    let trong = 0; for (let i = 0; i < 7; i++) if (!baiViet.some(b => b.ngay === iso(congNgay(homNay(), i)))) trong++;
    if (trong) nhac(`${trong} ngày chưa có bài trong 7 ngày tới`, 'Bấm để mở lịch đăng', "moTab('lich')");
    const nha7 = CAN_NHA.map(timCan).filter(Boolean), o3 = (so, ten, l) => `<button onclick="${l}"><strong>${so}</strong>${ten}</button>`;
    return `<div class="dinh nha"><div class="loi"><p>${THU_DAI[homNay().getDay()]}, ${dm(homNay())}</p><h2>Chào anh Phước,<br>cả đội sẵn sàng</h2></div>
      <div class="o3d" id="o3d"><div class="tam" aria-hidden="true">${NGUOI.map(p => `<i style="background-image:url(hinh/${p.hinh}.webp)"></i>`).join('')}</div><button class="rong" onclick="moRongNha()">Mở rộng</button></div>
      <div class="doi">${NGUOI.map((p, i) => `<button onclick="moPhong(${i})"><b>${p.ten}</b>${p.vai}</button>`).join('')}</div></div>
      <div class="than"><div class="so3">${o3(n.gan.length, 'bài chờ duyệt trong 7 ngày', "moMan('duyet')")}${bk ? o3(donPhan('den').length, 'khách sắp đến', "moThao('den')") : o3('–', maBK() ? 'khách, đang đọc sổ' : 'khách, cần mã booking', "moThao('den')")}${nha7.length ? o3(nha7.reduce((a, c) => a + demTrong(c, 7).length, 0), 'đêm trống trong 7 ngày', "kyBan=7;tabLinh='ban';moLinh()") : o3('–', 'đêm trống, chưa có lịch', "kyBan=7;tabLinh='ban';moLinh()")}</div>
      <div class="haicot"><div><h3>Hôm nay lên fanpage</h3>${nay.map(b => `<button class="mucdong" onclick="docBai('${h(b.id)}')"><span class="gio">${h(b.gio)}</span><span class="g"><b>${h(dongTen(b))}</b></span>${theBai(b)}</button>`).join('') || '<p class="mo">Hôm nay chưa có bài nào.</p>'}</div>
      <div><h3>Cần để ý</h3>${nhacMai() + nhacThao() + nhacCanBan() + y.join('') || '<p class="mo">Mọi thứ ổn, không có gì cần nhắc.</p>'}</div></div></div>`;
  },
  duyet() {
    const n = nhomDuyet(), khoi = (t, ds, p) => ds.length ? `<h3>${t}</h3>${p ? `<p class="mo nho">${p}</p>` : ''}${ds.map(mucBai).join('')}` : '';
    const co = n.loi.length + n.chuaHen.length + n.gan.length;
    return `<div class="than dau1 doc"><h2>Chờ duyệt</h2><p class="mo">Bấm vào bài để đọc, duyệt và hẹn đăng.</p>
      ${khoi('Bị lỗi', n.loi)}${khoi('Đã duyệt, chưa hẹn đăng', n.chuaHen, 'Mở bài rồi bấm Hẹn đăng thì Facebook mới nhận.')}${khoi('Trong 7 ngày tới', n.gan)}${co ? '' : '<h3>Hết việc cần duyệt</h3><p class="mo">7 ngày tới không còn bài nháp nào.</p>'}
      ${n.qua.length ? `<details><summary>${n.qua.length} bài nháp đã quá ngày</summary>${n.qua.map(mucBai).join('')}</details>` : ''}
      ${n.sau.length ? `<details><summary>${n.sau.length} bài nháp về sau</summary>${n.sau.map(mucBai).join('')}</details>` : ''}</div>`;
  },
  bai() {
    const b = baiViet.find(x => x.id === baiDoc);
    if (!b) return MAN.duyet();
    const kh = b.trangThai === 'hen' || b.trangThai === 'da-dang', id = h(b.id), luc = thoiDiem(b), qua = luc < new Date(), a = b.anh || [];
    return `<button class="lui" onclick="moMan('duyet')">‹ Chờ duyệt</button><div class="than doc" style="padding-top:4px">${theBai(b)}
      <h2 style="font-size:24px;margin-top:6px">${h(dongTen(b))}</h2><p class="mo nho">${h(LOAI[b.loai] || '')}${(b.can || []).length ? ', ' + h(b.can.map(m => timCan(m)?.ten || m).join(', ')) : ''}</p>
      ${b.loi ? `<p class="baoloi" style="margin-top:12px">${h(b.loi)}</p>` : ''}
      <div class="fb"><div class="fbd"><span class="av">M</span><div><div class="tn">${h(caiDat.pageName || caiDat.tenThuongHieu)}</div><div class="tg">Xem trước trên Facebook</div></div></div>
      <div class="nd">${h(b.noiDung)}</div>${a.length ? `<div class="lg" style="grid-template-columns:repeat(${a.length > 1 ? 2 : 1},minmax(0,1fr))">${a.slice(0, 4).map((x, i) => `<div style="aspect-ratio:1;background-image:url('${anhUrl(x)}')">${i === 3 && a.length > 4 ? `<div class="them">+${a.length - 4}</div>` : ''}</div>`).join('')}</div>` : '<div class="chuaanh">Bài chưa có ảnh</div>'}</div>
      ${canDien(b) ? '<p class="luuy">Bài này còn chỗ trống trong ngoặc vuông. Bấm Sửa bài, điền thông tin thật và xóa dòng cảnh báo rồi mới duyệt được.</p>' : ''}
      ${kh ? `<p class="${b.trangThai === 'hen' ? 'luuy' : 'baotot'}" style="margin-top:12px">${b.trangThai === 'hen' ? `Đã hẹn ${h(b.gio)}, ${THU_DAI[luc.getDay()]} ${dm(luc)}. Facebook tự đăng, tắt máy cũng được.` : 'Bài đã lên Facebook.'}</p><div class="nuts">${/^https:\/\//.test(b.link || '') ? `<a class="chinhto nut" href="${h(b.link)}" target="_blank" rel="noopener">Xem trên Facebook</a>` : ''}<button class="chinhto" onclick="moSoan('${id}')">Mở chi tiết</button></div>`
      : `<div class="hang" style="margin-top:16px;align-items:flex-end"><label class="tr">Ngày đăng<input type="date" id="dNgay" value="${h(b.ngay)}"></label><label class="tr">Giờ đăng<input type="time" id="dGio" value="${h(b.gio)}"></label></div>${qua ? '<p class="luuy">Ngày giờ này đã qua. Chọn ngày mới trước khi hẹn đăng.</p>' : ''}
      <div class="nuts"><button class="chinhto" onclick="moSoan('${id}')">Sửa bài, thêm ảnh</button><button class="chinhto" onclick="nhoSua('${id}')">Nhờ Khoa sửa</button>
      ${b.trangThai === 'nhap' ? `<button class="chinhto c" style="grid-column:1/-1" id="nutDuyet" onclick="duyetNhanh('${id}')" ${canDien(b) ? 'disabled' : ''}>Duyệt</button>` : `<button class="chinhto" onclick="duyetNhanh('${id}','nhap')">Bỏ duyệt</button><button class="chinhto c" id="nutDang" onclick="henNhanh('${id}')">Hẹn đăng</button>`}</div>`}</div>`;
  },
  giao() {
    return `<div class="than dau1 doc"><h2>Giao việc</h2><p class="mo">Chọn người, nói việc cần làm.</p>
      <div class="nguoi">${NGUOI.map((p, i) => `<button aria-pressed="${phongAi === i}" onclick="phongAi=${i};veLai()">${av(i)}${p.ten}</button>`).join('')}</div>
      ${NGUOI[phongAi].giao ? `<textarea id="viecmoi" aria-label="Việc cần làm" placeholder="Ví dụ: viết 3 bài về Cottage cho nhóm gia đình" oninput="nhapViec=this.value">${h(nhapViec)}</textarea>
      <div class="hang" style="gap:8px;margin-top:10px">${GOI_Y.map(g => `<button class="chipto" onclick="nhapViec=this.textContent;veLai()">${g}</button>`).join('')}</div>
      <button class="chinhto c" style="margin-top:16px" onclick="giaoViec()">Chép việc cho ${NGUOI[phongAi].ten}</button>
      <p class="mo nho" style="margin-top:10px">Bấm xong, dán vào Claude trên laptop rồi gửi. Khoa viết xong thì bài tự hiện ở mục Chờ duyệt.</p>` : `<p class="luuy">${NGUOI[phongAi].ten} chưa nhận việc qua đây được. ${NGUOI[phongAi].mo ? 'Vào Các phòng để xem phòng này.' : `Phòng ${NGUOI[phongAi].vai} chưa mở.`}</p>`}
      ${viec.length ? `<h3>Đã chép gần đây</h3>${viec.map((v, i) => `<div class="mucdong">${av(1)}<span class="g"><b>${h(v.t)}</b><small>${h(v.luc)}</small></span><button class="chipto" onclick="chepLai(${i})">Chép lại</button><button class="chipto" aria-label="Bỏ khỏi danh sách" onclick="viec.splice(${i},1);luuViec();veLai()">Bỏ</button></div>`).join('')}` : ''}</div>`;
  },
  cac: () => `<div class="than dau1 doc"><h2>Các phòng</h2><p class="mo">Làm xong phòng nào mở phòng đó.</p><div class="dsphong" style="margin-top:12px">${NGUOI.map((p, i) => `<button class="mucdong" onclick="moPhong(${i})">${av(i)}<span class="g"><b>${p.ten}, ${p.vai}</b><small>${p.lam}</small></span><span class="badge ${p.mo ? 'da-dang' : ''}">${p.mo ? 'Đang mở' : 'Chưa mở'}</span></button>`).join('')}</div></div>`,
  chua: () => { const p = NGUOI[phongAi]; return `<button class="lui" onclick="moMan('cac')">‹ Các phòng</button><div class="than doc" style="text-align:center"><div style="height:250px;background:center/contain no-repeat url(hinh/${p.hinh}.webp)"></div><h2 style="margin-top:10px">${p.ten}, ${p.vai}</h2><p class="mo">${p.lam}</p><p class="luuy">Phòng này chưa mở. Làm xong Marketing rồi tới lượt phòng kế tiếp.</p></div>`; },
  linh: () => veLinh(),
  minh: () => veMinh(),
  thao: () => veThao(),
  mai: () => veMai(),
  phong() {
    const f = { lich: veLich, bai: veDanhSach, kho: veKho, sale: veSale, caidat: veCaiDat }[trang];
    return `<div class="phong">${av(1)}<div><h2>Khoa</h2><p>${daKetNoi() ? 'Fanpage ' + h(caiDat.pageName || caiDat.pageId) : 'Marketing, chưa kết nối fanpage'}</p></div></div>
      <div class="tab">${TAB.map(t => `<button aria-pressed="${trang === t[0]}" onclick="moTab('${t[0]}')">${t[1]}</button>`).join('')}</div><div class="than phongkhoa">${f()}</div>`;
  }
};
const THUOC = { nha: 'nha', duyet: 'duyet', bai: 'duyet', giao: 'giao', cac: 'cac', chua: 'cac', linh: 'cac', minh: 'cac', thao: 'cac', mai: 'cac', phong: 'cac' };
function veLai() {
  const cuon = document.querySelector('.tab')?.scrollLeft || 0;
  $('#noiDung').innerHTML = MAN[man](); vuaVao = false;
  const t = document.querySelector('.tab'); if (t) t.scrollLeft = cuon;
  document.querySelectorAll('nav button').forEach(b => b.dataset.di === THUOC[man] ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  const n = nhomDuyet().gan.length; $('#soDuyet').hidden = !n; $('#soDuyet').textContent = n;
  if (man === 'phong' && trang === 'lich') ganLich();
  ganNha();
}
// Tự cập nhật ngầm thì không vẽ lại khi đang gõ, kẻo mất chữ
function veLaiNen() { if (document.body.classList.contains('to')) return; const e = document.activeElement; if (e && e.closest('#noiDung') && /INPUT|TEXTAREA|SELECT/.test(e.tagName)) return; veLai(); }
function moMan(m) { man = m; vuaVao = m === 'nha'; veLai(); scrollTo(0, 0); }
function moTab(t) { trang = t; man = 'phong'; veLai(); scrollTo(0, 0); document.querySelector('.tab [aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); }
function moTrang(t) { moTab(t); }
function moPhong(i) { phongAi = i; if (i === 0) moMai(); else if (i === 2) moLinh(); else if (i === 3) moMinh(); else if (i === 4) moThao(); else if (NGUOI[i].mo) moTab('lich'); else moMan('chua'); }
function docBai(id) { baiDoc = id; moMan('bai'); }
function ngayGioChon(b) { return { ...b, ngay: $('#dNgay')?.value || b.ngay, gio: $('#dGio')?.value || b.gio }; }
async function duyetNhanh(id, tt = 'duyet') {
  const b = ngayGioChon(baiViet.find(x => x.id === id)), loi = tt === 'duyet' ? kiemTraBai(b, true) : '';
  if (loi) return toast(loi, 'loi');
  document.querySelectorAll('.nuts button').forEach(x => x.disabled = true);
  try { await luuBaiMay({ ...b, trangThai: tt, loi: '' }); toast(tt === 'duyet' ? 'Đã duyệt. Bấm Hẹn đăng để Facebook nhận bài.' : 'Đã đưa về nháp', 'tot'); }
  catch (e) { toast(e.message, 'loi'); }
  veLai();
}
async function henNhanh(id) {
  dangSua = JSON.parse(JSON.stringify(ngayGioChon(baiViet.find(x => x.id === id)))); dangSuaBan = false;
  if (thoiDiem(dangSua) < new Date()) { dangSua = null; return toast('Ngày giờ đã qua, chọn ngày mới trước.', 'loi'); }
  await dang();
  if (!$('#phu').innerHTML) { dangSua = null; veLai(); }
}
function nhoSua(id) { const b = baiViet.find(x => x.id === id); phongAi = 1; nhapViec = `Viết lại bài có mã ${b.id} (${dongTen(b).slice(0, 60)}): `; moMan('giao'); const o = $('#viecmoi'); o.focus(); o.setSelectionRange(o.value.length, o.value.length); }
async function chep(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch (e) { }
  const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.append(a); a.select();
  let ok = false; try { ok = document.execCommand('copy'); } catch (e) { } a.remove(); return ok;
}
const cauViec = t => /^Trạm Fanpage:/i.test(t) ? t : `Trạm Fanpage: ${t}. Để trạng thái Nháp cho anh duyệt.`;
async function giaoViec() {
  const t = nhapViec.trim().replace(/[:.\s]+$/, ''); if (!t) { toast('Gõ việc cần làm trước nhé', 'loi'); return $('#viecmoi').focus(); }
  if (!await chep(cauViec(t))) return toast('Máy không cho chép. Bôi đen chữ trong ô rồi chép tay.', 'loi');
  viec.unshift({ t, luc: new Date().toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }) }); luuViec(); nhapViec = ''; veLai(); toast('Đã chép. Dán vào Claude trên laptop rồi gửi.', 'tot');
}
async function chepLai(i) { toast(await chep(cauViec(viec[i].t)) ? 'Đã chép' : 'Máy không cho chép', ''); }

// Màn hình nhập mã
function manHinhMa(loi) {
  $('#phu').innerHTML = ''; document.querySelector('.app').style.display = 'none';
  let c = $('#cuaMa'); if (!c) { c = document.createElement('div'); c.id = 'cuaMa'; document.body.append(c); }
  c.innerHTML = `<div class="cua"><div class="h"></div><h2 style="margin:10px 0 6px">MiChi in Đà Lạt</h2><p class="mo">Nhập mã truy cập Trạm Fanpage. Mã nằm ở tab “Thông tin” trong Google Sheet <b>Trạm Fanpage MiChi</b>.</p>
    ${loi ? `<p class="baoloi" style="margin-top:12px">${h(loi)}</p>` : ''}<input type="password" id="oMa" aria-label="Mã truy cập" placeholder="Mã truy cập" autocapitalize="off" autocomplete="off" spellcheck="false">
    <button class="chinhto c" id="nutMa" onclick="nhapMa()">Vào app</button></div>`;
  $('#oMa').onkeydown = e => { if (e.key === 'Enter') nhapMa(); };
}
async function nhapMa() {
  const m = $('#oMa').value.trim(); if (!m) return;
  localStorage.setItem('tf-ma', m); const n = $('#nutMa'); n.disabled = true; n.textContent = 'Đang kiểm tra…';
  try { await goi('phienBan'); $('#cuaMa').remove(); document.querySelector('.app').style.display = ''; batDau(); }
  catch (e) { if (maTruyCap()) { n.disabled = false; n.textContent = 'Vào app'; toast(e.message, 'loi'); } }
}

// Khởi động
document.querySelectorAll('nav button').forEach(b => b.onclick = () => moMan(b.dataset.di));
addEventListener('beforeunload', e => { if (dangSua && dangSuaBan) { e.preventDefault(); e.returnValue = ''; } });
let cheDoDT = laDT();
addEventListener('resize', () => { if (laDT() !== cheDoDT) { cheDoDT = laDT(); if (!dangSua) veLaiNen(); } });
async function kiemTraMoi(baoTin) {
  if (!maTruyCap() || document.visibilityState !== 'visible') return;
  try { const j = await goi('phienBan'); if (j.phienBan && j.phienBan !== phienBan) { await taiLaiBai(); if (baoTin) toast('Bài viết vừa được cập nhật'); } } catch (e) { }
}
setInterval(() => kiemTraMoi(true), 20000);
document.addEventListener('visibilitychange', () => kiemTraMoi(false));
async function batDau() {
  if (!maTruyCap()) return manHinhMa();
  try {
    baiViet = JSON.parse(localStorage.getItem('tf-bai') || '[]');
    caiDat = { ...MAC_DINH, ...JSON.parse(localStorage.getItem('tf-caidat') || '{}') };
    kho = JSON.parse(localStorage.getItem('tf-kho') || '{"cans":[]}');
  } catch (e) { }
  if (baiViet.length) veLai(); else $('#noiDung').innerHTML = '<div class="dangtai">Đang tải dữ liệu…</div>';
  try { await taiLaiBai(); }
  catch (e) { if (maTruyCap()) { if (!baiViet.length) $('#noiDung').innerHTML = '<div class="dangtai"><p>Chưa tải được dữ liệu.</p><button class="nut" onclick="batDau()">Thử lại</button></div>'; toast('Chưa tải được bài mới: ' + e.message, 'loi'); } return; }
  if (!kho.capNhat || Date.now() - new Date(kho.capNhat) > 3 * 3600e3) taiKhoCan(false);
  kiemTraBaiHen();
}
setInterval(kiemTraBaiHen, 10 * 60e3);
batDau();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
