const express = require("express");
const router = express.Router();
const db = require("../config/database");
const PdfPrinter = require("pdfmake");
const moment = require("moment");
require("moment/locale/id");

// font untuk pdfmake
const fonts = {
  Helvetica: {
    normal: 'Helvetica',
    bold: 'Helvetica-Bold',
    italics: 'Helvetica-Oblique',
    bolditalics: 'Helvetica-BoldOblique'
  }
};
const printer = new PdfPrinter(fonts);

// =========================
// Ambil data laporan
// =========================
async function getLaporanData(bulan, tahun) {
  return new Promise((resolve, reject) => {
    const laporan = {};

    // Total & kondisi barang
    const queryBarang = `
      SELECT 
        COUNT(*) AS total_barang,
        SUM(CASE WHEN kondisi = 'Baik' THEN 1 ELSE 0 END) AS baik,
        SUM(CASE WHEN kondisi = 'Rusak Ringan' THEN 1 ELSE 0 END) AS rusak_ringan,
        SUM(CASE WHEN kondisi = 'Rusak Berat' THEN 1 ELSE 0 END) AS rusak_berat
      FROM barang;
    `;

    // Ambil riwayat peminjaman (join ke detail_peminjaman)
    const queryPeminjaman = `
      SELECT b.nama_barang, p.nama_peminjam, p.tanggal_pinjam
      FROM peminjaman p
      JOIN detail_peminjaman dp ON p.id_peminjaman = dp.id_peminjaman
      JOIN barang b ON dp.id_barang = b.id_barang
      WHERE MONTH(p.tanggal_pinjam) = ? AND YEAR(p.tanggal_pinjam) = ?;
    `;

    // Barang baru yang masuk bulan & tahun ini
    const queryBarangBaru = `
      SELECT nama_barang, created_at
      FROM barang
      WHERE MONTH(created_at) = ? AND YEAR(created_at) = ?;
    `;

    // Semua barang untuk daftar kondisi
    const querySemuaBarang = `
      SELECT nama_barang, kondisi, created_at
      FROM barang;
    `;

    // Jalankan semua query berurutan
    db.query(queryBarang, (err, barangResult) => {
      if (err) return reject(err);
      laporan.barang = barangResult[0];

      db.query(querySemuaBarang, (err, semuaBarangResult) => {
        if (err) return reject(err);
        laporan.semuaBarang = semuaBarangResult;

        db.query(queryPeminjaman, [bulan, tahun], (err, peminjamanResult) => {
          if (err) return reject(err);
          laporan.peminjaman = peminjamanResult;

          db.query(queryBarangBaru, [bulan, tahun], (err, barangBaruResult) => {
            if (err) return reject(err);
            laporan.barangBaru = barangBaruResult;
            resolve(laporan);
          });
        });
      });
    });
  });
}

// =========================
// Halaman laporan
// =========================
router.get("/", async (req, res) => {
  try {
    const bulan = parseInt(req.query.bulan) || new Date().getMonth() + 1;
    const tahun = parseInt(req.query.tahun) || new Date().getFullYear();
    const data = await getLaporanData(bulan, tahun);

    // Ambil daftar tahun dari data peminjaman
    const [tahunRows] = await db.promise().query(`
      SELECT DISTINCT YEAR(tanggal_pinjam) as tahun FROM peminjaman ORDER BY tahun DESC
    `);
    const tahunList = tahunRows.map((row) => row.tahun);

    res.render("laporan", {
      laporan: data,
      pdfMode: false,
      bulan,
      tahun,
      tahunList,
      currentPath: req.path,
      user: req.session.user,
    });
  } catch (err) {
    console.error("❌ Gagal ambil laporan:", err);
    res.status(500).send("Gagal mengambil data laporan");
  }
});

