// Giao việc cho 5 phòng: việc lưu ở tab "Việc" của Sheet Trạm Fanpage, máy nào mở app cũng thấy như nhau.
// Claude trên laptop lấy việc về làm (giao-viec/HUONG-DAN.md). Khoa viết bài ở dạng Nháp, các bạn khác trả lời bằng chữ ngay tại đây, không ghi sổ, không nhắn khách.
const GIO_LAM = '9h, 13h và 20h';
// Theo thứ tự NGUOI: việc mẫu và câu gợi ý của từng bạn
const VIEC_MAU = [
  ['Ví dụ: lên danh sách việc cần chuẩn bị cho Tết', ['Tóm tắt việc cần làm tuần này của các phòng', 'Phòng nào đang chậm việc, nên xử lý gì trước?', 'Lên danh sách việc chuẩn bị cho Tết']],
  ['Ví dụ: viết 3 bài về Cottage cho nhóm gia đình', ['Viết 3 bài về MiChi Cottage', 'Viết 3 bài về MiChi Maison', 'Viết bài cho các ngày còn trống trong 7 ngày tới', 'Đọc lại bài nháp tuần này, viết cho cuốn hơn', 'Lấy lịch trống mới nhất, viết bài căn trống cuối tuần này']],
  ['Ví dụ: soạn tin báo căn trống cho nhóm 10 người, cuối tuần này', ['Soạn tin giới thiệu các căn còn trống cuối tuần này', 'Soạn câu trả lời khi khách chê giá cao', 'Soạn tin hỏi thăm khách cũ, mời quay lại']],
  ['Ví dụ: tháng này khoản chi nào đang cao?', ['Nhận xét doanh thu và chi phí tháng này', 'Khoản nào trong sổ đang thiếu hoặc bất thường?', 'Gợi ý cách tăng lợi nhuận tháng này']],
  ['Ví dụ: soạn trả lời khách than phòng lạnh', ['Soạn tin xin đánh giá cho khách vừa trả phòng', 'Soạn trả lời khi khách phàn nàn phòng lạnh', 'Soạn tin xin lỗi khi mất nước nóng']]];
let dsViec = null, viecLoi = '', dangGiao = false, traLoiNhap = {}, viecMoHet = false;
const nhapO = {}, idO = {};   // chữ gõ dở và mã việc của từng bạn
let suaBai = null, nhapCu = '';   // đang nhờ sửa bài nào; chữ anh gõ dở trước đó được giữ lại
try { dsViec = JSON.parse(localStorage.getItem('michi-dsviec')); } catch (e) { }
const aiViec = v => Math.max(0, NGUOI.findIndex(p => p.hinh === (v.nguoi || 'khoa')));
const viecCua = (tt, i) => (dsViec || []).filter(v => v.trangThai === tt && (i === undefined || aiViec(v) === i));
const maViec = () => 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
function lucViec(s) {
  const d = new Date(s); if (!s || isNaN(d)) return '';
  const p = Math.floor((Date.now() - d) / 6e4), g = `${d.getHours()}:${pad(d.getMinutes())}`;
  return p < 1 ? 'vừa rồi' : p < 60 ? `${p} phút trước` : iso(d) === iso(homNay()) ? `${g} hôm nay` : `${g} ngày ${dm(d)}`;
}
const loiViec = e => /Lệnh không hợp lệ/.test(e.message) ? 'Phần lưu việc chưa bật trên Google.' : e.message;
function ganViec(v) { const i = (dsViec = dsViec || []).findIndex(x => x.id === v.id); i >= 0 ? dsViec[i] = v : dsViec.push(v); nhoViec(); }
function nhoViec() { try { localStorage.setItem('michi-dsviec', JSON.stringify(dsViec)); } catch (e) { } }
async function taiViec() {
  try { dsViec = (await goi('viecTai')).viec; viecLoi = ''; nhoViec(); } catch (e) { viecLoi = loiViec(e); }
  if (man === 'giao' || man === 'nha') veLaiNen();
}

const tomViec = () => Object.fromEntries((dsViec || []).map(v => [v.id, v.trangThai + v.lan]));
function tinViec(cu) {
  const moi = (dsViec || []).filter(v => cu[v.id] && cu[v.id] !== v.trangThai + v.lan), co = tt => moi.find(v => v.trangThai === tt), ten = v => NGUOI[aiViec(v)].ten;
  return co('hoi') ? ten(co('hoi')) + ' cần anh trả lời một câu' : co('xong') ? ten(co('xong')) + ' vừa làm xong việc anh giao' : co('dang') ? ten(co('dang')) + ' bắt đầu làm' : '';
}

