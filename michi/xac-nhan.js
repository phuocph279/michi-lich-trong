// Phòng Sale (Linh). Mục 2: soạn tin xác nhận đặt phòng Cottage, Maison.
// Thông tin khách chỉ nằm trong màn hình đang mở: không lưu vào máy, không gửi đi đâu.
const NHA_XN = {
  'MC 01': { ten: 'MiChi Cottage', dau: '🌸 MICHI COTTAGE ĐÀ LẠT 🌸\n📌 XÁC NHẬN ĐẶT PHÒNG', diaChi: '49/1 Nguyễn Văn Cừ, Phường 1, TP. Đà Lạt', nhanLoai: 'Số lượng phòng / hình thức thuê', loai: 'Nguyên căn', duoi: '' },
  'MC 02': { ten: 'MiChi Maison', dau: '🏡 XÁC NHẬN ĐẶT PHÒNG\n🌸 MICHI MAISON ĐÀ LẠT 🌸', diaChi: '126 Xô Viết Nghệ Tĩnh, TP. Đà Lạt', nhanLoai: 'Loại phòng', loai: 'Nguyên căn giao khóa', duoi: ' (thanh toán khi nhận home)' }
};
const HOTLINE_XN = '0347 432 131 (Hữu Phước)';
const QUY_DINH_XN = `📌 PHỤ THU
• Người lớn phát sinh: 200.000đ/người/đêm
• Trẻ em 6–12 tuổi: 100.000đ/bé/đêm
• Trẻ em dưới 6 tuổi: miễn phí

📌 QUY ĐỊNH LƯU TRÚ
• Khách sử dụng bếp vui lòng tự dọn dẹp sau khi dùng; nếu cần thuê dọn, phí tham khảo 300.000–500.000đ/lần tùy tình trạng thực tế.
• Vui lòng ở đúng số lượng khách và thời gian đã xác nhận; báo trước khi có khách phát sinh hoặc thay đổi lịch.
• Không tự ý di chuyển nội thất, thiết bị lớn khi chưa trao đổi với home.
• Không sử dụng chất kích thích; không mang hoặc sử dụng vật dụng có nguy cơ cháy nổ.
• Khách chịu trách nhiệm bồi thường nếu làm hư hỏng hoặc thất thoát tài sản do sử dụng không đúng cách.
• Tự bảo quản tư trang cá nhân trong thời gian lưu trú.
• Giữ yên tĩnh sau 22h, hạn chế ảnh hưởng khu vực xung quanh.

📌 HỦY / ĐỔI LỊCH
Hủy hoặc đổi ngày vui lòng báo sớm, MiChi hỗ trợ tùy trường hợp.`;
const donMoi = (ma = 'MC 01') => ({ ma, ten: '', sdt: '', khach: '', loai: NHA_XN[ma].loai, den: '', di: '', gia: '', tong: '', coc: '', ghiChu: '', quyDinh: true });
let don = donMoi();

// Đọc số tiền gõ tay: 2.500.000 / 2tr5 / 2,5tr / 2tr500k / 500k. Không chắc thì trả về null, không đoán.
function docTien(s) {
  s = String(s ?? '').toLowerCase().replace(/\s|vnđ|vnd|đồng|đ$/g, ''); if (!s) return null;
  const so = x => /^\d+$/.test(x) ? +x : /^\d{1,3}([.,]\d{3})+$/.test(x) ? +x.replace(/[.,]/g, '') : NaN;
  let m, v = NaN;
  if ((m = s.match(/^(\d+)(?:tr|triệu|trieu)(\d{1,3})k$/))) v = m[1] * 1e6 + m[2] * 1e3;
  else if ((m = s.match(/^(\d+)(?:tr|triệu|trieu)(\d{0,3})$/))) v = m[1] * 1e6 + Math.round(Number('0.' + (m[2] || 0)) * 1e6);
  else if ((m = s.match(/^(\d+)[.,](\d{1,3})(?:tr|triệu|trieu)$/))) v = Math.round(Number(m[1] + '.' + m[2]) * 1e6);
  else if ((m = s.match(/^([\d.,]+)(?:k|nghìn|ngàn)$/))) v = so(m[1]) * 1e3;
  else { v = so(s); if (v && v < 10000) return null; }
  return Number.isFinite(v) ? v : null;
}
const vnd = n => Number(n).toLocaleString('vi-VN') + 'đ';
const ngayDu = s => { const d = tuIso(s); return `${dm(d)}/${d.getFullYear()}`; };

