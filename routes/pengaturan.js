// routes/pengaturan.js
const express = require("express");
const router = express.Router();
const db = require("../config/database");
const { ensureAuthenticated } = require("../middleware/auth");

// Tampilkan form pengaturan (GET /pengaturan)
router.get("/", ensureAuthenticated, (req, res) => {
  res.render("pengaturan", {
    user: req.session.user,
    message: null,
  });
});

// Proses form pengaturan (POST /pengaturan)
router.post("/", ensureAuthenticated, (req, res) => {
  const userId = req.session.user.id;
  const { username, password, confirm_password } = req.body;

  // Validasi konfirmasi password
  if (password && password !== confirm_password) {
    return res.render("pengaturan", {
      user: req.session.user,
      message: { type: "danger", text: "Password tidak cocok." },
    });
  }

  // Siapkan query & params
  let sql, params;
  if (password) {
    sql = "UPDATE `user` SET username = ?, password = ? WHERE id_user = ?";
    params = [username, password, userId];
  } else {
    sql = "UPDATE `user` SET username = ? WHERE id_user = ?";
    params = [username, userId];
  }

  db.query(sql, params, (err, result) => {
    if (err) {
      console.error("Gagal update user:", err);
      return res.render("pengaturan", {
        user: req.session.user,
        message: { type: "danger", text: "Terjadi kesalahan saat menyimpan." },
      });
    }

    // Update session.user agar reflektif
    req.session.user.name = username;

    res.render("pengaturan", {
      user: req.session.user,
      message: { type: "success", text: "Pengaturan akun berhasil disimpan." },
    });
  });
});

module.exports = router;
