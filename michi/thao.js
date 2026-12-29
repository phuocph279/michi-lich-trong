// Phòng CSKH (Thảo). Xếp booking vào 3 phần: Arrivals (sắp đến), In-house (đang ở), Departure (sắp trả), mỗi phần có tin và câu trả lời riêng.
// Đọc đơn qua cổng booking của Linh (booking.js), không ghi vào sổ, không tự nhắn khách.
// Thông tin khách chỉ giữ trong lúc mở app. Máy chỉ nhớ dấu "đã gửi" theo căn và ngày, không có tên hay số điện thoại.
// Trang này công khai: không viết mật khẩu cửa, wifi, chỗ để chìa khóa vào đây.
const PHAN_THAO = [['den', 'Arrivals', 'Sắp đến', 'Khách nhận phòng hôm nay và trong 3 ngày tới.'], ['o', 'In-house', 'Đang ở', 'Khách đang ở, chưa trả phòng ngày mai.'], ['di', 'Departure', 'Sắp trả', 'Khách trả phòng ngày mai và hôm nay.']];
const GIO_NHAN = 14; // giờ nhận chuẩn của Cottage và Maison
let phanThao = 'den', thaoThu = 0, thaoSua = {}, thaoChon = {}, thaoGui = {};
try { thaoGui = JSON.parse(localStorage.getItem('thao-gui') || '{}'); } catch (e) { }

const nhaThao = d => Object.values(NHA_XN).find(n => n.ten === d.can);
const canThao = d => { const ma = Object.keys(NHA_XN).find(m => NHA_XN[m].ten === d.can); return ma && timCan(ma); };
// Trang Google Maps riêng của từng nhà, dùng để chỉ đường và xin đánh giá
const mapThao = d => ({ 'MiChi Cottage': 'https://www.google.com/maps?cid=14199496713449103313', 'MiChi Maison': 'https://www.google.com/maps?cid=17029586869150895569' })[d.can] || '';
const conNgay = s => Math.round((tuIso(s) - homNay()) / 864e5);
const ngayThao = s => `${THU_DAI[tuIso(s).getDay()].toLowerCase()} ${ngayDu(s)}`;
const goiKhach = ten => /^(anh|chị|cô|chú|bác|em)\s/i.test(ten) ? ten[0].toLowerCase() + ten.slice(1) : ten ? 'anh/chị ' + ten : 'anh/chị';
const conThu = d => nhaThao(d) && d.no > 0 && d.coc > 0; // chưa ghi cọc thì số nợ trong sổ chưa chắc đúng
const khoaThao = (d, muc) => `${d.can}|${d.den}|${d.dong}|${muc}`;

// Mỗi booking chỉ nằm ở một phần. Ngày khách đến: trước 14h ở Arrivals, từ 14h chuyển sang phần sau.
function phanCua(d) {
  if (huyBK(d) || d.trangThai === 'Đã trả phòng' || !d.den) return '';
  const den = conNgay(d.den), di = d.di ? conNgay(d.di) : null;
  if (den > 3) return '';
  if (den > 0 || den === 0 && new Date().getHours() < GIO_NHAN) return 'den';
  if (di === null || di < 0) return '';
  return di <= 1 ? 'di' : 'o';
}
const donPhan = p => bk ? bk.ds.filter(d => phanCua(d) === p).sort((a, b) => p === 'den' ? a.den.localeCompare(b.den) : a.di.localeCompare(b.di)) : [];
// Tin cần gửi trước nhất của từng đơn lúc này
function mucChinh(d) {
  const p = phanCua(d);
  return p === 'den' ? (conNgay(d.den) > 1 ? 'truoc3' : 'truoc1') : p === 'o' ? 'hoitham' : conNgay(d.di) === 0 ? 'camon' : 'nhactra';
}
const chuaGui = d => !thaoGui[khoaThao(d, mucChinh(d))];