// =========================
// Download PDF
// =========================
router.get("/download", async (req, res) => {
  try {
    const bulan = parseInt(req.query.bulan) || new Date().getMonth() + 1;
    const tahun = parseInt(req.query.tahun) || new Date().getFullYear();
    const data = await getLaporanData(bulan, tahun);
    moment.locale("id");

    // Rekap kondisi barang
    const rekapTableBody = [
      [
        { text: "Total Barang", bold: true },
        { text: "Baik", bold: true },
        { text: "Rusak Ringan", bold: true },
        { text: "Rusak Berat", bold: true },
      ],
      [
        data.barang.total_barang || 0,
        data.barang.baik || 0,
        data.barang.rusak_ringan || 0,
        data.barang.rusak_berat || 0,
      ],
    ];

    // Daftar barang berdasarkan kondisi
    const kondisiList = ["Baik", "Rusak Ringan", "Rusak Berat"];
    const daftarBarangPerKondisi = kondisiList
      .map((kondisi) => {
        const items = data.semuaBarang.filter((b) => b.kondisi === kondisi);
        return [
          { text: kondisi, style: "subheader" },
          items.length === 0
            ? { text: `Tidak ada barang dalam kondisi ${kondisi}`, italics: true }
            : {
                ul: items.map(
                  (b) =>
                    `${b.nama_barang} | ${moment(b.created_at).format(
                      "D MMMM YYYY"
                    )}`
                ),
              },
        ];
      })
      .flat();

    // Riwayat peminjaman
    const riwayatPeminjaman =
      data.peminjaman.length > 0
        ? [
            { text: "3. Riwayat Peminjaman", style: "subheader" },
            {
              ul: data.peminjaman.map(
                (p) =>
                  `${p.nama_barang} | ${p.nama_peminjam} | ${moment(
                    p.tanggal_pinjam
                  ).format("D MMMM YYYY")}`
              ),
            },
          ]
        : [];

    // Barang baru
    const barangBaruMasuk =
      data.barangBaru.length > 0
        ? [
            { text: "4. Barang Baru Masuk", style: "subheader" },
            {
              ul: data.barangBaru.map(
                (b) =>
                  `${b.nama_barang} | ${moment(b.created_at).format(
                    "D MMMM YYYY"
                  )}`
              ),
            },
          ]
        : [];

    // Template PDF
    const docDefinition = {
      content: [
        {
          text: "SMK KESEHATAN HIDAYAH MEDIKA",
          style: "header",
          alignment: "center",
        },
        {
          text: "M6MC+6R4, Jl. Mayor Elang Subandar, Nagarasari, Kec. Cipedes, Kab. Tasikmalaya, Jawa Barat 46132",
          alignment: "center",
        },
        {
          text: "Website: www.smkhimed.sch.id | Email: info@smkhimed.sch.id",
          alignment: "center",
        },
        { text: "\n" },
        {
          text: `LAPORAN INVENTARIS BARANG BULAN ${moment()
            .month(bulan - 1)
            .format("MMMM")} ${tahun}\n`,
          style: "subheader",
        },
        {
          table: {
            widths: ["*", "*", "*", "*"],
            body: rekapTableBody,
          },
          margin: [0, 0, 0, 10],
        },
        ...daftarBarangPerKondisi,
        ...riwayatPeminjaman,
        ...barangBaruMasuk,
        {
          text: "\nDicetak pada: " + moment().format("LLLL"),
          alignment: "right",
          fontSize: 8,
          color: "gray",
        },
      ],

      styles: {
        header: { fontSize: 16, bold: true },
        subheader: { fontSize: 12, bold: true, margin: [0, 10, 0, 5] },
        normal: { fontSize: 10 },
      },
      defaultStyle: { font: "Helvetica" },
    };

    // Kirim PDF
    const pdfDoc = printer.createPdfKitDocument(docDefinition);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename=LaporanInventaris_${bulan}_${tahun}.pdf`
    );
    pdfDoc.pipe(res);
    pdfDoc.end();
  } catch (err) {
    console.error("❌ Gagal membuat PDF:", err);
    res.status(500).send("Gagal membuat PDF");
  }
});

module.exports = router;
