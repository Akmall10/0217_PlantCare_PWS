const tanamanRepository = require('../repositories/tanamanRepository');
const jadwalRepository = require('../repositories/jadwalRepository');
const { AppError } = require('../utils/AppError');

const DEFAULT_OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const DEFAULT_OPENROUTER_MODEL = 'openrouter/free';
const MAX_MESSAGE_LENGTH = 1000;

function toPlain(item) {
    return typeof item?.toJSON === 'function' ? item.toJSON() : { ...item };
}

function formatDateOnly(val) {
    if (!val) return '-';
    return String(val).slice(0, 10);
}

function buildContextSummary(plants, schedules) {
    const plantLines = plants.slice(0, 15).map((p) => {
        const kategori = p.kategori_nama ? ` [${p.kategori_nama}]` : '';
        const lokasi = p.lokasi ? `, lokasi: ${p.lokasi}` : '';
        return `- ${p.nama}${kategori} (jumlah: ${p.jumlah}${lokasi})`;
    });
    const scheduleLines = schedules.slice(0, 15).map((s) => {
        const namaTanaman = s.tanaman_nama || `Tanaman #${s.tanaman_id}`;
        const jenis = s.jenis_perawatan_nama || `Perawatan #${s.jenis_perawatan_id}`;
        return `- ${namaTanaman}: ${jenis} setiap ${s.interval_hari} hari, jadwal berikutnya ${formatDateOnly(s.tanggal_berikutnya)} (${s.jam_perawatan || '08:00'})`;
    });

    return [
        `Jumlah tanaman tercatat: ${plants.length}.`,
        plantLines.length ? `Daftar tanaman:\n${plantLines.join('\n')}` : 'Belum ada tanaman tercatat.',
        `Jumlah jadwal perawatan aktif: ${schedules.length}.`,
        scheduleLines.length ? `Jadwal terdekat:\n${scheduleLines.join('\n')}` : 'Belum ada jadwal perawatan aktif.'
    ].join('\n');
}

function buildFallbackReply(message, plants, schedules) {
    const q = message.toLowerCase();

    if (/(kuning|menguning|layu|busuk|sakit|hama)/.test(q)) {
        return 'Daun menguning atau layu umumnya disebabkan oleh penyiraman berlebih (media terlalu basah), drainase pot kurang baik, atau cahaya yang tidak sesuai kategori tanaman. Periksa kelembaban tanah 2-3 cm di bawah permukaan sebelum menyiram, pangkas daun yang rusak, dan catat kondisinya di Jurnal Pertumbuhan (POST /api/jurnal).';
    }

    if (/(cahaya|matahari|indoor|outdoor|media|tanah)/.test(q)) {
        return 'Sesuaikan penempatan tanaman dengan kategori kebutuhan cahayanya: cahaya rendah cocok di dalam ruangan teduh, sedang di dekat jendela dengan cahaya tidak langsung, dan tinggi untuk area terang/teras. Gunakan media tanam porous agar akar tidak tergenang.';
    }

    if (/(jadwal|terdekat|kapan|perawatan|siram|pupuk)/.test(q)) {
        if (!schedules.length) {
            return 'Saat ini belum ada jadwal perawatan aktif yang tercatat. Anda dapat menambahkannya melalui endpoint POST /api/jadwal agar saya bisa mengingatkan jadwal berikutnya.';
        }
        const top = schedules.slice(0, 5).map((s, idx) => (
            `${idx + 1}. ${s.tanaman_nama || `Tanaman #${s.tanaman_id}`} — ${s.jenis_perawatan_nama || 'Perawatan'} pada ${formatDateOnly(s.tanggal_berikutnya)} pukul ${s.jam_perawatan || '08:00'} (setiap ${s.interval_hari} hari)`
        ));
        return `Berikut jadwal perawatan aktif terdekat Anda (${schedules.length} total):\n${top.join('\n')}\n\nTips: Setelah selesai merawat, gunakan PATCH /api/jadwal/{id}/selesai agar tanggal berikutnya dihitung otomatis (WIB).`;
    }

    if (/(koleksi|daftar|tanaman saya|ringkas|berapa)/.test(q)) {
        if (!plants.length) {
            return 'Koleksi tanaman Anda masih kosong. Tambahkan tanaman pertama melalui POST /api/tanaman agar saya bisa membantu memantau perawatannya.';
        }
        const list = plants.slice(0, 8).map((p, idx) => (
            `${idx + 1}. ${p.nama}${p.kategori_nama ? ` (${p.kategori_nama})` : ''} — ${p.jumlah} pot${p.lokasi ? ` di ${p.lokasi}` : ''}`
        ));
        return `Ringkasan koleksi Anda (${plants.length} tanaman, ${schedules.length} jadwal aktif):\n${list.join('\n')}`;
    }

    if (/(halo|hai|hello|hi|selamat|mulai|bantu)/.test(q)) {
        return `Halo! Saya Asisten PlantCare. Saat ini terdeteksi ${plants.length} tanaman dan ${schedules.length} jadwal perawatan aktif di akun Anda. Tanyakan tentang jadwal terdekat, ringkasan koleksi tanaman, atau tips mengatasi masalah daun dan penyiraman.`;
    }

    return `Saya Asisten PlantCare (tercatat ${plants.length} tanaman & ${schedules.length} jadwal aktif). Anda bisa menanyakan:\n- "Apa jadwal perawatan saya terdekat?"\n- "Ringkas koleksi tanaman saya"\n- "Kenapa daun tanaman saya menguning?"\n- "Tips kebutuhan cahaya dan media tanam"`;
}

