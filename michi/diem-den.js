// Điểm đến trong bán kính 5km quanh Cottage và Maison, cho phòng Thảo.
// Mỗi dòng: tên, loại, địa chỉ, mô tả, [km đường xe từ Cottage, từ Maison]. null = ngoài bán kính 5km (đường chim bay).
// Chọn 29/12/2026: có bài viết giới thiệu hoặc là điểm quen thuộc, Google Maps không báo đóng cửa, điểm đánh giá từ 4,0. Khoảng cách: OpenStreetMap, OSRM.
// Đã loại: Hana Land (đóng vĩnh viễn), Yooberi (tạm đóng), Thác Cam Ly, Lẩu bò Quán Gỗ, Nem nướng Bà Hùng, An Sơn Hồ (dưới 4,0).
const DIEM_NGAY = '2026-12-29';
const DIEM_LOAI = [['choi', '📸 Chỗ chơi'], ['cafe', '☕ Cà phê'], ['an', '🍲 Ăn uống']];
const DIEM_NHA = ['MiChi Cottage', 'MiChi Maison'];
const DIEM_DEN = [
  ['Chợ Đà Lạt', 'choi', 'Khu Hòa Bình', 'khu chợ và chợ đêm, mua đặc sản, ăn vặt', [0.9, 4.0]],
  ['Hồ Xuân Hương', 'choi', 'Trung tâm', 'đi dạo, đạp vịt', [1.8, 3.4]],
  ['Nhà thờ Con Gà', 'choi', '15 Trần Phú', 'nhà thờ cổ, chụp hình đẹp', [0.9, 4.3]],
  ['Crazy House', 'choi', '3 Huỳnh Thúc Kháng', 'ngôi nhà kiến trúc lạ, có vé', [0.9, 3.9]],
  ['Dinh III Bảo Đại', 'choi', '1 Triệu Việt Vương', 'dinh thự xưa của vua Bảo Đại, có vé', [1.9, 4.5]],
  ['Ga Đà Lạt', 'choi', '1 Quang Trung', 'nhà ga cổ, chụp hình với tàu', [2.6, 5.3]],
  ['Nhà thờ Domaine de Marie', 'choi', '1 Ngô Quyền', 'nhà thờ màu hồng, yên tĩnh', [1.3, 1.8]],
  ['Vườn hoa thành phố', 'choi', '2 Trần Nhân Tông', 'nhiều loại hoa, có vé', [2.6, 2.9]],
  ['Thiền viện Vạn Hạnh', 'choi', '142 Phù Đổng Thiên Vương', 'tượng Phật vàng lớn', [3.7, 3.0]],
  ['Thung lũng Tình Yêu', 'choi', '3-5-7 Mai Anh Đào', 'công viên hoa và hồ, có vé', [5.8, 2.8]],
  ['Là Việt Coffee', 'cafe', '200 Nguyễn Công Trứ', 'xưởng rang cà phê, chỗ rộng', [2.7, 0.8]],
  ['Onion Coffee & Pastry', 'cafe', '278/2 Phù Đổng Thiên Vương', 'khu Làng Đất Sét, bánh ngọt', [4.7, 2.2]],
  ['Horizon Coffee', 'cafe', '31/6 đường 3/4', 'view rừng thông', [3.2, 6.3]],
  ['Cafe Tùng', 'cafe', '6 Khu Hòa Bình', 'quán xưa, không gian hoài cổ', [1.1, 3.5]],
  ['Kimochi Coffee', 'cafe', '2/4 Trần Quang Diệu', 'mở cả ngày đêm', [4.7, 6.4]],
  ['Đà Lạt View', 'cafe', '49 Khe Sanh', 'cà phê và quán ăn, sân vườn rộng', [4.1, 7.0]],
  ['Lululola', 'cafe', 'Đường 3/4', 'ngắm hoàng hôn, có đêm nhạc', [3.9, 7.0]],
  ['Lẩu gà lá é Tao Ngộ (đường 3/4)', 'an', '14 đường 3/4', 'lẩu gà lá é, hợp nhóm đông', [2.3, 5.4]],
  ['Lẩu gà lá é Tao Ngộ (Phù Đổng)', 'an', '78 Phù Đổng Thiên Vương', 'lẩu gà lá é, hợp nhóm đông', [3.2, 2.5]],
  ['Trên Đỉnh Đồi Trăng', 'an', '27K Ngô Thì Sỹ', 'gà nướng cơm lam', [1.8, 4.3]],
  ['Cơm niêu Như Ngọc', 'an', '1/18 Hồ Tùng Mậu', 'cơm niêu, hợp gia đình', [1.3, 4.7]],
  ['Bánh căn Lệ', 'an', '27/44 Yersin', 'bánh căn, ăn sáng', [2.4, 5.0]],
  ['Bánh mì xíu mại Cô Hồng', 'an', '72 Yersin', 'bánh mì xíu mại, ăn sáng', [2.4, 5.0]],
  ['Bánh ướt lòng gà Hằng', 'an', '39 Đồng Tâm', 'bánh ướt lòng gà', [1.2, 3.7]],
  ['Bánh tráng nướng Dì Đinh', 'an', '26 Hoàng Diệu', 'bánh tráng nướng, bán từ 13h', [0.8, 3.1]]
];
let diemMo = false, diemNha = 0;
const kmChu = k => String(k).replace('.', ',') + 'km';
const diemGan = (nha, loai) => DIEM_DEN.filter(x => x[1] === loai && x[4][nha] !== null).sort((a, b) => a[4][nha] - b[4][nha]);
// Tin gửi khách: vài điểm gần nhất mỗi loại. Căn chưa có danh sách thì trả về rỗng.
function loiDiem(can) {
  const n = DIEM_NHA.indexOf(can); if (n < 0) return '';
  return DIEM_LOAI.map(([k, t]) => [`${t}:`, ...diemGan(n, k).slice(0, 3).map(x => `• ${x[0]}, ${x[2]} (${kmChu(x[4][n])}): ${x[3]}`)].join('\n')).join('\n\n');
}
function veDiem() {
  const cu = Math.round((homNay() - tuIso(DIEM_NGAY)) / 864e5);
  return `<details class="thoitiet" ${diemMo ? 'open' : ''} ontoggle="diemMo=this.open"><summary>Điểm đến gần nhà, trong 5km</summary>
    <div class="nuts">${DIEM_NHA.map((t, i) => `<button class="chinhto ${diemNha === i ? 'c' : ''}" aria-pressed="${diemNha === i}" onclick="diemNha=${i};veLai()">${t}</button>`).join('')}</div>
    ${cu > 60 ? `<p class="luuy">Danh sách kiểm tra đã ${cu} ngày, có thể có quán đóng cửa. Anh nhờ Thảo cập nhật lại.</p>` : ''}
    ${DIEM_LOAI.map(([k, t]) => `<h3>${t}</h3>${diemGan(diemNha, k).map(x => `<a class="mucdong" style="text-decoration:none;color:inherit" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${x[0].replace(/ \(.*/, '')} ${x[2]} Đà Lạt`)}" target="_blank" rel="noopener"><span class="g"><b>${h(x[0])}</b><small>${h(x[2])}, ${h(x[3])}</small></span><span>${kmChu(x[4][diemNha])}</span></a>`).join('')}`).join('')}
    <p class="mo nho">Bấm vào điểm để mở Google Maps. Kiểm tra ngày ${dm(tuIso(DIEM_NGAY))}. Số km là đường xe chạy, ước tính theo © OpenStreetMap.</p></details>`;
}
