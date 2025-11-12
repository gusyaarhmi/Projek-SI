const express = require("express");
const router = express.Router();
const db = require("../config/database");
const { ensureAuthenticated } = require("../middleware/auth");

// Tanggal sekarang dalam format lokal
const tanggalHariIni = new Date().toLocaleString("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: true,
});

router.get("/", ensureAuthenticated, (req, res) => {
  db.query("SELECT SUM(jumlah) AS totalBarang FROM barang", (err, results) => {
    if (err) throw err;
    const totalBarang = results[0].totalBarang || 0;

    db.query(
      'SELECT COUNT(*) AS totalDipinjam FROM peminjaman WHERE status = "dipinjam"',
      (err, results) => {
        if (err) throw err;
        const totalDipinjam = results[0].totalDipinjam || 0;

        db.query(
          'SELECT COUNT(*) AS totalRusak FROM barang WHERE kondisi LIKE "%rusak%"',
          (err, results) => {
            if (err) throw err;
            const totalRusak = results[0].totalRusak || 0;

            db.query(
              "SELECT COUNT(*) AS totalLaporan FROM laporan",
              (err, results) => {
                if (err) throw err;
                const totalLaporan = results[0].totalLaporan || 0;

                db.query(
                  "SELECT * FROM riwayat ORDER BY waktu DESC LIMIT 5",
                  (err, riwayatResults) => {
                    if (err) throw err;

                    const riwayat = riwayatResults.map((row) => ({
                      aktivitas: row.aktivitas,
                      waktu: new Date(row.waktu).toLocaleString("id-ID", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                        hour12: true,
                      }),
                      username: row.id_user,
                    }));

                    db.query(
                      "SELECT kondisi, COUNT(*) AS jumlah FROM barang GROUP BY kondisi",
                      (err, kondisiResults) => {
                        if (err) throw err;

                        const kondisiLabels = kondisiResults.map(
                          (row) => row.kondisi
                        );
                        const kondisiCounts = kondisiResults.map(
                          (row) => row.jumlah
                        );

                        // Ambil data barang yang masih dipinjam
                        db.query(
                          `
                SELECT 
                  b.nama_barang AS nama_barang,
                  p.tanggal_kembali
                FROM peminjaman p
                JOIN detail_peminjaman dp ON p.id_peminjaman = dp.id_peminjaman
                JOIN barang b ON dp.id_barang = b.id_barang
                WHERE p.status = 'Dipinjam'
              `,
                          (err, pinjamResults) => {
                            if (err) throw err;

                            // Cek apakah tanggal kembali mendekati atau melewati batas
                            const peringatanList = pinjamResults
                              .map((item) => {
                                const sekarang = new Date();
                                const tglKembali = new Date(
                                  item.tanggal_kembali
                                );
                                const selisihHari = Math.ceil(
                                  (tglKembali - sekarang) /
                                    (1000 * 60 * 60 * 24)
                                );

                                let pesan = "";
                                let warna = "";

                                if (selisihHari < 0) {
                                  pesan = `Barang "${item.nama_barang}" sudah lewat batas pengembalian!`;
                                  warna = "merah";
                                } else if (selisihHari <= 3) {
                                  pesan = `Barang "${item.nama_barang}" akan jatuh tempo dalam ${selisihHari} hari.`;
                                  warna = "kuning";
                                }

                                return pesan ? { pesan, warna } : null;
                              })
                              .filter((item) => item !== null);

                            // Cek barang yang stok-nya habis
                            db.query(
                              `
                  SELECT b.nama_barang 
                  FROM barang b
                  LEFT JOIN (
                    SELECT dp.id_barang, COUNT(*) AS jumlah_dipinjam 
                    FROM peminjaman p
                    JOIN detail_peminjaman dp ON p.id_peminjaman = dp.id_peminjaman
                    WHERE p.status = 'Dipinjam'
                    GROUP BY dp.id_barang
                  ) p ON b.id_barang = p.id_barang
                  WHERE (b.jumlah - IFNULL(p.jumlah_dipinjam, 0)) <= 0

                `,
                              (err, habisResults) => {
                                if (err) throw err;

                                const stokHabisList = habisResults.map(
                                  (item) => ({
                                    pesan: `Stok barang "${item.nama_barang}" telah habis!`,
                                    warna: "merah",
                                  })
                                );

                                // Gabungkan semua peringatan
                                const semuaPeringatan = [
                                  ...peringatanList,
                                  ...stokHabisList,
                                ];

                                // Render halaman index.ejs dengan data lengkap dan notifikasi stok habis
                                res.render("index", {
                                  title: "Dashboard",
                                  message:
                                    "Selamat datang di aplikasi Inventaris SMK Hidayah Medika!",
                                  totalBarang,
                                  totalDipinjam,
                                  totalRusak,
                                  totalLaporan,
                                  kondisiLabels,
                                  kondisiCounts,
                                  tanggalHariIni,
                                  riwayat,
                                  peringatanList: semuaPeringatan,
                                });
                              }
                            );
                          }
                        );
                      }
                    );
                  }
                );
              }
            );
          }
        );
      }
    );
  });
});

module.exports = router;
