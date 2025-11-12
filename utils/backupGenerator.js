const { exec } = require('child_process');
const path = require('path');
const fs = require('fs');

const dbName = 'inventaris_himed';
const backupDir = path.join(__dirname, '..', 'backup');
const mysqlDumpPath = `"C:\\xampp\\mysql\\bin\\mysqldump.exe"`; // pastikan path benar

const generateBackup = () => {
  return new Promise((resolve, reject) => {
    if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir);

    const backupPath = path.join(backupDir, 'backup.sql');
    const command = `${mysqlDumpPath} -u root ${dbName} > "${backupPath}"`;

    exec(command, (err) => {
      if (err) {
        return reject(new Error('Gagal menjalankan mysqldump.'));
      }
      console.log(`✅ Backup berhasil disimpan di: ${backupPath}`);
      resolve(backupPath); // <--- RETURN backupPath
    });
  });
};

module.exports = generateBackup;
