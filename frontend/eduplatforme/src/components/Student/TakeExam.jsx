import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { examService } from '../../services/examService';
import { Clock, CheckCircle, XCircle, Download, ArrowLeft, Loader2 } from 'lucide-react';

const TakeExam = () => {
  const { examId } = useParams();
  const navigate = useNavigate();
  
  // États de l'examen
  const [exam, setExam] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [isStarted, setIsStarted] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submissionResult, setSubmissionResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [existingSubmission, setExistingSubmission] = useState(null);
  
  const intervalRef = useRef(null);
  const startTimeRef = useRef(null);

  // 1. Stabilisation de loadExam
  const loadExam = useCallback(async () => {
    try {
      setLoading(true);
      setError(''); // Réinitialise l'erreur
      
      const result = await examService.getExamById(examId);
      console.log("RÉPONSE API COMPLÈTE :", result); // <--- REGARDEZ CECI DANS LA CONSOLE (F12)

      if (result.success) {
        const examData = result.exam;
        setExam(examData);

        // 1. Détection automatique du champ de date (très important)
        // On cherche 'startDate' ou 'availabilityDate'
        const rawStartDate = examData.startDate || examData.availabilityDate;
        const startDate = rawStartDate ? new Date(rawStartDate) : null;
        const endDate = examData.endDate ? new Date(examData.endDate) : null;
        const now = new Date();

        console.log("Date actuelle (Client) :", now);
        console.log("Date début détectée :", startDate);

        // 2. Vérification si l'étudiant a déjà réussi (votre logique originale)
        if (result.alreadyPassed && result.previousSubmission) {
          setIsSubmitted(true);
          setSubmissionResult({
            passed: true,
            percentage: result.previousSubmission.percentage,
            certificateUrl: result.previousSubmission.certificateUrl
          });
          setLoading(false);
          return;
        }

        // 3. Logique de validation de disponibilité
        // Si startDate n'existe pas, on laisse passer (pour éviter de bloquer)
        if (startDate && !isNaN(startDate.getTime())) {
          const margin = 10 * 60 * 1000; // 10 minutes de marge
          if (now < new Date(startDate.getTime() - margin)) {
            setError(`Cet examen n'est pas encore disponible. Début prévu : ${startDate.toLocaleString()}`);
            setLoading(false);
            return;
          }
        }

        if (endDate && !isNaN(endDate.getTime())) {
          if (now > endDate) {
            setError("Cet examen est déjà terminé.");
            setLoading(false);
            return;
          }
        }

        // Si tout est ok, on initialise l'examen
        setTimeRemaining(examData.duration * 60);
        setAnswers(new Array(examData.questions.length).fill(''));
        
      } else {
        // Si l'erreur vient du BACKEND (le backend renvoie success: false)
        setError(result.message || "Impossible de charger l'examen");
      }
    } catch (err) {
      console.error("Erreur de chargement :", err);
      setError("Erreur de connexion au serveur");
    } finally {
      setLoading(false);
    }
  }, [examId]);

  // 2. Stabilisation de submitExam
  const submitExam = useCallback(async () => {
    if (isSubmitted || submitting) return;

    try {
      setSubmitting(true);
      const result = await examService.submitExam(examId, answers);

      if (result.success) {
        setIsSubmitted(true);
        setSubmissionResult(result.submission);
        if (intervalRef.current) clearInterval(intervalRef.current);
      } else {
        setError(result.message || 'Erreur lors de la soumission');
      }
    } catch (err) {
      console.error('Erreur:', err);
      setError('Erreur lors de la soumission de l\'examen');
    } finally {
      setSubmitting(false);
    }
  }, [examId, answers, isSubmitted, submitting]);

  // 3. Auto-submit quand le temps est écoulé
  const handleAutoSubmit = useCallback(async () => {
    if (!isSubmitted) {
      await submitExam();
    }
  }, [isSubmitted, submitExam]);

  // Initialisation
  useEffect(() => {
    loadExam();
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [loadExam]);

  // Gestion du chronomètre
  useEffect(() => {
    if (isStarted && timeRemaining > 0 && !isSubmitted) {
      intervalRef.current = setInterval(() => {
        setTimeRemaining((prev) => {
          if (prev <= 1) {
            handleAutoSubmit();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isStarted, timeRemaining, isSubmitted, handleAutoSubmit]);

  const handleStartExam = () => {
    setIsStarted(true);
    startTimeRef.current = new Date();
  };

  const handleAnswerChange = (questionIndex, answer) => {
    const newAnswers = [...answers];
    newAnswers[questionIndex] = answer;
    setAnswers(newAnswers);
  };

  const handleSubmitClick = async (e) => {
    e.preventDefault();
    if (window.confirm('Êtes-vous sûr de vouloir soumettre votre examen ?')) {
      await submitExam();
    }
  };

  const formatTime = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    if (hours > 0) return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  const downloadCertificate = () => {
    const certUrl = submissionResult?.certificateUrl || existingSubmission?.certificateUrl;
    if (certUrl) {
      const baseURL = process.env.REACT_APP_API_URL?.replace('/api', '') || 'http://localhost:5000';
      const certificateUrl = certUrl.startsWith('http') ? certUrl : `${baseURL}${certUrl}`;
      window.open(certificateUrl, '_blank');
    }
  };

  // RENDU : Loading
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <Loader2 className="mx-auto animate-spin text-purple-600 mb-4" size={48} />
          <p className="text-gray-600">Chargement de l'examen...</p>
        </div>
      </div>
    );
  }

  // RENDU : Erreur
  if (error && !exam) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="bg-white rounded-lg shadow-lg p-8 max-w-md text-center">
          <XCircle className="mx-auto text-red-500 mb-4" size={48} />
          <h2 className="text-xl font-bold text-gray-900 mb-2">Erreur</h2>
          <p className="text-gray-600 mb-6">{error}</p>
          <button onClick={() => navigate('/student')} className="bg-purple-600 text-white px-6 py-2 rounded-lg hover:bg-purple-700">
            Retour au dashboard
          </button>
        </div>
      </div>
    );
  }

  if (!exam) return null;

  // RENDU : Résultats / Certificat
  if (isSubmitted && submissionResult) {
    const passed = submissionResult.passed;
    const percentage = parseFloat(submissionResult.percentage);

    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-3xl mx-auto px-4">
          <div className="bg-white rounded-lg shadow-lg p-8 text-center">
            {passed ? (
              <>
                <CheckCircle className="mx-auto text-green-500 mb-4" size={64} />
                <h2 className="text-3xl font-bold text-gray-900 mb-2">Félicitations !</h2>
                <p className="text-xl text-gray-600 mb-6">Vous avez réussi l'examen</p>
                <div className="bg-green-50 rounded-lg p-6 mb-6">
                  <p className="text-2xl font-bold text-green-700 mb-2">Note: {percentage.toFixed(2)}%</p>
                  <p className="text-gray-600">Note minimale: {exam.minPassingScore || 50}%</p>
                </div>
                {submissionResult.certificateUrl && (
                  <button onClick={downloadCertificate} className="flex items-center gap-2 mx-auto bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700">
                    <Download size={20} /> Télécharger le certificat
                  </button>
                )}
              </>
            ) : (
              <>
                <XCircle className="mx-auto text-red-500 mb-4" size={64} />
                <h2 className="text-3xl font-bold text-gray-900 mb-2">Examen échoué</h2>
                <div className="bg-red-50 rounded-lg p-6 mb-6">
                  <p className="text-2xl font-bold text-red-700 mb-2">Note: {percentage.toFixed(2)}%</p>
                  <p className="text-gray-600">Note minimale: {exam.minPassingScore || 50}%</p>
                </div>
              </>
            )}
            <button onClick={() => navigate('/student/dashboard')} className="mt-8 bg-purple-600 text-white px-6 py-2 rounded-lg hover:bg-purple-700">
              Retour au dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  // RENDU : Écran d'accueil de l'examen
  if (!isStarted) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-3xl mx-auto px-4">
          <div className="bg-white rounded-lg shadow-lg p-8">
            <button onClick={() => navigate('/student')} className="flex items-center gap-2 text-gray-600 mb-6">
              <ArrowLeft size={20} /> Retour
            </button>
            <h1 className="text-3xl font-bold text-gray-900 mb-4">{exam.title}</h1>
            <div className="bg-gray-50 rounded-lg p-6 mb-6 space-y-2">
              <p><span className="font-medium">Durée:</span> {exam.duration} minutes</p>
              <p><span className="font-medium">Questions:</span> {exam.questions.length}</p>
              <p><span className="font-medium">Passage:</span> {exam.minPassingScore || 50}%</p>
            </div>
            <button onClick={handleStartExam} className="w-full bg-purple-600 text-white py-3 rounded-lg font-medium hover:bg-purple-700">
              Démarrer l'examen
            </button>
          </div>
        </div>
      </div>
    );
  }

  // RENDU : Interface de passage de l'examen
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow-sm border-b sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-xl font-bold">{exam.title}</h1>
            <p className="text-sm text-gray-500">{answers.filter(a => a !== '').length} / {exam.questions.length} répondues</p>
          </div>
          <div className="flex items-center gap-4">
            <div className={`flex items-center gap-2 px-4 py-2 rounded-lg ${timeRemaining < 300 ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}`}>
              <Clock size={20} />
              <span className="font-mono font-bold">{formatTime(timeRemaining)}</span>
            </div>
            <button onClick={handleSubmitClick} disabled={submitting} className="bg-purple-600 text-white px-6 py-2 rounded-lg hover:bg-purple-700 disabled:opacity-50">
              {submitting ? 'Envoi...' : 'Soumettre'}
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="space-y-6">
          {exam.questions.map((question, index) => (
            <div key={index} className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold mb-4">Question {index + 1}</h3>
              <p className="text-gray-700 mb-6">{question.question}</p>

              {question.type === 'multiple_choice' ? (
                <div className="space-y-2">
                  {question.options.map((option, optIndex) => (
                    <label key={optIndex} className={`flex items-center p-3 rounded-lg border-2 cursor-pointer ${answers[index] === option.text ? 'border-purple-500 bg-purple-50' : 'border-gray-200'}`}>
                      <input
                        type="radio"
                        name={`q-${index}`}
                        checked={answers[index] === option.text}
                        onChange={() => handleAnswerChange(index, option.text)}
                        className="mr-3 text-purple-600"
                      />
                      {option.text}
                    </label>
                  ))}
                </div>
              ) : (
                <input
                  type="text"
                  value={answers[index] || ''}
                  onChange={(e) => handleAnswerChange(index, e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  placeholder="Votre réponse"
                />
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default TakeExam;