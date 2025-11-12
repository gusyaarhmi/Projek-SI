const express = require("express");
const router = express.Router();
const db = require("../config/database");

// Tampilkan form edit berdasarkan ID
router.get("/edit/:id", (req, res) => {
  const id = req.params.id;
  db.query("SELECT * FROM barang WHERE id_barang = ?", [id], (err, results) => {
    if (err || results.length === 0) {
      console.error("Gagal mengambil data barang:", err);
      return res.status(500).send("Gagal menampilkan form edit.");
    }
    res.render("editbarang", { barang: results[0] });
  });
});

module.exports = router;
