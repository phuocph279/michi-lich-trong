// Phòng Sale (Linh). Mục 4: thêm căn mới. Dán tin và link lịch của chủ nhà, app đọc thử rồi thêm 1 dòng vào bảng Thông tin Căn.
// Thông tin đang soạn chỉ giữ trong lúc mở app. Mã thêm căn lưu trên máy, không viết ở đây.
const TIEN_ICH_CM = { 'Phòng khách': 'phòng khách', 'Bếp': 'bếp', 'Sân vườn': 'sân vườn|vườn', 'Khu vực BBQ': 'bbq|nướng', 'Karaoke': 'karaoke', 'Hồ bơi': 'hồ bơi|bể bơi', 'Máy chiếu': 'máy chiếu', 'Bida/bi lắc': 'bida|bi-a|bi a|bi lắc', 'Bồn tắm nằm': 'bồn tắm', 'Thú cưng': 'thú cưng|pet|chó mèo' };
const O_CM = [['ten', 'Tên căn', 'ca'], ['host', 'Tên chủ nhà'], ['lienHe', 'Liên hệ chủ nhà'], ['diaChi', 'Địa chỉ', 'ca'], ['km', 'Cách trung tâm (km)', 'so'], ['soPhong', 'Tổng số phòng', 'so'], ['phongDon', 'Phòng đơn', 'so'], ['phongDoi', 'Phòng đôi', 'so'], ['wcRieng', 'WC riêng', 'so'], ['wcChung', 'WC chung', 'so'],
  ['sucChuaMin', 'Khách tối thiểu', 'so'], ['sucChuaTC', 'Khách tiêu chuẩn', 'so'], ['sucChua', 'Khách tối đa', 'so'], ['baiXe', 'Số chỗ đậu ô tô', 'so'], ['giaTuan', 'Giá T2 đến T5', 'tien'], ['giaCuoiTuan', 'Giá T6, T7, CN', 'tien'], ['ghiChuXe', 'Ghi chú chỗ đậu xe', 'ca'], ['uuDiem', 'Ưu điểm', 'ca'], ['nhuocDiem', 'Nhược điểm', 'ca'], ['anh', 'Link thư mục ảnh', 'ca'], ['maps', 'Link Google Maps', 'ca']];
