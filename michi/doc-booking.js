// Phòng Sale (Linh). Dán tin đặt phòng (kênh ngoài hoặc tự soạn), Linh đọc, phân loại rồi điền sẵn vào đơn cho anh Phước xem trước khi lưu vào sổ.
// Đọc ngay trên máy, không gửi tin đi đâu, không lưu lại. Chỗ nào không chắc thì để trống và nói ra, không đoán.
const LOAI_DB = { moi: ['Đơn mới', 'hen'], thu: ['Khách chuyển thêm tiền', 'da-dang'], doi: ['Đổi lịch', 'duyet'], sua: ['Bổ sung đơn đã có', 'duyet'], huy: ['Khách hủy', 'loi'], ro: ['Chưa rõ', ''] };
const SDT_NHA = ['347432131', '384345084']; // số của MiChi, không phải của khách
const KENH_DB = [['booking.com', /booking\.com/i], ['agoda', /agoda/i], ['airbnb', /airbnb/i], ['traveloka', /traveloka/i], ['trip.com', /trip\.com/i], ['facebook', /facebook|fanpage|messenger|(?<!\p{L})fb(?!\p{L})/iu], ['tiktok', /tik\s?tok/i], ['zalo', /(?:qua|từ|nguồn|kênh|khách)\s*:?\s*zalo/iu]];
let dbTin = '', dbDS = [], dbI = -1, dbLoi = '';

const chuanDB = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const so9 = s => String(s || '').replace(/\D/g, '').slice(-9);

