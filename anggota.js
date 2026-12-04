const express = require('express');
const pool = require('../db');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT id_anggota, nama FROM anggota ORDER BY id_anggota');
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
