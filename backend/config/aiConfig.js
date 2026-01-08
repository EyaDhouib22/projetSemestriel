
const axios = require("axios");

const callOpenRouter = async (prompt) => {
    const apiKey = process.env.OPENROUTER_API_KEY;

    if (!apiKey) {
        throw new Error("OPENROUTER_API_KEY est manquante dans le fichier .env");
    }

    try {
        const response = await axios.post(
            "https://openrouter.ai/api/v1/chat/completions",
            {
                model: "meta-llama/llama-3.2-3b-instruct:free", 
                messages: [
                    {
                        role: "system",
                        content: "Tu es un assistant pédagogique pour la plateforme EduPlatform. Réponds de manière concise en français."
                    },
                    {
                        role: "user",
                        content: prompt
                    }
                ],
            },
            {
                headers: {
                    "Authorization": `Bearer ${apiKey}`,
                    "HTTP-Referer": process.env.SITE_URL || "http://localhost:3000",
                    "X-Title": process.env.SITE_NAME || "EduPlatform",
                    "Content-Type": "application/json",
                },
            }
        );

        // Vérification si la réponse contient bien des données
        if (response.data && response.data.choices && response.data.choices[0]) {
            return response.data.choices[0].message.content;
        } else {
            throw new Error("Format de réponse OpenRouter inconnu");
        }

    } catch (error) {
        // Log plus précis pour vous aider
        const errorMsg = error.response?.data?.error?.message || error.message;
        console.error("Détail Erreur OpenRouter:", errorMsg);
        throw new Error(errorMsg);
    }
};

module.exports = { callOpenRouter };