// Tải lại sổ khi chưa có, đã cũ hơn 30 phút hoặc đã sang ngày mới. Lỗi thì 5 phút sau mới tự thử lại.
async function taiThao(ep) {
  const cu = !bk || Date.now() - bkLuc > 30 * 60e3 || iso(bkLuc) !== iso(homNay());
  if (!maBK() || bkDang || !ep && (!cu || Date.now() - thaoThu < 5 * 60e3)) return;
  thaoThu = Date.now();
  const p = taiBK(); if (ep) veLai();
  await p;
  if (man === 'nha' || man === 'thao') veLaiNen();
}
function moThao(p) { if (p) phanThao = p; moMan('thao'); taiThao(); }

// ====================== TIN VÀ CÂU TRẢ LỜI ======================
// gui: tin mình chủ động gửi. thieu: MiChi chưa có câu trả lời chính thức, tin chỉ hẹn trả lời khách.
const chao = d => `Dạ MiChi chào ${goiKhach(d.ten)} ạ 🌸`;
const hoiLai = 'Dạ để MiChi kiểm tra rồi báo mình liền nha.';
const dongTien = d => conThu(d) ? `💵 Tiền phòng còn lại: ${vnd(d.no)}` : '';
function tinTruoc(d) {
  const nha = nhaThao(d), n = conNgay(d.den), gan = n <= 1;
  return [chao(d), `${n === 0 ? 'Hôm nay là' : n === 1 ? 'Ngày mai là' : `Còn ${n} ngày nữa là tới`} ngày mình nhận phòng tại ${d.can}. MiChi gửi lại thông tin để mình xem giúp:`, '',
    `📅 Nhận phòng: ${nha ? '14h ' : ''}${ngayThao(d.den)}`, d.di && `📅 Trả phòng: ${nha ? '12h ' : ''}${ngayThao(d.di)}`, d.khach !== '' && `👥 Số khách: ${d.khach}`,
    gan && nha && `📍 Địa chỉ: ${nha.diaChi}`, gan && nha && `🗺️ Chỉ đường: ${mapThao(d)}`, gan && dongTien(d), '', loiTT(d.den, d.di || d.den), '',
    gan ? 'Mình dự kiến khoảng mấy giờ tới, nhắn giúp MiChi để chuẩn bị nha.' : 'Mình nhắn lại giúp MiChi:\n• Số khách có thay đổi không\n• Dự kiến mấy giờ tới\n• Có đi ô tô không', '',
    gan && nha ? `Cần hỗ trợ mình gọi ${HOTLINE_XN} nha. Chúc cả nhà đi đường bình an!` : 'Cần hỗ trợ gì mình cứ nhắn MiChi nha.'];
}
const phuThuThao = d => { const c = canThao(d); return ['Dạ mình đi thêm mấy người, có bé nào không ạ? MiChi kiểm tra rồi báo mình nha. Phụ thu phát sinh:', '• Người lớn: 200.000đ/người/đêm', '• Trẻ em 6–12 tuổi: 100.000đ/bé/đêm', '• Trẻ em dưới 6 tuổi: miễn phí', c && c.sucChua && `Nhà ở tối đa ${c.sucChua} khách ạ.`]; };
const tienThao = d => conThu(d) ? [`Dạ tiền phòng còn lại của mình là ${vnd(d.no)} ạ.`] : [hoiLai];
const MUC_THAO = {
  truoc3: { p: 'den', gui: 1, ten: 'Nhắc trước 3 ngày', tin: tinTruoc },
  truoc1: { p: 'den', gui: 1, ten: 'Nhắc trước 1 ngày', tin: tinTruoc },
  som: { p: 'den', ten: 'Nhận phòng sớm, gửi đồ trước được không?', nhac: d => { const s = bk.ds.find(x => x !== d && x.can === d.can && x.di === d.den && !huyBK(x)); return `${s ? `Có đơn khác trả ${d.can} ngay ngày ${dm(tuIso(d.den))}, nhà chưa trống buổi sáng.` : `Sổ chưa thấy đơn nào trả ${d.can} ngày ${dm(tuIso(d.den))}.`} Nhận sớm có thu phí, chưa có mức cố định nên anh báo khách sau.`; }, tin: () => ['Dạ giờ nhận phòng của nhà là 14h ạ. Nhận sớm hơn được khi nhà trống và đã dọn xong, có phụ thu tùy giờ mình tới.', 'Nếu nhà trống mình cũng có thể gửi đồ trước ạ.', 'Mình dự kiến mấy giờ tới? MiChi kiểm tra rồi báo mình phí cụ thể liền nha.'] },
  duong: { p: 'den', ten: 'Nhà ở đâu, đi đường nào?', tin: d => [`Dạ nhà ở ${nhaThao(d).diaChi} ạ.`, `Chỉ đường: ${mapThao(d)}`, `Gần tới mình gọi ${HOTLINE_XN} để MiChi hướng dẫn thêm nha.`] },
  xe: { p: 'den', ten: 'Có chỗ đậu ô tô không?', tin: d => { const c = canThao(d), o = c && String(c.ghiChuXe || '').split(',')[0].trim().toLowerCase(); return c && c.baiXe ? [`Dạ ${d.can} đậu được ${c.baiXe} ô tô 4–7 chỗ${o ? ` ${o}` : ''} ạ.`, 'Mình đi mấy xe, xe mấy chỗ, nhắn MiChi để giữ chỗ nha. Xe lớn hơn 7 chỗ mình báo trước để MiChi kiểm tra giúp ạ.'] : ['Dạ mình đi mấy xe, xe mấy chỗ ạ? MiChi kiểm tra chỗ đậu rồi báo mình liền nha.']; } },
  them: { p: 'den o', ten: 'Đi thêm người được không?', tin: phuThuThao },
  no: { p: 'den o di', ten: 'Còn phải trả bao nhiêu?', tin: tienThao },
  doi: { p: 'den', ten: 'Muốn đổi ngày hoặc hủy', tin: () => ['Dạ hủy hoặc đổi ngày vui lòng báo sớm, MiChi hỗ trợ tùy trường hợp ạ.', 'Mình cho MiChi biết ngày muốn đổi để kiểm tra lịch nha.'] },
  troi: { p: 'den o', ten: 'Thời tiết mấy ngày tới thế nào?', tin: d => { const t = loiTT(d.den, d.di || d.den); return t ? ['Dạ MiChi gửi mình dự báo nha.', t, 'Thời tiết Đà Lạt đổi nhanh, gần ngày mình hỏi lại MiChi cập nhật thêm ạ.'] : [hoiLai]; } },
  gan: { p: 'den o', ten: 'Gần nhà có gì chơi, ăn ở đâu?', tin: d => { const t = loiDiem(d.can); return t ? [`Dạ MiChi gợi ý mình vài chỗ gần ${d.can} nha (số km là đường xe, ước tính):`, '', t, '', 'Mình gọi hoặc xem Google Maps trước khi đi để chắc giờ mở cửa nha.'] : [hoiLai]; } },
  hot: { p: 'den o', ten: 'Đà Lạt đang có gì hot?', tin: d => { const t = loiHot(d); return t ? ['Dạ MiChi gửi mình vài gợi ý nha' + (DIEM_NHA.includes(d.can) ? ' (số km là đường xe từ nhà, ước tính):' : ':'), '', t, '', 'Lịch và giờ mở cửa có thể đổi, mình xem lại trước khi đi nha.'] : [hoiLai]; } },
  bbq: { p: 'den o', ten: 'Có đồ nướng BBQ không?', tin: d => [`Dạ ${d.can} có sân vườn nướng BBQ, bếp và vỉ nướng dùng miễn phí ạ. Mình tự chuẩn bị than và đồ ăn nha.`, 'Nướng xong mình dọn lại giúp MiChi, và giữ yên tĩnh sau 22h ạ.'] },
  hoitham: { p: 'o di', gui: 1, ten: 'Hỏi thăm khách đang ở', tin: d => [chao(d), `Mình ở ${d.can} có thấy thoải mái không ạ? Có gì chưa ổn hay cần thêm gì, mình nhắn MiChi hỗ trợ liền nha.`, 'Chúc cả nhà có những ngày thật vui ở Đà Lạt!'] },
  nhactien: { p: 'o di', gui: 1, ten: 'Nhắc tiền còn lại', chi: conThu, tin: d => [chao(d), `Tiền phòng còn lại của mình là ${vnd(d.no)}. Mình thanh toán giúp MiChi khi thuận tiện nha. MiChi cảm ơn mình nhiều ạ!`] },
  hong: { p: 'o di', ten: 'Đồ trong nhà bị hỏng, mất điện, mất nước', tin: d => ['Dạ MiChi xin lỗi vì sự bất tiện này ạ.', 'Mình gửi giúp MiChi ảnh hoặc video chỗ đang bị, và cho biết bị từ lúc nào nha. Mình đừng tự sửa điện hay gas để an toàn, MiChi xem rồi báo cách xử lý liền.', nhaThao(d) && `Việc gấp mình gọi ${HOTLINE_XN} nha.`].filter(Boolean) },
  wifi: { p: 'o', ten: 'Wifi là gì, sao không vào được?', thieu: 'nơi cất mật khẩu wifi. Mật khẩu để trong bảng Google riêng tư, không nhắn vào đây', tin: () => ['Dạ MiChi gửi mình mật khẩu wifi liền ạ. Nếu đã nhập đúng mà chưa vào được, mình nhắn MiChi để kiểm tra nha.'] },
  bep: { p: 'o di', ten: 'Dùng bếp được không?', tin: () => ['Dạ mình dùng bếp thoải mái ạ, dùng xong mình dọn lại giúp MiChi nha.', 'Nếu cần thuê dọn, phí tham khảo 300.000–500.000đ/lần tùy tình trạng thực tế.'] },
  dem: { p: 'o di', ten: 'Muốn ở thêm đêm', nhac: d => { const c = canThao(d), k = { trong: 'đang trống', dat: 'đã có khách đặt', giu: 'đang giữ chỗ' }[c && ttDem(c, d.di)] || 'chưa rõ'; return `Đêm ${dm(tuIso(d.di))}, lịch ${k}. Anh kiểm tra lại trước khi trả lời.`; }, tin: () => ['Dạ mình muốn ở thêm mấy đêm ạ? MiChi kiểm tra lịch và giá rồi báo mình liền nha.'] },
  on: { p: 'o di', gui: 1, ten: 'Nhắc giữ yên tĩnh sau 22h', tin: () => ['Dạ MiChi nhờ cả nhà giúp giữ yên tĩnh sau 22h để không ảnh hưởng hàng xóm xung quanh nha. MiChi cảm ơn mình nhiều ạ!'] },
  nhactra: { p: 'di', gui: 1, ten: 'Nhắc trả phòng', chi: d => conNgay(d.di) === 1, tin: d => [chao(d), `Ngày mai (${ngayThao(d.di)}) là ngày mình trả phòng tại ${d.can}${nhaThao(d) ? ', giờ trả phòng là 12h' : ''}.`, 'Trước khi đi mình giúp MiChi:', '• Kiểm tra lại đồ cá nhân, sạc điện thoại', '• Tắt bếp, điện và khóa cửa', conThu(d) && `• Thanh toán tiền phòng còn lại: ${vnd(d.no)}`, 'Mình dự kiến mấy giờ đi, nhắn giúp MiChi nha.'] },
  tre: { p: 'di', ten: 'Trả phòng trễ được không?', nhac: d => { const s = bk.ds.find(x => x !== d && x.can === d.can && x.den === d.di && !huyBK(x)); return s ? `Có đơn khác nhận ${d.can} ngay ngày ${dm(tuIso(d.di))}, không nên cho trả trễ.` : `Sổ chưa thấy đơn nào nhận ${d.can} ngày ${dm(tuIso(d.di))}. Trả trễ có thu phí, chưa có mức cố định nên anh báo khách sau.`; }, tin: () => ['Dạ giờ trả phòng của nhà là 12h ạ. Trả trễ hơn được khi hôm đó nhà không có khách mới, có phụ thu tùy số giờ.', 'Mình muốn ở tới mấy giờ? MiChi kiểm tra lịch rồi báo mình phí cụ thể liền nha.'] },
  khoa: { p: 'di', ten: 'Trả chìa khóa thế nào?', thieu: 'cách khách trả chìa khóa', tin: () => [hoiLai] },
  hanhly: { p: 'di', ten: 'Gửi hành lý sau khi trả phòng được không?', nhac: d => bk.ds.some(x => x !== d && x.can === d.can && x.den === d.di && !huyBK(x)) ? `Có đơn khác nhận ${d.can} ngay ngày ${dm(tuIso(d.di))}, không nhận giữ hành lý được.` : `Sổ chưa thấy đơn nào nhận ${d.can} ngày ${dm(tuIso(d.di))}, có thể nhận giữ.`, tin: () => ['Dạ MiChi giữ hành lý giúp mình được nếu hôm đó nhà không có khách mới ạ.', 'Mình cần gửi mấy món, tới khoảng mấy giờ? MiChi kiểm tra rồi báo mình liền nha.'] },
  quen: { p: 'di', ten: 'Khách để quên đồ', tin: () => ['Dạ mình mô tả giúp MiChi món đồ và chỗ mình nhớ đã để nha. MiChi nhờ người kiểm tra rồi báo mình liền ạ.'] },
  camon: { p: 'di', gui: 1, ten: 'Cảm ơn sau khi trả phòng', chi: d => conNgay(d.di) === 0, tin: d => [chao(d), `MiChi cảm ơn cả nhà đã ở ${d.can}. Chuyến đi vừa rồi mình thấy thế nào ạ? Có điều gì chưa ổn, mình góp ý để MiChi làm tốt hơn nha.`, 'Chúc cả nhà về đường bình an!'] },
  danhgia: { p: 'di', gui: 1, ten: 'Xin đánh giá', chi: d => nhaThao(d) && conNgay(d.di) === 0, tin: d => [chao(d), 'Nếu tiện, mình cho MiChi xin vài dòng cảm nhận thật về chuyến đi nha:', mapThao(d), 'MiChi cảm ơn mình nhiều ạ!'] }
};
// Các câu dựa vào quy định riêng của Cottage và Maison: căn bán giúp phải hỏi chủ nhà
const CAN_HOI_CHU = ['gan', 'som', 'duong', 'xe', 'them', 'no', 'doi', 'bbq', 'hong', 'wifi', 'bep', 'dem', 'tre', 'khoa', 'hanhly'];
const hoiChu = (d, m) => !nhaThao(d) && CAN_HOI_CHU.includes(m);
const HET_KHI_VE = ['hoitham', 'hong', 'bep', 'dem', 'on']; // ngày khách trả phòng không cần nữa
function mucCua(d) {
  const p = phanCua(d), chinh = mucChinh(d);
  return Object.keys(MUC_THAO).filter(m => { const x = MUC_THAO[m]; return x.p.split(' ').includes(p) && (!x.chi || x.chi(d)) && !(p === 'di' && conNgay(d.di) === 0 && HET_KHI_VE.includes(m)) && (!m.startsWith('truoc') || m === chinh); });
}
const mucDang = d => { const c = thaoChon[d.dong]; return c && mucCua(d).includes(c) ? c : mucChinh(d); };
function tinThao(d, m) {
  const s = thaoSua[khoaThao(d, m)]; if (s !== undefined) return s;
  if (hoiChu(d, m)) return m === 'hong' ? MUC_THAO.hong.tin(d).join('\n') : hoiLai;
  return MUC_THAO[m].tin(d).filter(x => x || x === '').join('\n').replace(/\n{3,}/g, '\n\n');
}

