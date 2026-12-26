// Menyambungkan grafik nyata kepada permainan dari luar. Tiada fail di bawah web/ yang diubah.
// /?asal=1 mematikan semua grafik baharu, supaya gambar sebelum dan selepas boleh dibandingkan.
const asal = new URLSearchParams(location.search).get('asal') === '1';
window.Percubaan = { asal };
