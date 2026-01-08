import React, { useState, useEffect } from 'react';
import { courseService } from '../../services/courseService';
// 1. Correction des imports : Ajout de Sparkles et Loader2, suppression de GenerateDescription (non utilisé ici)
import { X, Upload, File, Sparkles, Loader2 } from 'lucide-react';
// 2. Importation de la fonction de service IA
import { generateDescriptionIA } from '../../services/aiService';

const AddCourseForm = ({ filieres, course, onSuccess, onCancel }) => {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    filiere: '',
    fileUrl: '',
    fileName: '',
    fileType: 'application/pdf',
    isPublished: false,
  });
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Fonction pour générer la description via l'IA
  const handleAIGenerate = async () => {
    if (!formData.title) {
      alert("Veuillez d'abord saisir un titre de cours.");
      return;
    }

    setIsGenerating(true);
    try {
      const aiDescription = await generateDescriptionIA({
        title: formData.title,
        instructor: "l'enseignant",
        keywords: ""
      });

      setFormData((prev) => ({ ...prev, description: aiDescription }));
    } catch (error) {
      console.error("Erreur IA:", error);
      alert("L'IA n'a pas pu générer la description."+ (error.response?.data?.message || error.message));
    } finally {
      setIsGenerating(false);
    }
  };

  useEffect(() => {
    if (course) {
      setFormData({
        title: course.title || '',
        description: course.description || '',
        filiere: course.filiere?._id || course.filiere || '',
        fileUrl: course.fileUrl || '',
        fileName: course.fileName || '',
        fileType: course.fileType || 'application/pdf',
        isPublished: course.isPublished || false,
      });
    }
  }, [course]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.type !== 'application/pdf') {
        setError('Seuls les fichiers PDF sont autorisés');
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        setError('Le fichier ne doit pas dépasser 10MB');
        return;
      }
      setSelectedFile(file);
      setFormData((prev) => ({
        ...prev,
        fileName: file.name,
      }));
      setError('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      let fileUrl = formData.fileUrl;
      let fileName = formData.fileName;

      if (selectedFile) {
        setUploading(true);
        const uploadResult = await courseService.uploadFile(selectedFile);
        
        if (!uploadResult.success) {
          setError(uploadResult.message || 'Erreur lors de l\'upload du fichier');
          setLoading(false);
          setUploading(false);
          return;
        }

        fileUrl = uploadResult.file.fileUrl;
        fileName = uploadResult.file.originalName;
        setUploading(false);
      }

      if (!fileUrl || !fileName) {
        setError('Veuillez sélectionner un fichier PDF ou fournir une URL');
        setLoading(false);
        return;
      }

      const courseData = { ...formData, fileUrl, fileName };

      let result;
      if (course) {
        result = await courseService.updateCourse(course._id, courseData);
      } else {
        result = await courseService.createCourse(courseData);
      }

      if (result.success) {
        onSuccess();
      } else {
        setError(result.message || 'Erreur lors de la sauvegarde');
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Erreur lors de la sauvegarde');
    } finally {
      setLoading(false);
      setUploading(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6 max-h-[90vh] overflow-y-auto">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-900">
          {course ? 'Modifier le cours' : 'Ajouter un cours'}
        </h2>
        <button onClick={onCancel} className="text-gray-400 hover:text-gray-600 transition-colors">
          <X size={24} />
        </button>
      </div>

      {error && (
        <div className="mb-4 bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Champ TITRE + BOUTON IA */}
        <div>
          <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">
            Titre du cours *
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              id="title"
              name="title"
              value={formData.title}
              onChange={handleChange}
              required
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              placeholder="Ex: Introduction à la programmation"
            />
            <button
              type="button"
              onClick={handleAIGenerate}
              disabled={isGenerating || !formData.title}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:bg-gray-300 transition-all shadow-sm shrink-0"
              title="Générer une description avec l'IA"
            >
              {isGenerating ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
              <span className="hidden sm:inline">{isGenerating ? 'Génération...' : 'IA'}</span>
            </button>
          </div>
        </div>

        {/* Champ DESCRIPTION */}
        <div>
          <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
            Description
          </label>
          <textarea
            id="description"
            name="description"
            value={formData.description}
            onChange={handleChange}
            rows={4}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            placeholder="Description du cours ou générée par l'IA..."
          />
          <p className="text-[10px] text-gray-500 mt-1 italic">
            Astuce : Saisissez un titre puis cliquez sur "IA" pour générer automatiquement la description.
          </p>
        </div>

        {/* Sélection de FILIÈRE */}
        <div>
          <label htmlFor="filiere" className="block text-sm font-medium text-gray-700 mb-1">
            Filière *
          </label>
          <select
            id="filiere"
            name="filiere"
            value={formData.filiere}
            onChange={handleChange}
            required
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
          >
            <option value="">Sélectionner une filière</option>
            {filieres?.filter((f) => f.isActive).map((filiere) => (
              <option key={filiere._id} value={filiere._id}>
                {filiere.code} - {filiere.name}
              </option>
            ))}
          </select>
        </div>

        {/* ZONE UPLOAD PDF */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Fichier PDF *</label>
          <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-lg hover:border-blue-400 transition-colors">
            <div className="space-y-1 text-center">
              {selectedFile ? (
                <div className="flex flex-col items-center gap-2 text-sm text-gray-600">
                  <File size={32} className="text-blue-600" />
                  <span className="font-medium">{selectedFile.name}</span>
                  <button
                    type="button"
                    onClick={() => setSelectedFile(null)}
                    className="text-xs text-red-600 hover:underline"
                  >
                    Changer de fichier
                  </button>
                </div>
              ) : (
                <>
                  <Upload className="mx-auto h-10 w-10 text-gray-400" />
                  <div className="flex text-sm text-gray-600 justify-center">
                    <label className="relative cursor-pointer font-medium text-blue-600 hover:text-blue-500">
                      <span>Télécharger un fichier</span>
                      <input type="file" accept=".pdf" onChange={handleFileChange} className="sr-only" />
                    </label>
                  </div>
                  <p className="text-xs text-gray-500">PDF jusqu'à 10MB</p>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Options de publication */}
        <div className="flex items-center pt-2">
          <input
            type="checkbox"
            id="isPublished"
            name="isPublished"
            checked={formData.isPublished}
            onChange={handleChange}
            className="h-4 w-4 text-blue-600 border-gray-300 rounded"
          />
          <label htmlFor="isPublished" className="ml-2 block text-sm text-gray-900 font-medium">
            Publier le cours
          </label>
        </div>

        {/* BOUTONS D'ACTION */}
        <div className="flex gap-4 pt-4">
          <button
            type="submit"
            disabled={loading || uploading}
            className="flex-1 bg-blue-600 text-white px-6 py-3 rounded-lg font-bold hover:bg-blue-700 disabled:opacity-50 transition-all shadow-md"
          >
            {uploading ? 'Upload...' : loading ? 'Sauvegarde...' : course ? 'Mettre à jour' : 'Créer le cours'}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 bg-gray-100 text-gray-700 px-6 py-3 rounded-lg font-bold hover:bg-gray-200 transition-all"
          >
            Annuler
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddCourseForm;