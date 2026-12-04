// Memanggil API dan melempar Error jika status HTTP bukan 2xx
async function api(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: { 'Content-Type': 'application/json' },
    body: options.body ? JSON.stringify(options.body) : undefined
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data.errors || ['Terjadi kesalahan.']).join('\n'));
  }
  return data;
}

// Mencegah XSS saat menyisipkan data ke innerHTML
function escapeHtml(s) {
  const peta = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(s ?? '').replace(/[&<>"']/g, (c) => peta[c]);
}

// Menampilkan pesan Bootstrap alert pada elemen dengan id tertentu
function tampilPesan(pesan, tipe = 'success', target = 'pesan') {
  const el = document.getElementById(target);
  el.innerHTML = `<div class="alert alert-${tipe}">${escapeHtml(pesan).replace(/\n/g, '<br>')}</div>`;
  if (tipe === 'success') setTimeout(() => { el.innerHTML = ''; }, 3000);
}
