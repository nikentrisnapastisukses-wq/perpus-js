const tbody = document.querySelector('#tabel-pinjam tbody');
const filter = document.getElementById('filter-status');
const formPinjam = document.getElementById('form-pinjam');

// Tanggal lokal hari ini dalam format YYYY-MM-DD
function hariIni() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// Mengisi dropdown anggota dan buku (hanya buku dengan stok > 0)
async function muatPilihan() {
  const [anggota, buku] = await Promise.all([api('/api/anggota'), api('/api/buku')]);
  formPinjam.elements.id_anggota.innerHTML =
    '<option value="">-- pilih anggota --</option>' +
    anggota.map((a) => `<option value="${escapeHtml(a.id_anggota)}">
      ${escapeHtml(a.id_anggota)} - ${escapeHtml(a.nama)}</option>`).join('');
  formPinjam.elements.id_buku.innerHTML =
    '<option value="">-- pilih buku --</option>' +
    buku.filter((b) => b.stok > 0).map((b) => `<option value="${escapeHtml(b.id_buku)}">
      ${escapeHtml(b.judul)} (stok ${b.stok})</option>`).join('');
}

function badgeStatus(p) {
  if (p.status === 'kembali') return '<span class="badge bg-success">kembali</span>';
  if (p.hari_terlambat > 0) {
    return `<span class="badge bg-danger">terlambat ${p.hari_terlambat} hari</span>`;
  }
  return '<span class="badge bg-warning text-dark">dipinjam</span>';
}

// READ
async function muatPeminjaman() {
  const data = await api('/api/peminjaman?status=' + encodeURIComponent(filter.value));
  if (!data.length) {
    tbody.innerHTML = '<tr><td colspan="7" class="text-center">Belum ada transaksi</td></tr>';
    return;
  }
  tbody.innerHTML = data.map((p) => `
    <tr>
      <td>${p.id_pinjam}</td>
      <td>${escapeHtml(p.nama)}</td>
      <td>${escapeHtml(p.judul)}</td>
      <td>${escapeHtml(p.tgl_pinjam)}</td>
      <td>${escapeHtml(p.tgl_kembali ?? '-')}</td>
      <td>${badgeStatus(p)}</td>
      <td>
        ${p.status === 'dipinjam'
          ? `<button class="btn btn-sm btn-primary" data-kembali="${p.id_pinjam}">Kembalikan</button>`
          : ''}
        <button class="btn btn-sm btn-danger" data-hapus="${p.id_pinjam}">Hapus</button>
      </td>
    </tr>`).join('');
}

async function muatSemua() {
  try {
    await Promise.all([muatPilihan(), muatPeminjaman()]);
  } catch (err) {
    tampilPesan(err.message, 'danger');
  }
}

// CREATE
formPinjam.addEventListener('submit', async (e) => {
  e.preventDefault();
  const body = Object.fromEntries(new FormData(formPinjam));
  try {
    const r = await api('/api/peminjaman', { method: 'POST', body });
    tampilPesan(r.message);
    formPinjam.reset();
    formPinjam.elements.tgl_pinjam.value = hariIni();
    await muatSemua();
  } catch (err) {
    tampilPesan(err.message, 'danger');
  }
});

// UPDATE (Kembalikan) dan DELETE (Hapus)
tbody.addEventListener('click', async (e) => {
  const { kembali, hapus } = e.target.dataset;
  try {
    if (kembali) {
      const r = await api(`/api/peminjaman/${kembali}/kembali`, { method: 'PATCH' });
      tampilPesan(r.message);
    } else if (hapus && confirm('Hapus transaksi ini?')) {
      const r = await api(`/api/peminjaman/${hapus}`, { method: 'DELETE' });
      tampilPesan(r.message);
    } else {
      return;
    }
    await muatSemua();
  } catch (err) {
    tampilPesan(err.message, 'danger');
  }
});

filter.addEventListener('change', () => {
  muatPeminjaman().catch((err) => tampilPesan(err.message, 'danger'));
});

formPinjam.elements.tgl_pinjam.value = hariIni();
muatSemua();
