const express = require('express');
const router = express.Router();
const { callOpenRouter } = require("../config/aiConfig");
const { protect } = require('../middleware/authMiddleware');
const ChatMessage = require('../models/ChatMessage'); 
const { generateCourseDescription } = require('../controllers/aiController');
router.post('/generate-description', protect, generateCourseDescription);
router.post('/chat', protect, async (req, res) => {
    try {
        const { prompt } = req.body;
        const userId = req.user.id; 

        if (!prompt) return res.status(400).json({ message: "Le prompt est vide" });

        // 1. Appeler l'IA via OpenRouter
        const responseText = await callOpenRouter(prompt);

        // 2. ENREGISTRER dans MongoDB 
        await ChatMessage.create({
            user: userId,
            role: 'user',
            content: prompt
        });

        // 3. ENREGISTRER dans MongoDB (Réponse de l'IA)
        await ChatMessage.create({
            user: userId,
            role: 'assistant',
            content: responseText
        });

        res.json({ success: true, reply: responseText });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// @desc Récupérer l'historique du chat pour l'utilisateur connecté
router.get('/history', protect, async (req, res) => {
    try {
        const history = await ChatMessage.find({ user: req.user.id })
                                         .sort({ timestamp: 1 }); 
        res.json({ success: true, data: history });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

module.exports = router;