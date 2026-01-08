import axios from 'axios';

const API_URL = 'http://localhost:5000/api/ai';

export const askAI = async (prompt) => {
    try {
        const response = await axios.post(`${API_URL}/chat`, { prompt });
        return response.data.reply;
    } catch (error) {
        console.error("Erreur appel IA:", error);
        throw error;
    }
};
export const generateDescriptionIA = async (courseData) => {
    const token = localStorage.getItem('token'); // Récupère le token pour la route protégée
    const response = await axios.post(`${API_URL}/generate-description`, courseData, {
        headers: { Authorization: `Bearer ${token}` }
    });
    return response.data.data.description;
};