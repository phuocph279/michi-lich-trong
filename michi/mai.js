// Phòng Trợ lý (Mai): gom số liệu các phòng thành báo cáo, cảnh báo, kiểm tra chất lượng, lịch 7 ngày và việc cần nhớ.
// Chỉ đọc, không ghi vào sổ hay fanpage, không tự nhắn ai. Tên khách và số tiền chỉ giữ trong lúc mở app.
// Máy chỉ lưu: việc anh tự ghi, và vài con số đếm mỗi ngày để so với lần trước (không có tên khách, không có số tiền).
const TAB_MAI = [['nay', 'Hôm nay'], ['canh', 'Cảnh báo'], ['kiem', 'Kiểm tra'], ['tuan', '7 ngày tới'], ['nho', 'Việc cần nhớ']];
let tabMai = 'nay', maiLoiBai = '', maiLuc = null, maiDang = false, maiThu = 0, maiNho = [], maiMoc = {}, maiGo = { t: '', ngay: '' };
try { maiNho = JSON.parse(localStorage.getItem('mai-nho') || '[]'); maiMoc = JSON.parse(localStorage.getItem('mai-moc') || '{}'); } catch (e) { }
const luuMai = () => { try { localStorage.setItem('mai-nho', JSON.stringify(maiNho)); localStorage.setItem('mai-moc', JSON.stringify(maiMoc)); } catch (e) { } };
const choMai = async xong => { for (let i = 0; i < 120 && !xong(); i++) await new Promise(r => setTimeout(r, 500)); };

// ====================== TẢI ======================
// Mở phòng Mai thì lấy số liệu mới của cả bốn phòng. Phần nào lỗi thì báo rõ phần đó, không coi là ổn.
async function taiMai(ep) {
  if (maiDang || !ep && Date.now() - maiThu < 5 * 60e3) return;
  maiDang = true; maiThu = Date.now(); if (man === 'mai') veLaiNen();
  const viecTai = [taiLaiBai().then(() => { maiLoiBai = ''; }, e => { maiLoiBai = e.message; })];
  if (caiDat.gatewayUrl && (ep || !kho.capNhat || Date.now() - new Date(kho.capNhat) > 3 * 3600e3)) viecTai.push(taiKhoCan(false));
  if (maBK()) viecTai.push((async () => { if (bkDang) await choMai(() => !bkDang); else await taiBK(); if (maBK()) { if (tcDang) await choMai(() => !tcDang); else await tcTai(); } })());
  await Promise.all(viecTai);
  maiDang = false; maiLuc = new Date(); ghiMoc();
  if (man === 'mai' || man === 'nha') veLaiNen();
}
function moMai(t) { if (t) tabMai = t; moMan('mai'); taiMai(); }

// ====================== GOM SỐ LIỆU ======================
const conHieuLuc = d => !huyBK(d) && d.den && d.di;
const nhaMai = () => Object.keys(NHA_XN).map(ma => ({ ma, ten: NHA_XN[ma].ten, c: timCan(ma) }));
const khachNgay = k => { const l = bk ? bk.ds.filter(conHieuLuc) : []; return { den: l.filter(d => d.den === k), di: l.filter(d => d.di === k), o: l.filter(d => d.den < k && k < d.di && d.trangThai !== 'Đã trả phòng') }; };
// Khách đã tới ngày nhận phòng mà sổ vẫn còn nợ
const canThuMai = () => bk ? bk.ds.filter(d => !huyBK(d) && d.no > 0 && d.den && d.den <= iso(homNay())).sort((a, b) => a.den.localeCompare(b.den)) : [];
const baiNgay = k => baiViet.filter(b => b.ngay === k).sort(theoGio);
function trungDon() {
  const kq = [], hn = iso(homNay());
  nhaMai().forEach(n => { const l = bk.ds.filter(d => conHieuLuc(d) && d.can === n.ten && d.di >= hn); l.forEach((a, i) => l.slice(i + 1).forEach(b => { if (a.den < b.di && b.den < a.di) kq.push([a, b]); })); });
  return kq;
}
// Đã có đơn chắc chắn mà lịch căn vẫn để trống: dễ bị bán trùng
const lichQuenKhoa = () => nhaMai().map(n => ({ ten: n.ten, dem: n.c ? demToi(30).filter(k => ttDem(n.c, k) === 'trong' && bk.ds.some(d => d.can === n.ten && conHieuLuc(d) && d.trangThai !== 'Giữ chỗ' && d.den <= k && k < d.di)) : [] })).filter(x => x.dem.length);
const dsNgay = (l, dv = 'đêm') => l.slice(0, 5).map(k => dm(tuIso(k))).join(', ') + (l.length > 5 ? ` và ${l.length - 5} ${dv} nữa` : '');

