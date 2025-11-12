const express = require("express");
const router = express.Router();
const db = require("../config/database");

function hanyaAdmin(req, res, next) {
  if (req.session.role === "kepala_sekolah") {
    return res.status(403).send("Akses ditolak untuk kepala_sekolah");
  }
  next();
}

// Tampilkan daftar barang
router.get("/", (req, res) => {
  const query = `
    SELECT
      b.*,
      IFNULL(SUM(CASE WHEN p.status = 'Dipinjam' THEN dp.jumlah ELSE 0 END), 0) AS jumlah_dipinjam,
      (b.jumlah - IFNULL(SUM(CASE WHEN p.status = 'Dipinjam' THEN dp.jumlah ELSE 0 END), 0)) AS stok_tersedia
    FROM barang b
    LEFT JOIN detail_peminjaman dp ON b.id_barang = dp.id_barang
    LEFT JOIN peminjaman p ON dp.id_peminjaman = p.id_peminjaman
    GROUP BY b.id_barang

  `;

  db.query(query, (err, rows) => {
    if (err) {
      console.error("Gagal mengambil data barang:", err);
      return res
        .status(500)
        .send("Terjadi kesalahan saat mengambil data barang.");
    }

    // Hitung total stok tersedia juga
    const totalBarang = rows.reduce(
      (total, barang) => total + barang.jumlah,
      0
    );


    const role = req.session.role || "";
    const success = req.query.success === "1";
    const editSuccess = req.query.edit === "1";
    const errorDelete = req.query.error === "1";
    const deleted = req.query.deleted === "1";

    res.render("daftarbarang", {
      title: "Daftar Barang",
      barangList: rows,
      totalBarang,
      role,
      success,
      editSuccess,
      errorDelete,
      deleted,
    });
  });
});

router.get("/edit/:id", (req, res) => {
  if (req.session.role === "kepala_sekolah") {
    return res.status(403).send("Akses ditolak untuk kepala_sekolah");
  }

  const id = req.params.id;
  db.query("SELECT * FROM barang WHERE id_barang = ?", [id], (err, results) => {
    if (err || results.length === 0) {
      console.error("Gagal mengambil data:", err);
      return res.status(500).send("Gagal menampilkan form edit.");
    }
    const error = req.query.error === "1";
    res.render("editbarang", { barang: results[0], error });
  });
});

router.post("/edit/:id", hanyaAdmin, (req, res) => {
  const { nama_barang, jumlah, kondisi, jadwal_pemeliharaan } = req.body;

  if (!nama_barang || !jumlah || !kondisi || !jadwal_pemeliharaan) {
    return res.redirect(`/daftarbarang/edit/${req.params.id}?error=1`);
  }

  const id = req.params.id;
  const query =
    "UPDATE barang SET nama_barang = ?, jumlah = ?, kondisi = ?, jadwal_pemeliharaan = ? WHERE id_barang = ?";

  db.query(
    query,
    [nama_barang, jumlah, kondisi, jadwal_pemeliharaan, id],
    (err) => {
      if (err) {
        console.error("Gagal memperbarui barang:", err);
        return res.status(500).send("Gagal memperbarui barang.");
      }
      res.redirect("/daftarbarang?edit=1");
    }
  );
});

// Hapus barang berdasarkan ID
router.get("/delete/:id", hanyaAdmin, async (req, res) => {
  const id = req.params.id;

  try {
    // Cek apakah barang digunakan di tabel peminjaman
    const [related] = await db
      .promise()
      .query("SELECT id_peminjaman FROM peminjaman WHERE id_barang = ?", [id]);

    if (related.length > 0) {
      return res.redirect("/daftarbarang?error=1");
    }

    await db.promise().query("DELETE FROM barang WHERE id_barang = ?", [id]);
    res.redirect("/daftarbarang?deleted=1");
  } catch (err) {
    console.error("Gagal menghapus barang:", err);
    res.status(500).send("Gagal menghapus barang.");
  }
});

router.post("/", hanyaAdmin, (req, res) => {
  const { nama_barang, jumlah, kondisi, jadwal_pemeliharaan } = req.body;

  if (!nama_barang || !jumlah || !kondisi || !jadwal_pemeliharaan) {
    return res.status(400).send("Semua data harus diisi.");
  }

  const query =
    "INSERT INTO barang (nama_barang, jumlah, kondisi, jadwal_pemeliharaan) VALUES (?, ?, ?, ?)";
  db.query(
    query,
    [nama_barang, jumlah, kondisi, jadwal_pemeliharaan],
    (err) => {
      if (err) {
        console.error("Gagal menambahkan barang:", err);
        return res.status(500).send("Gagal menambahkan barang.");
      }
      res.redirect("/daftarbarang?success=1"); // Redirect dengan query param success
    }
  );
});

router.post("/hapus-multiple", hanyaAdmin, async (req, res) => {
  const { id_barang } = req.body;

  if (!id_barang) {
    return res.redirect("/daftarbarang");
  }

  const ids = Array.isArray(id_barang) ? id_barang : [id_barang];
  const connection = db.promise();

  try {
    // Cek apakah ada barang yang terkait dengan peminjaman
    for (const id of ids) {
      const [related] = await connection.query(
        "SELECT id_peminjaman FROM peminjaman WHERE id_barang = ?",
        [id]
      );

      if (related.length > 0) {
        return res.redirect("/daftarbarang?error=1"); // Jika ada keterkaitan, batalkan penghapusan
      }
    }

    // Hapus semua barang yang lolos pengecekan
    const placeholders = ids.map(() => "?").join(",");
    await connection.query(
      `DELETE FROM barang WHERE id_barang IN (${placeholders})`,
      ids
    );

    res.redirect("/daftarbarang?deleted=1");
  } catch (err) {
    console.error("Gagal menghapus barang:", err);
    res.status(500).send("Gagal menghapus data.");
  }
});

module.exports = router;
