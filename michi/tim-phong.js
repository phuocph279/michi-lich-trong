// Phòng Sale (Linh). Tìm phòng trống theo ngày và số khách. Cách lọc, cách tính giá theo app tìm phòng cũ, chỉ đọc lịch trong kho căn.
// Giá lịch của căn đối tác và Phong House là giá thu về: chỉ hiện nội bộ, không bao giờ tự vào tin gửi khách.
const SAP_TP = { vua: 'Vừa số khách nhất', gia: 'Giá thấp đến cao', km: 'Gần trung tâm nhất', ten: 'Tên A đến Z' };
const KV_TP = ['Dưới 2 km', '2–5 km', 'Trên 5 km'], TOI_DA_DEM = 30;
let tp = { den: '', di: '', khach: 10, ns: '', sap: 'vua', kv: '', phong: 0, host: '', nhom: '', tags: [], motPhan: false, khac: false, mo: false, xem: 'ngay', thang: '' };
let giaTP = {}, chonTP = [], anhTP = {};

const demTP = () => { const a = []; if (tp.den && tp.di) for (let d = tuIso(tp.den); iso(d) < tp.di && a.length <= TOI_DA_DEM; d = congNgay(d, 1)) a.push(iso(d)); return a; };
const phongVua = k => Math.ceil(k / 2);
const vuaPhongTP = (c, k) => !c.soPhong || (phongVua(k) >= 6 ? c.soPhong >= 6 : c.soPhong >= phongVua(k) && c.soPhong <= phongVua(k) + 1);
const chuPhongTP = k => phongVua(k) >= 6 ? 'từ 6 phòng' : `${phongVua(k)} đến ${phongVua(k) + 1} phòng`;
// Giá một đêm theo số khách: mức nhỏ nhất đủ chỗ, vượt mức cao nhất thì cộng phụ thu; lịch không ghi giá thì lấy giá trong bảng
function giaTheoKhach(c, k, khach) {
  const x = c.ngay && c.ngay[k], muc = c.muc || [];
  if (!x || x.s !== 'trong') return 0;
  const dong = g => g < 100000 ? g * 1000 : g;
  if (x.g) {
    for (let i = 0; i < muc.length; i++) if (muc[i].toiDa >= khach && x.g[i] > 0) return dong(x.g[i]);
    const n = muc.length - 1;
    if (n >= 0 && khach > muc[n].toiDa && x.g[n] > 0) return dong(x.g[n]) + (khach - muc[n].toiDa) * dong(x.pt || 0);
  }
  const t = tuIso(k).getDay();
  return (t === 0 || t >= 5 ? c.giaCuoiTuan || c.giaTuan : c.giaTuan || c.giaCuoiTuan) || 0;
}
// Ngân sách gõ kiểu 2tr, 2,5tr, 1500k, 1.500.000 hoặc 2
function docNganSachTP(s) { s = String(s || '').trim(); if (!s) return 0; const n = Number(s.replace(',', '.')); if (n > 0 && n < 50) return Math.round(n * 1e6); if (/^\d{3,4}$/.test(s)) return n * 1000; return docTien(s); }

const locTP = () => kho.cans.filter(c => (!tp.kv || c.khuVuc === tp.kv) && (!tp.host || c.host === tp.host) && (!tp.phong || (c.soPhong || 0) >= tp.phong) && tp.tags.every(t => (c.tags || []).includes(t)));
function timPhong() {
  const dem = demTP(), khach = tp.khach, ns = docNganSachTP(tp.ns) || 0, kq = { dem, ds: [], chat: 0, vuotNS: 0, chuaRo: [], ns };
  for (const c of locTP()) {
    if (c.sucChua && khach > c.sucChua) { kq.chat++; continue; }
    const tt = dem.map(k => ttDem(c, k)), trong = tt.filter(s => s === 'trong').length;
    if (!trong || (trong < dem.length && !tt.includes('dat') && !tt.includes('giu'))) { if (tt.includes('chua') && !tt.includes('dat') && !tt.includes('giu')) kq.chuaRo.push(c); if (!trong) continue; }
    const g = dem.map(k => giaTheoKhach(c, k, khach)), du = trong === dem.length, tong = du && g.every(Boolean) ? g.reduce((a, b) => a + b, 0) : 0;
    const x = { c, tt, trong, du, tong, tb: tong ? Math.round(tong / dem.length) : 0, vua: vuaPhongTP(c, khach), giaKhac: tong && new Set(g).size > 1 ? dem.map((k, i) => `${THU[tuIso(k).getDay()]} ${dm(tuIso(k))} ${vnd(g[i])}`).join(', ') : '' };
    if (ns && x.tb > ns * 1.1) { kq.vuotNS++; continue; }
    kq.ds.push(x);
  }
  const so = { vua: (a, b) => ns ? (a.tb ? Math.abs(a.tb - ns) : 1e12) - (b.tb ? Math.abs(b.tb - ns) : 1e12) : (a.c.sucChua || 99) - (b.c.sucChua || 99), gia: (a, b) => (a.tong || 1e12) - (b.tong || 1e12), km: (a, b) => (a.c.km ?? 99) - (b.c.km ?? 99), ten: (a, b) => a.c.ten.localeCompare(b.c.ten, 'vi') };
  kq.ds.sort((a, b) => b.du - a.du || so[tp.sap](a, b));
  kq.khac = kq.ds.filter(x => !x.vua && (x.du || tp.motPhan)).length;
  kq.hien = kq.ds.filter(x => (x.du || tp.motPhan) && (x.vua || tp.khac));
  return kq;
}

