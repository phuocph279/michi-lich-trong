// Phòng Tài chính (Minh), bản chính thức tính từ 1/1/2027. Ba đơn vị: MiChi Cottage, MiChi Maison, MiChi in Đà Lạt (hoa hồng bán giúp).
// Doanh thu phòng đọc từ trang "Đặt phòng"; chi phí và hoa hồng ghi vào "Sổ chi phí", "Sổ hoa hồng" qua cổng booking (chung mã với mục Booking).
// Số tiền chỉ giữ trong lúc mở app, không lưu vào máy.
const TC_DAU = '2027-01';
const TC_DV = { cot: 'MiChi Cottage', mai: 'MiChi Maison', sale: 'MiChi in Đà Lạt' }, TC_K = ['cot', 'mai', 'sale'];
const TC_TAB = [['tq', 'Tổng quan'], ['thu', 'Doanh thu'], ['chi', 'Chi phí'], ['no', 'Công nợ phải thu']];
let tc = null, tcLuc = null, tcDang = false, tcLoi = '', tcThang = '', tcMuc = '', tcTab = 'tq', tcForm = null, tcLuu = false, tcTrung = null;

async function tcGoi(lenh, d) {
  try { return await goiBK(lenh, d); }
  catch (e) {
    if (e.message === 'Lệnh không hợp lệ') throw new Error('Sổ chưa được gắn phần tài chính mới.');
    if (lenh === 'taiTC' && /^Mất mạng/.test(e.message)) throw new Error('Không kết nối được sổ, kiểm tra mạng rồi thử lại.');
    throw e;
  }
}
async function tcTai() {
  if (tcDang || !maBK()) return;
  tcDang = true; tcLoi = ''; tcVeNen();
  try { tc = await tcGoi('taiTC'); tcLuc = new Date(); } catch (e) { tcLoi = e.message; if (!maBK()) tc = null; }
  tcDang = false; tcVeNen();
}
function tcVeNen() { if (man === 'minh') veLaiNen(); }
function moMinh() {
  const nay = iso(homNay()).slice(0, 7);
  tcThang = tcThang || (nay < TC_DAU ? TC_DAU : nay); tcMuc = ''; tcForm = null;
  if (!tc || Date.now() - tcLuc > 5 * 60e3) tcTai();
  moMan('minh');
}
async function tcNhapMa() { const m = $('#oMaTC').value.trim(); if (!m) return; localStorage.setItem('bk-ma', m); $('#oMaTC').blur(); await tcTai(); veLai(); }

// ====================== TÍNH ======================
const tcSo = s => { const [y, m] = s.split('-').map(Number); return y * 12 + m - 1; };
const tcLech = (s, n) => { const t = tcSo(s) + n; return `${Math.floor(t / 12)}-${pad(t % 12 + 1)}`; };
const tcNhan = s => { const [y, m] = s.split('-').map(Number); return `Tháng ${m}/${y}`; };
const tcCong = (a, f) => a.reduce((x, y) => x + f(y), 0);
const tcSoNgay = s => { const [y, m] = s.split('-').map(Number); return new Date(y, m, 0).getDate(); };
const tcNgay = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5; };
const tcSoThang = c => Math.max(1, Number(c.thang) || 1);
const tcTuThang = c => c.tu || c.ngay.slice(0, 7);
const tcDu = c => c.ngay && typeof c.tien === 'number';
const tcPhanBo = (c, t) => { if (!tcDu(c)) return 0; const n = tcSoThang(c), i = tcSo(t) - tcSo(tcTuThang(c)); return i >= 0 && i < n ? c.tien / n : 0; };
const tcHuy = d => d.trangThai === 'Đã hủy', tcGiu = d => d.trangThai === 'Giữ chỗ', tcChac = d => !tcHuy(d) && !tcGiu(d);
const tcDon = p => tc.don.filter(d => d.can === TC_DV[p]);
const tcThieuGia = d => tcChac(d) && !d.tong && d.kiemTra !== 'FOC';
function tcTinh(p, t) {
  const chiMuc = {}, them = (k, v) => { if (v) chiMuc[k] = (chiMuc[k] || 0) + v; };
  tc.chi.filter(c => c.donVi === TC_DV[p]).forEach(c => them(c.muc || 'Chưa phân loại', tcPhanBo(c, t)));
  const r = { phong: 0, khac: 0, daCo: 0, dem: 0, adr: 0, don: [], thieu: 0, giu: 0, ngay: tcSoNgay(t) };
  if (p === 'sale') {
    const l = tc.hh.filter(x => tcDu(x) && x.ngay.slice(0, 7) === t);
    r.phong = tcCong(l, x => x.tien); r.daCo = r.phong; r.don = l;
  } else {
    const a = tcNgay(t + '-01'), b = a + r.ngay, tat = tcDon(p), trong = tat.filter(d => d.den.slice(0, 7) === t), nay = iso(homNay());
    r.don = trong; const chac = trong.filter(tcChac);
    r.phong = tcCong(chac, d => d.tong); r.khac = tcCong(trong.filter(tcHuy), d => d.coc + d.thuThem);
    r.daCo = tcCong(chac.filter(d => d.den <= nay), d => d.tong) + r.khac;
    r.thieu = trong.filter(tcThieuGia).length; r.giu = trong.filter(tcGiu).length;
    trong.filter(d => !tcGiu(d)).forEach(d => them('Phí kênh bán phòng', d.phiKenh));
    r.dem = tcCong(tat.filter(d => tcChac(d) && d.di), d => Math.max(0, Math.min(tcNgay(d.di), b) - Math.max(tcNgay(d.den), a)));
    const coGia = chac.filter(d => d.tong > 0 && d.di), demGia = tcCong(coGia, d => tcNgay(d.di) - tcNgay(d.den));
    r.adr = demGia > 0 ? tcCong(coGia, d => d.tong) / demGia : 0;
  }
  r.thu = r.phong + r.khac; r.muc = Object.entries(chiMuc).sort((x, y) => y[1] - x[1]); r.chi = tcCong(r.muc, x => x[1]); r.lai = r.thu - r.chi;
  return r;
}
function tcGop(t) {
  const l = TC_K.map(p => tcTinh(p, t)), m = {}, c = k => tcCong(l, x => x[k]);
  l.forEach(x => x.muc.forEach(([k, v]) => m[k] = (m[k] || 0) + v));
  return { l, thu: c('thu'), chi: c('chi'), lai: c('lai'), daCo: c('daCo'), thieu: c('thieu'), giu: c('giu'), muc: Object.entries(m).sort((x, y) => y[1] - x[1]) };
}
const tcNo = p => tcDon(p).filter(d => tcChac(d) && d.no > 0).sort((a, b) => a.den.localeCompare(b.den));
// Tổng chi phí và lợi nhuận làm tròn tới đồng khi hiện ra
const tcTien = n => vnd(Math.round(n) || 0), tcTr = n => (Math.round(n / 1e4) / 100 || 0).toLocaleString('vi-VN'), tcPt = (a, b) => b > 0 ? Math.round(a / b * 100) + '%' : '-';