const canMoiTrong = () => ({ ...Object.fromEntries(O_CM.map(x => [x[0], ''])), linkLich: '', tenTrenLich: '', noiDung: '', tienIch: {}, hoi: [], nhieu: false, them: [], giaLich: null, daLuu: [] });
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
// Theo cách anh Phước nhập căn: chỉ điền chỗ đọc chắc, chỗ thiếu hoặc mâu thuẫn thì để trống và ghi vào danh sách cần hỏi.
const gonCM = x => x.replace(/^[^\p{L}\d]+|[^\p{L}\d)]+$/gu, '').trim();
const chuHoaCM = s => s === s.toUpperCase() && s.replace(/[^\p{L}]/gu, '').length > 5 ? s.toLowerCase().replace(/(^|[\s(/-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase()) : s;
const chuanCM = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const tongCM = a => a.reduce((x, y) => x + y, 0);
function docTenCM(dong) {
  for (const x of dong) { const m = x.match(/^[^\p{L}\d]*(?:\d+\s*[-.)]\s*)?tên(?: căn| nhà| home)?\s*[:\-]?\s+(.+)/iu); if (m && gonCM(m[1]).length <= 50) return chuHoaCM(gonCM(m[1])); }
  for (const x of dong.slice(0, 2)) {
    const t = gonCM(gonCM(x).replace(/^\d+\s*(?:[-.)]\s*|(?=[^\p{L}\d\s]))/u, '').split(/\s[–—|-]\s|[,(:]/)[0]);
    if (t.length < 2 || t.length > 40 || !/\p{L}{2}/u.test(t) || /\d{6}|https?|📍|phường|(?:^|[\s,])p\.?\d/iu.test(x) || /phòng|(?:^|\s)\d+\s*(?:pn|căn)|tọa lạc|toạ lạc|đường |phường|cơ cấu|kết cấu|cập nhật|xinh|mới xây|nghỉ dưỡng|trung tâm|liền kề|khách|lý tưởng|phù hợp|giữa lòng|sân vườn|view|cách |địa chỉ|vị trí|cho thuê|bàn |còn trống/iu.test(t)) continue;
    return chuHoaCM(t);
  }
  return '';
}
function docDiaChiCM(dong) {
  let tot = '', diem = 1;
  for (const x of dong) {
    if (/https?:/.test(x) || !/địa chỉ|đ\/c|📍|🏡\s*:|vị trí|tọa lạc|toạ lạc/iu.test(x)) continue;
    const t = gonCM(x.replace(/^.*?(?:địa chỉ|đ\/c|vị trí)\s*[:\-]?/iu, '').split(/\s[—–-]\s|\s*\(|,?\s*cách\s/iu)[0]).replace(/\s+,/g, ',');
    const d = (/địa chỉ|đ\/c/iu.test(x) ? 3 : 1) + (/phường|(?:^|[\s,])p\.?\s?(?:\d|\p{Lu})/iu.test(t) ? 2 : 0) + (/đà lạt/iu.test(t) ? 1 : 0) + (/^(?:hẻm\s*)?\d+[\d/]*\s+\p{L}/iu.test(t) ? 2 : 0) - (/đậu|trung tâm|xinh|karaoke|bàn |gần|hiện đại/iu.test(t) ? 6 : 0);
    if (t && t.length <= 90 && d > diem) { diem = d; tot = t; }
  }
  return tot;
}
function docPhongCM(s, dong, c, hoi) {
  const so = (x, re) => [...x.matchAll(re)].map(m => +m[1]), DON = /(\d+)\s*(?:phòng|pn|p)?\s*(?:ngủ\s*)?đơn(?!\p{L})/giu, DOI = /(\d+)\s*(?:phòng|pn|p)?\s*(?:ngủ\s*)?đôi(?!\p{L})/giu;
  const iT = dong.findIndex(x => /\d+\s*(?:phòng ngủ|pn(?!\p{L}))/iu.test(x)), iTang = dong.findIndex(x => /tầng|gác|lầu \d/iu.test(x));
  // Số phòng nằm dưới mục từng tầng thì chỉ là của tầng đó, không phải cả căn
  if (iT >= 0 && iTang >= 0 && iTang <= iT && !/\d+\s*pn(?!\p{L})/iu.test(dong[iT])) return void hoi.push('Cả căn có tất cả mấy phòng, mấy phòng đơn, mấy phòng đôi?');
  let T = iT < 0 ? 0 : +dong[iT].match(/(\d+)\s*(?:phòng ngủ|pn(?!\p{L}))/iu)[1];
  const cap = dong.map(x => [tongCM(so(x, DON)), tongCM(so(x, DOI))]).filter(a => a[0] + a[1]), master = tongCM(so(s, /(\d+)\s*phòng\s*master/giu));
  let don = null, doi = null;
  if (cap.length) {
    const tong = [tongCM(cap.map(a => a[0])), tongCM(cap.map(a => a[1]))], du = a => a[0] + a[1] === T, to = [...cap].sort((a, b) => b[0] + b[1] - a[0] - a[1])[0];
    const chon = T ? cap.find(du) || (du(tong) ? tong : null) : cap.length > 1 && cap.some(a => a.join() !== to.join()) && cap.every(a => a[0] + a[1] < 3) ? tong : to;
    if (chon) [don, doi] = chon;
    else if (master && tong[0] + tong[1] + master === T) { if (tong[1]) doi = null; don = tong[0]; hoi.push(`${master} phòng Master là phòng đơn hay phòng đôi?`); }
  }
  if (don === null && T && !master) {
    // Đếm theo giường: phòng 1 giường là phòng đơn, phòng 2 giường là phòng đôi
    const g = [...s.matchAll(/(\d+)\s*phòng\s*[–—:(-]?\s*(\d+)?\s*giường/giu)].map(m => [+m[1], +(m[2] || 1)]), le = [...s.matchAll(/(\d+)\s*giường/giu)].map(m => +m[1]);
    if (g.length && tongCM(g.map(a => a[0])) === T && g.every(a => a[1] < 3)) { don = tongCM(g.filter(a => a[1] === 1).map(a => a[0])); doi = T - don; }
    else if (!g.length && le.length === T && le.every(n => n < 3)) { don = le.filter(n => n === 1).length; doi = T - don; }
  }
  if (!T && don !== null) T = don + doi;
  if (T) c.soPhong = String(T); if (don !== null) c.phongDon = String(don); if (doi !== null) c.phongDoi = String(doi);
}
function docWcCM(s, dong, c, hoi) {
  const T = +c.soPhong || 0, WC = '(?:wc|toilet|nhà vệ sinh)', dem = re => +((s.match(re) || [])[1] || 0), dat = (a, b) => { c.wcRieng = String(a); c.wcChung = String(b); };
  let m = s.match(new RegExp(`\\d+\\s*${WC}\\s*\\(\\s*(\\d+)\\s*trong[^\\d\\n]*(\\d+)\\s*ngoài`, 'iu')); if (m) return dat(m[1], m[2]);
  if ((m = s.match(new RegExp(`(\\d+)\\s*${WC}\\s*(?:ở\\s*)?ngoài[^\\n]*không\\s*(?:nằm\\s*)?trong phòng`, 'iu')))) return dat(0, m[1]);
  const biet = dem(new RegExp(`(\\d+)\\s*${WC}\\s*riêng biệt`, 'iu')), tong = biet || dem(new RegExp(`(\\d+)\\s*${WC}(?!\\s*(?:riêng|chung|sử dụng|dùng))`, 'iu'));
  if (biet && T && biet > T) return void hoi.push(`Tin ghi ${biet} WC mà chỉ có ${T} phòng: mấy WC trong phòng, mấy WC chung?`);
  const rieng = [], chung = []; let gop = null;
  for (const x of dong) {
    const r = x.match(new RegExp(`(\\d+)\\s*${WC}\\s*riêng`, 'iu')), ch = x.match(new RegExp(`(\\d+)\\s*${WC}\\s*(?:sử dụng |dùng )?chung`, 'iu')), p = x.match(new RegExp(`^.*?(\\d+)\\s*phòng(?!.*\\d+\\s*phòng[^\\n]*?${WC}\\s*riêng)[^\\n]*?${WC}\\s*riêng`, 'iu'));
    if (r && ch) gop = gop || [+r[1], +ch[1]];
    if (r) rieng.push(+r[1]); else if (p) rieng.push(new RegExp(`${WC}\\s*riêng từng phòng`, 'iu').test(x) ? tongCM([...x.matchAll(/(\d+)\s*phòng/giu)].map(m => +m[1])) : +p[1]);
    if (ch) chung.push(+ch[1]);
    const t = x.match(new RegExp(`tầng[^\\n]*(?:phòng khách|bếp)[^\\n]*?(\\d+)\\s*${WC}\\s*$`, 'iu')); if (t && !r && !ch) chung.push(+t[1]);
    const n = x.match(new RegExp(`(\\d+)\\s*${WC}(?!\\s*riêng)[^\\n]*\\(\\s*(\\d+)\\s*${WC}\\s*riêng`, 'iu')); if (n) gop = [+n[2], n[1] - n[2]];
  }
  if (gop) return dat(...gop);
  let a = rieng.length ? tongCM(rieng) : null; if (a !== null && T && a > T) a = rieng.includes(T) ? T : null;
  const b = chung.length ? tongCM(chung) : null;
  if (a === null && b === null) { if (T === 1 && tong) dat(tong, 0); else if (tong) hoi.push(`${tong} WC là trong phòng hay dùng chung?`); return; }
  if (a !== null) c.wcRieng = String(a);
  if (b !== null) c.wcChung = String(b); else if (T && a === T && (!tong || tong === a)) c.wcChung = '0'; else hoi.push('Ngoài WC trong phòng còn mấy WC chung?');
}
function docKhachCM(s, dong, c) {
  const dat = a => { a = a.map(Number).sort((x, y) => x - y); c.sucChuaMin = String(a[0]); c.sucChua = String(a[a.length - 1]); c.sucChuaTC = a.length === 3 ? String(a[1]) : c.sucChuaTC && +c.sucChuaTC >= a[0] && +c.sucChuaTC <= a[1] ? c.sucChuaTC : String(a[1]); };
  const so = re => (s.match(re) || [])[1] || '';
  c.sucChuaTC = so(/tiêu chuẩn\s*:?\s*(\d+)(?!\d|\s*(?:-|–|—|đến|tới)\s*\d)/iu) || so(/dành cho\s*(\d+)\s*(?:khách|người)/iu);
  const kh = s.match(/(\d+)\s*(?:-|–|—|đến|tới)\s*(\d+)\s*(?:khách|người)/iu); if (kh && +kh[2] < 100) dat([kh[1], kh[2]]);
  c.sucChua = so(/tối đa\s*:?\s*(\d+)\s*(?:khách|người)/iu) || c.sucChua; c.sucChuaMin = so(/tối thiểu\s*:?\s*(\d+)(?!\d)/iu) || c.sucChuaMin;
  // Dòng trả lời riêng "8 - 4 - 10" hay "6-8-10": nhỏ nhất là tối thiểu, ở giữa là tiêu chuẩn, lớn nhất là tối đa
  for (const x of dong) { const m = x.match(/^(?:\d+\s*[-.)]\s*)?sức chứa\s*:?\s*(\d+(?:\s*[-–]\s*\d+){1,2})$/iu) || x.match(/^(\d+(?:\s*[-–]\s*\d+){1,3})$/); if (!m) continue; let a = m[1].split(/[-–]/).map(y => +y); if (a.length === 4) a = a.slice(1); if (a.every(n => n > 0 && n < 100)) dat(a); }
}
function docXeCM(dong, c) {
  const l = dong.filter(x => /đậu|đỗ|trước cổng|bãi xe/iu.test(x)); if (!l.length) return;
  for (const x of [...l].reverse()) { const m = x.replace(/\d+\s*k?\s*\/\s*(?:xe|chiếc)/giu, '').match(/(?:\d+\s*[-–]\s*)?(\d+)\s*(?:xe|chiếc|ô tô|oto)(?!\p{L}|\s*máy)/iu); if (m) { c.baiXe = m[1]; c.ghiChuXe = gonCM(x.replace(/^\d+\s*[-.)]\s*/, '')).slice(0, 180); return; } }
  const x = l.find(y => /ô tô|xe máy|\d+\s*m(?!\p{L})/iu.test(y)) || l[l.length - 1]; c.ghiChuXe = gonCM((x.split(';').find(y => /đậu|đỗ/iu.test(y)) || x).split('🎤')[0].split('🚙').pop()).slice(0, 180);
}
function docTinCan(tin) {
  const goc = String(tin || '').replace(/\r/g, ''), s = goc.normalize('NFKC'), c = canMoiTrong(), dong = s.split('\n').map(x => x.trim()).filter(Boolean), hoi = [];
  const so = re => { const m = s.match(re); return m ? m[1].replace(',', '.') : ''; };
  const link = s.match(/https?:\/\/[^\s<>"]+/g) || [], tim = re => (link.find(x => re.test(x)) || '').replace(/[.,;)]+$/, '');
  c.linkLich = tim(/docs\.google\.com\/spreadsheets/); c.anh = tim(/drive\.google\.com\/drive/); c.maps = tim(/maps\.app\.goo\.gl|goo\.gl\/maps|google\.[a-z.]+\/maps/);
  const sdt = s.match(/(?:\+?84|0)(?:[\s.\-]?\d){9}(?!\d)/); c.lienHe = sdt ? sdt[0].trim() : '';
  c.ten = docTenCM(dong); c.diaChi = docDiaChiCM(dong);
  c.km = so(/khoảng cách[^\n]{0,30}?(\d+(?:[.,]\d+)?)\s*km/iu) || so(/cách[^\n]{0,40}?(\d+(?:[.,]\d+)?)\s*km/iu); if (!c.km) { const m = so(/cách\s*(?:chợ|trung tâm)[^\n]{0,30}?(\d{2,4})\s*m(?![\p{L}\d²])/iu); if (m) c.km = String(m / 1000); }
  const kms = [...new Set([...s.matchAll(/cách[^\n]{0,40}?(\d+(?:[.,]\d+)?)\s*km/giu)].map(m => +m[1].replace(',', '.')))]; if (kms.length > 1) hoi.push(`Tin ghi khoảng cách ${kms.join(' km và ')} km, số nào đúng?`);
  docPhongCM(s, dong, c, hoi); docWcCM(s, dong, c, hoi); docKhachCM(s, dong, c); docXeCM(dong, c);
  const gia = re => { for (const x of dong) { const m = x.match(re); if (!m) continue; for (const t of x.slice(m.index + m[0].length).match(/\d+(?:[.,]\d+)*\s*(?:triệu|tr|k|nghìn|ngàn)?(?:\d{1,3}(?!\d))?/giu) || []) { const v = docTien(t); if (v >= 100000) return vnd(v).slice(0, -1); } } return ''; };
  c.giaTuan = gia(/trong tuần|ngày thường|t2|thứ 2/iu); c.giaCuoiTuan = gia(/cuối tuần|t6|t7|thứ 6|thứ 7/iu);
  for (const [t, tu] of Object.entries(TIEN_ICH_CM)) {
    if (new RegExp(`(?:không|ko|chưa)\\s+(?:có\\s+|nhận\\s+|cho\\s+|được\\s+|mang\\s+|hát\\s+|sân\\s+|khu\\s+|vực\\s+)*(?:${tu})(?!\\p{L})`, 'iu').test(s)) c.tienIch[t] = 'Không';
    else if (new RegExp(`(?<!\\p{L})(?:${tu})(?!\\p{L})`, 'iu').test(s)) c.tienIch[t] = 'Có';
  }
  // Khách tự mang loa hát, giới hạn giờ: nhà không có dàn karaoke nên ghi Không
  if (c.tienIch.Karaoke === 'Có' && !/(?:dàn|phòng|máy|bộ|loa)\s+karaoke|có\s+karaoke/iu.test(s) && /karaoke\s+(?:không quá|đến|trước|tới)|mang loa/iu.test(s)) c.tienIch.Karaoke = 'Không';
  if (/không\s+(?:có\s+)?(?:các\s+)?tiện ích\s+(?:kia|khác|còn lại)|còn lại\s+(?:là\s+)?không/iu.test(s)) for (const t of ['Karaoke', 'Hồ bơi', 'Máy chiếu', 'Bida/bi lắc', 'Bồn tắm nằm']) if (!c.tienIch[t]) c.tienIch[t] = 'Không';
  // Tin gửi khách: giữ nguyên bài, bỏ số điện thoại, giá, link, địa chỉ có số nhà và các dòng trả lời riêng của anh
  c.noiDung = goc.split('\n').filter(y => { const x = y.normalize('NFKC'); return (!x.trim() || boGia(boSdt(x))) && !/thông tin chung của|tạo \d+ thư mục/iu.test(x) && !/https?:/i.test(x) && !(/địa chỉ|đ\/c|📍|🏡\s*:|hẻm/iu.test(x) && /(?:hẻm|số|:|📍|chỉ)\s*\d+[\d/]*\s+\p{L}/iu.test(x)) && !/^\s*(?:\d+\s*[-.)]\s*)?(?:\d+(?:\s*[-–]\s*\d+)*|sức chứa\s*:?\s*\d+(?:\s*[-–]\s*\d+)*|tên căn\s.*|không)\s*$/iu.test(x); }).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  c.nhieu = /căn liền kề|(?:\d+|các)\s*căn[^\n]{0,20}(?:như nhau|giống nhau)|thông tin chung/iu.test(s); c.hoi = hoi;
  return c;
}

// ====================== CÂU CẦN HỎI ======================
function cauHoiCM() {
  const t = k => !String(cm[k]).trim(), a = [...(cm.hoi || [])];
  if (t('diaChi')) a.push('Địa chỉ của căn?');
  if (t('soPhong') && !a.some(x => /tất cả mấy phòng/.test(x))) a.push('Căn có mấy phòng ngủ, mấy phòng đơn, mấy phòng đôi?'); else if (!t('soPhong') && (t('phongDon') || t('phongDoi')) && !a.some(x => /Master/.test(x))) a.push('Mấy phòng đơn (1 giường), mấy phòng đôi (2 giường)?');
  if ((t('wcRieng') || t('wcChung')) && !a.some(x => /WC/.test(x))) a.push('Mấy WC trong phòng, mấy WC chung?');
  const kh = [['sucChuaMin', 'tối thiểu'], ['sucChuaTC', 'tiêu chuẩn'], ['sucChua', 'tối đa']].filter(x => t(x[0])).map(x => x[1]); if (kh.length) a.push(`Sức chứa ${kh.join(', ')} bao nhiêu khách?`);
  if (t('baiXe') && t('ghiChuXe')) a.push('Đậu được mấy ô tô, đậu ở đâu?'); else if (t('baiXe')) a.push('Đậu được mấy ô tô?');
  if (t('km')) a.push('Cách chợ Đà Lạt bao nhiêu km?');
  const ti = Object.keys(TIEN_ICH_CM).filter(x => !cm.tienIch[x] && x !== 'Thú cưng').map(x => x === 'Khu vực BBQ' ? 'khu BBQ' : x.toLowerCase()); if (ti.length) a.push(`Căn có ${ti.join(', ')} không?`);
  if (!cm.tienIch['Thú cưng']) a.push('Có nhận thú cưng không?');
  if (t('anh')) a.push('Cho em xin ảnh và video của căn.');
  return a;
}
async function chepHoiCM() { const a = cauHoiCM(), ten = cm.ten.trim(); toast(await chep(`Dạ em hỏi thêm thông tin${ten ? (/^căn\s/iu.test(ten) ? ' ' : ' căn ') + ten : ''} để gửi khách ạ:\n${a.map((x, i) => `${i + 1}. ${x}`).join('\n')}`) ? 'Đã chép câu hỏi. Dán vào Zalo gửi chủ nhà.' : 'Máy không cho chép, thử lại.', ''); }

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
  const con = cmLich.homes.filter(x => !x.coRoi), t = chuanCM(cm.ten), dung = t && con.filter(x => chuanCM(x.ten) === t), gan = t && con.filter(x => (' ' + t + ' ').includes(' ' + chuanCM(x.ten) + ' '));
  if (dung && dung.length === 1) ganCanLich(dung[0]); else if (gan && gan.length === 1) ganCanLich(gan[0]); else if (con.length === 1) ganCanLich(con[0]);
});
// Giá theo cách anh chốt: mức cao nhất ngày thường trên lịch, bỏ lễ Tết
const giaLichCM = x => ({ tuan: x.giaTuanMax ? vnd(x.giaTuanMax * 1000).slice(0, -1) : '', cuoi: x.giaCuoiMax ? vnd(x.giaCuoiMax * 1000).slice(0, -1) : '' });
function ganCanLich(x) {
  const g = giaLichCM(x), cu = cm.giaLich;
  cm.tenTrenLich = x.ten; if (!cm.ten || chuanCM(cm.ten) === chuanCM(x.ten)) cm.ten = x.ten;
  cm.soPhong = cm.soPhong || String(x.soPhong || ''); cm.sucChuaTC = cm.sucChuaTC || String(x.sucChua || '');
  if (g.tuan || !cm.giaTuan || (cu && cm.giaTuan === cu.tuan)) cm.giaTuan = g.tuan; if (g.cuoi || !cm.giaCuoiTuan || (cu && cm.giaCuoiTuan === cu.cuoi)) cm.giaCuoiTuan = g.cuoi;
  cm.giaLich = g; cm.them = cm.them.filter(t => t !== x.ten);
}
function chonCanLich(i) { const cu = cm.tenTrenLich; if (cm.ten === cu) cm.ten = ''; ganCanLich(cmLich.homes[i]); veLai(); }
function themCungCM(i, on) { const t = cmLich.homes[i].ten; cm.them = cm.them.filter(x => x !== t); if (on) cm.them.push(t); veLai(); }
function chonGoiY(i) { const x = cmGoiY.ds[i]; cm = canMoiTrong(); cmTin = ''; cmLink = x.linkLich; Object.assign(cm, { host: x.host, lienHe: x.lienHe, linkLich: x.linkLich }); cmXong = null; cmLoi = ''; cmLich = { homes: [x], host: x.host }; ganCanLich(x); veLai(); scrollTo(0, 0); }
function boCM() { cm = null; cmLich = null; cmTin = ''; cmLink = ''; cmLoi = ''; veLai(); scrollTo(0, 0); }
function goiCanGui() {
  const { hoi, nhieu, them, giaLich, daLuu, ...goc } = cm, d = { ...goc, tienIch: { ...cm.tienIch } }, sai = [];
  for (const [k, t, l] of O_CM) {
    const v = String(cm[k]).trim(); d[k] = v; if (!v) continue;
    if (l === 'tien') { const n = docTien(v); if (n === null) sai.push(`${t} chưa rõ, gõ kiểu 1.500.000 hoặc 1tr5`); else d[k] = n; }
    if (l === 'so') { const n = Number(v.replace(',', '.')); if (!Number.isFinite(n) || n < 0 || (k !== 'km' && n % 1)) sai.push(`${t} chưa phải số`); else d[k] = n; }
  }
  if (!d.ten) sai.push('Thiếu tên căn'); if (!d.host) sai.push('Thiếu tên chủ nhà');
  if (cm.linkLich && !cm.tenTrenLich) sai.push('Chưa chọn căn nào trong lịch');
  return { d, sai };
}
// Lưu lần lượt từng căn. Đứt giữa chừng thì căn đã lưu được bỏ khỏi danh sách để không lưu trùng.
async function luuCM() {
  const { d, sai } = goiCanGui(); if (sai.length) { cmLoi = sai.join('. ') + '.'; return veLai(); }
  const ds = [d, ...cm.them.map(t => { const g = giaLichCM(cmLich.homes.find(x => x.ten === t)); return { ...d, ten: t, tenTrenLich: t, giaTuan: docTien(g.tuan) || '', giaCuoiTuan: docTien(g.cuoi) || '' }; })], xong = [];
  await chayCM('luu', async () => {
    try { for (const x of ds) { const j = await goiCM('them', { can: x }); xong.push({ ma: j.ma, ten: x.ten, soPhong: x.soPhong, lich: !!x.linkLich }); } }
    catch (e) {
      if (xong.length) { const con = ds.slice(xong.length); xong.forEach(x => { const l = cmLich && cmLich.homes.find(y => y.ten === ds[xong.indexOf(x)].tenTrenLich); if (l) l.coRoi = x.ma + ' ' + x.ten; }); Object.assign(cm, { ten: con[0].ten, tenTrenLich: con[0].tenTrenLich, giaTuan: con[0].giaTuan ? vnd(con[0].giaTuan).slice(0, -1) : '', giaCuoiTuan: con[0].giaCuoiTuan ? vnd(con[0].giaCuoiTuan).slice(0, -1) : '', them: con.slice(1).map(x => x.ten), daLuu: [...cm.daLuu, ...xong] }); throw new Error(`Đã lưu ${xong.map(x => x.ma + ' ' + x.ten).join(', ')}. Chưa lưu ${con[0].ten}: ${e.message}`); }
      throw e;
    }
    cmXong = [...cm.daLuu, ...xong]; cm = null; cmLich = null; cmTin = ''; cmLink = ''; cmGoiY = null; toast(`Đã thêm ${xong.length} căn vào bảng`, 'tot'); scrollTo(0, 0);
  });
  if (xong.length) taiKhoCan(true);
}
// Tên thư mục ảnh theo quy tắc: MC 01 - MiChi Cottage - 6P. Nhiều căn giống nhau dùng chung một thư mục.
function tenThuMucCM(ds) { const a = ds[0], z = ds[ds.length - 1], p = a.soPhong ? ` - ${a.soPhong}P` : ''; return ds.length > 1 ? `${a.ma}-${z.ma.replace(/\D/g, '')} - ${ds.map(x => x.ten).join(', ')}${p}` : `${a.ma} - ${a.ten}${p}`; }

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
  return `${cmXong ? `<p class="luuy">Đã thêm ${h(cmXong.map(x => x.ma + ' ' + x.ten).join(', '))} vào bảng.${cmXong[0].lich ? ' App đang lấy lịch mới, chờ khoảng nửa phút.' : ' Căn này chưa có lịch nên chưa hiện trong Căn cần bán.'}</p>
    <h3>Thư mục ảnh</h3><p>Đặt tên: <b>${h(tenThuMucCM(cmXong))}</b></p><p class="mo nho">Bên trong có 3 thư mục: 1 - Bộ Ảnh gốc, 2 - Ảnh từng khu vực, 3 - Poster.</p><button class="nut" style="margin:8px 0 16px" onclick="chep(tenThuMucCM(cmXong)).then(()=>toast('Đã chép tên thư mục',''))">Chép tên thư mục</button>` : ''}
    <label class="mo nho" for="cmTin">Tin giới thiệu căn, kèm câu trả lời của anh nếu có</label><textarea id="cmTin" rows="7" style="width:100%;margin-top:6px" placeholder="Dán nguyên tin nhắn vào đây" oninput="cmTin=this.value">${h(cmTin)}</textarea>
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
  const x = cmLich && cmLich.homes.find(y => y.ten === cm.tenTrenLich), khac = x ? cmLich.homes.map((y, i) => [y, i]).filter(([y]) => !y.coRoi && y !== x) : [], ch = cauHoiCM();
  const cung = khac.length ? `<details ${cm.nhieu || cm.them.length ? 'open' : ''}><summary>Có căn khác giống hệt căn này${cm.them.length ? ` (đã chọn ${cm.them.length})` : ''}</summary><p class="mo nho">Chọn để lưu cùng lúc: dùng chung thông tin, riêng tên và giá lấy theo từng căn trên lịch.</p>${khac.map(([y, i]) => { const g = giaLichCM(y); return `<label class="chonxn"><input type="checkbox" ${cm.them.includes(y.ten) ? 'checked' : ''} onchange="themCungCM(${i},this.checked)"><span>${h(y.ten)} <small class="mo">${g.tuan ? `${g.tuan} / ${g.cuoi || '?'}` : 'chưa có giá trên lịch'}</small></span></label>`; }).join('')}</details>` : '';
  const lech = x && [['trong tuần', x.giaTuanMax, x.giaTuanHay], ['cuối tuần', x.giaCuoiMax, x.giaCuoiHay]].filter(y => y[1] > y[2] * 1.3).map(y => `${y[0]} cao nhất ${tien(y[1] * 1000)}, thường gặp ${tien(y[2] * 1000)}`).join('; ');
  const giaChu = cm.giaLich && (cm.giaLich.tuan || cm.giaLich.cuoi) ? `<p class="mo nho" style="margin-top:8px">Giá lấy từ lịch: mức cao nhất ngày thường, đã bỏ lễ Tết.</p>${lech ? `<p class="luuy">Giá trên lịch chênh nhiều (${lech}). Anh xem lại giá trước khi lưu.</p>` : ''}` : '';
  return `${lich}${cung}${ch.length ? `<h3>Cần hỏi thêm (${ch.length})</h3><ul class="nho" style="padding-left:20px">${ch.map(y => `<li style="padding:2px 0">${h(y)}</li>`).join('')}</ul><button class="nut" style="margin-top:8px" onclick="chepHoiCM()">Chép câu hỏi gửi chủ nhà</button>` : ''}
    <h3>Thông tin căn</h3><p class="mo nho">Ô trống là chưa có thông tin. Anh soát lại rồi hãy lưu, chỗ thiếu bổ sung trong bảng sau cũng được.</p>${giaChu}<div class="oxn">${O_CM.map(o).join('')}</div>
    <h3>Tiện ích</h3><div class="oxn">${Object.keys(TIEN_ICH_CM).map(t => `<label><span class="mo nho">${t}</span><select onchange="cm.tienIch['${t}']=this.value">${[['', 'Chưa rõ'], ['Có', 'Có'], ['Không', 'Không']].map(([v, n]) => `<option value="${v}" ${(cm.tienIch[t] || '') === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`).join('')}</div>
    <h3>Nội dung gửi khách</h3><p class="mo nho">App giữ nguyên bài, chỉ bỏ số điện thoại, giá, link và số nhà. Anh đọc lại kẻo còn sót.</p><textarea rows="9" style="width:100%;margin-top:8px" aria-label="Nội dung gửi khách" oninput="cm.noiDung=this.value">${h(cm.noiDung)}</textarea>
    ${loi}<div class="nuts" style="margin-top:14px"><button class="chinhto" onclick="boCM()" ${cmDang ? 'disabled' : ''}>Bỏ</button><button class="chinhto c" onclick="luuCM()" ${cmDang ? 'disabled' : ''}>${cmDang === 'luu' ? 'Đang lưu…' : cm.them.length ? `Lưu ${cm.them.length + 1} căn` : 'Lưu vào bảng'}</button></div>`;
}
