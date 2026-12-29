// Phòng Sale (Linh). Mục 1: báo căn cần bán trong 1, 3, 7 ngày tới. Chỉ đọc lịch trong kho căn, không ghi vào đâu.
const MA_PHONG_HOUSE = 'MC 10';
const KY_BAN = [[1, 'Tối nay'], [3, '3 ngày'], [7, '7 ngày']];
const TEN_DEM = { trong: 'Trống', dat: 'Đã đặt', giu: 'Giữ', chua: 'Chưa rõ' };
let kyBan = 3, tabLinh = 'tim';

// Tính từ đêm nay: 1 = đêm nay, 3 = đêm nay và 2 đêm sau, 7 = đêm nay và 6 đêm sau
const demToi = n => Array.from({ length: n }, (_, i) => iso(congNgay(homNay(), i)));
const ttDem = (c, k) => { const x = c.coLich && c.ngay && c.ngay[k]; return x && TEN_DEM[x.s] ? x.s : 'chua'; };
const demTrong = (c, n) => demToi(n).filter(k => ttDem(c, k) === 'trong');
const laNhaMiChi = c => CAN_NHA.includes(c.ma);
function canCanBan(n) {
  return kho.cans.map(c => ({ c, dem: demTrong(c, n) })).filter(x => x.dem.length)
    .sort((a, b) => b.dem.length - a.dem.length || (a.dem[0] < b.dem[0] ? -1 : a.dem[0] > b.dem[0] ? 1 : 0) || a.c.ten.localeCompare(b.c.ten, 'vi'));
}
const lichCu = () => !kho.capNhat || Date.now() - new Date(kho.capNhat) > 3 * 3600e3;

// Lịch tự cập nhật 5 lần mỗi ngày: Google đọc lịch chủ nhà theo giờ, app lấy bản mới khi qua mỗi mốc
const GIO_LICH = [6, 10, 14, 18, 22], LECH = 20 * 60e3; // Google chạy lệch tối đa khoảng 15 phút
let thuLich = 0;
function mocLich(luc = Date.now()) {
  const d = new Date(luc - LECH), g = GIO_LICH.filter(x => x <= d.getHours()).pop();
  if (g === undefined) d.setDate(d.getDate() - 1);
  d.setHours(g === undefined ? GIO_LICH[GIO_LICH.length - 1] : g, 0, 0, 0);
  return d.getTime() - LECH;
}
async function lichTheoGio() {
  const moc = mocLich(), co = t => t && new Date(t).getTime() >= moc;
  if (document.visibilityState !== 'visible' || !maTruyCap() || !caiDat.gatewayUrl || !caiDat.gatewayKey || co(kho.capNhat) || Date.now() - thuLich < 10 * 60e3) return;
  thuLich = Date.now();
  try {
    const d = await (await fetch(`${caiDat.gatewayUrl}?api=1&banLuu=1&key=${encodeURIComponent(caiDat.gatewayKey)}&t=${Date.now()}`)).json();
    if (co(kho.capNhat)) return; // trong lúc chờ đã có lịch mới hơn
    if (!d.cans || !co(d.capNhat)) return taiKhoCan(false);
    kho = { capNhat: d.capNhat, cans: d.cans.filter(canThat) };
    try { localStorage.setItem('tf-kho', JSON.stringify(kho)); } catch (e) { }
    if (!dangSua) veLaiNen();
  } catch (e) { } // mất mạng thì 10 phút sau thử lại
}
setInterval(lichTheoGio, 60e3);
document.addEventListener('visibilitychange', lichTheoGio);