// ---------- Ngày ----------
const TH_ANH = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
function ngayDB(d, m, y) {
  d = +d; m = +m; if (y) { y = +y; if (y < 100) y += 2000; }
  const ok = n => { const x = new Date(n, m - 1, d); return m >= 1 && m <= 12 && x.getMonth() === m - 1 && x.getDate() === d ? x : null; };
  if (y) { const x = ok(y); return x ? iso(x) : ''; }
  // Không ghi năm: lấy năm để ngày nằm trong khoảng 2 tháng trước đến 10 tháng tới
  const hn = homNay(), tu = congNgay(hn, -60); for (const n of [hn.getFullYear() - 1, hn.getFullYear(), hn.getFullYear() + 1]) { const x = ok(n); if (x && x >= tu) return iso(x); } return '';
}
function timNgay(s) {
  const ra = [], che = s.split(''), them = (m, d, th, y, x = {}) => { const k = ngayDB(d, th, y); if (!k) return; for (let i = m.index; i < m.index + m[0].length; i++) che[i] = '\u0001'; ra.push({ k, i: m.index, het: m.index + m[0].length, coNam: !!y, ...x }); };
  const quet = (re, f) => { for (const m of che.join('').matchAll(re)) f(m); };
  // 3-5/1, 3 đến 5/1/2027: ngày đầu không ghi tháng
  quet(/(?<![\d\/.])(\d{1,2})\s*(?:-|–|—|->|→|đến|tới)\s*(\d{1,2})\s*\/\s*(\d{1,2})(?:\s*\/\s*(\d{4}|\d{2}))?(?![\d\/])/giu, m => { if (+m[1] < +m[2] && ngayDB(m[2], m[3], m[4]) && ngayDB(m[1], m[3], m[4])) { them(m, m[1], m[3], m[4], { doan: 1 }); them({ index: m.index + 1, 0: m[0].slice(1) }, m[2], m[3], m[4], { doan: 2 }); } });
  quet(/(?<!\d)(\d{4})-(\d{2})-(\d{2})(?!\d)/g, m => them(m, m[3], m[2], m[1]));
  quet(/(?<![\d\/])(\d{1,2})\s*\/\s*(\d{1,2})(?:\s*\/\s*(\d{4}|\d{2}))?(?![\d\/])/g, m => { if (!/^24\s*\/\s*7$/.test(m[0])) them(m, m[1], m[2], m[3]); });
  quet(/(?<!\d)(\d{1,2})[-.](\d{1,2})[-.](\d{4})(?!\d)/g, m => them(m, m[1], m[2], m[3]));
  quet(/(?<!\d)(\d{1,2})\s*(?:tháng|thg)\s*(\d{1,2})(?:\s*(?:,|năm|\/)?\s*(20\d{2}))?(?!\d)/giu, m => them(m, m[1], m[2], m[3]));
  quet(/(?<!\d)(\d{1,2})\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?,?\s*(20\d{2})?/gi, m => them(m, m[1], TH_ANH.indexOf(m[2].toLowerCase()) + 1, m[3]));
  quet(/(?<![a-z])(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?!\d)(?:,?\s*(20\d{2}))?/gi, m => them(m, m[2], TH_ANH.indexOf(m[1].toLowerCase()) + 1, m[3]));
  return { ds: ra.sort((a, b) => a.i - b.i), con: che.join('').replace(/\u0001+/g, x => '\u0001'.repeat(x.length)) };
}
const RE_DEN = /check\s*-?\s*in|nhận phòng|ngày (?:đến|nhận|vào|ở)|arrival|(?<!\p{L})(?:vào ở|đến ở)/iu, RE_DI = /check\s*-?\s*out|trả phòng|ngày (?:đi|trả|về)|departure/iu;
function docNgayDB(s, hoi) {
  const { ds, con } = timNgay(s), truoc = (x, n = 45) => s.slice(Math.max(0, x.i - n), x.i);
  const oDS = ds.filter(x => x.doan || RE_DEN.test(truoc(x)) || RE_DI.test(truoc(x)) || !/(?:cọc|ck|chuyển(?: khoản)?|đặt ngày|ngày đặt|booked|nhắn|sinh nhật|trước)[^\n]{0,18}$/iu.test(truoc(x, 30)));
  // Nhãn gần ngày nhất là nhãn của ngày đó
  const nhan = x => { const t = truoc(x), a = [...t.matchAll(new RegExp(RE_DEN, 'giu'))].pop(), b = [...t.matchAll(new RegExp(RE_DI, 'giu'))].pop(); return !a && !b ? '' : (a ? a.index : -1) > (b ? b.index : -1) ? 'den' : 'di'; };
  let A = oDS.find(x => nhan(x) === 'den' && x.doan !== 2), B = oDS.find(x => nhan(x) === 'di' && x !== A && !(x.doan === 1));
  const la = oDS.filter(x => x !== A && x !== B);
  if (!A && !B) [A, B] = oDS;
  else if (A && !B) B = la.find(x => x.i > A.i && x.i - A.het < 25);
  let den = A ? A.k : '', di = B ? B.k : '';
  const mDem = s.match(/(?<!\d)(\d{1,2})\s*(?:đêm|nights?)(?!\p{L})/iu) || s.match(/số đêm\s*:?\s*(\d{1,2})/iu) || s.match(/\d+\s*n(?:gày)?\s*(\d{1,2})\s*đ(?:êm)?(?!\p{L})/iu), n = mDem ? +mDem[1] : 0;
  if (den && di && di <= den && !B.coNam) { const x = tuIso(di), y = new Date(x.getFullYear() + 1, x.getMonth(), x.getDate()); if ((y - tuIso(den)) / 864e5 < 60) di = iso(y); }
  if (den && !di && n && n <= 60) di = iso(congNgay(tuIso(den), n));
  const dem = den && di ? Math.round((tuIso(di) - tuIso(den)) / 864e5) : 0;
  // "1 đêm" trong "giá 1 đêm" không phải số đêm khách ở
  if (dem > 0 && n > 1 && n !== dem) hoi.push(`Tin ghi ${n} đêm nhưng từ ${dm(tuIso(den))} đến ${dm(tuIso(di))} là ${dem} đêm.`);
  if (oDS.length > 2 && !oDS.some(nhan)) hoi.push('Tin có nhiều ngày, anh xem lại ngày nhận và ngày trả.');
  return { den, di, dem, con };
}