// ====================== BIỂU ĐỒ ======================
const tcRong = () => { const w = $('#noiDung').clientWidth; return innerWidth > 760 ? Math.min(760, w) - 72 : w - 36; };
const tcDuKien = t => t >= iso(homNay()).slice(0, 7);
function tcChonThang(t) { tcThang = t < TC_DAU ? TC_DAU : t; const y = scrollY; veLai(); scrollTo(0, y); }
const tcNut = () => `<div class="chonthang"><button class="nut" aria-label="Tháng trước" onclick="tcChonThang(tcLech(tcThang,-1))" ${tcThang <= TC_DAU ? 'disabled' : ''}>‹</button><h3>${tcNhan(tcThang)}</h3><button class="nut" aria-label="Tháng sau" onclick="tcChonThang(tcLech(tcThang,1))">›</button></div>`;
const tcMau = c => `<i class="tc-o" style="background:var(--tc-${c})"></i>`;
// Cột theo tháng, mỗi lần nửa năm. day = [[tên, màu, hàm tính theo tháng]]
function tcCot(day) {
  const [nam, th] = tcThang.split('-').map(Number), dau = th <= 6 ? 1 : 7, TH = [0, 1, 2, 3, 4, 5].map(i => `${nam}-${pad(dau + i)}`), gt = TH.map(t => day.map(d => d[2](t))), tat = gt.flat();
  const chu = day.length > 1 ? `<div class="tc-chu">${day.map(d => `<span>${tcMau(d[1])}${d[0]}</span>`).join('')}</div>` : '';
  if (!tat.some(Boolean)) return `${chu}<p class="mo" style="margin-top:10px">Chưa có số liệu trong 6 tháng này.</p>`;
  const W = tcRong(), H = 210, L = 40, hi = Math.max(...tat, 0), lo = Math.min(...tat, 0);
  let buoc = 1e4; for (let i = 0; (hi - lo) / buoc > 5; i++) buoc *= [2, 2.5, 2][i % 3];
  const a = Math.floor(lo / buoc) * buoc, b = Math.ceil(hi / buoc) * buoc, y = v => 8 + (b - v) / (b - a) * (H - 34), o = (W - L) / 6, w = Math.min(24, o * .74 / day.length - 2); let s = '';
  for (let v = a; v <= b + 1; v += buoc) s += `<line x1="${L}" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="var(--${Math.abs(v) < 1 ? 'mo' : 'vien'})"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${tcTr(v)}</text>`;
  TH.forEach((t, i) => {
    const x0 = L + o * i + (o - day.length * (w + 2) + 2) / 2, chon = t === tcThang, noi = `${tcNhan(t)}\n` + day.map((d, j) => `${d[0]}: ${tcTien(gt[i][j])}`).join('\n');
    day.forEach((d, j) => { const v = gt[i][j], c = Math.abs(y(v) - y(0)), r = Math.min(4, c, w / 2), k = v < 0 ? 1 : -1; if (c > 0) s += `<path d="M${x0 + j * (w + 2)} ${y(0)}v${k * (c - r)}q0 ${k * r} ${r} ${k * r}h${w - 2 * r}q${r} 0 ${r} ${-k * r}v${-k * (c - r)}z" fill="var(--tc-${d[1]})" opacity="${chon ? 1 : .55}"/>`; });
    s += `<text x="${L + o * i + o / 2}" y="${H - 6}" text-anchor="middle"${chon ? ' class="chon"' : ''}>T${dau + i}</text><rect class="bam" x="${L + o * i}" y="0" width="${o}" height="${H}" rx="8" tabindex="0" role="button" aria-label="${noi}" onclick="tcChonThang('${t}')" onkeydown="if(event.key==='Enter')tcChonThang('${t}')"><title>${noi}</title></rect>`;
  });
  return `${chu}<svg class="tc-bd" viewBox="0 0 ${W} ${H}">${s}</svg><details><summary>Xem bằng bảng số</summary><table class="tc-bang"><thead><tr><th>Triệu đồng</th>${day.map(d => `<th>${d[0].replace('MiChi ', '')}</th>`).join('')}</tr></thead><tbody>${TH.map((t, i) => `<tr><th>Tháng ${dau + i}</th>${gt[i].map(v => `<td class="${v < 0 ? 'tc-am' : ''}">${tcTr(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></details>`;
}
function tcVong(l, giua, duoi) {
  const C = 2 * Math.PI * 52, t = tcCong(l, x => x[0]) || 1; let q = 0;
  return `<svg class="tc-bd" viewBox="0 0 130 130" role="img" aria-label="${giua} ${duoi}">${l.map(([v, c]) => { const d = v / t * C, s = v > 0 ? `<circle cx="65" cy="65" r="52" fill="none" stroke="var(--${c})" stroke-width="16" stroke-dasharray="${Math.max(1, d - 2)} ${C}" stroke-dashoffset="${-q}" transform="rotate(-90 65 65)"/>` : ''; q += d; return s; }).join('')}<text class="giua" x="65" y="69" text-anchor="middle">${giua}</text><text x="65" y="86" text-anchor="middle">${duoi}</text></svg>`;
}
const tcThanh = l => l.length ? l.map(([t, v]) => `<div class="tc-thanh"><div><span>${h(t)}</span><b>${tcTien(v)}</b></div><i style="width:${v / l[0][1] * 100}%"></i></div>`).join('') : '<p class="mo">Chưa ghi chi phí nào cho tháng này.</p>';

// ====================== BÁO CÁO ======================
function tcKet(r, truoc, cua = '') {
  const lech = r.lai - (truoc ? truoc.lai : 0), dk = tcDuKien(tcThang);
  return `<div class="tc-ket"><p class="mo">${r.lai < 0 ? 'Lỗ' : 'Lợi nhuận'}${dk ? ' dự kiến' : ''}${cua}</p><b class="${r.lai < 0 ? 'tc-am' : ''}">${tcTien(Math.abs(r.lai))}</b>
    <p class="mo nho">Doanh thu ${tcTien(r.thu)}, chi phí ${tcTien(r.chi)}.${dk ? ` Doanh thu đã thực hiện đến hôm nay: ${tcTien(r.daCo)}.` : ''}${truoc && (truoc.thu || truoc.chi) ? ` ${lech < 0 ? 'Giảm' : 'Tăng'} ${tcTien(Math.abs(lech))} so với tháng trước.` : ''}</p></div>
    ${r.thieu ? `<p class="luuy">${r.thieu} đơn trong tháng chưa ghi giá phòng, nên doanh thu còn thiếu. Bổ sung ở mục Booking của Linh.</p>` : ''}${r.giu ? `<p class="mo nho" style="margin-top:8px">${r.giu} đơn mới giữ chỗ, chưa tính vào doanh thu.</p>` : ''}`;
}
const tcTruoc = f => tcThang > TC_DAU ? f(tcLech(tcThang, -1)) : null;
function tcBang(g) {
  const dong = (t, f, c = '') => `<tr class="${c}"><th>${t}</th>${[...g.l, g].map(x => { const v = f(x); return `<td class="${typeof v === 'number' && v < 0 ? 'tc-am' : ''}">${typeof v === 'number' ? tcTr(v) : v}</td>`; }).join('')}</tr>`;
  return `<p class="mo nho">Đơn vị tính: triệu đồng</p><table class="tc-bang"><thead><tr><th></th><th>Cottage</th><th>Maison</th><th>MiChi in Đà Lạt</th><th>Tổng cộng</th></tr></thead><tbody>${dong('Doanh thu', x => x.thu)}${dong('Chi phí', x => x.chi)}${dong('Lợi nhuận', x => x.lai, 'dam')}${dong('Biên lợi nhuận', x => tcPt(x.lai, x.thu))}${dong('Tỷ trọng doanh thu', x => tcPt(x.thu, g.thu))}</tbody></table>`;
}
function tcChinh() {
  const g = tcGop(tcThang), no = ['cot', 'mai'].map(p => [p, tcNo(p)]);
  return `${tcNut()}${tcKet(g, tcTruoc(tcGop), ' toàn hệ thống')}
    <div class="tc-muc">${TC_K.map((p, i) => { const x = g.l[i]; return `<button onclick="tcMo('${p}')" style="border-left-color:var(--tc-${p})"><b>${TC_DV[p]}</b><strong class="${x.lai < 0 ? 'tc-am' : ''}">${tcTien(x.lai)}</strong><small>${p === 'sale' ? 'Hoa hồng' : 'Doanh thu'} ${tcTr(x.thu)} tr, chi phí ${tcTr(x.chi)} tr</small><small>Mở ›</small></button>`; }).join('')}</div>
    <h3>Lợi nhuận theo tháng</h3><p class="mo nho">Đơn vị tính: triệu đồng. Bấm vào cột để xem tháng đó.</p>${tcCot(TC_K.map(p => [TC_DV[p], p, t => tcTinh(p, t).lai]))}
    <h3>Cơ cấu doanh thu</h3>${g.thu > 0 ? `<div class="tc-vong">${tcVong(g.l.map((x, i) => [x.thu, 'tc-' + TC_K[i]]), tcTr(g.thu), 'triệu')}<div>${TC_K.map((p, i) => `<p>${tcMau(p)}<span>${TC_DV[p]}</span><b>${tcPt(g.l[i].thu, g.thu)}</b></p>`).join('')}</div></div>` : '<p class="mo">Tháng này chưa có doanh thu.</p>'}
    <h3>Công suất phòng</h3><div class="tc-hai">${['cot', 'mai'].map((p, i) => { const x = g.l[i]; return `<div>${tcVong([[x.dem, 'tc-' + p], [Math.max(0, x.ngay - x.dem), 'vien']], tcPt(x.dem, x.ngay), `${x.dem}/${x.ngay} đêm`)}<p class="nho">${TC_DV[p]}</p></div>`; }).join('')}</div>
    <h3>Cơ cấu chi phí</h3>${tcThanh(g.muc)}
    <h3>Báo cáo kết quả kinh doanh</h3>${tcBang(g)}
    <h3>Công nợ phải thu</h3>${no.map(([p, l]) => `<button class="mucdong" onclick="tcMo('${p}','no')"><span class="g"><b>${TC_DV[p]}</b><small>${l.length} đơn</small></span><b class="sotien">${tcTien(tcCong(l, d => d.no))}</b></button>`).join('')}
    <details><summary>Nguyên tắc ghi nhận</summary><ul class="buoc nho"><li><b>Doanh thu phòng</b> ghi nhận vào tháng khách nhận phòng, gồm phụ thu. Đơn mới giữ chỗ thì chưa tính.</li><li><b>Tiền đặt cọc</b> là khoản khách trả trước, chưa phải doanh thu cho tới khi khách nhận phòng. Đơn hủy mà giữ cọc thì tính là thu nhập khác.</li><li><b>Dự kiến</b> là đã tính cả đơn đã cọc nhưng khách chưa đến.</li><li><b>Chi phí trả trước</b>, như tiền nhà 6 tháng, được phân bổ đều cho từng tháng.</li><li><b>MiChi in Đà Lạt</b> chỉ ghi nhận phần hoa hồng được hưởng, không ghi tiền phòng của chủ nhà. Đơn bán giúp bên Booking không tự cộng vào đây.</li><li><b>Lợi nhuận</b> = doanh thu trừ chi phí đã ghi trong sổ.</li><li><b>Biên lợi nhuận</b> = lợi nhuận chia doanh thu.</li></ul></details>`;
}
function tcMo(p, t = 'tq') { tcMuc = p; tcTab = t; tcForm = null; veLai(); scrollTo(0, 0); document.querySelector('.tab [aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); }
const tcO = (t, v, p = '') => `<div><span>${t}</span><b>${v}</b>${p ? `<small>${p}</small>` : ''}</div>`;
const tcDongSo = (t, v, c = '') => `<p class="${c}"><span>${h(t)}</span><b class="${v < 0 ? 'tc-am' : ''}">${tcTien(v)}</b></p>`;
function tcTongQuan(p) {
  const x = tcTinh(p, tcThang), sale = p === 'sale';
  return `${tcNut()}${tcKet(x, tcTruoc(t => tcTinh(p, t)))}
    ${sale ? '' : `<div class="tc-o4">${tcO('Biên lợi nhuận', tcPt(x.lai, x.thu))}${tcO('Công suất phòng (OCC)', tcPt(x.dem, x.ngay), `${x.dem}/${x.ngay} đêm`)}${tcO('Giá bán bình quân (ADR)', x.adr ? tcTr(x.adr) + ' tr' : '-', 'mỗi đêm có khách')}${tcO('RevPAR', x.phong ? tcTr(x.phong / x.ngay) + ' tr' : '-', 'doanh thu trên mỗi đêm có thể bán')}</div>`}
    <h3>${sale ? 'Hoa hồng' : 'Doanh thu'} và chi phí</h3><p class="mo nho">Đơn vị tính: triệu đồng. Bấm vào cột để xem tháng đó.</p>${tcCot([[sale ? 'Hoa hồng' : 'Doanh thu', p, t => tcTinh(p, t).thu], [sale ? 'Chi phí duy trì kênh' : 'Chi phí', 'chi', t => tcTinh(p, t).chi]])}
    <h3>Kết quả kinh doanh ${tcNhan(tcThang).toLowerCase()}</h3><div class="tc-bc">${tcDongSo(sale ? 'Doanh thu hoa hồng' : 'Doanh thu phòng', x.phong)}${x.khac ? tcDongSo('Thu nhập khác (cọc không hoàn)', x.khac) : ''}${tcDongSo('Tổng chi phí', x.chi)}${tcDongSo('Lợi nhuận', x.lai, 'dam')}</div>
    ${sale ? '' : `<h3>Cơ cấu chi phí</h3>${tcThanh(x.muc)}`}`;
}
function tcTheChi(c) {
  const n = tcSoThang(c), tu = c.ngay ? tcTuThang(c) : '';
  return `<button class="mucdong" onclick="tcMoForm('chi',${c.dong})"><span class="g"><b>${h(c.dienGiai || c.muc || '(chưa có diễn giải)')}</b><small>${c.ngay ? dm(tuIso(c.ngay)) : 'Chưa có ngày'}${c.dienGiai ? ', ' + h(c.muc) : ''}</small>${n > 1 && tu && tcDu(c) ? `<small>Phân bổ ${n} tháng từ ${tcNhan(tu).toLowerCase()}, mỗi tháng ${tcTien(c.tien / n)}</small>` : ''}</span><b class="sotien">${typeof c.tien === 'number' ? vnd(c.tien) : '?'}</b></button>`;
}
function tcChiPhi(p) {
  const l = tc.chi.filter(c => c.donVi === TC_DV[p]).sort((a, b) => b.ngay.localeCompare(a.ngay) || b.dong - a.dong), trong = l.filter(c => c.ngay.slice(0, 7) === tcThang);
  const cu = l.filter(c => c.ngay && c.ngay.slice(0, 7) !== tcThang && tcPhanBo(c, tcThang)), hong = l.filter(c => !tcDu(c)), phi = tcTinh(p, tcThang), kenh = phi.muc.find(m => m[0] === 'Phí kênh bán phòng');
  return `<button class="chinhto c" style="margin-top:14px" onclick="tcMoForm('chi',0)">Thêm chi phí</button>${tcNut()}
    <div class="tc-ket"><p class="mo">Chi phí tính vào tháng này</p><b>${tcTien(phi.chi)}</b><p class="mo nho">Tiền thực chi trong tháng: ${tcTien(tcCong(trong.filter(tcDu), c => c.tien))}.</p></div>
    ${kenh ? `<p class="mo nho" style="margin-top:8px">Gồm phí kênh bán phòng ${tcTien(kenh[1])}, lấy từ đơn đặt phòng.</p>` : ''}
    <div class="dsphong" style="margin-top:10px">${trong.map(tcTheChi).join('') || '<p class="mo">Chưa ghi khoản chi phí nào trong tháng.</p>'}</div>
    ${cu.length ? `<h3>Chi phí trả trước đang phân bổ</h3>${cu.map(tcTheChi).join('')}` : ''}${hong.length ? `<h3>Dòng thiếu ngày hoặc số tiền</h3>${hong.map(tcTheChi).join('')}` : ''}`;
}
function tcDoanhThu(p) {
  const x = tcTinh(p, tcThang), l = x.don.slice().sort((a, b) => a.den.localeCompare(b.den));
  return `${tcNut()}<div class="tc-ket"><p class="mo">Doanh thu${tcDuKien(tcThang) ? ' dự kiến' : ''}</p><b>${tcTien(x.thu)}</b><p class="mo nho">${l.filter(tcChac).length} đơn, ${x.dem} đêm có khách.${tcDuKien(tcThang) ? ` Đã thực hiện đến hôm nay: ${tcTien(x.daCo)}.` : ''}</p></div>
    <div class="dsphong" style="margin-top:10px">${l.map(d => { const v = tcHuy(d) ? d.coc + d.thuThem : d.tong; return `<div class="mucdong"><span class="g"><b>${h(d.ten || '(chưa ghi tên)')}</b><small>${dm(tuIso(d.den))}${d.di ? ` đến ${dm(tuIso(d.di))}, ${tcNgay(d.di) - tcNgay(d.den)} đêm` : ''}, ${h(d.trangThai || 'chưa rõ trạng thái')}</small>${tcThieuGia(d) ? '<small class="thieu">Chưa ghi giá phòng</small>' : tcGiu(d) ? '<small>Chưa tính vào doanh thu</small>' : ''}</span><b class="sotien">${tcTien(v)}</b></div>`; }).join('') || '<p class="mo">Chưa có đơn nào nhận phòng trong tháng.</p>'}</div>
    <button class="chinhto" style="margin-top:16px" onclick="moBK()">Mở Booking của Linh để thêm, sửa đơn</button>`;
}
function tcCongNo(p) {
  const l = tcNo(p), nay = iso(homNay()), nhom = [['Quá hạn', l.filter(d => d.den < nay)], ['Đến hạn trong 7 ngày', l.filter(d => d.den >= nay && d.den <= iso(congNgay(homNay(), 7)))], ['Chưa đến hạn', l.filter(d => d.den > iso(congNgay(homNay(), 7)))]];
  return `<div class="tc-ket"><p class="mo">Công nợ phải thu</p><b>${tcTien(tcCong(l, d => d.no))}</b><p class="mo nho">${l.length} đơn. Khách đã đặt cọc ${tcTien(tcCong(l, d => d.coc))}. Hạn thu là ngày khách nhận phòng.</p></div>
    ${nhom.filter(n => n[1].length).map(([t, ds]) => `<h3>${t}: ${tcTien(tcCong(ds, d => d.no))}</h3>${ds.map(d => `<div class="mucdong"><span class="g"><b>${h(d.ten || '(chưa ghi tên)')}</b><small>Nhận phòng ${dm(tuIso(d.den))}</small><small>Đã thu ${tcTien(d.coc + d.thuThem)} trên ${tcTien(d.tong)}</small></span><b class="sotien">${tcTien(d.no)}</b></div>`).join('')}`).join('') || '<p class="mo" style="margin-top:14px">Không còn khoản nào phải thu.</p>'}`;
}
function tcHoaHong() {
  const l = tc.hh.filter(x => x.ngay.slice(0, 7) === tcThang).sort((a, b) => b.ngay.localeCompare(a.ngay) || b.dong - a.dong), hong = tc.hh.filter(x => !tcDu(x)), can = {}; l.filter(tcDu).forEach(x => can[x.can] = (can[x.can] || 0) + x.tien);
  const chi = tc.chi.filter(c => c.donVi === TC_DV.sale && (c.ngay.slice(0, 7) === tcThang || tcPhanBo(c, tcThang) || !tcDu(c))), the = x => `<button class="mucdong" onclick="tcMoForm('hh',${x.dong})"><span class="g"><b>${h(x.can || '(chưa ghi căn)')}</b><small>${x.ngay ? dm(tuIso(x.ngay)) : 'Chưa có ngày'}${x.ghiChu ? ', ' + h(x.ghiChu) : ''}</small></span><b class="sotien">${typeof x.tien === 'number' ? vnd(x.tien) : '?'}</b></button>`;
  return `<div class="nuts" style="margin-top:14px"><button class="chinhto c" onclick="tcMoForm('hh',0)">Thêm hoa hồng</button><button class="chinhto" onclick="tcMoForm('chi',0)">Thêm chi phí</button></div>${tcTongQuan('sale')}
    ${Object.keys(can).length > 1 ? `<h3>Hoa hồng theo căn</h3>${tcThanh(Object.entries(can).filter(c => c[1] > 0).sort((a, b) => b[1] - a[1]))}` : ''}
    <h3>Doanh thu hoa hồng</h3>${l.map(the).join('') || '<p class="mo">Chưa ghi khoản hoa hồng nào trong tháng.</p>'}
    <h3>Chi phí duy trì kênh</h3>${chi.map(tcTheChi).join('') || '<p class="mo">Chưa ghi chi phí nào trong tháng.</p>'}${hong.length ? `<h3>Dòng thiếu ngày hoặc số tiền</h3>${hong.map(the).join('')}` : ''}`;
}

// ====================== THÊM, SỬA ======================
function tcMoForm(so, dong) {
  const d = dong ? tc[so].find(x => x.dong === dong) : null, nay = iso(homNay()); tcTrung = null;
  tcForm = { so, dong: 0, dauVan: '', ngay: tcThang === nay.slice(0, 7) ? nay : tcThang + '-01', donVi: TC_DV[tcMuc], muc: '', dienGiai: '', can: '', tien: '', thang: '', tu: '', cach: '', ghiChu: '', ...(d || {}) };
  if (typeof tcForm.tien === 'number') tcForm.tien = tcForm.tien.toLocaleString('vi-VN');
  tcForm.thang = String(tcForm.thang);
  veLai(); scrollTo(0, 0);
}
function tcXet(f) {
  const sai = [], s = String(f.tien).trim(), so = s === '0' ? 0 : docTien(s), th = f.thang.trim(), n = /^\d+$/.test(th) ? +th : 1;
  if (!s) sai.push('Chưa có số tiền.'); else if (so === null) sai.push('Số tiền chưa rõ, gõ kiểu 850.000, 500k hoặc 2tr5.'); else if (!so && !f.dong) sai.push('Số tiền phải lớn hơn 0.');
  if (!f.ngay) sai.push('Chưa có ngày.');
  if (f.so === 'hh') { if (!f.can.trim()) sai.push('Chưa có tên căn.'); }
  else { if (!f.muc) sai.push('Chưa chọn khoản mục chi phí.'); if (th && (!/^\d+$/.test(th) || n < 1 || n > 60)) sai.push('Số tháng phân bổ từ 1 đến 60.'); }
  return { sai, so, n, tu: f.tu || (f.ngay || '').slice(0, 7) };
}
function tcXem() {
  const f = tcForm, t = tcXet(f), pb = f.so === 'chi' && t.n > 1 && t.n <= 60;
  return `${pb ? `<label class="tr" style="margin-top:12px">Phân bổ từ tháng<select onchange="tcSua('tu',this.value)">${(f.ngay ? [-2, -1, 0, 1, 2, 3].map(i => tcLech(f.ngay.slice(0, 7), i)) : []).concat(t.tu).filter((x, i, a) => x && a.indexOf(x) === i).sort().map(x => `<option value="${x}" ${x === t.tu ? 'selected' : ''}>${tcNhan(x)}</option>`).join('')}</select></label>` : ''}
    ${t.so !== null ? `<div class="tc-ket"><b>${vnd(t.so)}</b>${pb && t.tu ? `<p class="mo">Mỗi tháng ${tcTien(t.so / t.n)}, từ ${tcNhan(t.tu).toLowerCase()} đến ${tcNhan(tcLech(t.tu, t.n - 1)).toLowerCase()}</p>` : ''}</div>` : ''}
    ${tcTrung ? `<div class="baoloi" style="margin-top:12px">Sổ đã có khoản giống vậy: ${tcTrung.map(x => `${dm(tuIso(x.ngay))}, ${h(x.can || x.dienGiai || x.muc)}, ${vnd(x.tien)}`).join('; ')}. Nếu đúng là hai khoản khác nhau thì bấm Vẫn lưu.</div>` : ''}
    ${t.sai.length ? `<p class="mo" style="margin-top:14px">${t.sai.map(h).join(' ')}</p>` : ''}
    <div class="nuts"><button class="chinhto" onclick="tcDong()" ${tcLuu ? 'disabled' : ''}>Quay lại</button><button class="chinhto c" onclick="tcGhi(${!!tcTrung})" ${t.sai.length || tcLuu ? 'disabled' : ''}>${tcLuu ? 'Đang lưu…' : tcTrung ? 'Vẫn lưu' : 'Lưu vào sổ'}</button></div>`;
}
function tcVeForm() {
  const f = tcForm, hh = f.so === 'hh', o = (k, n, them = '') => `<label class="tr">${n}<input type="text" autocomplete="off" value="${h(f[k])}" oninput="tcSua('${k}',this.value)" ${them}></label>`;
  const ch = (k, n, ds, trong) => `<label class="tr">${n}<select onchange="tcSua('${k}',this.value)"><option value="">${trong}</option>${(f[k] && !ds.includes(f[k]) ? [f[k], ...ds] : ds).map(x => `<option ${f[k] === x ? 'selected' : ''}>${h(x)}</option>`).join('')}</select></label>`;
  const ngay = `<label class="tr">${hh ? 'Ngày ghi nhận' : 'Ngày chi'}<input type="date" value="${h(f.ngay)}" onchange="tcSua('ngay',this.value)"></label>`;
  return `<h3 style="margin-top:0">${f.dong ? 'Sửa' : 'Thêm'} ${hh ? 'doanh thu hoa hồng' : 'chi phí'}</h3><p class="mo">${h(hh ? TC_DV.sale : f.donVi)}</p><div class="oxn"><div class="ca">${o('tien', hh ? 'Hoa hồng được hưởng' : 'Số tiền', 'placeholder="Ví dụ 850.000 hoặc 2tr5"')}</div>
    ${hh ? `<div class="ca">${o('can', 'Căn bán giúp', 'list="tcCan"')}<datalist id="tcCan">${kho.cans.filter(c => !Object.values(TC_DV).includes(c.ten)).map(c => `<option value="${h(c.ten)}">`).join('')}</datalist></div><div class="ca">${ngay}</div>`
      : `${ch('muc', 'Khoản mục chi phí', tc.muc, 'Chọn')}${ngay}<div class="ca">${o('dienGiai', 'Diễn giải')}</div>${o('thang', 'Số tháng phân bổ', 'inputmode="numeric" placeholder="Để trống nếu 1"')}${ch('cach', 'Hình thức thanh toán', tc.cach, 'Chưa ghi')}`}
    <div class="ca">${o('ghiChu', 'Ghi chú')}</div></div>
    <p class="mo nho" style="margin-top:8px">${hh ? 'Chỉ ghi phần MiChi được hưởng, không ghi tiền phòng trả chủ nhà.' : 'Khoản trả trước nhiều tháng, như tiền nhà 6 tháng, thì điền 6 ở ô phân bổ. Phí kênh bán phòng đã có trong đơn, không ghi lại ở đây.'}${f.dong ? ' Ghi nhầm thì sửa số tiền về 0.' : ''}</p><div id="tcXem">${tcXem()}</div>`;
}
function tcSua(k, v) { tcForm[k] = v; tcTrung = null; if (k === 'ngay') tcForm.tu = ''; tcVeXem(); }
function tcVeXem() { const e = $('#tcXem'); if (e) e.innerHTML = tcXem(); }
function tcDong() { tcForm = null; tcTrung = null; veLai(); scrollTo(0, 0); }
async function tcGhi(boQua) {
  const f = tcForm, t = tcXet(f); if (t.sai.length || tcLuu) return;
  tcLuu = true; tcVeXem();
  const d = f.so === 'hh' ? { ngay: f.ngay, can: f.can, tien: t.so, ghiChu: f.ghiChu } : { ngay: f.ngay, donVi: f.donVi, muc: f.muc, dienGiai: f.dienGiai, tien: t.so, thang: t.n > 1 ? t.n : '', tu: t.n > 1 ? t.tu : '', cach: f.cach, ghiChu: f.ghiChu };
  try {
    const j = await tcGoi('ghiTC', { so: f.so, d, dong: f.dong, dauVan: f.dauVan, boQuaTrung: boQua });
    tcLuu = false;
    if (j.trung) { tcTrung = j.trung; return tcVeXem(); }
    if (tc) { const l = tc[f.so], i = l.findIndex(x => x.dong === j.dong.dong); i >= 0 ? l[i] = j.dong : l.push(j.dong); }
    if (j.dong.ngay.slice(0, 7) >= TC_DAU) tcThang = j.dong.ngay.slice(0, 7);
    tcForm = null; tcTrung = null; if (man === 'minh') { veLai(); scrollTo(0, 0); }
    toast('Đã lưu vào sổ', 'tot');
  } catch (e) { tcLuu = false; if (man === 'minh') { if (maBK()) tcVeXem(); else veLai(); } toast(e.message, 'loi'); }
}

function veMinh() {
  const lui = tcMuc ? `<button class="lui" onclick="tcMo('')">‹ Phòng Tài chính</button>` : `<button class="lui" onclick="moMan('cac')">‹ Các phòng</button>`;
  const dau = `${lui}<div class="phong" style="padding-top:14px">${av(3)}<div><h2>${tcMuc ? TC_DV[tcMuc] : 'Phòng Tài chính'}</h2><p>${tcMuc ? 'Phòng Tài chính' : 'Minh, số liệu từ 1/1/2027'}</p></div></div>`;
  if (!maBK()) return `${dau}<div class="than doc"><h3 style="margin-top:0">Nhập mã booking</h3><p class="mo">Dùng chung mã với mục Booking của Linh. Anh lấy trong Sổ thu chi, menu App MiChi.</p>${tcLoi ? `<p class="baoloi" style="margin-top:12px">${h(tcLoi)}</p>` : ''}
    <input type="password" id="oMaTC" aria-label="Mã booking" autocomplete="off" autocapitalize="off" spellcheck="false" style="width:100%;margin-top:12px"><button class="chinhto c" style="margin-top:12px" onclick="tcNhapMa()">Mở sổ</button></div>`;
  if (tcForm && tc) return `${dau}<div class="than doc">${tcVeForm()}</div>`;
  const tab = tcMuc && tcMuc !== 'sale' ? `<div class="tab">${TC_TAB.map(t => `<button aria-pressed="${tcTab === t[0]}" onclick="tcMo('${tcMuc}','${t[0]}')">${t[1]}</button>`).join('')}</div>` : '';
  const tai = `<div class="hang"><button class="nut" onclick="tcTai()" ${tcDang ? 'disabled' : ''}>${tcDang ? 'Đang tải…' : 'Tải lại'}</button>${tcLuc ? `<span class="mo nho">Lúc ${pad(tcLuc.getHours())}:${pad(tcLuc.getMinutes())}</span>` : ''}</div>${tcLoi ? `<p class="baoloi" style="margin-top:12px">${h(tcLoi)}</p>` : ''}`;
  const than = !tc ? (tcDang ? '<p class="mo" style="margin-top:20px">Đang mở sổ, chờ vài giây.</p>' : '') : !tcMuc ? tcChinh() : tcMuc === 'sale' ? tcHoaHong() : { tq: tcTongQuan, thu: tcDoanhThu, chi: tcChiPhi, no: tcCongNo }[tcTab](tcMuc);
  return `${dau}${tab}<div class="than doc">${tai}${than}</div>`;
}
