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
    const x = { c, tt, trong, du, tong, tb: tong ? Math.round(tong / dem.length) : 0, vua: vuaPhongTP(c, khach) };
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
const giaChu = c => { const v = docTien(giaGo(c)); return v ? `${vnd(v)} / ${demTP().length} đêm` : 'em báo mình ngay ạ'; };
const ngayChu = () => { const n = demTP().length; return `${dm(tuIso(tp.den))} đến ${ngayDu(tp.di)} (${n} đêm, ${tp.khach} khách)`; };
function tinMotCan(c) {
  const tuDong = () => { const wc = (c.wcRieng || 0) + (c.wcChung || 0); return [`🏡 ${c.ten}`, [c.soPhong ? `${c.soPhong} phòng ngủ` : '', wc ? `${wc} WC` : ''].filter(Boolean).join(', '), sucChuaChu(c), (c.tags || []).join(', '), c.km != null ? `Cách chợ Đà Lạt ${c.km} km` : ''].filter(Boolean).join('\n'); };
  let than = sachChoKhach(c, c.noiDung) || tuDong();
  if (!than.toLowerCase().includes(c.ten.toLowerCase())) than = `🏡 ${c.ten}\n${than}`;
  return `${than}\n\n📅 ${ngayChu()}\n💰 Giá: ${giaChu(c)}${c.anh ? `\n📷 Ảnh và video: ${c.anh}` : ''}`;
}
function tinDanhSach(ds) {
  return `🏡 MiChi còn trống ${ngayChu()}:\n` + ds.map(({ c }) => `\n• ${c.ten}${[c.soPhong ? c.soPhong + ' phòng' : '', c.sucChua ? 'tối đa ' + c.sucChua + ' khách' : '', c.km != null ? 'cách chợ ' + c.km + ' km' : ''].filter(Boolean).map(t => ', ' + t).join('')}${(c.tags || []).length ? '\n   ✨ ' + c.tags.join(', ') : ''}\n   💰 Giá: ${giaChu(c)}${c.anh ? '\n   📷 ' + c.anh : ''}`).join('\n');
}
function giaSai(ds) { const x = ds.find(({ c }) => giaGo(c).trim() && !docTien(giaGo(c))); if (x) toast(`Giá báo khách của ${x.c.ten} chưa rõ, gõ kiểu 2.500.000 hoặc 2tr5.`, 'loi'); return !!x; }
const baoChep = async (t, loi) => toast(await chep(t) ? loi : 'Máy không cho chép, thử lại.', '');
function chepTP(ma) { const c = timCan(ma); if (!giaSai([{ c }])) baoChep(tinMotCan(c), docTien(giaGo(c)) ? 'Đã chép. Dán vào Zalo hoặc Messenger gửi khách.' : 'Đã chép, tin chưa có giá. Anh gõ giá báo khách nếu muốn kèm.'); }
const dsGui = () => { const d = timPhong().hien.filter(x => x.du), c = d.filter(x => chonTP.includes(x.c.ma)); return c.length ? c : d; };
function chepDS() { const ds = dsGui(); if (!ds.length) return toast('Chưa có căn nào trống trọn để chép.', 'loi'); if (!giaSai(ds)) baoChep(tinDanhSach(ds), `Đã chép ${ds.length} căn. Dán vào Zalo hoặc Messenger gửi khách.`); }
// Bấm lần 1 tải ảnh, bấm lần 2 mở bảng chia sẻ của điện thoại
async function anhCan(ma) {
  const c = timCan(ma), a = anhTP[ma];
  if (a === 'tai') return;
  if (a) {
    if (!navigator.canShare || !navigator.canShare({ files: a })) { toast('Máy này không gửi ảnh thẳng được, em mở thư mục ảnh.', ''); return void window.open(c.anh, '_blank', 'noopener'); }
    try { await navigator.share({ files: a, title: c.ten }); } catch (e) { } return;
  }
  anhTP[ma] = 'tai'; veLaiNen();
  try {
    const d = await (await fetch(`${caiDat.gatewayUrl}?api=1&key=${encodeURIComponent(caiDat.gatewayKey)}&anh=${encodeURIComponent(c.anh)}`)).json();
    if (!d.anh || !d.anh.length) throw new Error(d.loi || d.loiHeThong || 'thư mục chưa có ảnh');
    anhTP[ma] = d.anh.map(x => new File([Uint8Array.from(atob(x.b64), k => k.charCodeAt(0))], x.ten, { type: x.mime }));
    toast('Ảnh đã sẵn sàng, bấm lại nút để chọn Zalo.', 'tot');
  } catch (e) { delete anhTP[ma]; toast('Không tải được ảnh: ' + e.message, 'loi'); }
  veLaiNen();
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
function chonGui(ma, on) { chonTP = chonTP.filter(x => x !== ma); if (on) chonTP.push(ma); const o = $('#nutChepDS'); if (o) o.textContent = chuChepDS(); }
const chuChepDS = () => { const n = dsGui().length; return chonTP.length ? `Chép tin ${n} căn đã chọn` : `Chép tin cả ${n} căn`; };
function goGiaTP(ma, o) { giaTP[ma] = o.value; const l = $('#lg-' + ma.replace(/\W/g, '')); if (l) l.textContent = nhacGia(timPhong().ds.find(x => x.c.ma === ma)); }
function nhacGia(x) {
  if (!x) return ''; const s = giaGo(x.c).trim(), v = docTien(s);
  if (!s) return 'Để trống thì tin ghi "em báo mình ngay ạ".';
  if (!v) return 'Chưa rõ, gõ kiểu 2.500.000 hoặc 2tr5.';
  if (laNhaMiChi(x.c) || !x.tong) return `Tin sẽ ghi ${vnd(v)}.`;
  return v > x.tong ? `Tin sẽ ghi ${vnd(v)}, chênh ${vnd(v - x.tong)} so với giá thu về.` : `Tin sẽ ghi ${vnd(v)}, không cao hơn giá thu về, anh xem lại.`;
}

// ====================== VẼ ======================
function theTP(x) {
  const c = x.c, nha = laNhaMiChi(c), dt = (String(c.lienHe || '').match(/(\+?84|0)[\d\s.\-]{8,13}/) || [''])[0].replace(/\D/g, '').replace(/^84/, '0'), id = c.ma.replace(/\W/g, '');
  if (nha && giaTP[c.ma] === undefined && x.tong) giaTP[c.ma] = vnd(x.tong).slice(0, -1);
  const a = anhTP[c.ma], lk = (u, t) => /^https?:/.test(u || '') ? `<a class="nut" href="${h(u)}" target="_blank" rel="noopener">${t}</a>` : '';
  const wc = (c.wcRieng || 0) + (c.wcChung || 0);
  return `<div class="canban"><div class="dongten"><b>${h(c.ten)}</b><span class="ma">${h(c.ma)}</span><span class="badge ${x.du ? 'duyet' : ''}">${x.du ? 'Trống trọn' : `Trống ${x.trong}/${x.tt.length} đêm`}</span></div>
    <p class="mo nho">${h([c.soPhong ? c.soPhong + ' phòng' : '', wc ? wc + ' WC' : '', sucChuaChu(c), c.km != null ? c.km + ' km tới chợ' : '', c.baiXe ? c.baiXe + ' chỗ xe' : ''].filter(Boolean).join(', '))}</p>
    ${(c.tags || []).length ? `<p class="mo nho">${h(c.tags.join(', '))}</p>` : ''}${x.vua ? '' : `<p class="luuy">${c.soPhong} phòng, không vừa mức ${chuPhongTP(tp.khach)} cho ${tp.khach} khách.</p>`}
    ${x.du && x.tt.length > 1 ? '' : `<ul class="dems">${demTP().map((k, i) => { const d = tuIso(k); return `<li class="${x.tt[i]}"><small>${THU[d.getDay()]}</small><b>${dm(d)}</b><span>${TEN_DEM[x.tt[i]]}</span></li>`; }).join('')}</ul>`}
    <p class="nho">${x.du ? `${nha ? 'Giá lịch' : 'Giá thu về, chỉ xem nội bộ'}: <b>${x.tong ? tien(x.tong) : 'chưa có, hỏi chủ nhà'}</b>${x.tong && x.tt.length > 1 ? ` (${tien(x.tb)}/đêm)` : ''}` : ''}</p>
    ${x.du ? `<label class="tr" style="margin-top:8px">Giá báo khách cho cả ${x.tt.length} đêm<input type="text" inputmode="text" autocomplete="off" value="${h(giaGo(c))}" placeholder="vd: 2tr5" oninput="goGiaTP('${h(c.ma)}',this)"></label><p class="mo nho" id="lg-${id}">${nhacGia(x)}</p>
    <label class="chonxn"><input type="checkbox" ${chonTP.includes(c.ma) ? 'checked' : ''} onchange="chonGui('${h(c.ma)}',this.checked)">Chọn để gửi chung một tin</label>
    <div class="hang"><button class="nut chinh" onclick="chepTP('${h(c.ma)}')">Chép tin căn này</button>${c.anh ? `<button class="nut" onclick="anhCan('${h(c.ma)}')">${a === 'tai' ? 'Đang tải ảnh' : a ? `Gửi ${a.length} ảnh` : 'Lấy ảnh gửi'}</button>` : ''}</div>` : ''}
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
    ${du ? `<div class="hang" style="margin-top:12px"><button class="nut" id="nutChepDS" onclick="chepDS()">${chuChepDS()}</button></div>` : ''}
    ${the || '<p class="mo" style="margin-top:12px">Thử đổi ngày, bỏ bớt điều kiện, hoặc bật hiện cả căn trống một phần trong Lọc thêm.</p>'}
    ${kq.khac ? `<button class="nut" style="margin-top:12px" onclick="datTP('khac',${!tp.khac})">${tp.khac ? 'Ẩn' : 'Xem thêm'} ${kq.khac} căn ít hoặc nhiều phòng hơn</button>` : ''}
    ${kq.chuaRo.length ? `<details><summary>${kq.chuaRo.length} căn chưa rõ lịch các ngày này, nên hỏi chủ nhà</summary>${kq.chuaRo.map(c => `<p class="nho" style="padding:4px 0">${h(c.ten)} <span class="ma">${h(c.ma)}</span></p>`).join('')}</details>` : ''}`;
}
