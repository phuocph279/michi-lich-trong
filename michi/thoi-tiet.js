// Dự báo thời tiết trung tâm Đà Lạt, khoảng 9 ngày tới. Nguồn: MET Norway (CC BY 4.0), phải ghi nguồn khi hiện dự báo.
// Chỉ gửi đi tọa độ thành phố, không gửi thông tin khách. Theo quy định của nguồn: không hỏi lại trước giờ Expires, không thêm header riêng.
const API_TT = 'https://api.met.no/weatherapi/locationforecast/2.0/complete?lat=11.94&lon=108.44&altitude=1500';
const BUOI_TT = ['đêm', 'sáng', 'chiều', 'tối']; // 1-6h, 7-12h, 13-18h, 19-0h
let tt = null, ttDangTai = false, ttThu = 0;
try { tt = JSON.parse(localStorage.getItem('michi-tt') || 'null'); } catch (e) { }

const gioVN = t => new Date(new Date(t).getTime() + 7 * 3600e3); // đọc bằng getUTC...
// Gom dự báo theo ngày Việt Nam: nhiệt độ thấp nhất, cao nhất, lượng mưa từng buổi
function gomTT(ds) {
  const ngay = {};
  ds.forEach((x, i) => {
    const sau = ds[i + 1]; if (!sau) return;
    const gio = (new Date(sau.time) - new Date(x.time)) / 3600e3, k = gio <= 1 ? x.data.next_1_hours : x.data.next_6_hours, d = gioVN(new Date(x.time).getTime() - 3600e3);
    const n = ngay[d.toISOString().slice(0, 10)] ??= { min: 99, max: -99, mua: [0, 0, 0, 0], buoi: [0, 0, 0, 0], giong: false };
    const o = x.data.instant.details.air_temperature, b = Math.floor(d.getUTCHours() / 6);
    n.min = Math.min(n.min, o); n.max = Math.max(n.max, o); n.buoi[b] += Math.min(gio, 6);
    if (gio > 1 && k?.details) { n.min = Math.min(n.min, k.details.air_temperature_min ?? o); n.max = Math.max(n.max, k.details.air_temperature_max ?? o); }
    if (k) { n.mua[b] += k.details?.precipitation_amount || 0; if (/thunder/.test(k.summary?.symbol_code || '')) n.giong = true; }
  });
  return ngay;
}
async function taiTT() {
  if (ttDangTai || document.visibilityState !== 'visible' || tt && Date.now() < tt.het || Date.now() - ttThu < 10 * 60e3) return;
  ttDangTai = true; ttThu = Date.now();
  try {
    const r = await fetch(API_TT); if (!r.ok) throw 0;
    const j = await r.json(), het = Date.parse(r.headers.get('Expires')) || 0;
    tt = { luc: Date.now(), het: Math.max(het, Date.now() + 60 * 60e3), ngay: gomTT(j.properties.timeseries) };
    try { localStorage.setItem('michi-tt', JSON.stringify(tt)); } catch (e) { }
    if (man === 'thao') veLaiNen();
  } catch (e) { } // mất mạng thì giữ bản cũ, 10 phút sau thử lại
  ttDangTai = false;
}
// Dự báo quá 12 tiếng coi như không có, để không gửi khách tin cũ. Ngày chỉ có vài giờ dự báo cũng bỏ.
function ngayTT(k) {
  const n = tt && Date.now() - tt.luc < 12 * 3600e3 && tt.ngay[k]; if (!n) return null;
  if (k !== iso(homNay()) && (!n.buoi[1] || !n.buoi[2] || !n.buoi[3])) return null;
  const tong = n.mua.reduce((a, b) => a + b, 0), b = n.mua.map((x, i) => [x, i]).filter(x => x[0] >= 0.5).map(x => BUOI_TT[x[1]]);
  return { ...n, tong, buoiMua: b, chu: n.giong && b.length ? 'Mưa giông' : tong >= 20 ? 'Mưa to' : tong >= 5 ? 'Mưa vừa' : b.length ? 'Mưa nhỏ' : tong >= 0.2 ? 'Ít mưa' : 'Khô ráo' };
}
const doTT = n => `${Math.round(n.min)}–${Math.round(n.max)}°C`;
// Lời thời tiết cho khách từ ngày a đến ngày b, chỉ nói những ngày đã có dự báo
function loiTT(a, b) {
  const hn = iso(homNay()), ds = [];
  for (let k = a < hn ? hn : a, i = 0; k <= b && i < 5; k = iso(congNgay(tuIso(k), 1)), i++) { const n = ngayTT(k); if (n) ds.push([k, n]); else break; }
  if (!ds.length) return '';
  const mua = ds.some(x => x[1].buoiMua.length), lanh = Math.min(...ds.map(x => x[1].min)) < 16;
  const dan = [lanh && 'áo ấm vì tối và sáng sớm lạnh', mua && 'dù hoặc áo mưa'].filter(Boolean).join(', ');
  return ['🌤️ Dự báo thời tiết Đà Lạt (nguồn MET Norway):', ...ds.map(([k, n]) => `• ${THU_DAI[tuIso(k).getDay()]} ${dm(tuIso(k))}: ${doTT(n)}, ${n.chu.toLowerCase()}${n.buoiMua.length ? ' ' + n.buoiMua.join(', ') : ''}`), dan && `Mình nhớ mang ${dan} nha.`].filter(Boolean).join('\n');
}
function veTT() {
  setTimeout(taiTT, 0);
  const ds = Array.from({ length: 7 }, (_, i) => iso(congNgay(homNay(), i))).map(k => [k, ngayTT(k)]).filter(x => x[1]);
  if (!ds.length) return `<p class="mo nho" style="margin-top:12px">${ttDangTai || !ttThu ? 'Đang lấy dự báo thời tiết…' : 'Chưa lấy được dự báo thời tiết, app sẽ tự thử lại.'}</p>`;
  const l = new Date(tt.luc);
  return `<details class="thoitiet" ${ttMo ? 'open' : ''} ontoggle="ttMo=this.open"><summary>Đà Lạt hôm nay ${ds[0][0] === iso(homNay()) ? `${doTT(ds[0][1])}, ${ds[0][1].chu.toLowerCase()}` : 'và các ngày tới'}</summary>
    ${ds.map(([k, n]) => `<div class="mucdong"><span class="g"><b>${THU_DAI[tuIso(k).getDay()]} ${dm(tuIso(k))}</b><small>${n.chu}${n.buoiMua.length ? ' ' + n.buoiMua.join(', ') : ''}</small></span><span>${doTT(n)}</span></div>`).join('')}
    <p class="mo nho">Lấy lúc ${pad(l.getHours())}:${pad(l.getMinutes())}, ${dm(l)}. Hôm nay chỉ tính các giờ còn lại. Nguồn: <a href="https://api.met.no/" target="_blank" rel="noopener">MET Norway</a>, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>, MiChi gom theo ngày.</p></details>`;
}
let ttMo = false;
