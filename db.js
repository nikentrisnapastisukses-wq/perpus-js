const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'db_perpustakaan',
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: true   // kolom DATE dikembalikan sebagai 'YYYY-MM-DD'
});

module.exports = pool;
