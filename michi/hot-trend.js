// Địa điểm và sự kiện đang được nhắc nhiều ở Đà Lạt, cho phòng Thảo. Mỗi dòng có nguồn và ngày đăng.
// Sự kiện tự ẩn sau ngày kết thúc. Khách chỉ nhận sự kiện trùng những ngày khách ở.
// Địa điểm: Google Maps không báo đóng cửa, đánh giá từ 4,0 (kiểm tra ngày HOT_NGAY). Km: đường xe từ [Cottage, Maison], © OpenStreetMap, OSRM.
// Đã loại: Azulik Hill, Hana Land (đóng vĩnh viễn), Yooberi (tạm đóng), Lạc Tiên Giới, Dalat Wonderland (dưới 4,0), Mongo Land (nhiều khách chê trên Tripadvisor), Lumiere (không thấy trên Google Maps).
const HOT_NGAY = '2026-12-29';
const HOT_SK = [
  { ten: 'Đêm nhạc chào năm mới 2027', tu: '2026-12-31', den: '2026-12-31', o: 'Quảng trường Lâm Viên', ta: 'nhóm nhảy từ 18h, bế mạc Festival Hoa và ca nhạc từ khoảng 20h, dự kiến có pháo hoa tầm thấp', luuY: 'Tối đó khu hồ Xuân Hương rất đông, mình nên đi sớm nha.', nguon: 'Tạp chí Hàng không, 29/12/2026', link: 'https://tapchihangkhong.vn/countdown-chao-2027-voi-nhieu-man-trinh-dien-dac-sac-tai-festival-hoa-da-lat-d16154.html' },
  { ten: 'Không gian hoa Festival', tu: '2026-12-17', den: '2027-01-03', o: 'quanh hồ Xuân Hương và các công viên trung tâm', ta: 'đi dạo, chụp hình với hoa', nguon: 'Tạp chí Hàng không, 29/12/2026', link: 'https://tapchihangkhong.vn/countdown-chao-2027-voi-nhieu-man-trinh-dien-dac-sac-tai-festival-hoa-da-lat-d16154.html' },
  { ten: 'Phiên chợ Rau - Hoa', tu: '2026-12-24', den: '2027-01-03', o: 'đài phun nước, quảng trường Lâm Viên', ta: 'xem và mua rau, hoa Đà Lạt', nguon: 'Đà Lạt Đây, 14/12/2026', link: 'https://dalatday.com/blog/festival-hoa-da-lat-2026/' },
  { ten: 'Không gian đặc sản Đà Lạt', tu: '2026-12-20', den: '2027-02-14', o: 'công viên Xuân Hương', ta: 'nếm thử và mua đặc sản', nguon: 'Đà Lạt Đây, 14/12/2026', link: 'https://dalatday.com/blog/festival-hoa-da-lat-2026/' }
];
const HOT_CHO = [
  { ten: 'Chuyến Tàu Hoàng Hôn BBQ', o: 'đường Huỳnh Tấn Phát', ta: 'quán nướng, chụp hình với đường tàu', xe: [9.5, 9.9], vi: 'Đơn vị này vừa mở điểm check-in đường hoa trên tuyến tàu Đà Lạt - Trại Mát ngày 04/12/2026.', nguon: 'Báo Lâm Đồng, 04/12/2026', link: 'https://baolamdong.vn/khai-truong-diem-check-in-moi-tren-tuyen-duong-sat-da-lat-trai-mat-477108.html' },
  { ten: 'Lời Của Gió', o: 'đường Huỳnh Tấn Phát', ta: 'cà phê ngắm hoàng hôn và thung lũng đèn', xe: [9, 9.4], vi: 'Được nhắc nhiều trên TikTok.', nguon: 'TikTok, không rõ ngày', link: 'https://www.tiktok.com/discover/qu%C3%A1n-cafe-l%E1%BB%9Di-c%E1%BB%A7a-gi%C3%B3-%C4%91%C3%A0-l%E1%BA%A1t?lang=en' },
  { ten: 'Mountain Chill', o: '118 Hùng Vương', ta: 'cà phê view núi', xe: [7.3, 7.7], vi: 'Được nhắc nhiều trên TikTok.', nguon: 'TikTok, không rõ ngày', link: 'https://www.tiktok.com/discover/mountain-chill-%C4%91%C3%A0-l%E1%BA%A1t-menu' },
  { ten: 'Cao Nguyên Hoa Đà Lạt', o: 'phường Cam Ly', ta: 'vườn hoa, khu trò chơi và đường đua xe kiểu Mario Kart, có vé', xe: [9.9, 12.4], vi: 'Đường đua xe được chia sẻ nhiều trên TikTok.', nguon: 'ATH Hospitality, bài năm 2026', link: 'https://athhospitality.com/nhung-dia-diem-vui-choi-dang-hot-o-da-lat-2026/' },
  { ten: 'Marché Beer Garden', o: 'tầng thượng Chợ Đà Lạt', ta: 'đồ nướng, bia và nhạc sống buổi tối', xe: [0.9, 4], vi: 'Mở từ 30/04/2025, vẫn được nhắc nhiều trong năm 2026.', nguon: 'Thích Đà Lạt, 16/03/2026', link: 'https://thichdalat.net/marche-da-lat/' }
];
let hotMo = false;
const hotCu = () => Math.round((homNay() - tuIso(HOT_NGAY)) / 864e5);
const hotHan = s => s.tu === s.den ? `tối ${dm(tuIso(s.den))}` : `đến hết ${dm(tuIso(s.den))}`;
// Tin gửi khách theo ngày ở. Danh sách địa điểm quá 60 ngày thì không gửi nữa.
function loiHot(d) {
  const hn = iso(homNay()), tu = d.den > hn ? d.den : hn, den = d.di || d.den, n = DIEM_NHA.indexOf(d.can);
  const sk = HOT_SK.filter(s => s.tu <= den && s.den >= tu), cho = hotCu() > 60 ? [] : HOT_CHO;
  return [
    sk.length && ['🎉 Sự kiện dịp mình ở:', ...sk.map(s => `• ${s.ten}, ${s.o} (${hotHan(s)}): ${s.ta}${s.luuY ? `. ${s.luuY}` : ''}`)].join('\n'),
    cho.length && ['🔥 Chỗ đang được nhắc nhiều:', ...cho.map(x => `• ${x.ten}, ${x.o}${n < 0 ? '' : ` (${kmChu(x.xe[n])})`}: ${x.ta}`)].join('\n')
  ].filter(Boolean).join('\n\n');
}
function veHot() {
  const hn = iso(homNay()), sk = HOT_SK.filter(s => s.den >= hn);
  const dong = (x, phai, y) => `<div class="mucdong"><span class="g"><b>${h(x.ten)}</b><small>${h(x.o)}, ${h(x.ta)}${y ? `. ${h(y)}` : ''}</small><small><a href="${h(x.link)}" target="_blank" rel="noopener">Nguồn: ${h(x.nguon)}</a></small></span><span style="white-space:nowrap">${phai}</span></div>`;
  return `<details class="thoitiet" ${hotMo ? 'open' : ''} ontoggle="hotMo=this.open"><summary>Đang hot ở Đà Lạt</summary>
    ${hotCu() > 30 ? `<p class="luuy">Danh sách đã ${hotCu()} ngày chưa cập nhật. Anh nhắn Thảo "Cập nhật hot trend".${hotCu() > 60 ? ' Tin gửi khách tạm bỏ phần địa điểm.' : ''}</p>` : ''}
    ${sk.length ? `<h3>🎉 Sự kiện</h3>${sk.map(s => dong(s, hotHan(s))).join('')}` : ''}
    <h3>🔥 Địa điểm</h3>${HOT_CHO.map(x => dong(x, x.xe.map(kmChu).join(' / '), x.vi)).join('')}
    <p class="mo nho">Số km là đường xe từ Cottage / Maison, ước tính theo © OpenStreetMap. Kiểm tra ngày ${dm(tuIso(HOT_NGAY))}.</p></details>`;
}