function giaCanBan(c, dem) {
  const g = dem.map(k => giaDem(c, k)).filter(Boolean); if (!g.length) return '';
  const a = Math.min(...g), b = Math.max(...g);
  return `${laNhaMiChi(c) ? 'Giá lịch' : 'Giá thu về, chỉ xem nội bộ'}: ${tien(a)}${b > a ? ' đến ' + tien(b) : ''}`;
}
function theCanBan(c) {
  const dem = demTrong(c, kyBan), chuaRo = demToi(kyBan).filter(k => ttDem(c, k) === 'chua').length, gia = giaCanBan(c, dem);
  const nhan = dem.length ? (kyBan === 1 ? 'Còn trống' : `Trống ${dem.length} đêm`) : chuaRo ? 'Chưa rõ lịch' : 'Không còn trống';
  return `<div class="canban"><div class="dongten"><b>${h(c.ten)}</b><span class="ma">${h(c.ma)}</span><span class="badge ${dem.length ? 'duyet' : chuaRo ? '' : 'da-dang'}">${nhan}</span></div>
    ${sucChuaChu(c) ? `<p class="mo nho">${h(sucChuaChu(c))}</p>` : ''}
    <ul class="dems">${demToi(kyBan).map(k => { const s = ttDem(c, k), d = tuIso(k); return `<li class="${s}"><small>${THU[d.getDay()]}</small><b>${dm(d)}</b><span>${TEN_DEM[s]}</span></li>`; }).join('')}</ul>
    ${gia ? `<p class="mo nho">${gia}</p>` : ''}</div>`;
}
function veLinh() {
  return `<button class="lui" onclick="moMan('cac')">‹ Các phòng</button>
    <div class="phong" style="padding-top:14px">${av(2)}<div><h2>Linh</h2><p>Sale</p></div></div>
    <div class="tab">${[['tim', 'Tìm phòng'], ['ban', 'Căn cần bán'], ['xn', 'Xác nhận'], ['bk', 'Booking'], ['cm', 'Căn mới']].map(([k, t]) => `<button aria-pressed="${tabLinh === k}" onclick="${k === 'bk' ? 'moBK()' : `tabLinh='${k}';veLai();document.querySelector('.tab [aria-pressed=true]').scrollIntoView({inline:'nearest',block:'nearest'});scrollTo(0,0)`}">${t}</button>`).join('')}</div>${tabLinh === 'tim' ? `<div class="than doc">${veTimPhong()}</div>` : tabLinh === 'xn' ? `<div class="than doc">${veXacNhan()}</div>` : tabLinh === 'bk' ? `<div class="than doc">${veBooking()}</div>` : tabLinh === 'cm' ? `<div class="than doc">${veCanMoi()}</div>` : veCanBan()}`;
}
function veCanBan() {
  const ds = canCanBan(kyBan).map(x => x.c), nha = CAN_NHA.map(timCan).filter(Boolean);
  const phong = ds.filter(c => c.ma === MA_PHONG_HOUSE), ngoai = ds.filter(c => !laNhaMiChi(c) && c.ma !== MA_PHONG_HOUSE);
  const thieu = kho.cans.filter(c => demToi(kyBan).some(k => ttDem(c, k) === 'chua') && !laNhaMiChi(c));
  const khoi = (t, d, p) => d.length ? `<h3>${t}</h3>${p ? `<p class="mo nho">${p}</p>` : ''}${d.map(theCanBan).join('')}` : '';
  return `<div class="than doc"><div class="kyban" role="group" aria-label="Khoảng ngày">${KY_BAN.map(([n, t]) => `<button aria-pressed="${kyBan === n}" onclick="kyBan=${n};veLai()"><b>${canCanBan(n).length}</b>${t}</button>`).join('')}</div>
    <p class="mo nho" style="margin-top:8px">Số căn còn ít nhất một đêm trống, tính từ đêm nay.</p>
    <div class="hang" style="margin-top:12px"><button class="nut" onclick="taiKhoCan(true)">Lấy lịch mới nhất</button><span class="mo nho">Lịch lấy lúc: ${kho.capNhat ? new Date(kho.capNhat).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }) : 'chưa có'}</span></div>
    <p class="mo nho" style="margin-top:6px">Tự cập nhật lúc ${GIO_LICH.join('h, ')}h mỗi ngày.</p>
    ${kho.cans.length && lichCu() ? '<p class="luuy">Lịch này lấy đã hơn 3 tiếng, có thể đã đổi. Bấm Lấy lịch mới nhất trước khi báo khách.</p>' : ''}
    ${!kho.cans.length ? '<p class="luuy">Chưa có lịch căn. Bấm Lấy lịch mới nhất.</p>' : `
    ${khoi('Nhà MiChi', nha)}${khoi('Phong House', phong, 'Bán giúp bạn anh.')}${khoi(`Sale ngoài (${ngoai.length} căn)`, ngoai)}
    ${ds.length ? '' : '<p class="mo" style="margin-top:16px">Không thấy căn nào còn trống trong khoảng này.</p>'}
    ${thieu.length ? `<details><summary>${thieu.length} căn có đêm chưa rõ lịch, nên hỏi lại chủ nhà</summary>${thieu.map(c => `<p class="nho" style="padding:4px 0">${h(c.ten)} <span class="ma">${h(c.ma)}</span> ${c.coLich ? 'thiếu một số đêm' : 'chưa đọc được lịch'}</p>`).join('')}</details>` : ''}`}</div>`;
}
function moLinh() {
  moMan('linh');
  if (caiDat.gatewayUrl && (!kho.capNhat || Date.now() - new Date(kho.capNhat) > 30 * 60e3)) taiKhoCan(false);
}
// Dòng nhắc ở trang chủ: Cottage và Maison còn trống trong 3 ngày tới
function nhacCanBan() {
  const ds = CAN_NHA.map(timCan).filter(Boolean).map(c => ({ c, dem: demTrong(c, 3) })).filter(x => x.dem.length);
  if (!ds.length) return '';
  return `<button class="mucdong" onclick="kyBan=3;tabLinh='ban';moLinh()">${av(2)}<span class="g"><b>${ds.map(x => `${h(x.c.ten)} trống ${x.dem.length} đêm`).join(', ')}</b><small>Trong 3 ngày tới, bấm để xem căn cần bán</small></span></button>`;
}
