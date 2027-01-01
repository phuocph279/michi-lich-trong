// Phòng Sale (Linh). Mục 3: quản lý booking, đọc ghi trang "Đặt phòng" của Sổ thu chi qua cổng riêng.
// Thông tin khách chỉ giữ trong lúc mở app, không lưu vào máy. Mã booking lưu trên máy, không viết ở đây.
const API_BK = 'https://script.google.com/macros/s/AKfycbxtclackdIq17INJwOjeUeA-_9ZUfB6bykRgK55AsqD_HfZqTEeH22rMdTgHeaXMHrd/exec';
const maBK = () => localStorage.getItem('bk-ma') || '';
const LOC_BK = [['toi', 'Sắp tới'], ['no', 'Còn nợ'], ['thieu', 'Cần bổ sung'], ['het', 'Tất cả'], ['cu', 'Trước 1/2027']];
// Các phòng chỉ tính khách còn ở từ 1/1/2027 (anh Phước yêu cầu 1/1/2027). Đơn cũ hơn để riêng trong bkCu, chỉ để tra cứu.
const BK_TU = '2027-01-01';
const donCuBK = d => !!(d.di || d.den) && (d.di ? d.di < BK_TU : d.den < BK_TU);
const O_TIEN = ['gia', 'tongPhong', 'phuThu', 'coc', 'thuThem', 'traChu', 'phiKenh'];
let bkCu = [], bk = null, bkLuc = null, bkDang = false, bkLoi = '', bkLoc = 'toi', bkForm = null, bkLuu = false, bkTrung = null;

async function goiBK(lenh, d = {}) {
  let r;
  try { r = await fetch(API_BK, { method: 'POST', body: JSON.stringify({ ma: maBK(), lenh, ...d }) }); }
  catch (e) { throw new Error(lenh === 'tai' ? 'Không kết nối được sổ, kiểm tra mạng rồi thử lại.' : 'Mất mạng giữa chừng, chưa chắc đã lưu. Tải lại danh sách để xem trước khi bấm lưu lần nữa.'); }
  const j = await r.json().catch(() => ({ loi: 'Sổ trả lời không đúng, thử lại sau ít phút.' }));
  if (j.loiMa) { localStorage.removeItem('bk-ma'); bk = null; throw new Error('Mã booking không đúng hoặc đã đổi.'); }
  if (j.loi) throw new Error(j.loi);
  return j;
}
async function taiBK() {
  if (bkDang || !API_BK || !maBK()) return;
  bkDang = true; bkLoi = ''; veBKNen();
  try { const j = await goiBK('tai'); bkCu = j.ds.filter(donCuBK); bk = { ...j, ds: j.ds.filter(d => !donCuBK(d)) }; bkLuc = new Date(); } catch (e) { bkLoi = e.message; }
  bkDang = false; veBKNen();
}
function veBKNen() { if (man === 'linh' && tabLinh === 'bk') veLaiNen(); }
function moBK() { tabLinh = 'bk'; if (!bk || Date.now() - bkLuc > 5 * 60e3) taiBK(); moMan('linh'); }
async function nhapMaBK() { const m = $('#oMaBK').value.trim(); if (!m) return; localStorage.setItem('bk-ma', m); $('#oMaBK').blur(); await taiBK(); veLai(); }