// ====================== MÀN HÌNH ======================
function luuYDon(d) {
  const y = [];
  if (d.trangThai === 'Giữ chỗ') y.push('Đơn mới giữ chỗ, anh chốt với khách trước khi gửi tin.');
  if (d.khach === '') y.push('Sổ chưa ghi số khách.');
  if (!d.sdt) y.push('Sổ chưa có số điện thoại.');
  if (nhaThao(d) && !(d.coc > 0) && d.no > 0) y.push('Sổ chưa ghi tiền cọc nên tin không nhắc tiền còn lại.');
  if (!nhaThao(d) && phanCua(d) === 'den') y.push('Căn bán giúp: anh hỏi chủ nhà giờ nhận, giờ trả, địa chỉ rồi thêm vào tin.');
  return y;
}
function nhanThao(d) {
  const p = phanCua(d), n = conNgay(p === 'den' ? d.den : d.di);
  return p === 'den' ? (n === 0 ? 'Đến hôm nay' : n === 1 ? 'Đến ngày mai' : `Còn ${n} ngày`) : p === 'o' ? `Còn ${n} đêm` : n === 0 ? 'Trả hôm nay' : 'Trả ngày mai';
}
function theThao(d) {
  const m = mucDang(d), x = MUC_THAO[m], ds = mucCua(d), gui = !!thaoGui[khoaThao(d, m)], y = luuYDon(d);
  const op = l => l.map(k => `<option value="${k}" ${k === m ? 'selected' : ''}>${h(MUC_THAO[k].ten)}${thaoGui[khoaThao(d, k)] ? ' (đã gửi)' : ''}</option>`).join('');
  return `<div class="canban"><div class="dongten"><b>${h(d.ten || '(chưa ghi tên)')}</b><span class="badge ${conNgay(phanCua(d) === 'den' ? d.den : d.di) <= 1 ? 'duyet' : 'hen'}">${nhanThao(d)}</span></div>
    <p class="mo nho">${h(d.can)}, ${dm(tuIso(d.den))} đến ${d.di ? dm(tuIso(d.di)) : '?'}${d.khach === '' ? '' : `, ${h(d.khach)} khách`}${d.sdt ? `, ${h(d.sdt)}` : ''}</p>
    ${d.no > 0 ? `<p class="mo nho">Còn phải thu theo sổ: ${vnd(d.no)}</p>` : ''}${y.length ? `<p class="luuy">${y.map(h).join(' ')}</p>` : ''}
    <label class="tr" style="margin-top:12px">Tin hoặc câu khách hỏi<select style="width:100%" onchange="thaoChon[${d.dong}]=this.value;veLai()"><optgroup label="MiChi chủ động gửi">${op(ds.filter(k => MUC_THAO[k].gui))}</optgroup><optgroup label="Khách hay hỏi">${op(ds.filter(k => !MUC_THAO[k].gui))}</optgroup></select></label>
    ${x.nhac && !hoiChu(d, m) ? `<p class="luuy">${h(x.nhac(d))}</p>` : ''}${hoiChu(d, m) ? '<p class="luuy">Căn bán giúp: anh hỏi chủ nhà rồi trả lời khách. Tin này chỉ hẹn khách.</p>' : x.thieu ? `<p class="luuy">Chưa có câu trả lời chính thức. Thảo cần anh cho biết: ${h(x.thieu)}.</p>` : ''}
    <textarea class="tinthao" rows="${Math.min(16, tinThao(d, m).split('\n').reduce((a, t) => a + Math.max(1, Math.ceil(t.length / 34)), 1))}" aria-label="Nội dung tin" oninput="suaThao(${d.dong},'${m}',this.value)">${h(tinThao(d, m))}</textarea>
    <div class="nuts">${x.gui ? `<button class="chinhto" onclick="dauThao(${d.dong},'${m}')">${gui ? 'Bỏ dấu đã gửi' : 'Đánh dấu đã gửi'}</button>` : ''}<button class="chinhto c" ${x.gui ? '' : 'style="grid-column:1/-1"'} onclick="chepThao(${d.dong},'${m}')">Chép tin</button></div></div>`;
}
const donThao = dong => bk && bk.ds.find(d => d.dong === dong);
function suaThao(dong, m, v) { const d = donThao(dong); if (d) thaoSua[khoaThao(d, m)] = v; }
async function chepThao(dong, m) {
  const d = donThao(dong); if (!d) return;
  const t = tinThao(d, m); if (/\[[^\]]*\]/.test(t)) return toast('Tin còn chỗ trong ngoặc vuông, anh điền rồi hãy chép.', 'loi');
  toast(await chep(t) ? `Đã chép. Anh dán vào Zalo hoặc Messenger${MUC_THAO[m].gui ? ', gửi xong bấm Đánh dấu đã gửi' : ''}.` : 'Máy không cho chép. Bôi đen tin rồi chép tay.', '');
}
function dauThao(dong, m) {
  const d = donThao(dong); if (!d) return;
  const k = khoaThao(d, m), cu = iso(congNgay(homNay(), -60));
  if (thaoGui[k]) delete thaoGui[k]; else thaoGui[k] = 1;
  Object.keys(thaoGui).forEach(x => { if (x.split('|')[1] < cu) delete thaoGui[x]; });
  try { localStorage.setItem('thao-gui', JSON.stringify(thaoGui)); } catch (e) { }
  veLai();
}
function veThao() {
  const dau = `<button class="lui" onclick="moMan('cac')">‹ Các phòng</button><div class="phong" style="padding-top:14px">${av(4)}<div><h2>Thảo</h2><p>CSKH</p></div></div>`;
  const than = x => `${dau}<div class="than doc">${x}</div>`, loi = bkLoi ? `<p class="baoloi" style="margin-top:12px">${h(bkLoi)}</p>` : '';
  if (!maBK()) return than(`<h3 style="margin-top:0">Nhập mã booking</h3><p class="mo">Thảo đọc đơn từ Sổ thu chi, dùng chung mã booking với Linh. Nhập một lần cho mỗi máy.</p>${loi}
    <input type="password" id="oMaBK" aria-label="Mã booking" autocomplete="off" autocapitalize="off" spellcheck="false" style="width:100%;margin-top:12px"><button class="chinhto c" style="margin-top:12px" onclick="nhapMaBK()">Xem khách</button>`);
  const hang = `<div class="hang" style="margin-top:12px"><button class="nut" onclick="taiThao(true)" ${bkDang ? 'disabled' : ''}>${bkDang ? 'Đang tải…' : 'Tải lại'}</button>${bkLuc ? `<span class="mo nho">Đọc sổ lúc ${pad(bkLuc.getHours())}:${pad(bkLuc.getMinutes())}, ${dm(bkLuc)}</span>` : ''}</div>${loi}`;
  if (!bk) return than(hang + (bkDang ? '<p class="mo" style="margin-top:20px">Đang mở sổ, chờ vài giây.</p>' : ''));
  const ds = donPhan(phanThao), gan = demToi(4), ph = PHAN_THAO.find(x => x[0] === phanThao);
  const kin = phanThao === 'den' ? demChuaCoDon().map(x => ({ ten: x.ten, dem: x.dem.filter(k => gan.includes(k)) })).filter(x => x.dem.length) : [];
  const thieu = bk.ds.filter(d => !huyBK(d) && d.trangThai !== 'Đã trả phòng' && (!d.den || !d.di)).length;
  return than(`<div class="kyban" role="group" aria-label="Nhóm khách">${PHAN_THAO.map(([k, t, v]) => `<button aria-pressed="${phanThao === k}" onclick="phanThao='${k}';veLai()"><b>${donPhan(k).length}</b>${t}<small style="display:block">${v}</small></button>`).join('')}</div>${veTT()}${veDiem()}${veHot()}
    <p class="mo nho" style="margin-top:8px">${ph[3]}${ds.length ? ` ${ds.filter(chuaGui).length} khách chưa gửi tin.` : ''}</p>${hang}
    ${kin.map(x => `<p class="luuy">${h(x.ten)}: lịch đã kín đêm ${x.dem.map(k => dm(tuIso(k))).join(', ')} nhưng sổ chưa có đơn. Anh nhập đơn bên Linh thì Thảo mới thấy khách.</p>`).join('')}
    ${thieu ? `<p class="luuy">${thieu} đơn trong sổ thiếu ngày nhận hoặc ngày trả nên có thể chưa xếp đúng chỗ.</p>` : ''}
    <div style="margin-top:10px">${ds.map(theThao).join('') || '<p class="mo" style="margin-top:14px">Sổ không có khách nào trong nhóm này.</p>'}</div>
    <p class="mo nho" style="margin-top:16px">Ngày khách đến, từ 14h đơn tự rời Arrivals sang nhóm kế. Dấu đã gửi chỉ lưu trên máy đang dùng.</p>`);
}
// Dòng nhắc ở trang chủ: khách chưa gửi tin, theo từng phần
function nhacThao() {
  if (!maBK()) return '';
  setTimeout(taiThao, 0);
  const co = PHAN_THAO.map(([k, , v]) => [k, v, donPhan(k).filter(chuaGui).length]).filter(x => x[2]);
  if (!co.length) return '';
  return `<button class="mucdong" onclick="moThao('${co[0][0]}')">${av(4)}<span class="g"><b>${co.map(([, v, n]) => `${n} khách ${v.toLowerCase()}`).join(', ')}</b><small>Chưa gửi tin, bấm để xem tin soạn sẵn</small></span></button>`;
}