// ---------- Tiền ----------
const NHAN_TIEN = [['phiKenh', /hoa hồng|phí kênh|commission/iu], ['traChu', /trả (?:cho )?chủ|thu về|giá gốc/iu], ['phuThu', /phụ thu|dịch vụ|phát sinh/iu], ['con', /còn(?: lại| thiếu| nợ)?(?!\p{L})|thanh toán khi|thu khi|balance/iu], ['thu', /thanh toán (?:thêm|nốt|đủ|phần)|(?:chuyển|ck|trả|thu)(?: khoản)? (?:thêm|nốt|đủ)/iu], ['coc', /cọc|deposit|đặt trước/iu], ['gia', /giá(?: phòng)?|mỗi đêm|(?<!\d)1 đêm|per night|đơn giá/iu], ['tong', /tổng|total|thành tiền|trọn gói|price/iu], ['thu', /thanh toán|chuyển khoản|chuyển|(?<!\p{L})ck(?!\p{L})/iu]];
function docTienDB(con, dem, hoi) {
  const kq = {}, khac = [];
  for (const dong of con.split(/\n|;/)) {
    const tk = [...dong.matchAll(/(?<![\d.,\/])(?:\d+(?:[.,]\d{1,3})?\s*(?:triệu|trieu|tr|củ)(?:\s*\d{1,3}(?:\s*k)?(?!\d|\/\d|\s*(?:đêm|khách|người|phòng)))?|\d+(?:[.,]\d{3})*\s*(?:k|nghìn|ngàn)|\d{1,3}(?:[.,]\d{3})+|\d{6,8})(?:\s*(?:vnđ|vnd|đồng|đ)(?!\p{L}))?(?!\p{L}|\d)/giu)]
      .map(m => ({ i: m.index, het: m.index + m[0].length, v: docTien(m[0].replace(/củ/iu, 'tr').replace(/vnđ|vnd|đồng|đ\s*$/iu, '')) })).filter(x => x.v >= 50000); // dưới 50.000 là cách viết tắt số khách, như 12k
    tk.forEach((x, j) => {
      const tr = dong.slice(j ? tk[j - 1].het : 0, x.i), sau = dong.slice(x.het, j + 1 < tk.length ? tk[j + 1].i : undefined);
      if (/^\s*(?:\/\s*(?:1\s*)?|1\s*|mỗi\s*|một\s*)(?:người|khách|bé|xe|lần)/iu.test(sau)) return; // giá theo đầu người, không phải tiền của đơn
      let loai = '', vt = -1; for (const [k, re] of NHAN_TIEN) { const m = [...tr.matchAll(new RegExp(re, 'giu'))].pop(); if (m && m.index > vt) { vt = m.index; loai = k; } }
      if (/=\s*$/.test(tr)) loai = 'tong';
      const d = sau.match(/^\s*(?:\/|cho|x|\*)?\s*(\d+)?\s*(?:đêm|night)/iu);
      if (d && (!loai || loai === 'gia' || loai === 'tong')) loai = d[1] && +d[1] > 1 && !/^\s*[x*]/i.test(sau) ? 'tong' : 'gia';
      const cl = sau.split(/[,.]/); // nhãn đứng sau số, như "1tr cọc, còn 4tr"
      if (!loai && (cl.length > 1 || j + 1 === tk.length)) { const m = NHAN_TIEN.find(([, re]) => re.test(cl[0].slice(0, 18))); loai = m && ['coc', 'con', 'phuThu'].includes(m[0]) ? m[0] : ''; }
      if (!loai && dem === 1 && !khac.length && kq.gia === undefined && kq.tong === undefined) loai = 'gia';
      if (loai === 'gia' && !d && !/mỗi đêm|1 đêm|per night/iu.test(tr)) kq.giaMo = true;
      if (!loai) khac.push(x.v); else if (kq[loai] === undefined) kq[loai] = x.v; else if (kq[loai] !== x.v) hoi.push(`Có hai số khác nhau cho cùng một khoản: ${vnd(kq[loai])} và ${vnd(x.v)}.`);
    });
  }
  if (kq.coc === undefined && /chưa (?:chuyển )?cọc|không cọc|cọc\s*:?\s*0\s*(?:đ|k|vnđ)?(?![\d.,%\p{L}])/iu.test(con)) kq.coc = 0;
  kq.du = /(?:đã )?(?:thanh toán|chuyển khoản|chuyển|ck|trả|thu) (?:đủ|hết|full|100%)|paid in full|prepaid/iu.test(con);
  // "giá 5tr" không nói rõ mỗi đêm hay cả kỳ: chỉ tự quyết khi các số khác chứng minh được
  if (kq.giaMo && kq.gia && kq.tong === undefined && dem > 1) {
    if (kq.coc !== undefined && kq.con !== undefined && kq.coc + kq.con === kq.gia) { kq.tong = kq.gia; delete kq.gia; }
    else if (!(kq.coc !== undefined && kq.con !== undefined && kq.coc + kq.con === kq.gia * dem)) hoi.push(`${vnd(kq.gia)} là giá mỗi đêm hay giá cả ${dem} đêm? Linh đang để là giá mỗi đêm.`);
  }
  if (kq.tong === undefined && kq.gia === undefined && kq.coc !== undefined && kq.con !== undefined) kq.tong = kq.coc + kq.con;
  const T = kq.tong ?? (kq.gia && dem ? kq.gia * dem : undefined);
  if (T !== undefined && kq.con !== undefined && kq.coc !== undefined && T + (kq.phuThu || 0) - kq.coc !== kq.con && T - kq.coc !== kq.con) hoi.push(`Tổng ${vnd(T)} trừ cọc ${vnd(kq.coc)} không bằng còn lại ${vnd(kq.con)}.`);
  if (kq.tong !== undefined && kq.gia && dem) { if (kq.gia * dem === kq.tong) delete kq.tong; else { hoi.push(`Giá ${vnd(kq.gia)} × ${dem} đêm khác tổng ${vnd(kq.tong)}. Sổ sẽ dùng số tổng.`); } }
  const pc = con.match(/cọc(?: trước)?\s*(\d{1,3})\s*%/iu);
  if (pc && kq.coc === undefined && T && +pc[1] <= 100) { kq.coc = Math.round(T * pc[1] / 100); hoi.push(`Cọc ${pc[1]}% Linh tính ra ${vnd(kq.coc)}, anh xem khách đã chuyển chưa.`); }
  if (khac.length) hoi.push(`Có số tiền chưa rõ là khoản gì: ${khac.map(vnd).join(', ')}.`);
  if (/[$€]|usd|eur/i.test(con)) hoi.push('Tin có tiền ngoại tệ, anh tự đổi ra tiền Việt.');
  return kq;
}