const huyBK = d => d.trangThai === 'Đã hủy';
const quaNgayBK = d => d.di && d.di < iso(homNay()) && ['Đã cọc', 'Giữ chỗ'].includes(d.trangThai);
const thieuBK = d => !huyBK(d) && ((d.kiemTra && !['OK', 'FOC'].includes(d.kiemTra)) || quaNgayBK(d));
function locBK(l) {
  const hn = iso(homNay()), ds = (l === 'cu' ? bkCu : bk.ds).slice(), theoDen = (a, b) => (a.den || '').localeCompare(b.den || '');
  if (l === 'toi') return ds.filter(d => !huyBK(d) && d.trangThai !== 'Đã trả phòng' && d.di >= hn).sort(theoDen);
  if (l === 'no') return ds.filter(d => d.no > 0).sort(theoDen);
  if (l === 'thieu') return ds.filter(thieuBK).sort(theoDen);
  return ds.sort((a, b) => theoDen(b, a));
}
// Đêm lịch ghi kín mà sổ chưa có đơn, chỉ xét Cottage và Maison trong 30 ngày tới
function demChuaCoDon() {
  return Object.keys(NHA_XN).map(ma => {
    const c = timCan(ma), ten = NHA_XN[ma].ten; if (!c) return null;
    const dem = demToi(30).filter(k => ttDem(c, k) === 'dat' && !bk.ds.some(d => d.can === ten && !huyBK(d) && d.den <= k && k < d.di));
    return dem.length ? { ten, dem } : null;
  }).filter(Boolean);
}
function nhanBK(d) {
  const hn = iso(homNay());
  if (huyBK(d) || d.trangThai === 'Đã trả phòng') return [d.trangThai, ''];
  if (d.di < hn) return ['Đã qua ngày trả', 'loi'];
  if (d.di === hn) return ['Trả phòng hôm nay', 'duyet'];
  if (d.den === hn) return ['Đến hôm nay', 'duyet'];
  if (d.den < hn) return ['Đang ở', 'da-dang'];
  return [d.trangThai || 'Chưa rõ', d.trangThai === 'Giữ chỗ' ? 'duyet' : 'hen'];
}
function theBK(d) {
  const [t, c] = nhanBK(d);
  return `<button class="mucdong" onclick="moDonBK(${d.dong})"><span class="g"><b>${h(d.ten || '(chưa ghi tên)')}</b><small>${h(d.can)}, ${d.den ? dm(tuIso(d.den)) : '?'} đến ${d.di ? dm(tuIso(d.di)) : '?'}${d.dem ? `, ${h(d.dem)} đêm` : ''}</small>
    ${d.no > 0 ? `<small>Còn nợ <b class="no">${vnd(d.no)}</b></small>` : ''}${thieuBK(d) ? `<small class="thieu">${h(quaNgayBK(d) ? 'Đã qua ngày trả, cần cập nhật trạng thái' : d.kiemTra)}</small>` : ''}</span><span class="badge ${c}">${h(t)}</span></button>`;
}
function veBooking() {
  if (!API_BK) return '<p class="luuy">Phần booking chưa nối với Sổ thu chi.</p>';
  if (!maBK()) return `<h3 style="margin-top:0">Nhập mã booking</h3><p class="mo">Mã này khác mã vào app. Anh lấy trong Sổ thu chi, menu App MiChi.</p>${bkLoi ? `<p class="baoloi" style="margin-top:12px">${h(bkLoi)}</p>` : ''}
    <input type="password" id="oMaBK" aria-label="Mã booking" autocomplete="off" autocapitalize="off" spellcheck="false" style="width:100%;margin-top:12px"><button class="chinhto c" style="margin-top:12px" onclick="nhapMaBK()">Mở booking</button>`;
  if (bkForm) return veFormBK();
  const dau = `<div class="hang"><button class="nut chinh" onclick="moDonBK(0)" ${bk ? '' : 'disabled'}>Thêm đơn</button><button class="nut" onclick="taiBK()" ${bkDang ? 'disabled' : ''}>${bkDang ? 'Đang tải…' : 'Tải lại'}</button>${bkLuc ? `<span class="mo nho">Lúc ${pad(bkLuc.getHours())}:${pad(bkLuc.getMinutes())}</span>` : ''}</div>${bkLoi ? `<p class="baoloi" style="margin-top:12px">${h(bkLoi)}</p>` : ''}`;
  if (!bk) return dau + (bkDang ? '<p class="mo" style="margin-top:20px">Đang mở sổ, chờ vài giây.</p>' : '');
  const dan = veDanDB(), ds = locBK(bkLoc), kin = bkLoc === 'thieu' ? demChuaCoDon() : [];
  return `${dan}${dau}<div class="loc" style="margin:14px 0 6px">${LOC_BK.map(([k, t]) => `<button class="${bkLoc === k ? 'on' : ''}" aria-pressed="${bkLoc === k}" onclick="bkLoc='${k}';veLai()">${t} (${locBK(k).length})</button>`).join('')}</div>
    ${bkLoc === 'cu' ? '<p class="mo nho">Đơn trả phòng trước 1/1/2027, chỉ để tra cứu. Các phòng không tính và không nhắc các đơn này.</p>' : ''}
    ${bkLoc === 'no' && ds.length ? `<p class="mo nho">Tổng còn nợ theo sổ: ${vnd(ds.reduce((a, d) => a + d.no, 0))}. Đơn chưa ghi cọc vẫn bị tính là nợ đủ.</p>` : ''}
    ${kin.map(x => `<p class="luuy">${h(x.ten)}: lịch đã kín đêm ${x.dem.map(k => dm(tuIso(k))).join(', ')} nhưng sổ chưa có đơn.</p>`).join('')}
    <div class="dsphong">${ds.map(theBK).join('') || '<p class="mo" style="margin-top:14px">Không có đơn nào.</p>'}</div>`;
}

