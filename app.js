// app.js
const express = require("express");
const session = require("express-session");
const path = require("path");
const db = require("./config/database");
const bodyParser = require("body-parser");
require("dotenv").config();


const loginRouter = require("./routes/login");
const indexRouter = require("./routes/index");
const daftarBarangRouter = require("./routes/daftarbarang");
const pengembalianRouter = require("./routes/pengembalian");
const daftarPeminjamRouter = require("./routes/daftarpeminjam");
const laporanRouter = require("./routes/laporan");
const pengaturanRouter = require("./routes/pengaturan");
const backupRouter = require("./routes/backup");
const editBarangRouter = require("./routes/editbarang");

const { ensureAuthenticated, isAdmin } = require("./middleware/auth");

const app = express();
const port = process.env.PORT || 3000;

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use((req, res, next) => {
  res.locals.currentPath = req.path;
  next();
});

// parsers & view engine & static
app.use(express.static(path.join(__dirname, "public")));
app.set("views", path.join(__dirname, "views"));
app.set("view engine", "ejs");
app.use(express.urlencoded({ extended: true })); // Untuk form urlencoded
app.use(express.json());

require("dotenv").config();
// session
app.use(
  session({
    secret: "secret-key",
    resave: false,
    saveUninitialized: true,
  })
);

// global locals untuk semua view
app.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  res.locals.sekolah = "SMK Hidayah Medika";
  next();
});

app.get("/logout", (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error("Error saat logout:", err);
      // kalau error, tetap redirect ke login
    }
    res.redirect("/login");
  });
});

// **ROUTE PUBLISH TANPA AUTHENTICASI**
app.use("/login", loginRouter);

// **SEMUA ROUTE DI BAWAH INI PERLU USER LOGIN**
app.use(ensureAuthenticated);

// Dashboard (GET /)
app.use("/", indexRouter);

// === ADMIN ONLY ===
app.use("/daftarpeminjam", isAdmin, daftarPeminjamRouter);
app.use("/pengembalian", isAdmin, pengembalianRouter);
app.use("/backup", isAdmin, backupRouter);
app.use("/editbarang", isAdmin, editBarangRouter);

// === ADMIN + KEPLA SEKOLAH (hanya view) ===
app.use("/daftarbarang", daftarBarangRouter);
app.use("/daftarpeminjam", daftarPeminjamRouter);
app.use("/laporan", laporanRouter);
app.use("/pengaturan", pengaturanRouter);

// 404 handler
app.use((req, res) => {
  res.status(404).send("Page not found");
});

app.listen(port, () => {
  console.log(`Server berjalan di http://localhost:${port}`);
});