// ---------- Khách, căn, kênh ----------
function docTenDB(s) {
  const gon = x => x.replace(/\(.*?\)/g, ' ').split(/[,;|–—]|\s-\s|\d{3}|sđt|sdt|đt\s*:|số điện/iu)[0].replace(/^[^\p{L}]+|[^\p{L}.]+$/gu, '').trim();
  for (const l of s.split(/\n|[,;](?=\s)/)) { const m = l.match(/^[^\p{L}\d]*(?:(?:họ\s*(?:và\s*)?)?tên(?:\s*(?:khách(?:\s*hàng)?|người đặt))?|khách(?:\s*hàng)?|người đặt|guest(?:\s*name)?|name|booker)\s*[:\-]\s*(\D.*)$/iu); if (m) { const t = gon(m[1]); if (t.length > 1 && t.length < 50) return t; } }
  const m = [...s.matchAll(/(?<!\p{L})(anh|chị|cô|chú|bạn|bác|khách|mr\.?|ms\.?|mrs\.?|a|c)\s+(\p{Lu}\p{Ll}*(?:\s+\p{Lu}\p{Ll}*){0,4})(?!\p{L})/giu)].filter(x => x[2][0] !== x[2][0].toLowerCase() && !/^(?:hữu )?phước$|^(?:michi|cottage|maison|đà lạt|check)/iu.test(x[2]));
  if (!m.length) return '';
  const x = m[0], ten = x[2].split(/\s+/).filter((w, i, a) => a.slice(0, i + 1).every(y => y[0] !== y[0].toLowerCase())).join(' '), xung = { a: 'Anh', c: 'Chị' }[x[1].toLowerCase()] || x[1][0].toUpperCase() + x[1].slice(1).toLowerCase();
  return /khách/i.test(xung) ? ten : `${xung} ${ten}`;
}
function docSdtDB(s) {
  for (const m of s.matchAll(/(?<!\d)(?:\+?84|0)[\s.\-]?\d(?:[\s.\-]?\d){8}(?!\d)/g)) if (!SDT_NHA.includes(so9(m[0]))) return '0' + so9(m[0]);
  const m = s.match(/(?:sđt|sdt|phone|tel|điện thoại|whatsapp)\s*:?\s*(\+\d[\d\s.\-]{7,17}\d)/iu); return m ? m[1].trim() : '';
}
function docKhachDB(s, hoi) {
  const x = s.replace(/(?:tối đa|tiêu chuẩn|sức chứa)[^\n,;]*/giu, ' '), so = re => { const m = x.match(re); return m ? +m[1] : 0; };
  const lon = so(/(?<![\d.,])(\d{1,2})\s*(?:người lớn|nl(?!\p{L})|adults?)/iu), be = so(/(?<![\d.,])(\d{1,2})\s*(?:trẻ(?: em)?|bé|em bé|te(?!\p{L})|child(?:ren)?|kids?)/iu);
  const tong = so(/(?:số (?:lượng )?khách|số người|khách|guests?)\s*:\s*(\d{1,2})(?!\d|\s*(?:người lớn|nl|\/))/iu) || so(/(?<![\d.,])(\d{1,2})\s*(?:khách|người(?! lớn)|ng(?!\p{L})|pax|guests?)(?!\p{L})/iu) || (n => n <= 40 ? n : 0)(so(/(?<![\d.,])(\d{1,2})\s*k(?!\p{L}|\d)/iu));
  if (lon && tong && tong !== lon && tong !== lon + be) hoi.push(`Số khách chưa khớp: ${tong} khách, ${lon} người lớn, ${be} trẻ em.`);
  return { khach: tong || lon + be || '', chu: be ? `${lon || (tong ? tong - be : '?')} người lớn, ${be} trẻ em` : '' };
}
function docCanDB(s, hoi) {
  const t = ` ${chuanDB(s)} `, co = bk.chon.can.map(x => [x, chuanDB(x)]), ten = new Set();
  for (const [x, c] of co) if (c && t.includes(` ${c} `)) ten.add(x);
  for (const c of kho.cans) { if (new RegExp(`(?<![\\p{L}\\d])${c.ma.replace(/\s+/, '\\s*')}(?!\\d)`, 'iu').test(s) || (chuanDB(c.ten).length > 4 && t.includes(` ${chuanDB(c.ten)} `))) { const y = co.find(a => a[1] === chuanDB(c.ten)); ten.add(y ? y[0] : c.ten); } }
  if (!ten.size) for (const [k, n] of [['cottage', 'MiChi Cottage'], ['maison', 'MiChi Maison']]) if (t.includes(` ${k} `)) ten.add(n);
  // Tên dài chứa tên ngắn thì giữ tên dài
  const ds = [...ten].filter(a => ![...ten].some(b => b !== a && ` ${chuanDB(b)} `.includes(` ${chuanDB(a)} `)));
  if (ds.length > 1) hoi.push(`Tin nhắc nhiều căn: ${ds.join(', ')}. Anh chọn lại căn.`);
  return ds.length === 1 ? ds[0] : '';
}
function docKenhDB(s) {
  const k = KENH_DB.find(([, re]) => re.test(s)), ds = bk.chon.nguon; if (k) { const t = chuanDB(k[0]).split(' ')[0]; return ds.find(x => chuanDB(x).includes(t)) || (k[0] === 'facebook' && ds.find(x => /(?:^| )(?:fb|fanpage)(?: |$)/.test(chuanDB(x)))) || ''; }
  const t = ` ${chuanDB(s)} `; return ds.find(x => chuanDB(x).includes(' ') && t.includes(` ${chuanDB(x)} `)) || '';
}

