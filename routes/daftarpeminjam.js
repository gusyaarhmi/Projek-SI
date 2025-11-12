const express = require("express");
const router = express.Router();
const db = require("../config/database");

// GET daftar peminjam + barang untuk form
// GET daftar peminjam + barang untuk form
router.get("/", (req, res) => {
  const selectedStatus = req.query.status || ""; // status dari query string

  let peminjamanQuery = `
    SELECT 
      p.id_peminjaman, 
      p.nama_peminjam, 
      p.tanggal_pinjam, 
      p.tanggal_kembali, 
      p.status,
      b.nama_barang
    FROM peminjaman p
    JOIN detail_peminjaman dp ON p.id_peminjaman = dp.id_peminjaman
    JOIN barang b ON dp.id_barang = b.id_barang

  `;

  const queryParams = [];

  // Tambahkan WHERE jika ada status filter
  if (selectedStatus) {
    peminjamanQuery += ` WHERE p.status = ?`;
    queryParams.push(selectedStatus);
  }

  const barangQuery = `SELECT * FROM barang`;

  db.query(peminjamanQuery, queryParams, (err, peminjamRows) => {
    if (err) {
      console.error("Gagal mengambil data daftar peminjam:", err);
      return res.status(500).send("Gagal mengambil data daftar peminjam.");
    }

    db.query(barangQuery, (err, barangRows) => {
      if (err) {
        console.error("Gagal mengambil data barang:", err);
        return res.status(500).send("Gagal mengambil data barang.");
      }

      const role = req.session.user?.role || "";
      const status = req.query.status || "";
      res.render("daftarpeminjam", {
        daftarPeminjam: peminjamRows,
        barangList: barangRows,
        role,
        selectedStatus, // Kirim nilai dropdown agar tetap terpilih
        status,
      });
    });
  });
});

router.post("/", (req, res) => {
  const { id_barang, nama_peminjam, tanggal_pinjam, tanggal_kembali, status } =
    req.body;

  db.query(
    "SELECT jumlah FROM barang WHERE id_barang = ?",
    [id_barang],
    (err, rows) => {
      if (err) return res.status(500).send("Gagal memeriksa stok barang.");

      if (rows.length === 0 || rows[0].jumlah <= 0) {
        return res.redirect("/daftarpeminjam?status=outofstock");
      }

      const insertQuery = `
      INSERT INTO peminjaman (id_barang, nama_peminjam, tanggal_pinjam, tanggal_kembali, status)
      VALUES (?, ?, ?, ?, ?)
    `;

      db.query(
        insertQuery,
        [id_barang, nama_peminjam, tanggal_pinjam, tanggal_kembali, status],
        (err) => {
          if (err) return res.status(500).send("Gagal menambah peminjaman.");

          const updateStokQuery = `
        UPDATE barang SET jumlah = jumlah - 1 WHERE id_barang = ?
      `;

          db.query(updateStokQuery, [id_barang], (err) => {
            if (err)
              return res.status(500).send("Gagal mengurangi stok barang.");

            // ✅ Ambil data ulang
            const peminjamanQuery = `
          SELECT p.id_peminjaman, p.nama_peminjam, p.tanggal_pinjam, p.tanggal_kembali, p.status,
                 b.nama_barang
          FROM peminjaman p
          JOIN barang b ON p.id_barang = b.id_barang
        `;

            const barangQuery = `SELECT * FROM barang`;

            db.query(peminjamanQuery, (err, peminjamRows) => {
              if (err)
                return res.status(500).send("Gagal mengambil data peminjaman.");

              db.query(barangQuery, (err, barangRows) => {
                if (err)
                  return res.status(500).send("Gagal mengambil data barang.");

                res.render("daftarpeminjam", {
                  daftarPeminjam: peminjamRows,
                  barangList: barangRows,
                  role: req.session.user?.role || "",
                  selectedStatus: "",
                  status: "success",
                });
              });
            });
          });
        }
      );
    }
  );
});

module.exports = router;
