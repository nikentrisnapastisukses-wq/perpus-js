require('dotenv').config();   // harus paling awal
const path = require('path');
const express = require('express');

const app = express();

app.use(express.json());                                   // membaca body JSON
app.use(express.static(path.join(__dirname, 'public')));   // menyajikan frontend

app.use('/api/buku', require('./src/routes/buku'));
app.use('/api/anggota', require('./src/routes/anggota'));
app.use('/api/peminjaman', require('./src/routes/peminjaman'));

// endpoint API yang tidak dikenal
app.use('/api', (req, res) => {
  res.status(404).json({ errors: ['Endpoint tidak ditemukan.'] });
});

// penanganan error terpusat
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ errors: ['Terjadi kesalahan pada server.'] });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
});