// ====================== THÊM, SỬA ĐƠN ======================
const donTrong = () => ({ dong: 0, dauVan: '', can: 'MiChi Cottage', ten: '', sdt: '', khach: '', den: '', di: '', gia: '', tongPhong: '', phuThu: '', coc: '', thuThem: '', traChu: '', phiKenh: '', nguon: '', trangThai: '', ghiChu: '' });
function moDonBK(dong) {
  const d = dong ? bk.ds.concat(bkCu).find(x => x.dong === dong) : null; bkTrung = null; dbI = -1;
  bkForm = { ...donTrong(), ...(d || {}) };
  O_TIEN.forEach(k => { if (typeof bkForm[k] === 'number') bkForm[k] = bkForm[k].toLocaleString('vi-VN'); }); bkForm.khach = String(bkForm.khach);
  veLai(); scrollTo(0, 0);
}
function tinhBK(f) {
  const sai = [], so = {};
  O_TIEN.forEach(k => { const s = String(f[k]).trim(); so[k] = s ? docTien(s) : ''; if (so[k] === null) sai.push(`Ô tiền “${s}” chưa rõ, gõ kiểu 2.500.000, 2tr5 hoặc 500k.`); });
  if (f.khach.trim() && !/^\d+$/.test(f.khach.trim())) sai.push('Số khách chỉ ghi số.');
  if (!f.can) sai.push('Chưa chọn căn.');
  if (!f.ten.trim()) sai.push('Chưa có tên khách.');
  if (!f.trangThai) sai.push('Chưa chọn trạng thái.');
  let dem = 0;
  if (!f.den || !f.di) sai.push('Chưa đủ ngày nhận và ngày trả.');
  else { dem = Math.round((tuIso(f.di) - tuIso(f.den)) / 864e5); if (dem < 1) { sai.push('Ngày trả phải sau ngày nhận.'); dem = 0; } }
  const tong = (so.tongPhong !== '' && so.tongPhong !== null ? so.tongPhong : dem * (so.gia || 0)) + (so.phuThu || 0), thu = (so.coc || 0) + (so.thuThem || 0);
  return { sai, so, dem, tong, no: ['Đã hủy', 'Giữ chỗ'].includes(f.trangThai) ? 0 : tong - thu, thu };
}
function xemFormBK() {
  const t = tinhBK(bkForm), f = bkForm;
  return `<div class="tk" style="margin:14px 0 0"><div class="o"><b>${t.dem || '?'}</b>đêm</div><div class="o"><b>${vnd(t.tong)}</b>tổng đơn</div><div class="o"><b>${vnd(t.no)}</b>còn nợ</div></div>
    ${t.no < 0 ? '<p class="luuy">Tiền đã thu đang nhiều hơn tổng đơn, anh xem lại.</p>' : ''}${f.trangThai === 'Đã hủy' && t.thu ? `<p class="luuy">Sổ đang tính ${vnd(t.thu)} là tiền giữ lại. Nếu đã hoàn cho khách, sửa Đã cọc và Đã thu thêm về 0.</p>` : ''}
    ${bkTrung ? `<div class="baoloi" style="margin-top:12px">Trùng ngày với đơn ${bkTrung.map(x => `${h(x.ten)} (${dm(tuIso(x.den))} đến ${dm(tuIso(x.di))})`).join(', ')}. Anh kiểm tra lại, chắc chắn đúng mới bấm Vẫn lưu.</div>` : ''}
    ${t.sai.length ? `<p class="mo" style="margin-top:14px">${t.sai.map(h).join(' ')}</p>` : ''}
    <div class="nuts"><button class="chinhto" onclick="dongFormBK()" ${bkLuu ? 'disabled' : ''}>Quay lại</button><button class="chinhto c" onclick="luuBK(${!!bkTrung})" ${t.sai.length || bkLuu ? 'disabled' : ''}>${bkLuu ? 'Đang lưu…' : bkTrung ? 'Vẫn lưu' : 'Lưu vào sổ'}</button></div>`;
}
function veFormBK() {
  const f = bkForm, c = bk ? bk.chon : { can: [f.can], nguon: [], trangThai: [] };
  const o = (k, n, them = '') => `<label class="tr">${n}<input type="text" autocomplete="off" value="${h(f[k])}" oninput="suaBK('${k}',this.value)" ${them}></label>`;
  const ng = (k, n) => `<label class="tr">${n}<input type="date" value="${h(f[k])}" onchange="suaBK('${k}',this.value)"></label>`;
  const ch = (k, n, ds, trong) => `<label class="tr">${n}<select onchange="suaBK('${k}',this.value)">${trong ? `<option value="">${trong}</option>` : ''}${(f[k] && !ds.includes(f[k]) ? [f[k], ...ds] : ds).map(x => `<option ${f[k] === x ? 'selected' : ''}>${h(x)}</option>`).join('')}</select></label>`;
  return `${veDocDB()}<h3 style="margin-top:0">${f.dong ? 'Sửa đơn' : 'Thêm đơn'}</h3><div class="oxn">${ch('can', 'Căn', c.can, f.can ? '' : 'Chọn')}${ch('trangThai', 'Trạng thái', c.trangThai, 'Chọn')}
    ${o('ten', 'Tên khách')}${o('sdt', 'Số điện thoại', 'inputmode="tel"')}${ng('den', 'Ngày nhận')}${ng('di', 'Ngày trả')}${o('khach', 'Số khách', 'inputmode="numeric"')}${ch('nguon', 'Nguồn khách', c.nguon, 'Chưa rõ')}
    ${o('gia', 'Giá mỗi đêm')}${o('tongPhong', 'Tổng tiền booking')}${o('coc', 'Đã cọc')}${o('thuThem', 'Đã thu thêm ngoài cọc')}${o('phuThu', 'Phụ thu, dịch vụ')}${o('phiKenh', 'Phí kênh, hoa hồng')}
    <div class="ca">${o('traChu', 'Trả chủ nhà (chỉ căn đối tác)')}</div><div class="ca">${o('ghiChu', 'Ghi chú')}</div></div>
    <p class="mo nho" style="margin-top:8px">Có Tổng tiền booking thì sổ dùng số đó, không nhân giá với số đêm. Số này chưa gồm phụ thu; phụ thu ghi ở ô riêng, sổ tự cộng thêm.</p>
    <div id="xemBK">${xemFormBK()}</div>${f.dong && Object.values(NHA_XN).some(n => n.ten === f.can) ? '<button class="chinhto" style="margin-top:10px" onclick="soanTuBK()">Soạn tin xác nhận từ đơn này</button>' : ''}`;
}
function suaBK(k, v) { bkForm[k] = v; if (['can', 'den', 'di', 'trangThai'].includes(k)) bkTrung = null; veTomBK(); }
function veTomBK() { const e = $('#xemBK'); if (e) e.innerHTML = xemFormBK(); }
function dongFormBK(daLuu = false) { xongDB(daLuu); bkForm = null; bkTrung = null; veLai(); scrollTo(0, 0); }
async function luuBK(boQua) {
  const t = tinhBK(bkForm); if (t.sai.length || bkLuu) return;
  bkLuu = true; veTomBK();
  const { dong, dauVan } = bkForm, don = { ...bkForm, ...t.so, khach: bkForm.khach.trim() ? Number(bkForm.khach) : '' };
  try {
    const j = await goiBK(dong ? 'sua' : 'them', { don, dong, dauVan, boQuaTrung: boQua });
    if (j.trung) { bkTrung = j.trung; bkLuu = false; return veTomBK(); }
    if (bk) { const khac = x => x.dong !== j.don.dong; bk.ds = bk.ds.filter(khac); bkCu = bkCu.filter(khac); (donCuBK(j.don) ? bkCu : bk.ds).push(j.don); }
    bkLuu = false; dongFormBK(true); toast('Đã lưu vào sổ', 'tot');
  } catch (e) { bkLuu = false; if (maBK()) veTomBK(); else veLai(); toast(e.message, 'loi'); }
}
// Nối với màn soạn xác nhận: nhập một lần dùng cho cả hai
function luuTuXN() {
  const t = tinhDon(don); if (!t.xong) return;
  const soKhach = /^\d+$/.test(don.khach.trim());
  bkTrung = null; dbI = -1; bkForm = { ...donTrong(), can: NHA_XN[don.ma].ten, ten: don.ten.trim(), sdt: don.sdt.trim(), khach: soKhach ? don.khach.trim() : '', den: don.den, di: don.di,
    gia: t.gia !== null ? t.gia.toLocaleString('vi-VN') : '', tongPhong: t.gia === null ? t.tong.toLocaleString('vi-VN') : '', coc: t.coc.toLocaleString('vi-VN'), trangThai: t.coc ? 'Đã cọc' : 'Giữ chỗ',
    ghiChu: [soKhach ? '' : 'Khách: ' + don.khach.trim(), don.ghiChu.trim()].filter(Boolean).join('. ') };
  moBK(); scrollTo(0, 0);
}
function soanTuBK() {
  const f = bkForm, t = tinhBK(f), ma = Object.keys(NHA_XN).find(m => NHA_XN[m].ten === f.can);
  don = { ...donMoi(ma), ten: f.ten, sdt: f.sdt, khach: f.khach, den: f.den, di: f.di, gia: f.tongPhong.trim() || t.so.phuThu ? '' : f.gia, tong: f.tongPhong.trim() || t.so.phuThu ? t.tong.toLocaleString('vi-VN') : '', coc: t.thu.toLocaleString('vi-VN') };
  bkForm = null; dbI = -1; tabLinh = 'xn'; veLai(); scrollTo(0, 0);
}
