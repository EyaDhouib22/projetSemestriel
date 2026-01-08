// backend/controllers/aiController.js
const { callOpenRouter } = require("../config/aiConfig");

// @desc Générer une description attractive pour un cours
exports.generateCourseDescription = async (req, res) => {
    try {
        const { title, instructor, keywords } = req.body;

        if (!title || !instructor) {
            return res.status(400).json({ 
                success: false, 
                message: "Le titre et l'instructeur sont requis" 
            });
        }

        const keywordsText = keywords && keywords.length > 0 ? keywords.join(", ") : "non spécifiés";

        const prompt = `
            Génère une description attractive et professionnelle pour un cours en ligne.
            Titre du cours : ${title}
            Instructeur : ${instructor}
            Mots-clés : ${keywordsText}

            La description doit :
            - Être engageante et motivante (2-3 paragraphes).
            - Mentionner les bénéfices concrets pour l'étudiant.
            - Inclure les points clés de l'apprentissage.
            - Terminer par un appel à l'action.
            - Être rédigée en français.

            Retourne uniquement la description, sans titre, sans astérisques de gras (**).
        `;

        const description = await callOpenRouter(prompt);

        res.json({
            success: true,
            data: { description }
        });
    } catch (error) {
        console.error("Erreur génération description:", error);
        res.status(500).json({ 
            success: false, 
            message: "Erreur lors de la génération par l'IA",
            error: error.message 
        });
    }
};