async function giaoViec() {
  const ai = phongAi, sua = ai === 1 ? suaBai : null, t = (nhapO[ai] || '').trim(); if (dangGiao) return;
  if (!t) { toast(sua ? 'Gõ cho Khoa biết cần sửa gì nhé' : 'Gõ việc cần làm trước nhé', 'loi'); return $('#viecmoi').focus(); }
  dangGiao = true; idO[ai] = idO[ai] || maViec(); veLai();
  try {
    ganViec((await goi('viecGiao', { id: idO[ai], nguoi: NGUOI[ai].hinh, noiDung: t, suaBai: sua?.id || '' })).viecMoi);
    idO[ai] = ''; nhapO[ai] = sua ? nhapCu : ''; if (sua) { suaBai = null; nhapCu = ''; }
    toast('Đã giao cho ' + NGUOI[ai].ten, 'tot');
  } catch (e) { toast('Chưa giao được: ' + loiViec(e), 'loi'); }
  dangGiao = false; veLai();
}
async function traLoiViec(id) {
  const t = (traLoiNhap[id] || '').trim(); if (!t) { toast('Gõ câu trả lời trước nhé', 'loi'); return document.getElementById('tl-' + id)?.focus(); }
  const n = document.getElementById('ntl-' + id); if (n) n.disabled = true;
  try { ganViec((await goi('viecTraLoi', { id, traLoi: t })).viecMoi); delete traLoiNhap[id]; toast('Đã trả lời, việc sẽ được làm tiếp', 'tot'); }
  catch (e) { toast('Chưa gửi được: ' + loiViec(e), 'loi'); }
  veLai();
}
async function boViec(id) {
  if (!confirm('Bỏ việc này? Việc sẽ không được làm nữa.')) return;
  try { ganViec((await goi('viecBo', { id })).viecMoi); toast('Đã bỏ việc'); } catch (e) { toast('Chưa bỏ được: ' + loiViec(e), 'loi'); taiViec(); }
  veLai();
}
function nhoSua(id) {
  const b = baiViet.find(x => x.id === id); phongAi = 1;
  if (!suaBai) nhapCu = nhapO[1] || '';
  suaBai = { id: b.id, ten: dongTen(b) }; nhapO[1] = ''; idO[1] = '';
  moMan('giao'); $('#viecmoi').focus();
}
function thoiSua() { suaBai = null; nhapO[1] = nhapCu; nhapCu = ''; idO[1] = ''; veLai(); }
function goViec(t) { nhapO[phongAi] = t; idO[phongAi] = ''; }
function giaoCho(i) { phongAi = i; moMan('giao'); }
async function chepViec(id) { const v = dsViec.find(x => x.id === id); if (v) toast(await chep(v.ketQua) ? 'Đã chép' : 'Máy không cho chép', ''); }

