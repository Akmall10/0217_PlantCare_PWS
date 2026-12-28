// Konfigurasi PM2 Process Manager untuk menjalankan backend PlantCare di server/VPS.
module.exports = {
    apps: [
        {
            name: 'plantcare-backend',
            script: './server.js',
            instances: 1,
            exec_mode: 'fork',
            autorestart: true,
            watch: false,
            max_memory_restart: '300M',
            env: {
                NODE_ENV: 'development',
                PORT: 5000
            },
            env_production: {
                NODE_ENV: 'production',
                PORT: 5000,
                TRUST_PROXY: '1'
            }
        }
    ]
};