// ====================== CẢNH BÁO ======================
// gap: nên xử lý ngay hôm nay. Còn lại: nên để ý.
function canhBaoMai() {
  const y = [], hn = iso(homNay()), mai = iso(congNgay(homNay(), 1)), bay = new Date();
  const them = (gap, ai, t, p, l) => y.push({ gap: !!gap, ai, t, p, l });
  maiNho.filter(v => !v.xong && v.ngay && v.ngay <= hn).forEach(v => them(1, 0, v.t, v.ngay < hn ? `Việc anh hẹn ngày ${dm(tuIso(v.ngay))}, đã quá ngày` : 'Việc anh hẹn hôm nay', "moMai('nho')"));

  // Khoa
  if (maiLoiBai) them(1, 1, 'Chưa lấy được bài viết mới nhất', maiLoiBai, 'taiMai(true)');
  if (!daKetNoi() && !maiLoiBai) them(1, 1, 'Fanpage chưa kết nối', 'Bài hẹn sẽ không lên được. Bấm để vào Cài đặt', "moTab('caidat')");
  const n = nhomDuyet(), nay = baiNgay(hn);
  if (n.loi.length) them(1, 1, `${n.loi.length} bài gửi lên Facebook bị lỗi`, 'Mở để xem lý do và gửi lại', "moMan('duyet')");
  const tre = baiViet.filter(b => b.trangThai === 'hen' && b.ngay && bay - thoiDiem(b) > 30 * 60e3);
  if (tre.length) them(1, 1, `${tre.length} bài đã quá giờ hẹn mà chưa thấy lên`, 'Mở fanpage xem bài đã đăng chưa', `docBai('${h(tre[0].id)}')`);
  const nhapNay = nay.filter(b => b.trangThai === 'nhap').length, henNay = n.chuaHen.filter(b => b.ngay <= hn).length, henSau = n.chuaHen.length - henNay;
  if (nhapNay) them(1, 1, `${nhapNay} bài hôm nay còn là nháp`, 'Chưa duyệt thì bài không tự lên', "moMan('duyet')");
  if (henNay) them(1, 1, `${henNay} bài đã duyệt nhưng chưa hẹn, đã tới ngày đăng`, 'Bấm Hẹn đăng thì Facebook mới nhận', "moMan('duyet')");
  if (henSau) them(0, 1, `${henSau} bài đã duyệt nhưng chưa hẹn đăng`, 'Facebook chưa nhận các bài này', "moMan('duyet')");
  const ngayTrong = demToi(7).filter(k => !baiNgay(k).length);
  if (ngayTrong.length && !(maiLoiBai && !baiViet.length)) them(0, 1, `${ngayTrong.length} ngày chưa có bài trong 7 ngày tới`, dsNgay(ngayTrong, 'ngày'), "moTab('lich')");

  // Lịch căn
  if (!kho.cans.length) them(1, 2, 'Chưa có lịch căn trống', 'Vào Căn cần bán, bấm Lấy lịch mới nhất', "tabLinh='ban';moLinh()");
  else {
    if (Date.now() - new Date(kho.capNhat) > 9 * 3600e3) them(0, 2, 'Lịch căn đã cũ hơn 9 tiếng', 'Lấy lịch mới trước khi báo khách', "tabLinh='ban';moLinh()");
    nhaMai().filter(x => x.c).forEach(x => {
      const t3 = demTrong(x.c, 3), chua = demToi(7).filter(k => ttDem(x.c, k) === 'chua');
      if (t3.length) them(t3.includes(hn), 2, `${x.ten} trống ${t3.length} đêm trong 3 ngày tới`, `Đêm ${dsNgay(t3)}`, "kyBan=3;tabLinh='ban';moLinh()");
      if (chua.length) them(0, 2, `${x.ten} có ${chua.length} đêm chưa rõ lịch`, `Đêm ${dsNgay(chua)}`, "kyBan=7;tabLinh='ban';moLinh()");
    });
  }

  // Booking, CSKH
  if (!maBK()) them(1, 2, 'Chưa mở được sổ booking trên máy này', 'Nhập mã booking một lần thì Mai mới xem được khách và tiền', 'moBK()');
  else if (bkLoi) them(1, 2, 'Lần đọc sổ booking vừa rồi bị lỗi', bkLoi, 'moBK()');
  if (bk) {
    const bkMo = (l, d) => d ? `bkLoc='${l}';moBK();moDonBK(${d.dong})` : `bkLoc='${l}';bkForm=null;moBK()`;
    trungDon().forEach(([a, b]) => them(1, 2, `${a.can} có hai đơn trùng ngày`, `${a.ten || 'Khách'} (${dm(tuIso(a.den))} đến ${dm(tuIso(a.di))}) và ${b.ten || 'khách'} (${dm(tuIso(b.den))} đến ${dm(tuIso(b.di))})`, bkMo('toi', a)));
    lichQuenKhoa().forEach(x => them(1, 2, `${x.ten}: có đơn mà lịch vẫn để trống`, `Đêm ${dsNgay(x.dem)}. Khóa lịch để khỏi bán trùng`, bkMo('toi')));
    demChuaCoDon().forEach(x => them(x.dem.some(k => k <= iso(congNgay(homNay(), 3))), 2, `${x.ten}: lịch kín mà sổ chưa có đơn`, `Đêm ${dsNgay(x.dem)}`, bkMo('thieu')));
    bk.ds.filter(d => conHieuLuc(d) && d.trangThai === 'Giữ chỗ' && (d.den === hn || d.den === mai)).forEach(d => them(1, 2, `${d.ten || 'Khách'} đến ${d.den === hn ? 'hôm nay' : 'ngày mai'} mà mới giữ chỗ`, `${d.can}, chưa ghi đã cọc`, bkMo('toi', d)));
    const thu = canThuMai(), cu = bk.ds.filter(quaNgayBK).length, thieu = bk.ds.filter(d => thieuBK(d) && !quaNgayBK(d)).length;
    if (thu.length) them(1, 3, `${thu.length} khách đã tới ngày nhận phòng mà sổ còn ghi nợ`, `Tổng ${vnd(thu.reduce((a, d) => a + d.no, 0))} theo sổ`, bkMo('no'));
    if (thieu) them(0, 2, `${thieu} đơn thiếu thông tin`, 'Bổ sung để doanh thu tính đúng', bkMo('thieu'));
    if (cu) them(0, 2, `${cu} đơn đã qua ngày trả mà chưa đổi trạng thái`, 'Cập nhật thành Đã trả phòng', bkMo('thieu'));
    PHAN_THAO.forEach(([k, , v]) => { const l = donPhan(k).filter(chuaGui); if (l.length) them(k === 'den' && l.some(d => d.den <= mai), 4, `${l.length} khách ${v.toLowerCase()} chưa gửi tin`, 'Tin đã soạn sẵn, dấu đã gửi tính theo máy này', `moThao('${k}')`); });
  }
  if (typeof hotCu === 'function' && hotCu() > 30) them(0, 4, 'Danh sách điểm hot đã quá 30 ngày', 'Nhắn Claude ở phòng Thảo: Cập nhật hot trend', "moThao('den')");

  // Minh
  if (maBK() && tcLoi) them(1, 3, 'Lần đọc sổ tài chính vừa rồi bị lỗi', tcLoi, 'moMinh()');
  if (tc) {
    const t = hn.slice(0, 7), hong = tc.chi.concat(tc.hh).filter(x => !tcDu(x)).length;
    if (hong) them(0, 3, `${hong} dòng chi phí, hoa hồng thiếu ngày hoặc số tiền`, 'Chưa được tính vào lợi nhuận', 'moMinh()');
    if (t >= TC_DAU) {
      const g = tcGop(t); if (g.lai < 0) them(0, 3, `Tháng này đang lỗ dự kiến ${tcTien(-g.lai)}`, `Doanh thu ${tcTien(g.thu)}, chi phí ${tcTien(g.chi)}`, 'moMinh()');
    }
    const truoc = tcLech(t, -1);
    if (truoc >= TC_DAU) ['cot', 'mai'].forEach(p => { if (!tc.chi.some(c => c.donVi === TC_DV[p] && tcPhanBo(c, truoc))) them(0, 3, `${TC_DV[p]} chưa ghi chi phí ${tcNhan(truoc).toLowerCase()}`, 'Lợi nhuận tháng đó đang cao hơn thật', 'moMinh()'); });
  }
  return y.sort((a, b) => b.gap - a.gap);
}
const theCanh = x => `<button class="mucdong" onclick="${x.l}">${av(x.ai)}<span class="g"><b>${h(x.t)}</b><small>${NGUOI[x.ai].ten}: ${h(x.p)}</small></span>${x.gap ? '<span class="badge loi">Gấp</span>' : ''}</button>`;
// Dòng ở trang chủ. Các dòng nhắc riêng của từng phòng vẫn nằm bên dưới.
function nhacMai() {
  const n = canhBaoMai().filter(x => x.gap).length;
  return n ? `<button class="mucdong" onclick="moMai('canh')">${av(0)}<span class="g"><b>Mai thấy ${n} việc gấp</b><small>Bấm để xem hết và xử lý từng việc</small></span><span class="badge loi">Gấp</span></button>` : '';
}

