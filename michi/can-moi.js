// Phòng Sale (Linh). Mục 4: thêm căn mới. Dán tin và link lịch của chủ nhà, app đọc thử rồi thêm 1 dòng vào bảng Thông tin Căn.
// Thông tin đang soạn chỉ giữ trong lúc mở app. Mã thêm căn lưu trên máy, không viết ở đây.
const TIEN_ICH_CM = { 'Phòng khách': 'phòng khách', 'Bếp': 'bếp', 'Sân vườn': 'sân vườn|vườn', 'Khu vực BBQ': 'bbq|nướng', 'Karaoke': 'karaoke', 'Hồ bơi': 'hồ bơi|bể bơi', 'Máy chiếu': 'máy chiếu', 'Bida/bi lắc': 'bida|bi-a|bi a|bi lắc', 'Bồn tắm nằm': 'bồn tắm', 'Thú cưng': 'thú cưng|pet|chó mèo' };
const O_CM = [['ten', 'Tên căn', 'ca'], ['host', 'Tên chủ nhà'], ['lienHe', 'Liên hệ chủ nhà'], ['diaChi', 'Địa chỉ', 'ca'], ['km', 'Cách trung tâm (km)', 'so'], ['soPhong', 'Tổng số phòng', 'so'], ['phongDon', 'Phòng đơn', 'so'], ['phongDoi', 'Phòng đôi', 'so'], ['wcRieng', 'WC riêng', 'so'], ['wcChung', 'WC chung', 'so'],
  ['sucChuaMin', 'Khách tối thiểu', 'so'], ['sucChuaTC', 'Khách tiêu chuẩn', 'so'], ['sucChua', 'Khách tối đa', 'so'], ['baiXe', 'Số chỗ đậu ô tô', 'so'], ['giaTuan', 'Giá T2 đến T5', 'tien'], ['giaCuoiTuan', 'Giá T6, T7, CN', 'tien'], ['ghiChuXe', 'Ghi chú chỗ đậu xe', 'ca'], ['uuDiem', 'Ưu điểm', 'ca'], ['nhuocDiem', 'Nhược điểm', 'ca'], ['anh', 'Link thư mục ảnh', 'ca'], ['maps', 'Link Google Maps', 'ca']];
const canMoiTrong = () => ({ ...Object.fromEntries(O_CM.map(x => [x[0], ''])), linkLich: '', tenTrenLich: '', noiDung: '', tienIch: {} });
const maCM = () => localStorage.getItem('cm-ma') || '';
let cmTin = '', cmLink = '', cm = null, cmLich = null, cmGoiY = null, cmDang = '', cmLoi = '', cmXong = null;

async function goiCM(lenh, d = {}) {
  let r;
  try { r = await fetch(caiDat.gatewayUrl, { method: 'POST', body: JSON.stringify({ ma: maCM(), lenh, ...d }) }); }
  catch (e) { throw new Error(lenh === 'them' ? 'Mất mạng giữa chừng, chưa chắc đã lưu. Mở bảng Thông tin Căn xem trước khi bấm lưu lần nữa.' : 'Không kết nối được, kiểm tra mạng rồi thử lại.'); }
  const j = await r.json().catch(() => ({ loi: 'Google trả lời không đúng, thử lại sau ít phút.' }));
  if (j.loiMa) { localStorage.removeItem('cm-ma'); throw new Error('Mã thêm căn không đúng hoặc đã đổi.'); }
  if (j.loi) throw new Error(j.loi);
  return j;
}

