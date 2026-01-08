import React, { useState } from "react";
import { generateDescriptionIA } from "../../services/aiService";
import { Sparkles, Copy, Check, Loader2, BookOpen } from "lucide-react";

function GenerateDescription() {
  const [formData, setFormData] = useState({ title: "", instructor: "", keywords: "" });
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleGenerate = async () => {
    if (!formData.title || !formData.instructor) {
      alert("Titre et Instructeur sont obligatoires");
      return;
    }

    setLoading(true);
    try {
      const result = await generateDescriptionIA({
        ...formData,
        keywords: formData.keywords.split(",").map(k => k.trim())
      });
      setDescription(result);
    } catch (error) {
      alert("Erreur lors de la génération");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(description);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto p-6 bg-white rounded-xl shadow-md border border-gray-100 my-8">
      <div className="flex items-center gap-2 mb-6 text-blue-600">
        <Sparkles size={28} />
        <h1 className="text-2xl font-bold text-gray-800">Générateur de Description IA</h1>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Titre du cours *</label>
          <input
            className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all"
            placeholder="Ex: Maîtriser React et Node.js"
            value={formData.title}
            onChange={(e) => setFormData({...formData, title: e.target.value})}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Nom de l'instructeur *</label>
          <input
            className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all"
            placeholder="Ex: Jean Dupont"
            value={formData.instructor}
            onChange={(e) => setFormData({...formData, instructor: e.target.value})}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Mots-clés (séparés par des virgules)</label>
          <input
            className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all"
            placeholder="Ex: JavaScript, Fullstack, Débutant"
            value={formData.keywords}
            onChange={(e) => setFormData({...formData, keywords: e.target.value})}
          />
        </div>

        <button
          onClick={handleGenerate}
          disabled={loading}
          className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 transition-all font-bold shadow-sm"
        >
          {loading ? <Loader2 className="animate-spin" /> : <Sparkles size={20} />}
          {loading ? "Génération par l'IA..." : "Générer la description"}
        </button>
      </div>

      {description && (
        <div className="mt-8 p-6 bg-gray-50 rounded-xl border-2 border-dashed border-blue-200 relative animate-in fade-in duration-500">
          <button
            onClick={handleCopy}
            className="absolute top-4 right-4 flex items-center gap-1 text-sm bg-white border px-3 py-1 rounded-md hover:bg-gray-100 transition-colors"
          >
            {copied ? <Check size={16} className="text-green-500" /> : <Copy size={16} />}
            {copied ? "Copié !" : "Copier"}
          </button>
          <h3 className="text-blue-700 font-bold mb-3 flex items-center gap-2">
            <BookOpen size={18} /> Résultat généré :
          </h3>
          <div className="text-gray-700 leading-relaxed whitespace-pre-wrap italic">
            {description}
          </div>
        </div>
      )}
    </div>
  );
}

export default GenerateDescription;