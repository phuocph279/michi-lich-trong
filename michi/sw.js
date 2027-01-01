// Lưu sẵn khung app để mở nhanh. Dữ liệu bài viết luôn lấy mới từ Google khi có mạng.
var BAN = 'michi-chung-v29';
var KHUNG = ['./', './index.html', './manifest.webmanifest', './app.css', './fanpage.js', './linh.js', './xac-nhan.js', './booking.js', './doc-booking.js', './can-moi.js', './tim-phong.js', './minh.js', './thoi-tiet.js', './diem-den.js', './hot-trend.js', './thao.js', './mai.js', './viec.js', './khung.js', './nha.js', './nha3d.css', './nha3d.js', './three.min.js', './hinh/mai.webp', './hinh/khoa.webp', './hinh/linh.webp', './hinh/minh.webp', './hinh/thao.webp', './hinh/mai-dau.webp', './hinh/khoa-dau.webp', './hinh/linh-dau.webp', './hinh/minh-dau.webp', './hinh/thao-dau.webp', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(BAN).then(function (c) { return c.addAll(KHUNG); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf('michi-chung-') === 0 && k !== BAN; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(function (res) {
    var copy = res.clone();
    caches.open(BAN).then(function (c) { c.put(e.request, copy); });
    return res;
  }).catch(function () {
    return caches.match(e.request).then(function (r) { return r || caches.match('./index.html'); });
  }));
});
