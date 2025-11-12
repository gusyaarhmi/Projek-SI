const express = require("express");
const router = express.Router();
const generateBackup = require("../utils/backupGenerator");
const uploadToDropbox = require("../utils/dropboxUploader");

router.get("/", (req, res) => {
  res.render("backup", {
    title: "Backup",
  });
});

router.post("/", async (req, res) => {
  try {
    const localPath = await generateBackup(); // Dapatkan path backup
    await uploadToDropbox(localPath, "/backup.sql");

    // Kirim respons JSON jika sukses
    res.json({
      status: "success",
      message: "Backup berhasil dan berhasil diupload ke Dropbox.",
    });
  } catch (error) {
    console.error("❌ Gagal melakukan backup:", error);
    // Kirim respons JSON jika gagal
    res
      .status(500)
      .json({ status: "error", message: "Backup gagal: " + error.message });
  }
});

module.exports = router;
