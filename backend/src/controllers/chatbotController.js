const chatbotService = require('../services/chatbotService');
const { handleControllerError } = require('../utils/AppError');

async function chat(req, res) {
    try {
        const data = await chatbotService.chat(req.body, req.user);
        return res.status(200).json({
            success: true,
            message: 'Respons chatbot berhasil dibuat',
            data
        });
    } catch (err) {
        return handleControllerError(res, err, 'Chatbot error');
    }
}

module.exports = { chat };