// ====================== KIỂM TRA CHẤT LƯỢNG ======================
const SO_TIEN_MAI = /\d[\d.,]*\s*(k|tr|triệu|nghìn|đ|vnđ|vnd)(?![\p{L}])/iu;
const SO_DT_MAI = /(?:\+?84|0)(?:[\s.\-]?\d){9}(?!\d)/g;
const soGon = s => String(s).replace(/\D/g, '').replace(/^84/, '0');
// chu: lỗi về lời, nhờ Khoa viết lại được. anh: phần anh tự làm.
function loiBaiMai(b) {
  const t = b.noiDung || '', can = b.can || [], chu = [], anh = [];
  if (canDien(b) || /\[[^\]\n]+\]/.test(t) || /\(điền [^)]*\)/i.test(t)) anh.push('còn chỗ trống chưa điền');
  if (!(b.anh || []).length) anh.push('chưa có ảnh');
  if (t.trim().length < 150) chu.push('bài quá ngắn');
  // Bài gộp cả nhà MiChi lẫn căn bán giúp thì được có giá của Cottage, Maison nên không xét ở đây
  if (can.length && !can.some(m => CAN_NHA.includes(m)) && SO_TIEN_MAI.test(t)) chu.push('căn bán giúp mà bài có ghi giá');
  const soNha = [HOTLINE_XN, ...((caiDat.chuKy || '').match(SO_DT_MAI) || [])].map(soGon); // hotline và số trong chữ ký fanpage
  if ((t.match(SO_DT_MAI) || []).some(s => !soNha.includes(soGon(s)))) chu.push('có số điện thoại lạ, không phải số của MiChi');
  if (/hoàn\s*(lại\s*)?(tiền\s*)?100\s*%/i.test(t)) chu.push('có câu hoàn 100%, trái với câu hủy đổi anh đã chốt');
  if (can.includes('MC 02') && /bậc thềm/i.test(t)) chu.push('nhắc chuyện bậc thềm của Maison');
  if (can.includes('MC 01') && /gác[^.\n]{0,30}\d+\s*(người|khách)/i.test(t)) chu.push('ghi số người trên gác của Cottage');
  const tua = dongDau(b).trim().toLowerCase(), k = tuIso(b.ngay);
  if (t.trim() && baiViet.some(x => x.id !== b.id && x.ngay && Math.abs(tuIso(x.ngay) - k) <= 30 * 864e5 && dongDau(x).trim().toLowerCase() === tua)) chu.push('câu mở đầu trùng với bài khác trong 30 ngày');
  return { b, chu, anh };
}
const baiCanXet = () => { const ds = demToi(8); return baiViet.filter(b => ds.includes(b.ngay) && ['nhap', 'duyet', 'hen', 'loi'].includes(b.trangThai)).sort(theoGio).map(loiBaiMai); };
const lyDoMai = x => x.chu.concat(x.anh);
const cauLamLai = x => `Trạm Fanpage: viết lại bài có mã ${x.b.id} vì ${x.chu.join('; ')}. Giữ đúng thông tin căn, để trạng thái Nháp cho anh duyệt.`;
async function chepLamLai(id) { const x = baiCanXet().find(y => y.b.id === id); if (x) toast(await chep(cauLamLai(x)) ? 'Đã chép. Dán vào Claude trên laptop rồi gửi.' : 'Máy không cho chép.', ''); }
async function chepLamLaiHet() {
  const l = baiCanXet().filter(x => x.chu.length && x.b.trangThai !== 'hen');
  toast(await chep(`Trạm Fanpage: viết lại các bài sau, giữ đúng thông tin căn, để trạng thái Nháp cho anh duyệt.\n${l.map(x => `- Bài mã ${x.b.id}: ${x.chu.join('; ')}`).join('\n')}`) ? `Đã chép yêu cầu cho ${l.length} bài. Dán vào Claude trên laptop.` : 'Máy không cho chép.', '');
}
async function chepDocKy() { toast(await chep('Trạm Fanpage: đọc kỹ các bài nháp trong 7 ngày tới như một người kiểm duyệt khó tính. Xét câu mở đầu, lời văn tự nhiên, đúng thông tin căn, lời mời nhắn tin. Bài nào chưa đạt thì nói lý do và viết lại, để trạng thái Nháp cho anh duyệt.') ? 'Đã chép. Dán vào Claude trên laptop rồi gửi.' : 'Máy không cho chép.', ''); }
// Mỗi phòng một dòng: đạt bao nhiêu trên bao nhiêu. null = chưa có gì để xét hoặc chưa đọc được.
function diemPhong() {
  const bai = baiCanXet(), hn = iso(homNay()), kq = [[1, 'Bài 7 ngày tới đủ chuẩn', bai.filter(x => !lyDoMai(x).length).length, bai.length, "document.getElementById('maiBai').scrollIntoView()"]];
  if (kho.cans.length) kq.push([2, 'Căn đọc đủ lịch 7 đêm tới', kho.cans.filter(c => !demToi(7).some(k => ttDem(c, k) === 'chua')).length, kho.cans.length, "kyBan=7;tabLinh='ban';moLinh()"]);
  if (bk) {
    const l = bk.ds.filter(d => !huyBK(d) && (!d.di || d.di >= hn)), g = PHAN_THAO.flatMap(p => donPhan(p[0]));
    kq.push([2, 'Đơn sắp tới đủ thông tin', l.filter(d => !thieuBK(d) && d.den && d.di).length, l.length, "bkLoc='thieu';bkForm=null;moBK()"]);
    kq.push([4, 'Khách đã được gửi tin', g.filter(d => !chuaGui(d)).length, g.length, 'moThao()']);
  } else kq.push([2, 'Đơn đặt phòng', null, 0, 'moBK()'], [4, 'Tin gửi khách', null, 0, 'moThao()']);
  if (tc) { const l = tc.chi.concat(tc.hh); kq.push([3, 'Khoản ghi sổ đủ ngày và số tiền', l.filter(tcDu).length, l.length, 'moMinh()']); }
  else kq.push([3, 'Khoản ghi sổ', null, 0, 'moMinh()']);
  return kq;
}