// ====================== ĐỌC TIN CHỦ NHÀ ======================
// Chỉ điền chỗ đọc chắc, còn lại để trống cho anh điền
function docTinCan(tin) {
  const s = String(tin || '').normalize('NFC').replace(/\r/g, ''), c = canMoiTrong(), dong = s.split('\n').map(x => x.trim()).filter(Boolean);
  const so = re => { const m = s.match(re); return m ? m[1].replace(',', '.') : ''; };
  const link = s.match(/https?:\/\/[^\s<>"]+/g) || [], tim = re => (link.find(x => re.test(x)) || '').replace(/[.,;)]+$/, '');
  c.linkLich = tim(/docs\.google\.com\/spreadsheets/); c.anh = tim(/drive\.google\.com\/drive/); c.maps = tim(/maps\.app\.goo\.gl|goo\.gl\/maps|google\.[a-z.]+\/maps/);
  const sdt = s.match(/(?:\+?84|0)(?:[\s.\-]?\d){9}(?!\d)/); c.lienHe = sdt ? sdt[0].trim() : '';
  const gon = x => x.replace(/^[^\p{L}\d]+|[^\p{L}\d)]+$/gu, '').trim();
  const dTen = dong.find(x => /^\W*tên(?: căn| nhà| home)?\s*:/iu.test(x));
  c.ten = dTen ? gon(dTen.split(':').slice(1).join(':')) : gon(dong.find(x => /\p{L}{2}/u.test(x) && !/https?:|\d{9}/.test(x) && gon(x).length <= 60) || '');
  const dc = s.match(/(?:địa chỉ|đ\/c|📍)[ \t]*(?:địa chỉ)?[ \t]*[:\-]?[ \t]*([^\n]+)/iu); if (dc && !/https?:/.test(dc[1])) c.diaChi = gon(dc[1].split(/\s[—–-]\s|,?\s*cách\s/iu)[0]);
  c.km = so(/cách[^\n]{0,40}?(\d+(?:[.,]\d+)?)\s*km/iu); if (!c.km) { const m = so(/cách[^\n]{0,40}?(\d{2,4})\s*m(?![\p{L}\d²])/iu); if (m) c.km = String(m / 1000); }
  c.soPhong = so(/(\d+)\s*(?:phòng ngủ|pn(?!\p{L}))/iu); c.phongDon = so(/(\d+)\s*phòng đơn/iu); c.phongDoi = so(/(\d+)\s*phòng đôi/iu);
  c.wcRieng = so(/(\d+)\s*(?:wc|toilet|nhà vệ sinh)\s*riêng/iu); c.wcChung = so(/(\d+)\s*(?:wc|toilet|nhà vệ sinh)\s*(?:sử dụng |dùng )?chung/iu);
  const kh = s.match(/(\d+)\s*(?:-|–|—|đến|tới)\s*(\d+)\s*(?:khách|người)/iu); if (kh) { c.sucChuaMin = kh[1]; c.sucChua = kh[2]; }
  c.sucChuaTC = so(/tiêu chuẩn\s*:?\s*(\d+)(?!\d|\s*(?:-|–|—|đến|tới)\s*\d)/iu); c.sucChua = so(/tối đa\s*:?\s*(\d+)\s*(?:khách|người)/iu) || c.sucChua || '';
  c.baiXe = so(/(?:đậu|đỗ)[^\n]{0,20}?(\d+)\s*(?:xe|ô tô|oto|chỗ)/iu);
  const gia = re => { for (const x of dong) { const m = x.match(re); if (!m) continue; for (const t of x.slice(m.index + m[0].length).match(/\d+(?:[.,]\d+)*\s*(?:triệu|tr|k|nghìn|ngàn)?(?:\d{1,3}(?!\d))?/giu) || []) { const v = docTien(t); if (v >= 100000) return vnd(v).slice(0, -1); } } return ''; };
  c.giaTuan = gia(/trong tuần|ngày thường|t2|thứ 2/iu); c.giaCuoiTuan = gia(/cuối tuần|t6|t7|thứ 6|thứ 7/iu);
  for (const [t, tu] of Object.entries(TIEN_ICH_CM)) {
    if (new RegExp(`(?:không|ko|chưa)\\s+(?:có\\s+|nhận\\s+|cho\\s+|được\\s+|mang\\s+)*(?:${tu})(?!\\p{L})`, 'iu').test(s)) c.tienIch[t] = 'Không';
    else if (new RegExp(`(?<!\\p{L})(?:${tu})(?!\\p{L})`, 'iu').test(s)) c.tienIch[t] = 'Có';
  }
  // Tin gửi khách: bỏ số điện thoại, giá, link và địa chỉ chi tiết
  c.noiDung = boGia(boSdt(s)).split('\n').filter(x => !/https?:|địa chỉ|đ\/c|📍/iu.test(x)).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  return c;
}

// ====================== THAO TÁC ======================
function veCMNen() { if (man === 'linh' && tabLinh === 'cm') veLaiNen(); }
async function chayCM(ten, viec) { if (cmDang) return; cmDang = ten; cmLoi = ''; document.activeElement?.blur?.(); veLai(); try { await viec(); } catch (e) { cmLoi = e.message; } cmDang = ''; veCMNen(); }
async function nhapMaCM() { const m = $('#oMaCM').value.trim(); if (!m) return; localStorage.setItem('cm-ma', m); await chayCM('goiy', async () => { cmGoiY = await goiCM('goiY'); }); }
const timGoiY = () => chayCM('goiy', async () => { cmGoiY = await goiCM('goiY'); });
const docCM = () => chayCM('doc', async () => {
  cm = docTinCan(cmTin); cmLich = null; cmXong = null;
  if (cmLink.trim()) cm.linkLich = cmLink.trim(); cmLink = cm.linkLich;
  if (!cm.linkLich) return;
  cmLich = await goiCM('docLich', { link: cm.linkLich });
  if (cmLich.host) { cm.host = cmLich.host; cm.lienHe = cmLich.lienHe || cm.lienHe; }
  const con = cmLich.homes.filter(x => !x.coRoi); if (con.length === 1) ganCanLich(con[0]);
});
function ganCanLich(x) { cm.tenTrenLich = x.ten; cm.ten = cm.ten || x.ten; cm.soPhong = cm.soPhong || String(x.soPhong || ''); cm.sucChua = cm.sucChua || String(x.sucChua || ''); }
function chonCanLich(i) { const cu = cm.tenTrenLich; if (cm.ten === cu) cm.ten = ''; ganCanLich(cmLich.homes[i]); veLai(); }
function chonGoiY(i) { const x = cmGoiY.ds[i]; cm = canMoiTrong(); cmTin = ''; cmLink = x.linkLich; Object.assign(cm, { host: x.host, lienHe: x.lienHe, linkLich: x.linkLich }); cmXong = null; cmLoi = ''; cmLich = { homes: [x], host: x.host }; ganCanLich(x); veLai(); scrollTo(0, 0); }
function boCM() { cm = null; cmLich = null; cmTin = ''; cmLink = ''; cmLoi = ''; veLai(); scrollTo(0, 0); }
function goiCanGui() {
  const d = { ...cm, tienIch: { ...cm.tienIch } }, sai = [];
  for (const [k, t, l] of O_CM) {
    const v = String(cm[k]).trim(); d[k] = v; if (!v) continue;
    if (l === 'tien') { const n = docTien(v); if (n === null) sai.push(`${t} chưa rõ, gõ kiểu 1.500.000 hoặc 1tr5`); else d[k] = n; }
    if (l === 'so') { const n = Number(v.replace(',', '.')); if (!Number.isFinite(n) || n < 0 || (k !== 'km' && n % 1)) sai.push(`${t} chưa phải số`); else d[k] = n; }
  }
  if (!d.ten) sai.push('Thiếu tên căn'); if (!d.host) sai.push('Thiếu tên chủ nhà');
  if (cm.linkLich && !cm.tenTrenLich) sai.push('Chưa chọn căn nào trong lịch');
  return { d, sai };
}
async function luuCM() {
  const { d, sai } = goiCanGui(); if (sai.length) { cmLoi = sai.join('. ') + '.'; return veLai(); }
  await chayCM('luu', async () => { const j = await goiCM('them', { can: d }); cmXong = { ma: j.ma, ten: d.ten, lich: !!d.linkLich }; cm = null; cmLich = null; cmTin = ''; cmLink = ''; cmGoiY = null; toast('Đã thêm căn vào bảng', 'tot'); scrollTo(0, 0); });
  if (cmXong && !cm) taiKhoCan(true);
}

// ====================== VẼ ======================
function tomLich(x) {
  const g = x.giaTu ? `, giá trên lịch ${tien(x.giaTu * 1000)}${x.giaDen > x.giaTu ? ' đến ' + tien(x.giaDen * 1000) : ''}` : '';
  return x.soNgay ? `Lịch tới ${dm(tuIso(x.denNgay))}, còn trống ${x.soTrong} đêm${x.trong.length ? ': ' + x.trong.map(k => dm(tuIso(k))).join(', ') + (x.soTrong > x.trong.length ? '…' : '') : ''}${g}` : 'Chưa có lịch từ hôm nay trở đi';
}
function veCanMoi() {
  if (!caiDat.gatewayUrl) return '<p class="luuy">Chưa có link nguồn căn trong Cài đặt.</p>';
  const loi = cmLoi ? `<p class="baoloi" style="margin-top:12px">${h(cmLoi)}</p>` : '';
  if (!maCM()) return `<h3 style="margin-top:0">Nhập mã thêm căn</h3><p class="mo">Mã này khác mã nhóm. Anh lấy trong bảng Thông tin Căn, menu Lịch trống.</p>${loi}
    <input type="password" id="oMaCM" aria-label="Mã thêm căn" autocomplete="off" autocapitalize="off" spellcheck="false" style="width:100%;margin-top:12px"><button class="chinhto c" style="margin-top:12px" onclick="nhapMaCM()">Mở Căn mới</button>`;
  if (cm) return veFormCM(loi);
  return `${cmXong ? `<p class="luuy">Đã thêm ${h(cmXong.ma)} ${h(cmXong.ten)} vào bảng.${cmXong.lich ? ' App đang lấy lịch mới, chờ khoảng nửa phút.' : ' Căn này chưa có lịch nên chưa hiện trong Căn cần bán.'}</p>` : ''}
    <label class="mo nho" for="cmTin">Tin giới thiệu căn của chủ nhà</label><textarea id="cmTin" rows="7" style="width:100%;margin-top:6px" placeholder="Dán nguyên tin nhắn vào đây" oninput="cmTin=this.value">${h(cmTin)}</textarea>
    <label class="mo nho" for="cmLink" style="display:block;margin-top:12px">Link lịch Google Sheet</label><input type="text" id="cmLink" style="width:100%;margin-top:6px" inputmode="url" autocomplete="off" value="${h(cmLink)}" oninput="cmLink=this.value">
    ${loi}<button class="chinhto c" style="margin-top:14px" onclick="docCM()" ${cmDang ? 'disabled' : ''}>${cmDang === 'doc' ? 'Đang đọc lịch…' : 'Đọc và điền sẵn'}</button>
    <h3>Căn chưa có trong bảng</h3><p class="mo nho">Nằm trong lịch các chủ nhà đang nối nhưng bảng chưa có.</p>
    ${cmGoiY ? `${cmGoiY.hong ? `<p class="mo nho">${cmGoiY.hong} lịch chưa mở được, có thể thiếu gợi ý.</p>` : ''}<div class="dsphong">${cmGoiY.ds.map((x, i) => `<button class="mucdong" onclick="chonGoiY(${i})"><span class="g"><b>${h(x.ten)}</b><small>${h(x.host)}. ${tomLich(x)}</small></span><span class="badge">Thêm</span></button>`).join('') || '<p class="mo" style="margin-top:10px">Không có căn nào sót.</p>'}</div>` : ''}
    <button class="nut" style="margin-top:10px" onclick="timGoiY()" ${cmDang ? 'disabled' : ''}>${cmDang === 'goiy' ? 'Đang dò, khoảng 10 đến 30 giây…' : cmGoiY ? 'Dò lại' : 'Dò các lịch đang nối'}</button>`;
}
function veFormCM(loi) {
  const o = ([k, t, l]) => `<label class="${l === 'ca' ? 'ca' : ''}"><span class="mo nho">${t}</span><input type="text" value="${h(cm[k])}" ${l === 'so' ? 'inputmode="decimal"' : ''} autocomplete="off" oninput="cm['${k}']=this.value"></label>`;
  const lich = cmLich ? `<h3 style="margin-top:0">${cm.tenTrenLich ? 'Căn trên lịch' : 'Chọn căn trên lịch'}</h3><div class="dsphong">${cmLich.homes.map((x, i) => `<button class="mucdong" aria-pressed="${cm.tenTrenLich === x.ten}" onclick="chonCanLich(${i})" ${x.coRoi ? 'disabled' : ''}><span class="g"><b>${h(x.ten)}</b><small>${x.coRoi ? 'Đã có trong bảng: ' + h(x.coRoi) : tomLich(x)}</small></span>${cm.tenTrenLich === x.ten ? '<span class="badge duyet">Đang chọn</span>' : ''}</button>`).join('')}</div>`
    : cm.linkLich ? '' : '<p class="luuy">Chưa có link lịch. Vẫn thêm được, nhưng căn sẽ không hiện trong Căn cần bán.</p>';
  return `${lich}<h3>Thông tin căn</h3><p class="mo nho">Ô trống là chỗ app không đọc chắc. Anh soát lại rồi hãy lưu.</p><div class="oxn">${O_CM.map(o).join('')}</div>
    <h3>Tiện ích</h3><div class="oxn">${Object.keys(TIEN_ICH_CM).map(t => `<label><span class="mo nho">${t}</span><select onchange="cm.tienIch['${t}']=this.value">${[['', 'Chưa rõ'], ['Có', 'Có'], ['Không', 'Không']].map(([v, n]) => `<option value="${v}" ${(cm.tienIch[t] || '') === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`).join('')}</div>
    <h3>Nội dung gửi khách</h3><p class="mo nho">App đã bỏ số điện thoại, giá, link và địa chỉ chi tiết. Anh đọc lại kẻo còn sót.</p><textarea rows="9" style="width:100%;margin-top:8px" aria-label="Nội dung gửi khách" oninput="cm.noiDung=this.value">${h(cm.noiDung)}</textarea>
    ${loi}<div class="nuts" style="margin-top:14px"><button class="chinhto" onclick="boCM()" ${cmDang ? 'disabled' : ''}>Bỏ</button><button class="chinhto c" onclick="luuCM()" ${cmDang ? 'disabled' : ''}>${cmDang === 'luu' ? 'Đang lưu…' : 'Lưu vào bảng'}</button></div>`;
}