// ====================== TIN GỬI KHÁCH ======================
// Căn không phải nhà MiChi: bỏ số điện thoại, giá, link, địa chỉ và tên chủ nhà
function sachChoKhach(c, s) {
  s = boSdt(String(s || '')); if (laNhaMiChi(c)) return s;
  const nho = t => String(t || '').normalize('NFC').toLowerCase().trim(), duong = nho(c.diaChi).split(/,|\s\.\s/)[0].replace(/^(?:(?:số|hẻm|ngõ|đường)?\s*[\d\/-]+[a-z]?\s+|(?:số|hẻm|ngõ|đường)\s+)+/u, ''), host = nho(c.host);
  return boGia(s).split('\n').filter(l => { const x = nho(l); return !/https?:|địa chỉ|đ\/c|📍|zalo|liên hệ/iu.test(x) && !(duong.length > 4 && x.includes(duong)) && !(host && !nho(c.ten).includes(host) && x.includes(host)); }).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
const giaGo = c => giaTP[c.ma] ?? '';
// giaTP giữ giá báo khách của MỘT đêm; tổng tự nhân. Giá trung bình của lịch bị làm tròn thì lấy đúng tổng của lịch.
const tongLich = c => { const g = demTP().map(k => giaTheoKhach(c, k, tp.khach)); return g.every(Boolean) ? g.reduce((a, b) => a + b, 0) : 0; };
function tongBao(c) { const n = demTP().length, v = docTien(giaGo(c)), l = tongLich(c); return !v ? 0 : l && Math.abs(v * n - l) < n ? l : v * n; }
const giaChu = c => { const v = tongBao(c); return v ? `${vnd(v)} / ${demTP().length} đêm` : 'em báo mình ngay ạ'; };
const ngayChu = () => { const n = demTP().length; return `${dm(tuIso(tp.den))} đến ${ngayDu(tp.di)} (${n} đêm, ${tp.khach} khách)`; };
function tinMotCan(c) {
  const tuDong = () => { const wc = (c.wcRieng || 0) + (c.wcChung || 0); return [`🏡 ${c.ten}`, [c.soPhong ? `${c.soPhong} phòng ngủ` : '', wc ? `${wc} WC` : ''].filter(Boolean).join(', '), sucChuaChu(c), (c.tags || []).join(', '), c.km != null ? `Cách chợ Đà Lạt ${c.km} km` : ''].filter(Boolean).join('\n'); };
  let than = sachChoKhach(c, c.noiDung).split('\n').filter(l => !/(?:drive|photos)\.google|photos\.app\.goo/i.test(l)).join('\n').trim() || tuDong();
  if (!than.toLowerCase().includes(c.ten.toLowerCase())) than = `🏡 ${c.ten}\n${than}`;
  return `Mã căn: ${c.ma}\n${than}\n\n📅 ${ngayChu()}\n💰 Giá: ${giaChu(c)}`;
}
function tinDanhSach(ds) {
  return `🏡 MiChi còn trống ${ngayChu()}:\n` + ds.map(({ c }) => `\n• ${c.ten}${[c.soPhong ? c.soPhong + ' phòng' : '', c.sucChua ? 'tối đa ' + c.sucChua + ' khách' : '', c.km != null ? 'cách chợ ' + c.km + ' km' : ''].filter(Boolean).map(t => ', ' + t).join('')}${(c.tags || []).length ? '\n   ✨ ' + c.tags.join(', ') : ''}\n   💰 Giá: ${giaChu(c)}${c.anh ? '\n   📷 ' + c.anh : ''}`).join('\n');
}
function giaSai(ds) { const x = ds.find(({ c }) => giaGo(c).trim() && !docTien(giaGo(c))); if (x) toast(`Giá báo khách của ${x.c.ten} chưa rõ, gõ kiểu 2.500.000 hoặc 2tr5.`, 'loi'); return !!x; }
const baoChep = async (t, loi) => toast(await chep(t) ? loi : 'Máy không cho chép, thử lại.', '');
// Mở bảng chia sẻ của điện thoại để chọn Zalo, Messenger; luôn chép sẵn vì có app không nhận chữ từ bảng chia sẻ
async function guiTin(ma) {
  const c = timCan(ma); if (giaSai([{ c }])) return;
  const t = tinMotCan(c), nhac = docTien(giaGo(c)) ? '' : ' Tin chưa có giá.';
  if (!navigator.share || !matchMedia('(pointer: coarse)').matches) return baoChep(t, `Đã chép. Dán vào Zalo hoặc Messenger gửi khách.${nhac}`);
  navigator.clipboard?.writeText(t).catch(() => { });
  try { await navigator.share({ text: t }); toast(`Tin cũng đã chép sẵn, app nào chưa hiện chữ thì dán vào.${nhac}`, ''); }
  catch (e) { if (e.name !== 'AbortError') baoChep(t, `Đã chép. Dán vào Zalo hoặc Messenger gửi khách.${nhac}`); }
}
const dsGui = () => { const d = timPhong().hien.filter(x => x.du), c = d.filter(x => chonTP.includes(x.c.ma)); return c.length ? c : d; };
const nhacDS = ds => { const t = ds.filter(x => ['thap', 'hoa'].includes(soGia(x))).length, c = ds.filter(x => soGia(x) === 'cao').length; return (t ? ` Chú ý: ${t} căn chưa cao hơn giá lịch.` : '') + (c ? ` ${c} căn vượt mức chênh.` : ''); };
function chepDS() { const ds = dsGui(); if (!ds.length) return toast('Chưa có căn nào trống trọn để chép.', 'loi'); if (!giaSai(ds)) baoChep(tinDanhSach(ds), `Đã chép ${ds.length} căn. Dán vào Zalo hoặc Messenger gửi khách.${nhacDS(ds)}`); }
// Poster và video trong thư mục Poster của căn. Lần đầu tải về và lưu sẵn trên máy, các lần sau mở bảng chia sẻ ngay (iPhone chỉ cho mở khi vừa bấm).
const VIDEO_TOI_DA = 100e6; // tổng video mỗi căn, nặng hơn thì điện thoại và Zalo khó tải
const demTep = a => [a.filter(f => f.type.startsWith('image/')).length, a.filter(f => f.type.startsWith('video/')).length];
const chuTep = a => { const [n, v] = demTep(a); return [n ? n + ' ảnh' : '', v ? v + ' video' : ''].filter(Boolean).join(', '); };
// Zalo chỉ hiện ảnh, video xem thẳng khi mỗi lần gửi một loại; gửi lẫn ảnh với video thì thành tệp đính kèm. Nên có tệp rồi thì tách hai nút.
function nutAnh(c) {
  const a = anhTP[c.ma], x = Array.isArray(a) ? a : !a && soTep()[c.ma] ? soTep()[c.ma].tep.map(t => ({ type: t.mime })) : null, id = c.ma.replace(/\W/g, '');
  if (!x) return `<button class="nut" id="na-${id}" onclick="anhCan('${h(c.ma)}')">${h(a || 'Gửi Hình ảnh/Video')}</button>`;
  // Zalo trên iPhone chỉ nhận mỗi lần một video, nên mỗi video một nút.
  const [n, v] = demTep(x), nut = (chu, loai, i) => `<button class="nut" onclick="anhCan('${h(c.ma)}','${loai}'${i === undefined ? '' : ',' + i})">${chu}</button>`;
  return (n ? nut(`Gửi ${n} ảnh`, 'image') : '') + Array.from({ length: v }, (_, i) => nut(v > 1 ? `Gửi video ${i + 1}` : 'Gửi video', 'video', i)).join('');
}
function tienDoAnh(ma, chu) { anhTP[ma] = chu; const o = $('#na-' + ma.replace(/\W/g, '')); if (o) o.textContent = chu; }
const tuB64 = b => Uint8Array.from(atob(b), k => k.charCodeAt(0));
async function goiAnh(q) {
  const d = await (await fetch(`${caiDat.gatewayUrl}?api=1&key=${encodeURIComponent(caiDat.gatewayKey)}&${q}`)).json();
  if (d.loiMa) throw new Error('mã nhóm chưa đúng'); if (d.loiHeThong) throw new Error(d.loiHeThong); return d;
}
// Tải một video theo từng khúc, ba khúc một lượt, khúc nào hỏng thì thử lại một lần
async function taiVideo(v, them) {
  const khuc = [], cho = []; for (let tu = 0; tu < v.nang; tu += v.khuc) cho.push(tu);
  const lam = async () => { while (cho.length) { const tu = cho.shift(), q = `tep=${encodeURIComponent(v.id)}&tu=${tu}`; let d; try { d = await goiAnh(q); } catch (e) { d = await goiAnh(q); } const u = tuB64(d.b64); if (u.length !== Math.min(v.khuc, v.nang - tu)) throw new Error('video tải thiếu'); khuc[tu / v.khuc] = u; them(u.length); } };
  await Promise.all([lam(), lam(), lam()]);
  return new File(khuc, v.ten, { type: v.mime });
}
async function chiaSeAnh(c, a) {
  if (!navigator.canShare || !navigator.canShare({ files: a })) { toast('Máy này không gửi thẳng được, em mở thư mục ảnh.', ''); return void window.open(c.anh, '_blank', 'noopener'); }
  try { await navigator.share({ files: a }); } catch (e) { if (e.name !== 'AbortError') toast('Chưa mở được bảng chia sẻ, anh bấm lại nút.', 'loi'); }
}
// Sổ các căn đã lưu trên máy: { mã căn: { link thư mục, dấu nhận bản mới, danh sách tệp } }. Tệp nằm trong bộ nhớ riêng của app.
const KHO_TEP = 'michi-tep', duongTep = (ma, i) => `./luu-tep/${encodeURIComponent(ma)}/${i}`;
let soTepNho = null, taiSan = null;
const soTep = () => { if (!soTepNho) try { soTepNho = JSON.parse(localStorage.getItem('tf-tep')) || {}; } catch (e) { soTepNho = {}; } return soTepNho; };
const ghiSoTep = () => { try { localStorage.setItem('tf-tep', JSON.stringify(soTep())); } catch (e) { } };
const dauTep = d => [...(d.anh || []), ...(d.video || [])].map(x => `${x.id}@${x.sua}`).sort().join('|');
async function xoaTep(ma) {
  const x = soTep()[ma]; delete soTep()[ma]; ghiSoTep(); if (!x || !window.caches) return;
  try { const k = await caches.open(KHO_TEP); await Promise.all(x.tep.map((_, i) => k.delete(duongTep(ma, i)))); } catch (e) { }
}
async function luuTep(c, dau, tep) {
  if (!window.caches) return false; await xoaTep(c.ma);
  try {
    const k = await caches.open(KHO_TEP); for (let i = 0; i < tep.length; i++) await k.put(duongTep(c.ma, i), new Response(tep[i], { headers: { 'Content-Type': tep[i].type } }));
    soTep()[c.ma] = { link: c.anh, dau, tep: tep.map(f => ({ ten: f.name, mime: f.type, nang: f.size })) }; ghiSoTep(); return true;
  } catch (e) { try { const k = await caches.open(KHO_TEP); await Promise.all(tep.map((_, i) => k.delete(duongTep(c.ma, i)))); } catch (e2) { } return false; }
}
// Đọc lại tệp đã lưu; máy tự dọn mất tệp nào thì coi như chưa lưu
async function docTep(c) {
  const x = soTep()[c.ma]; if (!x) return null;
  try {
    if (x.link !== c.anh) throw 0; const k = await caches.open(KHO_TEP);
    return await Promise.all(x.tep.map(async (t, i) => { const r = await k.match(duongTep(c.ma, i)); if (!r) throw 0; const b = await r.blob(); if (b.size !== t.nang) throw 0; return new File([b], t.ten, { type: t.mime }); }));
  } catch (e) { await xoaTep(c.ma); return null; }
}
// Tải poster và video của một căn rồi lưu lên máy. Trả { tep, nhac, luu }
async function taiCan(ma) {
  const c = timCan(ma), d = await goiAnh('poster=' + encodeURIComponent(c.anh));
  const tep = (d.anh || []).map(x => new File([tuB64(x.b64)], x.ten, { type: x.mime })), lay = [], bo = [];
  let tong = 0; for (const v of [...(d.video || [])].sort((x, y) => x.nang - y.nang)) if (tong + v.nang <= VIDEO_TOI_DA) { tong += v.nang; lay.push(v); } else bo.push(v);
  let da = 0, hong = 0;
  for (const v of lay) { const truoc = da; try { tep.push(await taiVideo(v, n => { da += n; tienDoAnh(ma, `Đang tải video ${Math.floor(da / tong * 100)}%`); })); } catch (e) { hong++; da = truoc + v.nang; } }
  if (!tep.length) throw new Error(hong ? 'video tải không xong, anh thử lại' : bo.length ? 'video quá nặng, anh mở thư mục ảnh' : d.loi || 'thư mục Poster chưa có ảnh hay video');
  const luu = !hong && await luuTep(c, dauTep(d), tep);
  return { tep, luu, nhac: [hong ? `${hong} video tải không xong` : '', bo.length ? `bỏ ${bo.length} video quá nặng (${bo.map(v => Math.round(v.nang / 1e6) + ' MB').join(', ')})` : '', d.laPoster === false ? 'thư mục Poster trống nên lấy ảnh ở ' + d.thuMuc : '', !luu && !hong ? 'máy không lưu sẵn được, lần sau phải tải lại' : ''].filter(Boolean).join('; ') };
}
// Hỏi nhẹ Google xem thư mục có đổi không; đổi thì bỏ bản cũ để lần bấm sau tải bản mới
async function xemBanMoi(c) {
  const x = soTep()[c.ma]; if (!x) return false;
  try { const d = await goiAnh('ds=1&poster=' + encodeURIComponent(c.anh)); if (dauTep(d) === x.dau || soTep()[c.ma] !== x) return false; } catch (e) { return false; }
  await xoaTep(c.ma); delete anhTP[c.ma]; return true;
}
async function anhCan(ma, loai, i) {
  const c = timCan(ma), a = anhTP[ma];
  if (typeof a === 'string') return;
  const san = a || await docTep(c);
  if (san) {
    anhTP[ma] = san; const moi = xemBanMoi(c); const hop = san.filter(f => !loai || f.type.startsWith(loai)), gui = i === undefined ? hop : hop.slice(i, i + 1); await chiaSeAnh(c, gui.length ? gui : san);
    if (await moi) { toast(`${c.ten} vừa có poster hoặc video mới. Bấm lại nút để tải bản mới.`, ''); veTPNen(); }
    return;
  }
  tienDoAnh(ma, 'Đang tải…');
  try {
    const x = await taiCan(ma); anhTP[ma] = x.tep;
    toast(`Đã tải ${chuTep(x.tep)}. Bấm nút ${demTep(x.tep).every(Boolean) ? 'Gửi ảnh rồi Gửi video' : 'Gửi'} để chọn Zalo.${x.nhac ? ' Lưu ý: ' + x.nhac + '.' : ''}`, 'tot');
  } catch (e) { delete anhTP[ma]; toast('Không tải được: ' + e.message, 'loi'); }
  veTPNen();
}
const veTPNen = () => { if (man === 'linh' && tabLinh === 'tim') veLaiNen(); };
// Tải sẵn nhiều căn khi có Wi-Fi, từng căn một; căn đã lưu và chưa đổi thì bỏ qua
async function taiSanDS(ds) {
  if (taiSan) { taiSan.dung = true; return; }
  const viec = taiSan = { dung: false, i: 0, n: ds.length }; let xong = 0, hong = [], khoa = null; veTPNen();
  try { navigator.storage?.persist?.(); khoa = await navigator.wakeLock?.request('screen'); } catch (e) { }
  for (const ma of ds) {
    if (viec.dung) break; viec.i++; const c = timCan(ma), o = $('#nutTaiSan'); if (o) o.textContent = chuTaiSan();
    if (!c || typeof anhTP[ma] === 'string') continue;
    await xemBanMoi(c); if (await docTep(c)) { xong++; continue; }
    tienDoAnh(ma, 'Đang tải…');
    try { const x = await taiCan(ma); if (x.luu) xong++; else hong.push(c.ten); } catch (e) { hong.push(c.ten); }
    delete anhTP[ma]; veTPNen();
  }
  try { khoa?.release(); } catch (e) { }
  taiSan = null; toast(`Đã lưu sẵn ${xong}/${ds.length} căn.${viec.dung ? ' Anh đã dừng giữa chừng.' : ''}${hong.length ? ' Chưa lưu được: ' + hong.join(', ') + '.' : ''}`, hong.length ? 'loi' : 'tot'); veTPNen();
}
const chuTaiSan = () => `Đang tải căn ${taiSan.i}/${taiSan.n}, bấm để dừng`;
async function xoaHetTep() { soTepNho = {}; ghiSoTep(); anhTP = {}; try { await caches.delete(KHO_TEP); } catch (e) { } toast('Đã xóa ảnh và video lưu trên máy.', ''); veTPNen(); }
function veTaiSan() {
  if (!window.caches) return '';
  const co = kho.cans.filter(c => c.anh), da = co.filter(c => soTep()[c.ma]), mb = Math.round(Object.values(soTep()).flatMap(x => x.tep).reduce((a, t) => a + t.nang, 0) / 1e6), chon = chonTP.filter(m => co.some(c => c.ma === m));
  return `<details ${taiSan ? 'open' : ''}><summary>Ảnh, video lưu sẵn: ${da.length}/${co.length} căn</summary><p class="mo nho">Tải sẵn khi có Wi-Fi để lúc gửi khỏi chờ. Giữ app mở trong lúc tải. Đang chiếm ${mb} MB trên máy này.</p>
    <div class="hang" style="margin:8px 0">${taiSan ? `<button class="nut" id="nutTaiSan" onclick="taiSanDS([])">${chuTaiSan()}</button>` : `${chon.length ? `<button class="nut" onclick="taiSanDS(${h(JSON.stringify(chon))})">Tải sẵn ${chon.length} căn đã chọn</button>` : ''}<button class="nut" onclick="taiSanDS(kho.cans.filter(c=>c.anh).map(c=>c.ma))">Tải sẵn tất cả ${co.length} căn</button>${da.length ? '<button class="nut" onclick="xoaHetTep()">Xóa khỏi máy</button>' : ''}`}</div></details>`;
}

// ====================== THAO TÁC ======================
function datTP(k, v) {
  if (k === 'khach') v = Math.max(1, parseInt(v, 10) || 1);
  if (k === 'phong') v = +v || 0;
  tp[k] = v;
  if (k === 'den' && v && (!tp.di || tp.di <= v)) tp.di = iso(congNgay(tuIso(v), 1));
  if (['den', 'di', 'khach'].includes(k)) { giaTP = {}; chonTP = []; tp.khac = false; }
  veLai();
}
function ngayNhanh(den, n) { tp.di = iso(congNgay(tuIso(den), n)); datTP('den', den); }
function tagTP(i) { const t = tagsTP()[i]; tp.tags = tp.tags.includes(t) ? tp.tags.filter(x => x !== t) : [...tp.tags, t]; veLai(); }
const tagsTP = () => [...new Set(kho.cans.flatMap(c => c.tags || []))].sort((a, b) => a.localeCompare(b, 'vi'));
function chonGui(ma, on) { chonTP = chonTP.filter(x => x !== ma); if (on) chonTP.push(ma); const o = $('#nutChepDS'); if (o) o.textContent = chuChepDS(); const v = $('#khoiTaiSan'); if (v) v.innerHTML = veTaiSan(); }
const chuChepDS = () => { const n = dsGui().length; return chonTP.length ? `Chép tin ${n} căn đã chọn` : `Chép tin cả ${n} căn`; };
// Mức chênh cho phép mỗi đêm so với giá lịch: mỗi căn đặt riêng, căn chưa đặt thì theo mức chung. Lưu trên từng máy.
const NGUONG_GOC = 500000;
const nguongRieng = () => { try { return JSON.parse(localStorage.getItem('tf-nguong-can')) || {}; } catch (e) { return {}; } };
const nguongChung = () => { const v = localStorage.getItem('tf-nguong'); return v === null ? NGUONG_GOC : +v || 0; };
const nguongTP = c => nguongRieng()[c.ma] ?? nguongChung();
const chuNguong = c => `Mức chênh căn này: ${vnd(nguongTP(c))} mỗi đêm${nguongRieng()[c.ma] === undefined ? ' (mức chung)' : ''}`;
function datNguong(o, ma) {
  const s = o.value.trim(), v = /^0+$/.test(s) ? 0 : docNganSachTP(s), c = ma && timCan(ma), cu = c ? nguongRieng()[ma] : nguongChung();
  if (!v && !/^0+$/.test(s) && !(c && !s)) { o.value = cu === undefined ? '' : vnd(cu).slice(0, -1); return toast('Mức chênh chưa rõ, gõ kiểu 500k hoặc 500.000.', 'loi'); }
  if (!c) { localStorage.setItem('tf-nguong', v); toast(`Đã đặt mức chung ${vnd(v)} mỗi đêm.`, 'tot'); return veLai(); }
  const m = nguongRieng(), id = ma.replace(/\W/g, ''); if (s) m[ma] = v; else delete m[ma];
  localStorage.setItem('tf-nguong-can', JSON.stringify(m)); o.value = s ? vnd(v).slice(0, -1) : '';
  const t = $('#ng-' + id), l = $('#lg-' + id); if (t) t.textContent = chuNguong(c); if (l) l.innerHTML = veNhacGia(timPhong().ds.find(x => x.c.ma === ma));
  toast(s ? `${c.ten}: mức chênh ${vnd(v)} mỗi đêm.` : `${c.ten} dùng mức chung ${vnd(nguongChung())}.`, 'tot');
}
const chuTong = c => { const v = tongBao(c); return v ? vnd(v) : ''; };
function goGiaTP(ma, o) {
  giaTP[ma] = o.value; const id = ma.replace(/\W/g, ''), l = $('#lg-' + id), t = $('#tg-' + id), c = timCan(ma);
  if (t) t.value = chuTong(c); if (l) l.innerHTML = veNhacGia(timPhong().ds.find(x => x.c.ma === ma));
}
// So giá báo khách với giá lịch: 'thap' là dưới lịch, 'hoa' là bán giúp mà không có lời, 'cao' là vượt mức chênh cho phép
function soGia(x) {
  const v = tongBao(x.c), n = x.tt.length; if (!v || !x.tong) return '';
  if (v < x.tong) return 'thap';
  if (v === x.tong) return laNhaMiChi(x.c) ? '' : 'hoa';
  return v - x.tong > nguongTP(x.c) * n ? 'cao' : '';
}
function veNhacGia(x) {
  if (!x) return ''; const s = giaGo(x.c).trim(), v = tongBao(x.c), n = x.tt.length, nha = laNhaMiChi(x.c), ten = nha ? 'giá lịch' : 'giá thu về';
  const mo = t => `<p class="mo nho">${t}</p>`;
  if (!s) return mo('Để trống thì tin ghi "em báo mình ngay ạ".');
  if (!v) return `<p class="luuy">Chưa rõ, gõ kiểu 2.500.000 hoặc 2tr5.</p>`;
  if (!x.tong) return `<p class="luuy">Lịch chưa có giá nên app không so được, anh hỏi lại chủ nhà.</p>`;
  const lech = Math.abs(v - x.tong), chu = n > 1 ? `${vnd(Math.round(lech / n))} mỗi đêm, ${vnd(lech)} cả ${n} đêm` : vnd(lech), loai = soGia(x);
  if (loai === 'thap') return `<p class="baoloi" style="margin-top:8px"><b>Đang báo thấp hơn ${ten}</b> ${chu}. Anh kiểm tra lại trước khi gửi.</p>`;
  if (loai === 'hoa') return `<p class="luuy">Bằng đúng giá thu về, chưa có lời.</p>`;
  if (loai === 'cao') return `<p class="luuy"><b>Cao hơn ${ten}</b> ${chu}. Vượt mức cho phép ${vnd(nguongTP(x.c))} mỗi đêm.</p>`;
  return mo(lech ? `Cao hơn ${ten} ${chu}, trong mức cho phép.` : 'Đúng giá lịch.');
}

// ====================== VẼ ======================
function theTP(x) {
  const c = x.c, nha = laNhaMiChi(c), dt = (String(c.lienHe || '').match(/(\+?84|0)[\d\s.\-]{8,13}/) || [''])[0].replace(/\D/g, '').replace(/^84/, '0'), id = c.ma.replace(/\W/g, '');
  if (nha && giaTP[c.ma] === undefined && x.tong) giaTP[c.ma] = vnd(x.tb).slice(0, -1);
  const lk = (u, t) => /^https?:/.test(u || '') ? `<a class="nut" href="${h(u)}" target="_blank" rel="noopener">${t}</a>` : '';
  const wc = (c.wcRieng || 0) + (c.wcChung || 0);
  return `<div class="canban"><div class="dongten"><b>${h(c.ten)}</b><span class="ma">${h(c.ma)}</span><span class="badge ${x.du ? 'duyet' : ''}">${x.du ? 'Trống trọn' : `Trống ${x.trong}/${x.tt.length} đêm`}</span></div>
    <p class="mo nho">${h([c.soPhong ? c.soPhong + ' phòng' : '', wc ? wc + ' WC' : '', sucChuaChu(c), c.km != null ? c.km + ' km tới chợ' : '', c.baiXe ? c.baiXe + ' chỗ xe' : ''].filter(Boolean).join(', '))}</p>
    ${(c.tags || []).length ? `<p class="mo nho">${h(c.tags.join(', '))}</p>` : ''}${x.vua ? '' : `<p class="luuy">${c.soPhong} phòng, không vừa mức ${chuPhongTP(tp.khach)} cho ${tp.khach} khách.</p>`}
    ${x.du && x.tt.length > 1 ? '' : `<ul class="dems">${demTP().map((k, i) => { const d = tuIso(k); return `<li class="${x.tt[i]}"><small>${THU[d.getDay()]}</small><b>${dm(d)}</b><span>${TEN_DEM[x.tt[i]]}</span></li>`; }).join('')}</ul>`}
    <p class="nho">${x.du ? `${nha ? 'Giá lịch' : 'Giá thu về, chỉ xem nội bộ'}: <b>${x.tong ? tien(x.tong) : 'chưa có, hỏi chủ nhà'}</b>${x.tong && x.tt.length > 1 ? ` (${tien(x.tb)}/đêm)` : ''}` : ''}</p>
    ${x.du ? `${x.giaKhac ? `<p class="mo nho">Giá các đêm khác nhau: ${x.giaKhac}</p>` : ''}<div class="oxn" style="margin-top:8px"><label class="tr${x.tt.length > 1 ? '' : ' ca'}">Giá báo khách 1 đêm<input type="text" inputmode="text" autocomplete="off" value="${h(giaGo(c))}" placeholder="vd: 2tr5" oninput="goGiaTP('${h(c.ma)}',this)"></label>${x.tt.length > 1 ? `<label class="tr">Tổng ${x.tt.length} đêm (tự nhân)<input type="text" id="tg-${id}" value="${chuTong(c)}" placeholder="tự tính" readonly tabindex="-1" style="background:var(--nen);font-weight:600"></label>` : ''}</div><div id="lg-${id}" aria-live="polite">${veNhacGia(x)}</div>
    <details><summary id="ng-${id}">${chuNguong(c)}</summary><label class="tr" style="margin:4px 0 8px">Báo cao hơn giá lịch quá mức này thì app cảnh báo<input type="text" value="${nguongRieng()[c.ma] === undefined ? '' : vnd(nguongRieng()[c.ma]).slice(0, -1)}" placeholder="vd: 300k, để trống thì theo mức chung" onchange="datNguong(this,'${h(c.ma)}')"></label></details>
    <label class="chonxn"><input type="checkbox" ${chonTP.includes(c.ma) ? 'checked' : ''} onchange="chonGui('${h(c.ma)}',this.checked)">Chọn để gửi chung một tin</label>
    <div class="hang"><button class="nut chinh" onclick="guiTin('${h(c.ma)}')">Gửi thông tin căn</button>${c.anh ? `${nutAnh(c)}` : ''}</div>` : ''}
    <details><summary>Thông tin nội bộ</summary><div class="nho" style="overflow-wrap:anywhere">${[['Chủ nhà', c.host], ['Liên hệ', c.lienHe], ['Địa chỉ', c.diaChi], ['Ưu điểm', c.uuDiem], ['Nhược điểm', c.nhuocDiem], ['Chỗ đậu xe', c.ghiChuXe]].filter(y => y[1]).map(([t, v]) => `<p style="padding:3px 0"><span class="mo">${t}:</span> ${h(v)}</p>`).join('')}</div>
      <div class="hang" style="margin:8px 0">${dt.length >= 9 ? `<a class="nut" href="tel:${dt}">Gọi chủ nhà</a><a class="nut" href="https://zalo.me/${dt}" target="_blank" rel="noopener">Zalo chủ nhà</a>` : ''}${lk(c.linkLich, 'Lịch gốc')}${lk(c.anh, 'Thư mục ảnh')}${lk(c.maps, 'Bản đồ')}</div></details></div>`;
}
const chonO = (k, ds) => `<select onchange="datTP('${k}',this.value)">${ds.map(([v, t]) => `<option value="${h(v)}" ${String(tp[k]) === String(v) ? 'selected' : ''}>${h(t)}</option>`).join('')}</select>`;
function veLocTP() {
  const co = f => [...new Set(kho.cans.map(f).filter(Boolean))], n = [tp.kv, tp.phong, tp.host, tp.nhom, tp.motPhan].filter(Boolean).length + tp.tags.length;
  return `<details ${tp.mo ? 'open' : ''} ontoggle="tp.mo=this.open"><summary>Lọc thêm${n ? ` (đang dùng ${n})` : ''}</summary><div class="oxn" style="margin-top:4px">
    <label class="tr">Cách trung tâm${chonO('kv', [['', 'Tất cả'], ...KV_TP.map(x => [x, x])])}</label><label class="tr">Số phòng${chonO('phong', [[0, 'Bất kỳ'], ...co(c => c.soPhong).sort((a, b) => a - b).map(x => [x, `Từ ${x} phòng`])])}</label>
    <label class="tr">Chủ nhà${chonO('host', [['', 'Tất cả'], ...co(c => c.host).sort().map(x => [x, x])])}</label><label class="tr">Nhóm theo${chonO('nhom', [['', 'Không nhóm'], ['khuVuc', 'Cách trung tâm'], ['soPhong', 'Số phòng'], ['host', 'Chủ nhà']])}</label></div>
    <p class="mo nho" style="margin:12px 0 6px">Tiện ích cần có</p><div class="loc">${tagsTP().map((t, i) => `<button class="${tp.tags.includes(t) ? 'on' : ''}" aria-pressed="${tp.tags.includes(t)}" onclick="tagTP(${i})">${h(t)}</button>`).join('')}</div>
    <label class="chonxn"><input type="checkbox" ${tp.motPhan ? 'checked' : ''} onchange="datTP('motPhan',this.checked)">Hiện cả căn chỉ trống một phần</label></details>`;
}
function veThangTP() {
  const thang = [...new Set(kho.cans.flatMap(c => Object.keys(c.ngay || {}).map(k => k.slice(0, 7))))].filter(m => m >= iso(homNay()).slice(0, 7)).sort();
  if (!thang.length) return '<p class="luuy">Chưa có lịch.</p>';
  const m = thang.includes(tp.thang) ? tp.thang : thang.includes(tp.den.slice(0, 7)) ? tp.den.slice(0, 7) : thang[0], i = thang.indexOf(m), [y, t] = m.split('-').map(Number);
  const ngay = Array.from({ length: new Date(y, t, 0).getDate() }, (_, k) => `${m}-${String(k + 1).padStart(2, "0")}`).filter(k => k >= iso(homNay())), hn = iso(homNay());
  return `<div class="hang" style="margin:12px 0"><button class="nut" aria-label="Tháng trước" ${i ? '' : 'disabled'} onclick="datTP('thang','${thang[i - 1]}')">‹</button><b>Tháng ${t}/${y}</b><button class="nut" aria-label="Tháng sau" ${i < thang.length - 1 ? '' : 'disabled'} onclick="datTP('thang','${thang[i + 1]}')">›</button></div>
    <p class="mo nho">Vuốt ngang để xem hết tháng. Số trong ô là giá lịch (triệu), chỉ xem nội bộ.</p>
    <div class="lichthang" tabindex="0" role="region" aria-label="Lịch tháng ${t}"><table><tr><th>Căn</th>${ngay.map(k => { const d = tuIso(k); return `<th class="${k === hn ? 'nay' : ''}">${THU[d.getDay()]}<br>${d.getDate()}</th>`; }).join('')}</tr>
    ${locTP().map(c => `<tr><th>${h(c.ten)}<small>${h(c.coLich ? sucChuaChu(c) : 'Chưa có lịch')}</small></th>${ngay.map(k => { const s = ttDem(c, k), g = s === 'trong' ? giaTheoKhach(c, k, tp.khach) : 0; return `<td class="${s}" title="${TEN_DEM[s]}">${s === 'trong' ? (g ? (g / 1e6).toFixed(1).replace('.0', '').replace('.', ',') : '✓') : s === 'dat' ? 'Đặt' : s === 'giu' ? 'Giữ' : '?'}</td>`; }).join('')}</tr>`).join('')}</table></div>`;
}
function veTimPhong() {
  const hn = iso(homNay()); if (!tp.den) { tp.den = hn; tp.di = iso(congNgay(homNay(), 1)); }
  const lay = `<div class="hang" style="margin-top:12px"><button class="nut" onclick="taiKhoCan(true)">Lấy lịch mới nhất</button><span class="mo nho">Lịch lấy lúc: ${kho.capNhat ? new Date(kho.capNhat).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }) : 'chưa có'}</span></div>${kho.cans.length && lichCu() ? '<p class="luuy">Lịch này lấy đã hơn 3 tiếng, có thể đã đổi. Bấm Lấy lịch mới nhất trước khi báo khách.</p>' : ''}`;
  if (!kho.cans.length) return lay + '<p class="luuy">Chưa có lịch căn. Bấm Lấy lịch mới nhất.</p>';
  const chuyen = `<div class="loc" style="margin:0 0 12px">${[['ngay', 'Tìm theo ngày'], ['thang', 'Lịch cả tháng']].map(([k, t]) => `<button class="${tp.xem === k ? 'on' : ''}" aria-pressed="${tp.xem === k}" onclick="datTP('xem','${k}')">${t}</button>`).join('')}</div>`;
  if (tp.xem === 'thang') return chuyen + veLocTP() + veThangTP() + lay;
  const t6 = congNgay(homNay(), (5 - homNay().getDay() + 7) % 7), nhanh = [['Tối nay', hn, 1], ['Mai', iso(congNgay(homNay(), 1)), 1], ['Cuối tuần này', iso(t6), 2], ['Cuối tuần sau', iso(congNgay(t6, 7)), 2]];
  const o = `<div class="loc">${nhanh.map(([t, k, n]) => { const on = tp.den === k && tp.di === iso(congNgay(tuIso(k), n)); return `<button class="${on ? 'on' : ''}" aria-pressed="${on}" onclick="ngayNhanh('${k}',${n})">${t}</button>`; }).join('')}</div>
    <div class="oxn" style="margin-top:0"><label class="tr">Nhận phòng<input type="date" value="${tp.den}" onchange="datTP('den',this.value)"></label><label class="tr">Trả phòng<input type="date" value="${tp.di}" onchange="datTP('di',this.value)"></label>
    <label class="tr">Số khách<input type="number" inputmode="numeric" min="1" value="${tp.khach}" onchange="datTP('khach',this.value)"></label><label class="tr">Ngân sách mỗi đêm<input type="text" value="${h(tp.ns)}" placeholder="vd: 2tr" onchange="datTP('ns',this.value)"></label>
    <label class="tr ca">Sắp xếp${chonO('sap', Object.entries(SAP_TP))}</label></div>${veLocTP()}`;
  const dem = demTP();
  if (!dem.length) return chuyen + o + '<p class="luuy">Ngày trả phải sau ngày nhận.</p>' + lay;
  if (dem.length > TOI_DA_DEM) return chuyen + o + `<p class="luuy">App tìm tối đa ${TOI_DA_DEM} đêm một lần.</p>` + lay;
  const kq = timPhong(), du = kq.hien.filter(x => x.du).length, nhom = new Map();
  chonTP = chonTP.filter(m => kq.hien.some(x => x.du && x.c.ma === m));
  for (const x of kq.hien) { const v = x.c[tp.nhom], t = !tp.nhom ? '' : v ? tp.nhom === 'soPhong' ? v + ' phòng' : v : 'Chưa rõ'; nhom.set(t, [...(nhom.get(t) || []), x]); }
  const thuTu = [...nhom].sort(([a], [b]) => tp.nhom === 'khuVuc' ? (KV_TP.indexOf(a) + 1 || 9) - (KV_TP.indexOf(b) + 1 || 9) : a.localeCompare(b, 'vi', { numeric: true }));
  const the = thuTu.map(([t, d]) => (t ? `<h3>${h(t)} (${d.length})</h3>` : '') + d.map(theTP).join('')).join('');
  const boQua = [kq.chat ? `${kq.chat} căn không đủ chỗ` : '', kq.vuotNS ? `${kq.vuotNS} căn quá ngân sách` : ''].filter(Boolean).join(', ');
  return `${chuyen}${o}${tp.ns.trim() && !kq.ns ? '<p class="luuy">Ngân sách chưa rõ nên chưa lọc, gõ kiểu 2tr hoặc 1.500.000.</p>' : ''}${tp.den < hn ? '<p class="luuy">Ngày nhận đã qua, anh xem lại.</p>' : ''}
    <h3>${du ? `${du} căn trống trọn ${dem.length} đêm` : 'Không có căn vừa ý trống trọn'}</h3><p class="mo nho">${dm(tuIso(tp.den))} đến ${dm(tuIso(tp.di))}, ${tp.khach} khách, ${chuPhongTP(tp.khach)}.${boQua ? ` Đã bỏ ${boQua}.` : ''}</p>${lay}
    ${du ? `<div class="hang" style="margin-top:12px"><button class="nut" id="nutChepDS" onclick="chepDS()">${chuChepDS()}</button></div>` : ''}<div id="khoiTaiSan">${veTaiSan()}</div>
    ${du ? `<details><summary>Mức chênh chung: ${vnd(nguongChung())} mỗi đêm</summary><label class="tr" style="margin:4px 0 8px">Dùng cho căn chưa đặt mức riêng<input type="text" value="${vnd(nguongChung()).slice(0, -1)}" onchange="datNguong(this)"></label></details>` : ''}
    ${the || '<p class="mo" style="margin-top:12px">Thử đổi ngày, bỏ bớt điều kiện, hoặc bật hiện cả căn trống một phần trong Lọc thêm.</p>'}
    ${kq.khac ? `<button class="nut" style="margin-top:12px" onclick="datTP('khac',${!tp.khac})">${tp.khac ? 'Ẩn' : 'Xem thêm'} ${kq.khac} căn ít hoặc nhiều phòng hơn</button>` : ''}
    ${kq.chuaRo.length ? `<details><summary>${kq.chuaRo.length} căn chưa rõ lịch các ngày này, nên hỏi chủ nhà</summary>${kq.chuaRo.map(c => `<p class="nho" style="padding:4px 0">${h(c.ten)} <span class="ma">${h(c.ma)}</span></p>`).join('')}</details>` : ''}`;
}