function tinhDon(d) {
  const thieu = [], sai = [], luuY = [], nha = NHA_XN[d.ma], ten = d.ten.trim(), khach = parseInt(d.khach, 10) || 0;
  if (!ten) thieu.push('tên khách');
  if (!d.sdt.trim()) thieu.push('số điện thoại'); else if (d.sdt.replace(/\D/g, '').length < 9) sai.push('Số điện thoại có vẻ thiếu số.');
  if (!d.khach.trim()) thieu.push('số khách'); else if (!khach) sai.push('Số khách chưa đúng.');
  let dem = 0;
  if (!d.den) thieu.push('ngày nhận'); if (!d.di) thieu.push('ngày trả');
  if (d.den && d.di) { dem = Math.round((tuIso(d.di) - tuIso(d.den)) / 864e5); if (dem < 1) { sai.push('Ngày trả phải sau ngày nhận.'); dem = 0; } }
  const tienO = (k, t) => { if (!d[k].trim()) return null; const v = docTien(d[k]); if (v === null) sai.push(`${t} chưa rõ, gõ kiểu 2.500.000, 2tr5 hoặc 500k.`); return v; };
  const gia = tienO('gia', 'Giá mỗi đêm'), chot = tienO('tong', 'Tổng tiền'), coc = tienO('coc', 'Tiền cọc');
  if (!d.gia.trim() && !d.tong.trim()) thieu.push('giá mỗi đêm hoặc tổng tiền');
  if (!d.coc.trim()) thieu.push('tiền cọc (chưa cọc thì gõ 0)');
  const tong = chot ?? (gia !== null && dem ? gia * dem : null), con = tong !== null && coc !== null ? tong - coc : null;
  if (tong === 0) sai.push('Tổng tiền đang là 0đ.');
  if (con !== null && con < 0) sai.push('Tiền cọc đang lớn hơn tổng tiền.');
  if (dem && gia !== null && chot !== null && gia * dem !== chot) luuY.push(`Giá × số đêm là ${vnd(gia * dem)}, khác tổng đã chốt ${vnd(chot)}. Tin sẽ dùng tổng đã chốt và không ghi giá mỗi đêm.`);
  if (d.den && d.den < iso(homNay())) luuY.push('Ngày nhận đã qua, anh xem lại.');
  const c = timCan(d.ma);
  if (c && khach && c.sucChua && khach > c.sucChua) luuY.push(`${nha.ten} chứa tối đa ${c.sucChua} khách theo bảng căn.`);
  if (c && dem && dem < 60) {
    const ban = Array.from({ length: dem }, (_, i) => iso(congNgay(tuIso(d.den), i))).filter(k => ['dat', 'giu'].includes(ttDem(c, k)));
    if (ban.length) luuY.push(`Lịch đang ghi đã đặt hoặc giữ chỗ đêm ${ban.map(k => dm(tuIso(k))).join(', ')}. Anh kiểm tra kẻo trùng khách.`);
  }
  return { thieu, sai, luuY, dem, gia: chot !== null && gia !== null && gia * dem !== chot ? null : gia, tong, coc, con, khach, xong: !thieu.length && !sai.length };
}
function tinXacNhan(d) {
  const t = tinhDon(d), n = NHA_XN[d.ma]; if (!t.xong) return '';
  return [n.dau, '', `📍 Địa chỉ: ${n.diaChi}`, `📞 Hotline: ${HOTLINE_XN}`, '', '⸻',
    `👤 Tên khách hàng: ${d.ten.trim()}`, `📱 SĐT: ${d.sdt.trim()}`, `👥 Số lượng khách: ${/^\d+$/.test(d.khach.trim()) ? t.khach + ' khách' : d.khach.trim()}`,
    !!d.loai.trim() && `🏡 ${n.nhanLoai}: ${d.loai.trim()}`, '',
    `📅 Check-in: 14h ngày ${ngayDu(d.den)}`, `📅 Check-out: 12h ngày ${ngayDu(d.di)}`, `🌙 Số đêm: ${t.dem}`, '',
    t.gia !== null && `💰 Giá phòng: ${vnd(t.gia)}/đêm`, `💰 Tổng tiền phòng: ${vnd(t.tong)}`, `💳 Đã cọc: ${vnd(t.coc)}`, `💵 Còn lại: ${vnd(t.con)}${t.con ? n.duoi : ''}`,
    ...(d.ghiChu.trim() ? ['', `📝 Ghi chú: ${d.ghiChu.trim()}`] : []), ...(d.quyDinh ? ['', '⸻', QUY_DINH_XN] : [])].filter(x => x || x === '').join('\n');
}
function xemTin() {
  const t = tinhDon(don), dong = (c, ds) => ds.map(x => `<p class="${c}" style="margin-top:10px">${h(x)}</p>`).join('');
  return `${t.tong !== null || t.dem ? `<div class="tk" style="margin:14px 0 0"><div class="o"><b>${t.dem || '?'}</b>đêm</div><div class="o"><b>${t.tong !== null ? vnd(t.tong) : '?'}</b>tổng tiền</div><div class="o"><b>${t.con !== null ? vnd(t.con) : '?'}</b>còn lại</div></div>` : ''}
    ${dong('baoloi', t.sai)}${dong('luuy', t.luuY)}
    <div class="nuts"><button class="chinhto" onclick="soanLai()">Soạn đơn mới</button><button class="chinhto c" onclick="chepXN()" ${t.xong ? '' : 'disabled'}>Chép tin</button></div>${t.xong && API_BK ? '<button class="chinhto" style="margin-top:10px" onclick="luuTuXN()">Lưu đơn vào sổ</button>' : ''}
    ${t.xong ? `<h3>Tin gửi khách</h3><div class="tinxn">${h(tinXacNhan(don))}</div>` : t.thieu.length ? `<p class="mo" style="margin-top:14px">Còn thiếu: ${h(t.thieu.join(', '))}.</p>` : ''}`;
}
function veXacNhan() {
  const o = (k, nhan, them = '') => `<label class="tr">${nhan}<input type="text" autocomplete="off" value="${h(don[k])}" oninput="suaDon('${k}',this.value)" ${them}></label>`;
  const ngay = (k, nhan) => `<label class="tr">${nhan}<input type="date" value="${h(don[k])}" onchange="suaDon('${k}',this.value)"></label>`;
  return `<div class="nuts" style="margin-top:0" role="group" aria-label="Chọn căn">${Object.keys(NHA_XN).map(m => `<button class="chinhto ${don.ma === m ? 'c' : ''}" aria-pressed="${don.ma === m}" onclick="doiNhaXN('${m}')">${NHA_XN[m].ten}</button>`).join('')}</div>
    <p class="mo nho" style="margin-top:8px">Đóng app là mất thông tin đang soạn. Muốn giữ đơn thì bấm Lưu đơn vào sổ.</p>
    <div class="oxn">${o('ten', 'Tên khách')}${o('sdt', 'Số điện thoại', 'inputmode="tel"')}${ngay('den', 'Ngày nhận')}${ngay('di', 'Ngày trả')}
      ${o('khach', 'Số khách', 'placeholder="12"')}${o('loai', 'Hình thức thuê')}
      ${o('gia', 'Giá mỗi đêm', 'placeholder="2tr5"')}${o('coc', 'Đã cọc', 'placeholder="1tr, chưa cọc gõ 0"')}
      <div class="ca">${o('tong', 'Tổng tiền đã chốt (chỉ điền khi các đêm khác giá)', 'placeholder="7tr2"')}</div><div class="ca">${o('ghiChu', 'Ghi chú cho khách (nếu có)')}</div></div>
    <label class="chonxn"><input type="checkbox" ${don.quyDinh ? 'checked' : ''} onchange="suaDon('quyDinh',this.checked)"> Kèm phụ thu, quy định lưu trú, hủy đổi</label>
    <div id="xemTin">${xemTin()}</div>`;
}
// Chỉ vẽ lại phần xem trước để không mất chữ đang gõ
function suaDon(k, v) { don[k] = v; const e = $('#xemTin'); if (e) e.innerHTML = xemTin(); }
function doiNhaXN(m) { if (don.loai === NHA_XN[don.ma].loai) don.loai = NHA_XN[m].loai; don.ma = m; veLai(); }
function soanLai() { don = donMoi(don.ma); veLai(); scrollTo(0, 0); }
async function chepXN() { const t = tinXacNhan(don); if (t) toast(await chep(t) ? 'Đã chép. Anh dán vào Zalo hoặc Messenger gửi khách.' : 'Máy không cho chép. Bôi đen tin rồi chép tay.', ''); }
