const express = require('express');
const pool = require('../db');

const router = express.Router();

class GagalProses extends Error {
  constructor(message, status = 409) {
    super(message);
    this.status = status;
  }
}

// Menjalankan fungsi `kerja` di dalam satu transaksi basis data
async function transaksi(res, next, kerja) {
  let conn;
  try {
    conn = await pool.getConnection();
    await conn.beginTransaction();
    const hasil = await kerja(conn);
    await conn.commit();
    res.status(hasil.status || 200).json({ message: hasil.message });
  } catch (err) {
    if (conn) await conn.rollback();
    if (err instanceof GagalProses) {
      return res.status(err.status).json({ errors: [err.message] });
    }
    if (err.code === 'ER_NO_REFERENCED_ROW_2') {
      return res.status(422).json({ errors: ['Anggota atau buku tidak valid.'] });
    }
    next(err);
  } finally {
    if (conn) conn.release();
  }
}

// READ: daftar transaksi dengan JOIN
router.get('/', async (req, res, next) => {
  try {
    let sql = `
      SELECT p.id_pinjam, a.nama, b.judul, p.tgl_pinjam, p.tgl_kembali, p.status,
             CASE WHEN p.status = 'dipinjam'
                  THEN GREATEST(DATEDIFF(CURDATE(), p.tgl_pinjam) - 7, 0)
                  ELSE 0 END AS hari_terlambat
      FROM peminjaman p
      INNER JOIN anggota a ON a.id_anggota = p.id_anggota
      INNER JOIN buku b ON b.id_buku = p.id_buku`;
    const params = [];
    if (['dipinjam', 'kembali'].includes(req.query.status)) {
      sql += ' WHERE p.status = ?';
      params.push(req.query.status);
    }
    sql += ' ORDER BY p.tgl_pinjam DESC, p.id_pinjam DESC';
    const [rows] = await pool.execute(sql, params);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// CREATE: catat peminjaman
router.post('/', (req, res, next) => {
  const { id_anggota, id_buku, tgl_pinjam } = req.body || {};
  if (!id_anggota || !id_buku || !/^\d{4}-\d{2}-\d{2}$/.test(tgl_pinjam || '')) {
    return res.status(422).json({
      errors: ['Anggota, buku, dan tanggal pinjam wajib diisi dengan benar.']
    });
  }
  transaksi(res, next, async (conn) => {
    const [rows] = await conn.execute(
      'SELECT stok FROM buku WHERE id_buku = ? FOR UPDATE', [id_buku]);
    if (!rows.length || rows[0].stok < 1) {
      throw new GagalProses('Stok buku habis atau buku tidak ditemukan.');
    }
    await conn.execute(
      "INSERT INTO peminjaman (id_anggota, id_buku, tgl_pinjam, status) VALUES (?, ?, ?, 'dipinjam')",
      [id_anggota, id_buku, tgl_pinjam]);
    await conn.execute('UPDATE buku SET stok = stok - 1 WHERE id_buku = ?', [id_buku]);
    return { status: 201, message: 'Peminjaman berhasil dicatat.' };
  });
});

// UPDATE: proses pengembalian
router.patch('/:id/kembali', (req, res, next) => {
  transaksi(res, next, async (conn) => {
    const [rows] = await conn.execute(
      'SELECT id_buku, status FROM peminjaman WHERE id_pinjam = ? FOR UPDATE', [req.params.id]);
    if (!rows.length || rows[0].status !== 'dipinjam') {
      throw new GagalProses('Transaksi tidak ditemukan atau sudah dikembalikan.');
    }
    await conn.execute(
      "UPDATE peminjaman SET status = 'kembali', tgl_kembali = CURDATE() WHERE id_pinjam = ?",
      [req.params.id]);
    await conn.execute('UPDATE buku SET stok = stok + 1 WHERE id_buku = ?', [rows[0].id_buku]);
    return { message: 'Buku berhasil dikembalikan.' };
  });
});

// DELETE: hapus transaksi
router.delete('/:id', (req, res, next) => {
  transaksi(res, next, async (conn) => {
    const [rows] = await conn.execute(
      'SELECT id_buku, status FROM peminjaman WHERE id_pinjam = ? FOR UPDATE', [req.params.id]);
    if (!rows.length) throw new GagalProses('Transaksi tidak ditemukan.', 404);
    if (rows[0].status === 'dipinjam') {
      await conn.execute('UPDATE buku SET stok = stok + 1 WHERE id_buku = ?', [rows[0].id_buku]);
    }
    await conn.execute('DELETE FROM peminjaman WHERE id_pinjam = ?', [req.params.id]);
    return { message: 'Transaksi berhasil dihapus.' };
  });
});

module.exports = router;
