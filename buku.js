const express = require('express');
const pool = require('../db');

const router = express.Router();

function ambilInput(body) {
  return {
    id_buku: String(body.id_buku ?? '').trim().toUpperCase(),
    judul: String(body.judul ?? '').trim(),
    pengarang: String(body.pengarang ?? '').trim(),
    penerbit: String(body.penerbit ?? '').trim(),
    tahun_terbit: String(body.tahun_terbit ?? '').trim(),
    stok: String(body.stok ?? '0').trim()
  };
}

function validasi(b) {
  const err = [];
  if (!/^B\d{3}$/.test(b.id_buku)) err.push('ID buku harus berformat Bxxx, contoh B008.');
  if (!b.judul) err.push('Judul wajib diisi.');
  if (!b.pengarang) err.push('Pengarang wajib diisi.');
  if (b.tahun_terbit && !/^\d+$/.test(b.tahun_terbit)) err.push('Tahun terbit harus berupa angka.');
  if (!/^\d+$/.test(b.stok)) err.push('Stok harus bilangan bulat >= 0.');
  return err;
}

// urutan: judul, pengarang, penerbit, tahun, stok, id_buku
const nilai = (b) => [
  b.judul,
  b.pengarang,
  b.penerbit || null,
  b.tahun_terbit ? Number(b.tahun_terbit) : null,
  Number(b.stok),
  b.id_buku
];

// READ: daftar + pencarian
router.get('/', async (req, res, next) => {
  try {
    const q = String(req.query.q ?? '').trim();
    let rows;
    if (q) {
      [rows] = await pool.execute(
        'SELECT * FROM buku WHERE judul LIKE ? OR pengarang LIKE ? ORDER BY id_buku',
        [`%${q}%`, `%${q}%`]
      );
    } else {
      [rows] = await pool.query('SELECT * FROM buku ORDER BY id_buku');
    }
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// READ: satu buku
router.get('/:id', async (req, res, next) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM buku WHERE id_buku = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ errors: ['Buku tidak ditemukan.'] });
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

// CREATE
router.post('/', async (req, res, next) => {
  const b = ambilInput(req.body || {});
  const errors = validasi(b);
  if (errors.length) return res.status(422).json({ errors });
  try {
    await pool.execute(
      'INSERT INTO buku (judul, pengarang, penerbit, tahun_terbit, stok, id_buku) ' +
      'VALUES (?, ?, ?, ?, ?, ?)',
      nilai(b)
    );
    res.status(201).json({ message: 'Buku berhasil ditambahkan.' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ errors: ['ID buku sudah digunakan.'] });
    }
    next(err);
  }
});

// UPDATE
router.put('/:id', async (req, res, next) => {
  const b = ambilInput(req.body || {});
  b.id_buku = req.params.id;   // ID diambil dari URL
  const errors = validasi(b);
  if (errors.length) return res.status(422).json({ errors });
  try {
    const [hasil] = await pool.execute(
      'UPDATE buku SET judul = ?, pengarang = ?, penerbit = ?, tahun_terbit = ?, stok = ? ' +
      'WHERE id_buku = ?',
      nilai(b)
    );
    if (hasil.affectedRows === 0) return res.status(404).json({ errors: ['Buku tidak ditemukan.'] });
    res.json({ message: 'Data buku berhasil diperbarui.' });
  } catch (err) {
    next(err);
  }
});

// DELETE
router.delete('/:id', async (req, res, next) => {
  try {
    const [hasil] = await pool.execute('DELETE FROM buku WHERE id_buku = ?', [req.params.id]);
    if (hasil.affectedRows === 0) return res.status(404).json({ errors: ['Buku tidak ditemukan.'] });
    res.json({ message: `Buku ${req.params.id} berhasil dihapus.` });
  } catch (err) {
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({
        errors: ['Buku tidak dapat dihapus karena memiliki riwayat peminjaman.']
      });
    }
    next(err);
  }
});

module.exports = router;