function theViec(v) {
  const ten1 = NGUOI[aiViec(v)].ten, id = h(v.id), hoi = v.hoiDap || [], cuoi = hoi[hoi.length - 1], ten = { cho: 'Chờ làm', dang: 'Đang làm', hoi: 'Cần trả lời', xong: 'Xong' }[v.trangThai];
  const mau = { cho: '', dang: 'duyet', hoi: 'loi', xong: 'da-dang' }[v.trangThai], sua = v.suaBai && baiViet.find(b => b.id === v.suaBai);
  const bai = (v.bai || []).map(x => baiViet.find(b => b.id === x)).filter(Boolean);
  return `<article class="viec"><div class="vdau"><b>${h(v.noiDung)}</b><span class="badge ${mau}">${ten}</span></div>
    ${v.suaBai ? `<p class="mo nho">Sửa bài: ${sua ? h(dongTen(sua)) : 'bài đã xóa'}</p>` : ''}
    <p class="mo nho">${v.trangThai === 'xong' ? 'Xong ' + lucViec(v.capNhat) : v.trangThai === 'dang' ? ten1 + ' nhận ' + lucViec(v.nhanLuc) : 'Giao ' + lucViec(v.taoLuc)}</p>
    ${v.trangThai === 'hoi' && cuoi ? `<label class="hoi" for="tl-${id}">${h(cuoi.hoi)}</label><textarea id="tl-${id}" placeholder="Trả lời ${ten1}" oninput="traLoiNhap['${id}']=this.value">${h(traLoiNhap[v.id] || '')}</textarea>
      <div class="haih"><button class="chinhto c" id="ntl-${id}" onclick="traLoiViec('${id}')">Gửi trả lời</button><button class="chinhto" onclick="boViec('${id}')">Bỏ việc</button></div>` : ''}
    ${v.trangThai === 'cho' ? `${cuoi ? `<p class="nho">Anh đã trả lời: ${h(cuoi.dap)}</p>` : ''}<button class="chipto" onclick="boViec('${id}')">Bỏ việc</button>` : ''}
    ${v.trangThai === 'xong' ? `${v.ketQua.length > 420 ? `<details class="kq"><summary>${h(v.ketQua.slice(0, 110).trim())}… <u>Xem hết</u></summary><div>${h(v.ketQua)}</div></details>` : `<div class="kq">${h(v.ketQua)}</div>`}${v.nguoi && v.nguoi !== 'khoa' ? `<button class="chipto" onclick="chepViec('${id}')">Chép</button>` : ''}${bai.map(b => `<button class="mucdong" onclick="docBai('${h(b.id)}')"><span class="g"><b>${h(dongTen(b))}</b><small>${nhanNgay(b)}, ${h(b.gio)}</small></span>${theBai(b)}</button>`).join('')}` : ''}</article>`;
}
function veGiao() {
  const i = phongAi, p = NGUOI[i], sua = i === 1 ? suaBai : null, moi = tt => viecCua(tt, i).slice().reverse(), hoi = moi('hoi'), xong = moi('xong');
  const khoi = (t, ds) => ds.length ? `<h3>${t}</h3>${ds.map(theViec).join('')}` : '';
  return `<div class="than dau1 doc"><h2>Giao việc</h2><p class="mo">Chọn người, nói việc cần làm.</p>
    <div class="nguoi">${NGUOI.map((p, k) => { const n = viecCua('hoi', k).length; return `<button aria-pressed="${i === k}" onclick="phongAi=${k};viecMoHet=false;veLai()">${av(k)}${p.ten}${n ? `<i class="cham" aria-label="${n} việc cần trả lời">${n}</i>` : ''}</button>`; }).join('')}</div>
    ${khoi(p.ten + ' cần anh trả lời', hoi)}
    ${hoi.length ? '<h3>Giao việc mới</h3>' : ''}
    ${sua ? `<div class="suabai"><span><small>Sửa bài</small><b>${h(sua.ten)}</b></span><button class="chipto" onclick="thoiSua()">Thôi sửa</button></div>` : ''}
    <textarea id="viecmoi" maxlength="2000" aria-label="Việc cần làm" placeholder="${sua ? 'Ví dụ: viết ngắn lại, câu mở đầu vui hơn' : VIEC_MAU[i][0]}" oninput="goViec(this.value)" ${dangGiao ? 'disabled' : ''}>${h(nhapO[i] || '')}</textarea>
    ${sua ? '' : `<div class="goiy">${VIEC_MAU[i][1].map(g => `<button class="chipto" onclick="goViec(this.textContent);veLai()">${g}</button>`).join('')}</div>`}
    <button class="chinhto c" style="margin-top:16px" onclick="giaoViec()" ${dangGiao ? 'disabled' : ''}>${dangGiao ? 'Đang giao…' : 'Giao cho ' + p.ten}</button>
    <p class="mo nho" style="margin-top:10px">${i === 1 ? 'Khoa viết bài ở dạng Nháp cho anh duyệt.' : p.ten + ' trả kết quả ngay tại đây, không tự ghi sổ hay nhắn khách.'} Làm lúc ${GIO_LAM}, khi laptop và Claude đang mở. Cần gấp thì nhắn Claude “làm việc đang chờ”.</p>
    ${i === 1 ? '' : '<p class="mo nho">Đừng ghi tên đầy đủ hay số điện thoại của khách vào đây.</p>'}
    ${viecLoi ? `<p class="baoloi" style="margin-top:12px">${h(viecLoi)}${dsViec ? ' Danh sách dưới đây có thể đã cũ.' : ''}</p>` : ''}
    ${khoi('Đang làm', moi('dang'))}${khoi('Chờ làm', viecCua('cho', i))}${khoi('Đã xong', viecMoHet ? xong : xong.slice(0, 5))}
    ${!viecMoHet && xong.length > 5 ? `<button class="chinhto" style="margin-top:12px" onclick="viecMoHet=true;veLai()">Xem thêm ${xong.length - 5} việc đã xong</button>` : ''}</div>`;
}
function nhacViec() {
  return NGUOI.map((p, i) => { const n = viecCua('hoi', i).length; return n ? `<button class="mucdong" onclick="giaoCho(${i})">${av(i)}<span class="g"><b>${p.ten} hỏi lại ${n} việc</b><small>Trả lời thì ${p.ten} mới làm tiếp</small></span></button>` : ''; }).join('');
}
// Nút Giao việc ở đầu mỗi phòng
function ganNutGiao() {
  const i = { mai: 0, phong: 1, linh: 2, minh: 3, thao: 4 }[man], e = document.querySelector('#noiDung .phong');
  if (e && i !== undefined) e.insertAdjacentHTML('beforeend', `<button class="giaoday" onclick="giaoCho(${i})">Giao việc</button>`);
}
