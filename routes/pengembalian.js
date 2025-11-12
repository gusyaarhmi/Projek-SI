const express = require("express");
const router = express.Router();
const db = require("../config/database");

// GET form pengembalian
router.get("/", (req, res) => {
  db.query(
    'SELECT * FROM peminjaman WHERE status = "dipinjam"',
    (err, rows) => {
      if (err) {
        console.error("Gagal mengambil data peminjaman:", err);
        return res.status(500).send("Gagal mengambil data peminjaman.");
      }

      // Ambil status dari query parameter (untuk tampilkan popup)
      const status = req.query.success
        ? "success"
        : req.query.error
        ? "error"
        : null;

      res.render("pengembalian", {
        peminjamanList: rows,
        status: status, // success / error / null
      });
    }
  );
});

// POST proses pengembalian
router.post("/", (req, res) => {
  const { id_peminjaman, tanggal_kembali, kondisi, denda } = req.body;

  const insertQuery = `
    INSERT INTO pengembalian (id_peminjaman, tanggal_kembali, kondisi, denda)
    VALUES (?, ?, ?, ?)
  `;
  db.query(
    insertQuery,
    [id_peminjaman, tanggal_kembali, kondisi, denda || 0],
    (err) => {
      if (err) {
        console.error("Gagal menyimpan data pengembalian:", err);
        return res.redirect("/pengembalian?error=1");
      }

      const updateQuery = `UPDATE peminjaman SET status = 'dikembalikan' WHERE id_peminjaman = ?`;
      db.query(updateQuery, [id_peminjaman], (err) => {
        if (err) {
          console.error("Gagal mengupdate status peminjaman:", err);
          return res.redirect("/pengembalian?error=1");
        }

        res.redirect("/pengembalian?success=1");
      });
    }
  );
});

module.exports = router;
