const { createChatbotService } = require('../../src/services/chatbotService');

describe('Unit Test chatbotService (OpenRouter.ai & fallback)', () => {
    let tanamanRepo;
    let jadwalRepo;
    let fetchFn;
    const userA = { userId: 10, role: 'user' };
    const origKey = process.env.OPENROUTER_API_KEY;
    const origModel = process.env.OPENROUTER_MODEL;

    beforeEach(() => {
        delete process.env.OPENROUTER_API_KEY;
        delete process.env.OPENROUTER_MODEL;
        tanamanRepo = {
            findAll: jest.fn().mockResolvedValue([
                { id: 1, nama: 'Monstera', kategori_nama: 'Tanaman Hias Daun', jumlah: 2, lokasi: 'Teras' }
            ])
        };
        jadwalRepo = {
            findAll: jest.fn().mockResolvedValue([
                {
                    id: 5,
                    tanaman_id: 1,
                    tanaman_nama: 'Monstera',
                    jenis_perawatan_nama: 'Menyiram',
                    interval_hari: 3,
                    tanggal_berikutnya: '2026-06-18T00:00:00.000Z',
                    jam_perawatan: '07:30'
                }
            ])
        };
        fetchFn = jest.fn();
    });

    afterAll(() => {
        if (origKey !== undefined) process.env.OPENROUTER_API_KEY = origKey;
        else delete process.env.OPENROUTER_API_KEY;
        if (origModel !== undefined) process.env.OPENROUTER_MODEL = origModel;
        else delete process.env.OPENROUTER_MODEL;
    });

    test('menolak pesan kosong atau terlalu panjang (400)', async () => {
        const service = createChatbotService({ tanamanRepo, jadwalRepo, fetchFn });
        await expect(service.chat({ message: '   ' }, userA))
            .rejects.toMatchObject({ statusCode: 400, message: 'Pesan chatbot wajib diisi' });
        await expect(service.chat({ message: 'a'.repeat(1001) }, userA))
            .rejects.toMatchObject({ statusCode: 400 });
    });

    test('menggunakan OpenRouter.ai saat OPENROUTER_API_KEY tersedia dan menyertakan konteks user', async () => {
        process.env.OPENROUTER_API_KEY = 'sk-or-test-key';
        process.env.OPENROUTER_MODEL = 'openrouter/free';
        fetchFn.mockResolvedValue({
            ok: true,
            json: async () => ({
                model: 'meta-llama/llama-3.2-3b-instruct:free',
                choices: [{ message: { content: 'Siram Monstera Anda pada 2026-06-18 pukul 07:30.' } }]
            })
        });

        const service = createChatbotService({ tanamanRepo, jadwalRepo, fetchFn });
        const result = await service.chat({
            message: 'Kapan saya harus menyiram Monstera?',
            history: [{ role: 'user', content: 'Halo' }, { role: 'assistant', content: 'Halo!' }]
        }, userA);

        expect(fetchFn).toHaveBeenCalledTimes(1);
        const [, options] = fetchFn.mock.calls[0];
        expect(options.headers.Authorization).toBe('Bearer sk-or-test-key');
        const sentBody = JSON.parse(options.body);
        expect(sentBody.messages[0].content).toContain('Monstera');
        expect(sentBody.messages[0].content).toContain('Menyiram');
        expect(result).toEqual({
            reply: 'Siram Monstera Anda pada 2026-06-18 pukul 07:30.',
            source: 'openrouter',
            model: 'meta-llama/llama-3.2-3b-instruct:free',
            context: { total_tanaman: 1, total_jadwal_aktif: 1 }
        });
    });

    test('fallback dengan aman ketika OpenRouter gagal atau API key belum diatur', async () => {
        const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
        process.env.OPENROUTER_API_KEY = 'sk-or-test-key';
        fetchFn.mockRejectedValue(new Error('network timeout'));

        const service = createChatbotService({ tanamanRepo, jadwalRepo, fetchFn });
        const jadwalReply = await service.chat({ message: 'Apa jadwal perawatan saya terdekat?' }, userA);
        expect(jadwalReply.source).toBe('fallback');
        expect(jadwalReply.reply).toContain('Monstera');
        expect(jadwalReply.reply).toContain('Menyiram');
        expect(jadwalReply.context).toEqual({ total_tanaman: 1, total_jadwal_aktif: 1 });

        delete process.env.OPENROUTER_API_KEY;
        const koleksiReply = await service.chat({ message: 'Ringkas koleksi tanaman saya' }, userA);
        expect(koleksiReply.reply).toContain('Monstera');

        const tipsReply = await service.chat({ message: 'Kenapa daun tanaman saya menguning?' }, userA);
        expect(tipsReply.reply).toContain('Daun menguning');

        const cahayaReply = await service.chat({ message: 'Tips kebutuhan cahaya indoor' }, userA);
        expect(cahayaReply.reply).toContain('cahaya');

        const haloReply = await service.chat({ message: 'Halo' }, userA);
        expect(haloReply.reply).toContain('Asisten PlantCare');

        warnSpy.mockRestore();
    });
});