function sanitizeHistory(history) {
    if (!Array.isArray(history)) return [];
    return history
        .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
        .slice(-6)
        .map((m) => ({ role: m.role, content: m.content.trim().slice(0, MAX_MESSAGE_LENGTH) }));
}

function createChatbotService({
    tanamanRepo = tanamanRepository,
    jadwalRepo = jadwalRepository,
    fetchFn = (...args) => global.fetch(...args)
} = {}) {
    async function chat(body = {}, user) {
        const message = typeof body.message === 'string' ? body.message.trim() : '';
        if (!message) {
            throw new AppError(400, 'Pesan chatbot wajib diisi');
        }
        if (message.length > MAX_MESSAGE_LENGTH) {
            throw new AppError(400, `Pesan maksimal ${MAX_MESSAGE_LENGTH} karakter`);
        }

        const [rawPlants, rawSchedules] = await Promise.all([
            tanamanRepo.findAll({ userId: user.userId, role: user.role }),
            jadwalRepo.findAll({ userId: user.userId, role: user.role, status: 'aktif' })
        ]);
        const plants = rawPlants.map(toPlain);
        const schedules = rawSchedules.map(toPlain);
        const context = {
            total_tanaman: plants.length,
            total_jadwal_aktif: schedules.length
        };

        const apiKey = (process.env.OPENROUTER_API_KEY || '').trim();
        const model = (process.env.OPENROUTER_MODEL || DEFAULT_OPENROUTER_MODEL).trim();
        const endpoint = (process.env.OPENROUTER_BASE_URL || DEFAULT_OPENROUTER_URL).trim();

        if (apiKey && typeof fetchFn === 'function') {
            try {
                const systemPrompt = [
                    'Anda adalah Asisten PlantCare yang ramah, ringkas, dan akurat dalam Bahasa Indonesia untuk membantu perawatan tanaman hias.',
                    'Gunakan data akun pengguna berikut bila relevan dengan pertanyaan:',
                    buildContextSummary(plants, schedules)
                ].join('\n\n');

                const messages = [
                    { role: 'system', content: systemPrompt },
                    ...sanitizeHistory(body.history),
                    { role: 'user', content: message }
                ];

                const response = await fetchFn(endpoint, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${apiKey}`,
                        'HTTP-Referer': process.env.APP_URL || 'https://0217-backend-pws.vercel.app',
                        'X-Title': 'PlantCare Backend PWS'
                    },
                    body: JSON.stringify({ model, messages, max_tokens: 450, temperature: 0.6 })
                });

                if (response.ok) {
                    const payload = await response.json();
                    const reply = payload?.choices?.[0]?.message?.content?.trim();
                    if (reply) {
                        return {
                            reply,
                            source: 'openrouter',
                            model: payload.model || model,
                            context
                        };
                    }
                } else {
                    const errText = await response.text().catch(() => '');
                    console.warn(`OpenRouter HTTP ${response.status} (${model}):`, errText.slice(0, 200));
                }
            } catch (err) {
                console.warn('OpenRouter request fallback:', err.message);
            }
        }

        return {
            reply: buildFallbackReply(message, plants, schedules),
            source: 'fallback',
            model: 'plantcare-rule-assistant',
            context
        };
    }

    return { chat };
}

const defaultService = createChatbotService();

module.exports = {
    createChatbotService,
    ...defaultService
};