// ====================== SO VỚI LẦN TRƯỚC ======================
function demHienTai() {
  const m = { dang: baiViet.filter(b => b.trangThai === 'da-dang').length, cho: nhomDuyet().gan.length };
  if (bk) { m.don = bk.ds.filter(d => !huyBK(d)).length; m.huy = bk.ds.filter(huyBK).length; }
  return m;
}
function ghiMoc() {
  const hn = iso(homNay()), cu = iso(congNgay(homNay(), -30));
  maiMoc[hn] = { ...maiMoc[hn], ...demHienTai() };
  Object.keys(maiMoc).forEach(k => { if (k < cu) delete maiMoc[k]; }); luuMai();
}
function soLanTruoc() {
  const k = Object.keys(maiMoc).filter(x => x < iso(homNay())).sort().pop(); if (!k) return null;
  const a = maiMoc[k], b = demHienTai(), l = [], xet = (o, t) => { if (typeof a[o] === 'number' && typeof b[o] === 'number' && b[o] > a[o]) l.push(`thêm ${b[o] - a[o]} ${t}`); };
  xet('don', 'đơn đặt phòng'); xet('huy', 'đơn hủy'); xet('dang', 'bài đã đăng');
  return { k, chu: l.length ? l.join(', ') : 'không có đơn mới hay bài mới đăng' };
}

