const express = require('express');

const router = express.Router();

// Tampilan web interaktif untuk Asisten Chatbot PlantCare (berjalan di lokal maupun Vercel).
router.get('/chatbot', (req, res) => {
    res.type('html').send(`<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>PlantCare AI Assistant — Chatbot Perawatan Tanaman</title>
    <style>
        :root {
            --bg: #f3f7f4;
            --surface: #ffffff;
            --primary: #1b6b46;
            --primary-dark: #134e33;
            --primary-soft: #e6f4ec;
            --text: #18251e;
            --muted: #5a6d62;
            --border: #d8e4dc;
            --danger: #c0392b;
        }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            background: linear-gradient(160deg, #edf5ef 0%, #f8fbf9 100%);
            color: var(--text);
            min-height: 100vh;
            display: flex;
            flex-direction: column;
        }
        header {
            background: var(--primary-dark);
            color: #fff;
            padding: 14px 24px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
            flex-wrap: wrap;
            box-shadow: 0 2px 10px rgba(19, 78, 51, 0.16);
        }
        .brand { display: flex; align-items: center; gap: 10px; }
        .brand-logo {
            width: 36px; height: 36px; border-radius: 10px;
            background: rgba(255,255,255,0.16);
            display: grid; place-items: center; font-size: 20px;
        }
        .brand h1 { font-size: 17px; font-weight: 700; }
        .brand p { font-size: 12px; opacity: 0.85; }
        .nav-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
        .pill {
            font-size: 12px; padding: 6px 12px; border-radius: 999px;
            background: rgba(255,255,255,0.14); color: #fff; text-decoration: none;
            border: 1px solid rgba(255,255,255,0.22); cursor: pointer;
        }
        .pill:hover { background: rgba(255,255,255,0.24); }
        main {
            flex: 1;
            width: 100%;
            max-width: 960px;
            margin: 20px auto;
            padding: 0 16px;
            display: grid;
            grid-template-columns: 280px 1fr;
            gap: 16px;
            align-items: start;
        }
        @media (max-width: 780px) {
            main { grid-template-columns: 1fr; }
        }
        .card {
            background: var(--surface);
            border: 1px solid var(--border);
            border-radius: 16px;
            box-shadow: 0 8px 24px rgba(19, 78, 51, 0.06);
        }
        .sidebar { padding: 18px; display: flex; flex-direction: column; gap: 14px; }
        .sidebar h2 { font-size: 14px; color: var(--primary-dark); text-transform: uppercase; letter-spacing: 0.04em; }
        .auth-tabs { display: flex; gap: 6px; background: var(--bg); padding: 4px; border-radius: 10px; }
        .auth-tab {
            flex: 1; border: none; background: transparent; padding: 7px; border-radius: 8px;
            font-size: 13px; font-weight: 600; color: var(--muted); cursor: pointer;
        }
        .auth-tab.active { background: #fff; color: var(--primary-dark); box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
        .field { display: flex; flex-direction: column; gap: 4px; margin-bottom: 10px; }
        .field label { font-size: 12px; color: var(--muted); font-weight: 600; }
        .field input {
            padding: 9px 11px; border: 1px solid var(--border); border-radius: 10px;
            font-size: 13px; outline: none;
        }
        .field input:focus { border-color: var(--primary); }
        .btn {
            background: var(--primary); color: #fff; border: none; border-radius: 10px;
            padding: 10px 14px; font-size: 13px; font-weight: 600; cursor: pointer; width: 100%;
        }
        .btn:hover { background: var(--primary-dark); }
        .btn-outline {
            background: transparent; color: var(--primary-dark);
            border: 1px solid var(--border);
        }
        .btn-outline:hover { background: var(--primary-soft); }
        .status-box {
            padding: 12px; border-radius: 12px; background: var(--primary-soft);
            font-size: 13px; line-height: 1.5;
        }
        .error-text { color: var(--danger); font-size: 12px; min-height: 16px; }
        .stats { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
        .stat {
            background: var(--bg); border-radius: 10px; padding: 10px; text-align: center;
        }
        .stat strong { display: block; font-size: 18px; color: var(--primary-dark); }
        .stat span { font-size: 11px; color: var(--muted); }
        .chat-panel {
            display: flex; flex-direction: column; height: 74vh; min-height: 500px; overflow: hidden;
        }
        .chat-head {
            padding: 14px 18px; border-bottom: 1px solid var(--border);
            display: flex; justify-content: space-between; align-items: center; gap: 8px;
        }
        .chat-head h2 { font-size: 15px; }
        .badge {
            font-size: 11px; padding: 4px 10px; border-radius: 999px;
            background: var(--primary-soft); color: var(--primary-dark); font-weight: 600;
        }
        .messages {
            flex: 1; overflow-y: auto; padding: 18px; display: flex; flex-direction: column; gap: 12px;
            background: #fafdfb;
        }
        .msg {
            max-width: 82%; padding: 11px 14px; border-radius: 14px; font-size: 14px;
            line-height: 1.55; white-space: pre-wrap; word-wrap: break-word;
        }
        .msg.user {
            align-self: flex-end; background: var(--primary); color: #fff;
            border-bottom-right-radius: 4px;
        }
        .msg.assistant {
            align-self: flex-start; background: #fff; color: var(--text);
            border: 1px solid var(--border); border-bottom-left-radius: 4px;
        }
        .msg-meta {
            display: block; font-size: 11px; margin-top: 6px; opacity: 0.72;
        }
        .chips {
            padding: 10px 16px 4px; display: flex; gap: 6px; flex-wrap: wrap;
            border-top: 1px solid var(--border); background: #fff;
        }
        .chip {
            border: 1px solid var(--border); background: var(--bg); color: var(--primary-dark);
            border-radius: 999px; padding: 6px 11px; font-size: 12px; cursor: pointer;
        }
        .chip:hover { background: var(--primary-soft); border-color: var(--primary); }
        .composer {
            padding: 12px 16px 14px; display: flex; gap: 10px; background: #fff;
        }
        .composer textarea {
            flex: 1; resize: none; border: 1px solid var(--border); border-radius: 12px;
            padding: 10px 12px; font-family: inherit; font-size: 14px; height: 46px; outline: none;
        }
        .composer textarea:focus { border-color: var(--primary); }
        .composer button { width: auto; padding: 0 18px; }
        .hidden { display: none !important; }
    </style>
</head>
<body>
    <header>
        <div class="brand">
            <div class="brand-logo" aria-hidden="true">🌿</div>
            <div>
                <h1>PlantCare AI Assistant</h1>
                <p>Chatbot Perawatan Tanaman terhubung ke REST API &amp; OpenRouter.ai</p>
            </div>
        </div>
        <div class="nav-actions">
            <a class="pill" href="/api-docs" target="_blank" rel="noopener">Swagger UI</a>
            <a class="pill" href="/api/health" target="_blank" rel="noopener">Health Check</a>
            <button class="pill" id="clearChatBtn" type="button">Bersihkan Chat</button>
        </div>
    </header>

    <main>
        <aside class="card sidebar">
            <h2>Akun &amp; Autentikasi JWT</h2>

            <div id="loggedOutView">
                <div class="auth-tabs">
                    <button class="auth-tab active" id="tabLogin" type="button">Login</button>
                    <button class="auth-tab" id="tabRegister" type="button">Register</button>
                </div>
                <form id="authForm" style="margin-top: 12px;">
                    <div class="field hidden" id="namaGroup">
                        <label for="namaInput">Nama</label>
                        <input id="namaInput" type="text" placeholder="Nama lengkap">
                    </div>
                    <div class="field">
                        <label for="emailInput">Email</label>
                        <input id="emailInput" type="email" placeholder="nama@email.com" required>
                    </div>
                    <div class="field">
                        <label for="passwordInput">Password</label>
                        <input id="passwordInput" type="password" placeholder="Minimal 8 karakter" required>
                    </div>
                    <p class="error-text" id="authError"></p>
                    <button class="btn" id="authSubmitBtn" type="submit">Masuk</button>
                </form>
            </div>

            <div id="loggedInView" class="hidden">
                <div class="status-box">
                    <strong id="userNameLabel">-</strong><br>
                    <span id="userEmailLabel" style="color: var(--muted);"></span><br>
                    <span class="badge" id="userRoleLabel" style="margin-top: 6px; display: inline-block;">user</span>
                </div>
                <div class="stats" style="margin: 12px 0;">
                    <div class="stat">
                        <strong id="statTanaman">-</strong>
                        <span>Tanaman</span>
                    </div>
                    <div class="stat">
                        <strong id="statJadwal">-</strong>
                        <span>Jadwal Aktif</span>
                    </div>
                </div>
                <div id="userQuickActions" style="display: flex; flex-direction: column; gap: 8px; margin-bottom: 10px;">
                    <button class="btn" id="seedDemoBtn" type="button">+ Isi 3 Tanaman &amp; Jadwal Contoh</button>
                    <button class="btn btn-outline" id="toggleAddPlantBtn" type="button">+ Tambah Tanaman Manual</button>
                    <form id="addPlantForm" class="hidden" style="background: var(--bg); padding: 10px; border-radius: 10px;">
                        <div class="field">
                            <label for="plantNama">Nama Tanaman</label>
                            <input id="plantNama" type="text" placeholder="Contoh: Monstera" required>
                        </div>
                        <div class="field">
                            <label for="plantLokasi">Lokasi</label>
                            <input id="plantLokasi" type="text" placeholder="Contoh: Teras Depan">
                        </div>
                        <div class="field">
                            <label for="plantJumlah">Jumlah Pot</label>
                            <input id="plantJumlah" type="number" min="1" value="1" required>
                        </div>
                        <div class="field">
                            <label for="plantInterval">Jadwal Siram (setiap berapa hari)</label>
                            <input id="plantInterval" type="number" min="1" value="3" required>
                        </div>
                        <div class="field">
                            <label for="plantJam">Jam Siram</label>
                            <input id="plantJam" type="time" value="07:00" required>
                        </div>
                        <button class="btn" type="submit">Simpan Tanaman &amp; Jadwal</button>
                    </form>
                </div>
                <button class="btn btn-outline" id="logoutBtn" type="button">Logout</button>
            </div>

            <p style="font-size: 12px; color: var(--muted); line-height: 1.5;">
                Chatbot menggunakan token JWT Anda untuk membaca konteks koleksi tanaman dan jadwal perawatan dari database PostgreSQL.
            </p>
        </aside>

        <section class="card chat-panel">
            <div class="chat-head">
                <h2>Percakapan Asisten</h2>
                <span class="badge" id="engineBadge">Siap membantu</span>
            </div>

            <div class="messages" id="messages"></div>

            <div class="chips" id="quickChips">
                <button class="chip" type="button" data-q="Apa jadwal perawatan saya terdekat?">Jadwal terdekat</button>
                <button class="chip" type="button" data-q="Ringkas koleksi tanaman saya">Koleksi tanaman</button>
                <button class="chip" type="button" data-q="Kenapa daun tanaman saya menguning dan bagaimana mengatasinya?">Daun menguning</button>
                <button class="chip" type="button" data-q="Tips kebutuhan cahaya dan media tanam untuk tanaman hias">Tips cahaya &amp; media</button>
            </div>

            <form class="composer" id="chatForm">
                <textarea id="chatInput" placeholder="Tanyakan jadwal perawatan, koleksi tanaman, atau tips merawat tanaman..." required></textarea>
                <button class="btn" id="sendBtn" type="submit">Kirim</button>
            </form>
        </section>
    </main>

    <script>
        const STORAGE_KEY = 'plantcare_chatbot_session';
        let authMode = 'login';
        let session = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
        let history = [];

        const el = (id) => document.getElementById(id);
        const messagesBox = el('messages');

        function appendMessage(role, text, meta) {
            const div = document.createElement('div');
            div.className = 'msg ' + role;
            div.textContent = text;
            if (meta) {
                const span = document.createElement('span');
                span.className = 'msg-meta';
                span.textContent = meta;
                div.appendChild(span);
            }
            messagesBox.appendChild(div);
            messagesBox.scrollTop = messagesBox.scrollHeight;
            return div;
        }

        function renderAuth() {
            if (session && session.accessToken) {
                el('loggedOutView').classList.add('hidden');
                el('loggedInView').classList.remove('hidden');
                el('userNameLabel').textContent = session.user?.nama || 'Pengguna';
                el('userEmailLabel').textContent = session.user?.email || '';
                el('userRoleLabel').textContent = 'Role: ' + (session.user?.role || 'user');
                const isAdmin = session.user?.role === 'admin';
                el('userQuickActions').classList.toggle('hidden', isAdmin);
                refreshStats();
            } else {
                el('loggedOutView').classList.remove('hidden');
                el('loggedInView').classList.add('hidden');
            }
        }

        async function apiFetch(path, options = {}) {
            const headers = { ...(options.headers || {}) };
            if (session && session.accessToken) headers.Authorization = 'Bearer ' + session.accessToken;
            if (options.body && !headers['Content-Type']) headers['Content-Type'] = 'application/json';
            const res = await fetch(path, { ...options, headers });
            const json = await res.json().catch(() => ({}));
            return { res, json };
        }

        async function refreshStats() {
            if (!session || !session.accessToken) return;
            try {
                const [t, j] = await Promise.all([
                    apiFetch('/api/tanaman'),
                    apiFetch('/api/jadwal?status=aktif')
                ]);
                if (t.res.ok && Array.isArray(t.json.data)) el('statTanaman').textContent = t.json.data.length;
                if (j.res.ok && Array.isArray(j.json.data)) el('statJadwal').textContent = j.json.data.length;
            } catch (_) {}
        }

        function todayIso() {
            return new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
        }

        function addDaysIso(days) {
            const d = new Date(todayIso() + 'T00:00:00Z');
            d.setUTCDate(d.getUTCDate() + days);
            return d.toISOString().slice(0, 10);
        }

        el('toggleAddPlantBtn').addEventListener('click', () => {
            el('addPlantForm').classList.toggle('hidden');
        });

        el('addPlantForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            try {
                const [katRes, jnsRes] = await Promise.all([
                    apiFetch('/api/kategori'),
                    apiFetch('/api/jenis-perawatan')
                ]);
                const kategoriId = katRes.json.data?.[0]?.id;
                const jenisList = jnsRes.json.data || [];
                const jnsSiram = jenisList.find((j) => /(siram|nyiram)/i.test(j.nama)) || jenisList[0];
                if (!kategoriId) {
                    appendMessage('assistant', 'Data kategori belum tersedia.', 'Sistem');
                    return;
                }
                const payload = {
                    kategori_id: kategoriId,
                    nama: el('plantNama').value.trim(),
                    tanggal_tanam: todayIso(),
                    lokasi: el('plantLokasi').value.trim() || 'Teras Rumah',
                    jumlah: Number(el('plantJumlah').value) || 1
                };
                const { res, json } = await apiFetch('/api/tanaman', { method: 'POST', body: JSON.stringify(payload) });
                if (!res.ok) {
                    appendMessage('assistant', json.message || 'Gagal menambah tanaman.', 'Error ' + res.status);
                    return;
                }
                const interval = Number(el('plantInterval').value) || 3;
                const jamSiram = el('plantJam').value || '07:00';
                if (jnsSiram && json.data?.id) {
                    await apiFetch('/api/jadwal', {
                        method: 'POST',
                        body: JSON.stringify({
                            tanaman_id: json.data.id,
                            jenis_perawatan_id: jnsSiram.id,
                            interval_hari: interval,
                            tanggal_berikutnya: addDaysIso(1),
                            jam_perawatan: jamSiram,
                            catatan: 'Jadwal otomatis saat tambah tanaman'
                        })
                    });
                }
                el('plantNama').value = '';
                el('plantLokasi').value = '';
                el('plantJumlah').value = '1';
                el('plantInterval').value = '3';
                el('plantJam').value = '07:00';
                el('addPlantForm').classList.add('hidden');
                await refreshStats();
                appendMessage('assistant', 'Tanaman "' + json.data.nama + '" dan jadwal ' + (jnsSiram ? jnsSiram.nama : 'perawatan') + ' (tiap ' + interval + ' hari pukul ' + jamSiram + ') berhasil ditambahkan! Coba tanya "Jadwal terdekat" sekarang.', 'Sistem');
            } catch (_) {
                appendMessage('assistant', 'Gagal terhubung ke server saat menambah tanaman.', 'Network Error');
            }
        });

        el('seedDemoBtn').addEventListener('click', async () => {
            const btn = el('seedDemoBtn');
            btn.disabled = true;
            btn.textContent = 'Menambahkan data...';
            try {
                const [katRes, jnsRes] = await Promise.all([
                    apiFetch('/api/kategori'),
                    apiFetch('/api/jenis-perawatan')
                ]);
                const kategoris = katRes.json.data || [];
                const jenisList = jnsRes.json.data || [];
                if (!kategoris.length || !jenisList.length) {
                    appendMessage('assistant', 'Data master kategori/jenis perawatan belum ditemukan.', 'Sistem');
                    return;
                }
                const katDaun = kategoris.find((k) => /daun/i.test(k.nama)) || kategoris[0];
                const katBunga = kategoris.find((k) => /bunga/i.test(k.nama)) || kategoris[0];
                const jnsSiram = jenisList.find((j) => /(siram|nyiram)/i.test(j.nama)) || jenisList[0];
                const jnsPupuk = jenisList.find((j) => /(pupuk|mupuk)/i.test(j.nama)) || jenisList[0];
                const jnsPangkas = jenisList.find((j) => /(pangkas|mangkas)/i.test(j.nama)) || jenisList[0];

                const samples = [
                    {
                        plant: { kategori_id: katDaun.id, nama: 'Monstera Deliciosa', nama_latin: 'Monstera deliciosa', tanggal_tanam: todayIso(), lokasi: 'Ruang Tamu', jumlah: 1, catatan: 'Cahaya sedang tidak langsung' },
                        schedule: { jenis_perawatan_id: jnsSiram.id, interval_hari: 3, tanggal_berikutnya: addDaysIso(1), jam_perawatan: '07:30', catatan: 'Siram secukupnya sampai lembab' }
                    },
                    {
                        plant: { kategori_id: katBunga.id, nama: 'Anggrek Bulan', nama_latin: 'Phalaenopsis amabilis', tanggal_tanam: todayIso(), lokasi: 'Teras Depan', jumlah: 2, catatan: 'Media arang dan pakis' },
                        schedule: { jenis_perawatan_id: jnsPupuk.id, interval_hari: 14, tanggal_berikutnya: addDaysIso(2), jam_perawatan: '08:00', catatan: 'Pupuk cair anggrek dosis rendah' }
                    },
                    {
                        plant: { kategori_id: katDaun.id, nama: 'Lidah Mertua', nama_latin: 'Sansevieria trifasciata', tanggal_tanam: todayIso(), lokasi: 'Kamar Kerja', jumlah: 3, catatan: 'Tahan kering dan cahaya rendah' },
                        schedule: { jenis_perawatan_id: jnsPangkas.id, interval_hari: 30, tanggal_berikutnya: addDaysIso(5), jam_perawatan: '16:30', catatan: 'Bersihkan ujung daun kering' }
                    }
                ];

                let createdPlants = 0;
                for (const item of samples) {
                    const pRes = await apiFetch('/api/tanaman', { method: 'POST', body: JSON.stringify(item.plant) });
                    if (pRes.res.ok && pRes.json.data?.id) {
                        createdPlants++;
                        await apiFetch('/api/jadwal', {
                            method: 'POST',
                            body: JSON.stringify({ tanaman_id: pRes.json.data.id, ...item.schedule })
                        });
                    }
                }
                await refreshStats();
                appendMessage(
                    'assistant',
                    'Berhasil menambahkan ' + createdPlants + ' tanaman contoh (Monstera Deliciosa, Anggrek Bulan, Lidah Mertua) beserta jadwal perawatannya! Sekarang coba klik "Koleksi tanaman" atau "Jadwal terdekat".',
                    'Sistem'
                );
            } catch (_) {
                appendMessage('assistant', 'Gagal menambahkan data contoh.', 'Network Error');
            } finally {
                btn.disabled = false;
                btn.textContent = '+ Isi 3 Tanaman & Jadwal Contoh';
            }
        });

        function setAuthMode(mode) {
            authMode = mode;
            el('tabLogin').classList.toggle('active', mode === 'login');
            el('tabRegister').classList.toggle('active', mode === 'register');
            el('namaGroup').classList.toggle('hidden', mode !== 'register');
            el('authSubmitBtn').textContent = mode === 'login' ? 'Masuk' : 'Daftar & Masuk';
            el('authError').textContent = '';
        }

        el('tabLogin').addEventListener('click', () => setAuthMode('login'));
        el('tabRegister').addEventListener('click', () => setAuthMode('register'));

        el('authForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            el('authError').textContent = '';
            const payload = {
                email: el('emailInput').value.trim(),
                password: el('passwordInput').value
            };
            if (authMode === 'register') payload.nama = el('namaInput').value.trim();

            try {
                const res = await fetch('/api/auth/' + authMode, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                const json = await res.json();
                if (!res.ok || !json.success) {
                    el('authError').textContent = json.message || 'Autentikasi gagal';
                    return;
                }
                session = json.data;
                localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
                el('passwordInput').value = '';
                renderAuth();
                appendMessage('assistant', 'Berhasil masuk sebagai ' + session.user.nama + '. Silakan mulai bertanya tentang tanaman atau jadwal perawatan Anda!', 'Sistem');
            } catch (err) {
                el('authError').textContent = 'Gagal terhubung ke server';
            }
        });

        el('logoutBtn').addEventListener('click', async () => {
            if (session && session.refreshToken) {
                try {
                    await fetch('/api/auth/logout', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ refreshToken: session.refreshToken })
                    });
                } catch (_) {}
            }
            session = null;
            history = [];
            localStorage.removeItem(STORAGE_KEY);
            el('statTanaman').textContent = '-';
            el('statJadwal').textContent = '-';
            renderAuth();
            appendMessage('assistant', 'Anda telah logout. Silakan login kembali untuk menggunakan chatbot.', 'Sistem');
        });

        async function sendPrompt(text) {
            const trimmed = text.trim();
            if (!trimmed) return;
            if (!session || !session.accessToken) {
                appendMessage('assistant', 'Silakan login atau register terlebih dahulu di panel kiri agar saya bisa mengakses data tanaman Anda.', 'Perlu Login');
                return;
            }

            appendMessage('user', trimmed);
            el('chatInput').value = '';
            el('sendBtn').disabled = true;
            const loading = appendMessage('assistant', 'Sedang menyiapkan jawaban...', 'Mengetik...');

            try {
                const res = await fetch('/api/chatbot', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: 'Bearer ' + session.accessToken
                    },
                    body: JSON.stringify({ message: trimmed, history })
                });
                const json = await res.json();
                loading.remove();

                if (res.status === 401) {
                    session = null;
                    localStorage.removeItem(STORAGE_KEY);
                    renderAuth();
                    appendMessage('assistant', 'Sesi login Anda kedaluwarsa. Silakan login kembali di panel kiri.', '401 Unauthorized');
                    return;
                }
                if (!res.ok || !json.success) {
                    appendMessage('assistant', json.message || 'Gagal memproses pesan.', 'Error ' + res.status);
                    return;
                }

                const { reply, source, model, context } = json.data;
                if (context) {
                    el('statTanaman').textContent = context.total_tanaman;
                    el('statJadwal').textContent = context.total_jadwal_aktif;
                }
                const label = source === 'openrouter' ? 'OpenRouter AI (' + model + ')' : 'Asisten PlantCare (Fallback)';
                el('engineBadge').textContent = source === 'openrouter' ? 'OpenRouter AI Aktif' : 'Mode Asisten Lokal';
                appendMessage('assistant', reply, label);

                history.push({ role: 'user', content: trimmed });
                history.push({ role: 'assistant', content: reply });
                if (history.length > 6) history = history.slice(-6);
            } catch (err) {
                loading.remove();
                appendMessage('assistant', 'Terjadi kendala jaringan saat menghubungi server.', 'Network Error');
            } finally {
                el('sendBtn').disabled = false;
                el('chatInput').focus();
            }
        }

        el('chatForm').addEventListener('submit', (e) => {
            e.preventDefault();
            sendPrompt(el('chatInput').value);
        });

        el('chatInput').addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendPrompt(el('chatInput').value);
            }
        });

        el('quickChips').addEventListener('click', (e) => {
            const btn = e.target.closest('[data-q]');
            if (btn) sendPrompt(btn.getAttribute('data-q'));
        });

        el('clearChatBtn').addEventListener('click', () => {
            history = [];
            messagesBox.innerHTML = '';
            appendMessage('assistant', 'Riwayat percakapan dibersihkan. Ada yang bisa saya bantu seputar tanaman Anda?', 'Sistem');
        });

        renderAuth();
        appendMessage(
            'assistant',
            'Halo! Saya Asisten PlantCare. Login di panel kiri lalu tanyakan jadwal perawatan terdekat, ringkasan tanaman Anda, atau tips merawat tanaman hias.',
            'PlantCare Assistant'
        );
    </script>
</body>
</html>`);
});

module.exports = router;