// ---------- Đọc một tin ----------
function locTinDB(s) {
  const cat = s.search(/^[^\p{L}\n]*(?:phụ thu|quy định lưu trú|hủy\s*\/\s*đổi lịch|chính sách)[^\p{L}\d\n]*$/imu);
  return (cat > 0 ? s.slice(0, cat) : s).split('\n').filter(l => !/hotline|địa chỉ|address|stk|số tài khoản|chủ tài khoản|https?:\/\/\S+$/iu.test(l)).map(l => l.replace(/hủy hoặc đổi ngày[^\n]*|(?:miễn phí|chính sách|nếu|khi|free) (?:hủy|huỷ|cancel)[^\n]*/giu, ' ')).join('\n');
}
// Tìm đơn đã có trong sổ của khách này: theo số điện thoại trước, rồi đến tên cùng căn hoặc cùng ngày
function timDonDB(f) {
  const ten = s => chuanDB(s).replace(/^(?:anh|chi|co|chu|ban|bac|mr|ms|mrs|a|c) /, ''), song = bk.ds.filter(d => !huyBK(d) && d.trangThai !== 'Đã trả phòng');
  const sdt = f.sdt ? song.filter(d => so9(d.sdt) === so9(f.sdt)) : [];
  if (sdt.length) return sdt;
  return f.ten ? song.filter(d => ten(d.ten) === ten(f.ten) && (!f.sdt || !d.sdt) && (f.can ? d.can === f.can : true)) : [];
}
function docMotDB(tin) {
  const hoi = [], s = locTinDB(tin.normalize('NFC').replace(/[*_`]{1,2}/g, '')), ng = docNgayDB(s, hoi), t = docTienDB(ng.con, ng.dem, hoi), kh = docKhachDB(ng.con, hoi);
  const f = { can: docCanDB(s, hoi), ten: docTenDB(s), sdt: docSdtDB(s), khach: kh.khach, den: ng.den, di: ng.di, gia: t.tong === undefined ? t.gia : undefined, tongPhong: t.tong, phuThu: t.phuThu, coc: t.coc, traChu: t.traChu, phiKenh: t.phiKenh, nguon: docKenhDB(s) };
  const gc = s.match(/^[^\p{L}\n]*(?:ghi chú|lưu ý|note)\s*:\s*(.+)$/imu), ma = s.match(/(?:mã (?:đặt (?:phòng|chỗ)|đơn|booking)|booking (?:id|number|no\.?)|confirmation (?:code|number))\s*:?\s*#?([A-Z0-9][A-Z0-9\-]{4,})/iu);
  f.ghiChu = [kh.chu, ma ? 'Mã đặt: ' + ma[1] : '', gc ? gc[1].trim() : ''].filter(Boolean).join('. ');
  const huy = /(?<!\p{L})(?:hủy|huỷ|cancel(?:led|ed|lation)?)(?!\p{L})/iu.test(s), doi = /(?<!\p{L})(?:đổi|dời|chuyển)\s*(?:ngày|lịch|sang)/iu.test(s), cocThem = /cọc thêm/iu.test(s);
  const trung = timDonDB(f), giao = trung.filter(d => f.den && f.di && d.den < f.di && f.den < d.di);
  const thu = t.thu !== undefined || t.du || cocThem, ung = huy || doi || thu ? (giao.length ? giao : trung) : giao;
  let loai = huy ? 'huy' : doi && ung.length ? 'doi' : thu && ung.length ? 'thu' : ung.length ? 'sua' : 'moi';
  if (loai === 'moi' && !f.den && !f.ten && !f.sdt && !f.can) loai = 'ro';
  return { tin, loai, f, t, hoi, ung, cocThem, doi };
}
// Một lần dán nhiều đơn: tách theo tiêu đề "xác nhận đặt phòng", hoặc theo đoạn khi mỗi đoạn có đủ ngày nhận và ngày trả
function tachDB(s) {
  const d = s.replace(/\r/g, '').split('\n'), dau = d.map((l, i) => /xác nhận (?:đặt phòng|booking)/iu.test(l) ? (i && d[i - 1].trim() && !/xác nhận/iu.test(d[i - 1]) ? i - 1 : i) : -1).filter(i => i >= 0);
  if (dau.length > 1) return dau.map((i, j) => d.slice(j ? i : 0, dau[j + 1]).join('\n').trim());
  const doan = s.replace(/\r/g, '').split(/\n\s*\n/).map(x => x.trim()).filter(Boolean), du = x => { const n = docNgayDB(locTinDB(x), []); return n.den && n.di; };
  return doan.length > 1 && doan.every(du) ? doan : [s.trim()];
}

// ---------- Điền vào đơn ----------
const TEN_O_DB = { can: 'Căn', ten: 'Tên', sdt: 'Số điện thoại', khach: 'Số khách', den: 'Ngày nhận', di: 'Ngày trả', gia: 'Giá mỗi đêm', tongPhong: 'Tổng tiền booking', phuThu: 'Phụ thu', coc: 'Đã cọc', thuThem: 'Đã thu thêm', traChu: 'Trả chủ nhà', phiKenh: 'Phí kênh', nguon: 'Nguồn khách', trangThai: 'Trạng thái', ghiChu: 'Ghi chú' };
const chuODB = (k, v) => v === '' || v === undefined ? 'trống' : O_TIEN.includes(k) ? vnd(v) : k === 'den' || k === 'di' ? ngayDu(v) : String(v);
function dienDB(x, d) {
  const { f, t } = x, moi = { ...donTrong(), can: '', ...(d || {}) }, hoi = [...x.hoi], co = k => f[k] !== undefined && f[k] !== '';
  if (!d) { for (const k in f) if (co(k)) moi[k] = f[k]; if (t.du && moi.coc === '') { const T = moi.tongPhong || (moi.gia && f.den && f.di ? moi.gia * Math.round((tuIso(f.di) - tuIso(f.den)) / 864e5) : 0); if (T) { moi.coc = T + (moi.phuThu || 0); hoi.push('Tin ghi đã trả đủ, Linh điền cả số tiền vào Đã cọc.'); } }
    else if (t.thu !== undefined && moi.coc === '') { moi.coc = t.thu; hoi.push(`Linh hiểu ${vnd(t.thu)} khách đã chuyển là tiền cọc.`); }
    moi.trangThai = x.loai === 'huy' ? 'Đã hủy' : moi.coc ? 'Đã cọc' : 'Giữ chỗ';
  } else if (x.loai === 'huy') moi.trangThai = 'Đã hủy';
  else {
    const tong = d.tong || 0, daThu = (+d.coc || 0) + (+d.thuThem || 0);
    if (x.loai === 'thu') {
      if (x.cocThem && t.coc) moi.coc = (+d.coc || 0) + t.coc; else if (t.du) { if (tong > daThu) moi.thuThem = (+d.thuThem || 0) + tong - daThu; } else if (t.thu) moi.thuThem = (+d.thuThem || 0) + t.thu;
      if (d.trangThai === 'Giữ chỗ') moi.trangThai = 'Đã cọc';
    } else {
      for (const k of ['can', 'khach', 'den', 'di', 'gia', 'tongPhong', 'phuThu', 'coc', 'traChu', 'phiKenh']) if (co(k)) moi[k] = f[k];
      if (co('tongPhong') && !co('gia')) moi.gia = d.gia; if (co('gia') && !co('tongPhong')) moi.tongPhong = '';
      for (const k of ['ten', 'sdt', 'nguon']) if (co(k) && !d[k]) moi[k] = f[k];
      if (moi.coc && moi.trangThai === 'Giữ chỗ') moi.trangThai = 'Đã cọc';
      if (x.doi && d.den && d.di && f.den && !f.di) moi.di = iso(congNgay(tuIso(f.den), Math.round((tuIso(d.di) - tuIso(d.den)) / 864e5)));
      if (x.loai === 'doi' && d.tongPhong && !co('tongPhong') && !co('gia')) hoi.push('Đổi ngày rồi, anh xem lại tổng tiền có đổi không.');
    }
    if (f.ghiChu && !String(d.ghiChu || '').includes(f.ghiChu)) moi.ghiChu = [d.ghiChu, f.ghiChu].filter(Boolean).join('. ');
  }
  if (!moi.can) hoi.push('Tin chưa nói căn nào, anh chọn căn.'); else if (!bk.chon.can.includes(moi.can)) hoi.push(`${moi.can} chưa có trong danh sách căn của sổ (trang Cài đặt), thêm tên căn vào đó rồi mới lưu được.`);
  if (!d) for (const [k, n] of [['ten', 'tên khách'], ['sdt', 'số điện thoại'], ['khach', 'số khách'], ['nguon', 'nguồn khách']]) if (!moi[k]) hoi.push(`Chưa thấy ${n}.`);
  if (!d && moi.gia === '' && moi.tongPhong === '') hoi.push('Chưa thấy giá.');
  if (!d && t.coc === undefined && moi.coc === '') hoi.push('Chưa thấy tiền cọc, Linh để Giữ chỗ.');
  if (x.loai === 'huy' && d && ((+d.coc || 0) + (+d.thuThem || 0))) hoi.push('Khách đã trả tiền trước, anh quyết định giữ lại hay hoàn rồi sửa ô Đã cọc.');
  if (x.loai === 'huy' && !d) hoi.push('Không thấy đơn này trong sổ. Kiểm tra lại tên, số điện thoại trước khi lưu.');
  return { moi, hoi, khac: d ? Object.keys(TEN_O_DB).filter(k => String(d[k] ?? '') !== String(moi[k] ?? '')).map(k => `${TEN_O_DB[k]}: ${chuODB(k, d[k])} → ${chuODB(k, moi[k])}`) : [] };
}
function docTinDB() {
  dbLoi = ''; if (!bk || !dbTin.trim()) { dbLoi = bk ? 'Anh dán tin vào ô trước nhé.' : 'Sổ chưa tải xong, chờ vài giây.'; return veLai(); }
  dbDS = tachDB(dbTin).map(docMotDB); dbI = -1;
  if (dbDS.every(x => x.loai === 'ro')) { dbDS = []; dbLoi = 'Linh chưa thấy thông tin đặt phòng trong tin này. Tin cần có tên khách, căn hoặc ngày ở.'; return veLai(); }
  if (dbDS.length === 1 && dbDS[0].ung.length < 2) return moDB(0);
  veLai();
}
function moDB(i, dong) {
  const x = dbDS[i], d = dong === 0 ? null : dong ? bk.ds.find(y => y.dong === dong) : x.ung.length === 1 ? x.ung[0] : null, k = dienDB(dong === 0 && x.loai !== 'huy' ? { ...x, loai: 'moi' } : x, d);
  dbI = i; x.xem = { hoi: k.hoi, khac: k.khac, loai: dong === 0 && x.loai !== 'huy' ? 'moi' : x.loai, cu: d };
  bkTrung = null; bkForm = k.moi; O_TIEN.forEach(o => { if (typeof bkForm[o] === 'number') bkForm[o] = bkForm[o].toLocaleString('vi-VN'); }); bkForm.khach = String(bkForm.khach ?? '');
  veLai(); scrollTo(0, 0);
}
// Gọi khi đóng đơn: lưu xong thì bỏ tin đó khỏi danh sách, hết tin thì xóa ô dán
function xongDB(daLuu) { if (dbI < 0) return; if (daLuu) { dbDS.splice(dbI, 1); dbTin = dbDS.map(x => x.tin).join('\n\n'); } else if (dbDS.length === 1 && dbDS[0].ung.length < 2) dbDS = []; dbI = -1; }
function boTinDB() { dbTin = ''; dbDS = []; dbI = -1; dbLoi = ''; veLai(); }

// ---------- Vẽ ----------
const nhanDB = l => `<span class="badge ${LOAI_DB[l][1]}">${LOAI_DB[l][0]}</span>`;
function veDanDB() {
  const ds = dbDS.map((x, i) => `<div class="canban"><div class="dongten"><b>${h(x.f.ten || x.ung[0]?.ten || 'Chưa thấy tên')}</b>${nhanDB(x.loai)}</div><p class="mo nho">${h([x.f.can, x.f.den && x.f.di ? `${dm(tuIso(x.f.den))} đến ${dm(tuIso(x.f.di))}` : ''].filter(Boolean).join(', ') || x.tin.slice(0, 80))}</p>
    ${x.ung.length > 1 ? `<p class="luuy">Sổ có ${x.ung.length} đơn của khách này, anh chọn đơn cần cập nhật.</p>${x.ung.map(d => `<button class="nut" style="margin:8px 8px 0 0" onclick="moDB(${i},${d.dong})">${h(d.can)}, ${dm(tuIso(d.den))} đến ${dm(tuIso(d.di))}</button>`).join('')}` : ''}
    <div class="hang" style="margin-top:8px">${x.ung.length > 1 ? `<button class="nut" onclick="moDB(${i},0)">Là đơn mới</button>` : `<button class="nut chinh" onclick="moDB(${i})">Xem và lưu</button>`}</div></div>`).join('');
  return `<div class="khung-db" style="padding-bottom:16px;margin-bottom:16px;border-bottom:1px solid var(--vien)"><label class="mo nho" for="dbTin">Dán tin đặt phòng, Linh đọc và điền vào đơn</label><textarea id="dbTin" rows="4" style="width:100%;margin-top:6px;resize:vertical" placeholder="Tin xác nhận, tin nhắn khách, email của kênh đặt phòng…" oninput="dbTin=this.value">${h(dbTin)}</textarea>
    <div class="hang" style="margin-top:8px"><button class="nut chinh" onclick="docTinDB()" ${bk ? '' : 'disabled'}>Linh đọc tin</button>${dbTin || dbDS.length ? '<button class="nut" onclick="boTinDB()">Xóa tin</button>' : ''}</div>${dbLoi ? `<p class="luuy">${h(dbLoi)}</p>` : ''}
    ${ds ? `<h3>Linh đọc được ${dbDS.length} tin</h3>${ds}` : ''}</div>`;
}
function veDocDB() {
  const x = dbI >= 0 && dbDS[dbI]; if (!x || !x.xem) return '';
  const { hoi, khac, loai, cu } = x.xem;
  return `<div class="canban" style="margin-bottom:14px"><div class="dongten"><b>Linh đọc tin</b>${nhanDB(loai)}</div>
    ${cu ? `<p class="nho">Đơn trong sổ: ${h(cu.ten)}, ${h(cu.can)}, ${dm(tuIso(cu.den))} đến ${dm(tuIso(cu.di))}.</p>${khac.length ? `<ul class="nho" style="margin:6px 0 0;padding-left:20px">${khac.map(t => `<li>${h(t)}</li>`).join('')}</ul>` : '<p class="mo nho">Tin không có gì khác với sổ.</p>'}` : ''}
    ${hoi.length ? `<div class="luuy"><b>Anh xem lại:</b><ul style="margin:4px 0 0;padding-left:20px">${hoi.map(t => `<li>${h(t)}</li>`).join('')}</ul></div>` : '<p class="mo nho">Linh đọc đủ thông tin. Anh xem lại rồi bấm Lưu vào sổ.</p>'}
    ${cu && loai !== 'huy' ? `<button class="nut" style="margin-top:10px" onclick="moDB(${dbI},0)">Không phải đơn này, thêm đơn mới</button>` : ''}
    <details><summary>Xem tin gốc</summary><div class="tinxn">${h(x.tin)}</div></details></div>`;
}
