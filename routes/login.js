const express = require("express");
const router = express.Router();       // 🟩 ini HARUS di atas
const db = require("../config/database");
const md5 = require("md5");            // 🟩 tambahkan ini untuk hashing password

// GET /login → tampilkan form login
router.get("/", (req, res) => {
  res.render("login", { errorUsername: "", errorPassword: "" });
});

// POST /login → proses form login
router.post("/", (req, res) => {
  const { username, password } = req.body;
  const query = `
    SELECT id_user, username, password, role
    FROM \`user\`
    WHERE username = ?
  `;

  db.query(query, [username], (err, results) => {
    if (err) {
      console.error("❌ [DB ERROR]", err);
      return res.status(500).send("Terjadi kesalahan pada server");
    }

    if (results.length === 0) {
      console.warn("⚠️ [USERNAME TIDAK DITEMUKAN]", username);
      return res.render("login", {
        errorUsername: "Username tidak ditemukan",
        errorPassword: "",
      });
    }

    const hashedInput = md5(password);
    console.log("🔍 [LOGIN DEBUG]", {
      input: password,
      hashedInput,
      storedPassword: results[0].password,
    });

    if (results[0].password !== hashedInput) {
      console.warn("⚠️ [PASSWORD SALAH]");
      return res.render("login", {
        errorUsername: "",
        errorPassword: "Password salah",
      });
    }

    console.log("✅ [LOGIN BERHASIL]", results[0].username);

    req.session.user = {
      id: results[0].id_user,
      name: results[0].username,
      role: results[0].role,
    };
    req.session.role = results[0].role;

    return res.redirect("/");
  });
});

// GET /login/logout → logout
router.get("/logout", (req, res) => {
  req.session.destroy((err) => {
    if (err) console.error(err);
    res.redirect("/login");
  });
});

module.exports = router; // 🟩 pastikan baris ini tetap di paling bawah