// ====================== CÁC MÀN ======================
const tenKhach = d => h(d.ten || '(chưa ghi tên)');
const dongKhach = (d, p) => `<button class="mucdong" onclick="moDonMai(${d.dong})"><span class="g"><b>${tenKhach(d)}</b><small>${h(d.can)}${p ? ', ' + p : ''}</small></span>${d.no > 0 ? `<small style="flex:none">Còn ${vnd(d.no)}</small>` : ''}</button>`;
function moDonMai(dong) { bkLoc = 'toi'; moBK(); if (bk) moDonBK(dong); }
const canMaMai = () => `<p class="luuy">Máy này chưa mở được sổ booking nên chưa có phần khách và tiền. <button class="nut" style="margin-top:8px" onclick="moBK()">Nhập mã booking</button></p>`;
function veNayMai() {
  const hn = iso(homNay()), mai = iso(congNgay(homNay(), 1)), k = khachNgay(hn), km = khachNgay(mai), canh = canhBaoMai(), gap = canh.filter(x => x.gap), bai = baiNgay(hn), thu = canThuMai(), so = soLanTruoc();
  const nhom = (t, l, p) => l.length ? `<p class="mo nho" style="margin-top:8px">${t}</p>${l.map(d => dongKhach(d, p(d))).join('')}` : '';
  const t = hn.slice(0, 7) < TC_DAU ? '' : hn.slice(0, 7), g = tc && t ? tcGop(t) : null;
  return `<button class="viecchinh" style="margin-top:14px" onclick="moMai('canh')"><span class="s">${gap.length}</span><span><b>${gap.length ? 'việc gấp hôm nay' : 'Không có việc gấp'}</b>${canh.length - gap.length ? `Thêm ${canh.length - gap.length} việc nên để ý` : 'Bấm để xem cảnh báo'}</span></button>
    ${so ? `<p class="mo nho" style="margin-top:10px">So với lần xem ngày ${dm(tuIso(so.k))}: ${so.chu}.</p>` : ''}
    <h3>Khách</h3>${!bk ? (maBK() ? '<p class="mo">Chưa đọc được sổ booking.</p>' : canMaMai()) : `<div class="tk" style="margin:8px 0 0"><div class="o"><b>${k.den.length}</b>đến hôm nay</div><div class="o"><b>${k.o.length}</b>đang ở</div><div class="o"><b>${k.di.length}</b>trả hôm nay</div></div>
      ${nhom('Đến hôm nay', k.den, d => `ở tới ${dm(tuIso(d.di))}`)}${nhom('Trả phòng hôm nay', k.di, () => '')}${nhom('Đến ngày mai', km.den, d => `ở tới ${dm(tuIso(d.di))}`)}${k.den.length + k.di.length + km.den.length ? '' : '<p class="mo" style="margin-top:8px">Hôm nay và ngày mai không có khách đến, hôm nay không có khách trả.</p>'}`}
    <h3>Phòng còn trống</h3>${kho.cans.length ? `${nhaMai().map(x => `<button class="mucdong" onclick="kyBan=7;tabLinh='ban';moLinh()"><span class="g"><b>${x.ten}</b><small>${x.c ? `Trong 7 ngày tới trống ${demTrong(x.c, 7).length} đêm${demTrong(x.c, 7).length ? ': ' + dsNgay(demTrong(x.c, 7)) : ''}` : 'Không thấy trong kho căn'}</small></span><span class="badge ${x.c && ttDem(x.c, hn) === 'trong' ? 'duyet' : ''}">Tối nay: ${x.c ? TEN_DEM[ttDem(x.c, hn)].toLowerCase() : 'chưa rõ'}</span></button>`).join('')}<p class="mo nho">Căn bán giúp còn trống tối nay: ${canCanBan(1).filter(x => !laNhaMiChi(x.c)).length}.</p>` : '<p class="mo">Chưa có lịch căn.</p>'}
    <h3>Fanpage hôm nay</h3>${bai.map(b => `<button class="mucdong" onclick="docBai('${h(b.id)}')"><span class="gio">${h(b.gio)}</span><span class="g"><b>${h(dongTen(b))}</b></span>${theBai(b)}</button>`).join('') || '<p class="mo">Hôm nay chưa có bài nào.</p>'}
    <h3>Tiền</h3>${bk ? (thu.length ? `<button class="mucdong" onclick="bkLoc='no';bkForm=null;moBK()"><span class="g"><b>Cần thu ngay</b><small>${thu.length} khách đã tới ngày nhận phòng, theo sổ</small></span><b class="sotien">${vnd(thu.reduce((a, d) => a + d.no, 0))}</b></button>` : '<p class="mo">Không có khoản nào tới hạn phải thu.</p>') : '<p class="mo">Chưa đọc được sổ booking.</p>'}
    ${g ? `<button class="mucdong" onclick="moMinh()"><span class="g"><b>${g.lai < 0 ? 'Lỗ' : 'Lợi nhuận'} dự kiến tháng này</b><small>Doanh thu ${tcTien(g.thu)}, chi phí ${tcTien(g.chi)}</small></span><b class="sotien ${g.lai < 0 ? 'tc-am' : ''}">${tcTien(Math.abs(g.lai))}</b></button>` : t ? '<p class="mo">Chưa đọc được sổ tài chính.</p>' : '<p class="mo nho" style="margin-top:6px">Lợi nhuận tính từ 1/1/2027.</p>'}
    <button class="chinhto" style="margin-top:18px" onclick="chepBaoCao()">Chép báo cáo dạng chữ</button><p class="mo nho" style="margin-top:6px">Bản chép không có tên và số điện thoại khách.</p>`;
}
function chuBaoCao() {
  const hn = iso(homNay()), k = khachNgay(hn), km = khachNgay(iso(congNgay(homNay(), 1))), thu = canThuMai(), bai = baiNgay(hn), canh = canhBaoMai().filter(x => x.gap && !/mới giữ chỗ$/.test(x.t));
  const gom = l => l.length ? `${l.length} (${[...new Set(l.map(d => d.can))].join(', ')})` : '0', r = canhBaoMai().filter(x => x.gap).length - canh.length;
  return [`BÁO CÁO MICHI, ${THU_DAI[homNay().getDay()]} ${dm(homNay())}`, '',
    ...(bk ? [`Khách đến hôm nay: ${gom(k.den)}`, `Đang ở: ${gom(k.o)}`, `Trả hôm nay: ${gom(k.di)}`, `Đến ngày mai: ${gom(km.den)}`] : ['Khách: chưa đọc được sổ booking']),
    ...nhaMai().map(x => `${x.ten} trống 7 ngày tới: ${x.c ? demTrong(x.c, 7).length + ' đêm' + (demTrong(x.c, 7).length ? ` (${dsNgay(demTrong(x.c, 7))})` : '') : 'chưa rõ'}`),
    `Bài hôm nay: ${bai.length ? bai.map(b => `${b.gio} ${(TT[b.trangThai] || TT.nhap).ten.toLowerCase()}`).join(', ') : 'chưa có'}`,
    bk ? `Cần thu ngay: ${vnd(thu.reduce((a, d) => a + d.no, 0))} (${thu.length} khách)` : 'Tiền: chưa đọc được sổ', '',
    `VIỆC GẤP: ${canh.length + r || 'không có'}`, ...canh.map(x => `- ${x.t}`), ...(r ? [`- ${r} khách sắp đến mà mới giữ chỗ`] : [])].join('\n');
}
async function chepBaoCao() { toast(await chep(chuBaoCao()) ? 'Đã chép báo cáo' : 'Máy không cho chép', ''); }
function veCanhMai() {
  const l = canhBaoMai(), g = l.filter(x => x.gap), k = l.filter(x => !x.gap), thieu = !bk || !kho.cans.length || !tc;
  return `${g.length ? `<h3>Gấp, nên xử lý hôm nay</h3>${g.map(theCanh).join('')}` : ''}${k.length ? `<h3>Nên để ý</h3>${k.map(theCanh).join('')}` : ''}
    ${l.length ? '' : `<p class="mo" style="margin-top:16px">${thieu ? 'Chưa đủ số liệu để nói là ổn.' : 'Không thấy việc gì cần nhắc.'}</p>`}
    <p class="mo nho" style="margin-top:16px">Mai chỉ nhắc khi anh mở app. Bấm vào từng dòng để tới chỗ xử lý.</p>`;
}
function veKiemMai() {
  const l = baiCanXet().filter(x => lyDoMai(x).length), lam = l.filter(x => x.chu.length && x.b.trangThai !== 'hen');
  return `<h3>Từng phòng đạt bao nhiêu</h3>${diemPhong().map(([ai, t, a, b, di]) => `<button class="mucdong" onclick="${di}">${av(ai)}<span class="g"><b>${NGUOI[ai].ten}</b><small>${t}</small></span><span class="badge ${a === null || !b ? '' : a === b ? 'da-dang' : a / b < .5 ? 'loi' : 'duyet'}">${a === null ? 'Chưa đọc được' : b ? `${a}/${b}` : 'Chưa có gì'}</span></button>`).join('')}
    <h3 id="maiBai">Bài chưa đạt trong 7 ngày tới</h3>${l.map(x => `<div class="mucdong"><span class="g"><b>${h(dongTen(x.b))}</b><small>${nhanNgay(x.b)}, ${h(x.b.gio)}</small><small class="thieu">Lý do: ${h(lyDoMai(x).join('; '))}</small>${x.b.trangThai === 'hen' && x.chu.length ? '<small>Bài đã hẹn đăng, mở bài và hủy hẹn trước khi sửa.</small>' : ''}
      <span class="hang" style="margin-top:8px"><button class="chipto" onclick="docBai('${h(x.b.id)}')">Mở bài</button>${x.chu.length && x.b.trangThai !== 'hen' ? `<button class="chipto" onclick="chepLamLai('${h(x.b.id)}')">Yêu cầu làm lại</button>` : ''}</span></span></div>`).join('') || (maiLoiBai ? '<p class="mo">Chưa lấy được bài mới nhất nên chưa kết luận được.</p>' : '<p class="mo">Không có bài nào vướng lỗi.</p>')}
    ${lam.length > 1 ? `<button class="chinhto c" style="margin-top:14px" onclick="chepLamLaiHet()">Yêu cầu làm lại cả ${lam.length} bài</button>` : ''}
    <button class="chinhto" style="margin-top:10px" onclick="chepDocKy()">Nhờ Claude đọc kỹ lời văn</button>
    <p class="mo nho" style="margin-top:10px">Mai soát theo quy tắc: chỗ trống chưa điền, thiếu ảnh, bài quá ngắn, lộ giá căn bán giúp, số điện thoại lạ, câu mở đầu trùng. Bài hay hay dở thì cần Claude trên laptop đọc: bấm nút, dán vào Claude rồi gửi.</p>`;
}
function veTuanMai() {
  return `${bk ? '' : maBK() ? '<p class="luuy">Chưa đọc được sổ booking nên lịch dưới đây chưa có khách.</p>' : canMaMai()}${demToi(7).map((k, i) => {
    const d = tuIso(k), x = khachNgay(k), tr = nhaMai().filter(n => n.c && ttDem(n.c, k) === 'trong').map(n => n.ten), b = baiNgay(k), v = maiNho.filter(n => !n.xong && n.ngay === k);
    const dong = [...x.den.map(o => `<p><b>Đến:</b> ${tenKhach(o)}, ${h(o.can)}</p>`), ...x.di.map(o => `<p><b>Trả:</b> ${tenKhach(o)}, ${h(o.can)}</p>`), ...v.map(n => `<p><b>Nhớ:</b> ${h(n.t)}</p>`), tr.length ? `<p><b>Trống:</b> ${tr.join(', ')}</p>` : '', b.length ? `<p class="mo">${b.map(y => `Bài ${h(y.gio)}, ${(TT[y.trangThai] || TT.nhap).ten.toLowerCase()}`).join('; ')}</p>` : '<p class="mo">Chưa có bài đăng</p>'];
    return `<div class="ngayDT ${i ? '' : 'homnay'}"><div class="nd"><b>${THU[d.getDay()]}</b><span>${d.getDate()}</span></div><div class="ds">${dong.join('')}</div></div>`;
  }).join('')}`;
}
function veNhoMai() {
  const l = maiNho.map((v, i) => ({ ...v, i })), con = l.filter(v => !v.xong).sort((a, b) => (a.ngay || '9').localeCompare(b.ngay || '9')), xong = l.filter(v => v.xong), hn = iso(homNay());
  const the = v => `<div class="mucdong"><span class="g"><b${v.xong ? ' style="text-decoration:line-through"' : ''}>${h(v.t)}</b><small class="${!v.xong && v.ngay && v.ngay < hn ? 'thieu' : ''}">${v.ngay ? `${THU[tuIso(v.ngay).getDay()]} ${dm(tuIso(v.ngay))}${!v.xong && v.ngay < hn ? ', quá ngày' : ''}` : 'Không hẹn ngày'}</small></span><button class="chipto" onclick="xongMai(${v.i})">${v.xong ? 'Làm lại' : 'Xong'}</button>${v.xong ? `<button class="chipto" onclick="boMai(${v.i})">Bỏ</button>` : ''}</div>`;
  return `<label class="tr">Việc cần nhớ<input type="text" id="maiO" autocomplete="off" placeholder="Ví dụ: gọi chủ nhà hỏi lịch tháng 2" value="${h(maiGo.t)}" oninput="maiGo.t=this.value"></label>
    <div class="hang" style="margin-top:10px;align-items:flex-end"><label class="tr" style="flex:1">Ngày nhắc, có thể bỏ trống<input type="date" value="${h(maiGo.ngay)}" onchange="maiGo.ngay=this.value"></label><button class="nut chinh" onclick="themNho()">Thêm</button></div>
    <h3>Còn phải làm</h3>${con.map(the).join('') || '<p class="mo">Chưa có việc nào.</p>'}${xong.length ? `<details><summary>${xong.length} việc đã xong</summary>${xong.map(the).join('')}</details>` : ''}
    <p class="mo nho" style="margin-top:14px">Tới ngày, việc này hiện trong Cảnh báo. Danh sách chỉ lưu trên máy đang dùng, chưa đồng bộ giữa điện thoại và laptop.</p>`;
}
function themNho() { const t = maiGo.t.trim(); if (!t) { toast('Gõ việc cần nhớ trước nhé', 'loi'); return $('#maiO').focus(); } maiNho.push({ t, ngay: maiGo.ngay, xong: false }); maiGo = { t: '', ngay: '' }; luuMai(); veLai(); }
function xongMai(i) { maiNho[i].xong = !maiNho[i].xong; luuMai(); veLai(); }
function boMai(i) { maiNho.splice(i, 1); luuMai(); veLai(); }
function veMai() {
  const f = { nay: veNayMai, canh: veCanhMai, kiem: veKiemMai, tuan: veTuanMai, nho: veNhoMai }[tabMai];
  return `<button class="lui" onclick="moMan('cac')">‹ Các phòng</button><div class="phong" style="padding-top:14px">${av(0)}<div><h2>Mai</h2><p>Trợ lý</p></div></div>
    <div class="tab">${TAB_MAI.map(([k, t]) => `<button aria-pressed="${tabMai === k}" onclick="moMai('${k}');document.querySelector('.tab [aria-pressed=true]').scrollIntoView({inline:'nearest',block:'nearest'})">${t}</button>`).join('')}</div>
    <div class="than doc">${tabMai === 'nho' ? '' : `<div class="hang"><button class="nut" onclick="taiMai(true)" ${maiDang ? 'disabled' : ''}>${maiDang ? 'Đang gom số liệu…' : 'Tải lại'}</button>${maiLuc ? `<span class="mo nho">Gom lúc ${pad(maiLuc.getHours())}:${pad(maiLuc.getMinutes())}</span>` : ''}</div>`}${f()}</div>`;
}
