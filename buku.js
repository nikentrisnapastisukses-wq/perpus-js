const tbody = document.querySelector('#tabel-buku tbody');
const form = document.getElementById('form-buku');
const modal = new bootstrap.Modal(document.getElementById('modal-buku'));
const FIELD = ['id_buku', 'judul', 'pengarang', 'penerbit', 'tahun_terbit', 'stok'];
let modeEdit = false;

// READ: muat dan gambar tabel
async function muatBuku(q = '') {
  try {
    const data = await api('/api/buku?q=' + encodeURIComponent(q));
    if (!data.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="text-center">Data tidak ditemukan</td></tr>';
      return;
    }
    tbody.innerHTML = data.map((b) => `
      <tr>
        <td>${escapeHtml(b.id_buku)}</td>
        <td>${escapeHtml(b.judul)}</td>
        <td>${escapeHtml(b.pengarang)}</td>
        <td>${escapeHtml(b.penerbit ?? '-')}</td>
        <td>${escapeHtml(b.tahun_terbit ?? '-')}</td>
        <td>${b.stok}</td>
        <td>
          <button class="btn btn-sm btn-warning" data-edit="${escapeHtml(b.id_buku)}">Edit</button>
          <button class="btn btn-sm btn-danger" data-hapus="${escapeHtml(b.id_buku)}">Hapus</button>
        </td>
      </tr>`).join('');
  } catch (err) {
    tampilPesan(err.message, 'danger');
  }
}

// Membuka modal dalam mode tambah
document.getElementById('btn-tambah').addEventListener('click', () => {
  modeEdit = false;
  form.reset();
  form.elements.id_buku.readOnly = false;
  document.getElementById('judul-modal').textContent = 'Tambah Buku';
  document.getElementById('pesan-modal').innerHTML = '';
  modal.show();
});

// Tombol Edit dan Hapus pada tabel (event delegation)
tbody.addEventListener('click', async (e) => {
  const idEdit = e.target.dataset.edit;
  const idHapus = e.target.dataset.hapus;
  try {
    if (idEdit) {
      const b = await api('/api/buku/' + encodeURIComponent(idEdit));
      modeEdit = true;
      FIELD.forEach((k) => { form.elements[k].value = b[k] ?? ''; });
      form.elements.id_buku.readOnly = true;
      document.getElementById('judul-modal').textContent = 'Edit Buku';
      document.getElementById('pesan-modal').innerHTML = '';
      modal.show();
    } else if (idHapus && confirm(`Hapus buku ${idHapus}?`)) {
      const r = await api('/api/buku/' + encodeURIComponent(idHapus), { method: 'DELETE' });
      tampilPesan(r.message);
      muatBuku();
    }
  } catch (err) {
    tampilPesan(err.message, 'danger');
  }
});

// CREATE / UPDATE: kirim form
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const body = Object.fromEntries(new FormData(form));
  try {
    const r = modeEdit
      ? await api('/api/buku/' + encodeURIComponent(body.id_buku), { method: 'PUT', body })
      : await api('/api/buku', { method: 'POST', body });
    modal.hide();
    tampilPesan(r.message);
    muatBuku();
  } catch (err) {
    tampilPesan(err.message, 'danger', 'pesan-modal');
  }
});

// Pencarian
document.getElementById('form-cari').addEventListener('submit', (e) => {
  e.preventDefault();
  muatBuku(document.getElementById('input-cari').value.trim());
});

muatBuku();
