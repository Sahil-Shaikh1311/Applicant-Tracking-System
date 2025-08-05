import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';

const TakeTest = () => {
  const { testPaperId, applicationId } = useParams();
  const navigate = useNavigate();
  const [testPaper, setTestPaper] = useState(null);
  const [submission, setSubmission] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchTestDetails = async () => {
      setLoading(true);
      try {
        // First check if the user is eligible to take this test
        const eligibilityCheck = await axios.get(`/api/test-submissions/eligibility/${testPaperId}`);
        
        if (!eligibilityCheck.data.eligible) {
          setError('You are not eligible to take this test');
          setLoading(false);
          return;
        }
        
        // Fetch test paper details
        const testPaperRes = await axios.get(`/api/test-papers/${testPaperId}`);
        setTestPaper(testPaperRes.data);
        
        // Initialize answers array
        const initialAnswers = testPaperRes.data.questions.map(question => ({
          questionId: question._id,
          selectedOptions: [],
          textAnswer: '',
        }));
        setAnswers(initialAnswers);
        
        // Start or resume test
        const submissionRes = await axios.post('/api/test-submissions', {
          testPaperId,
          applicationId,
          isSubmission: false
        });
        
        setSubmission(submissionRes.data);
        
        // Set timer
        const durationInSeconds = testPaperRes.data.duration * 60;
        const startTime = new Date(submissionRes.data.startTime).getTime();
        const now = new Date().getTime();
        const elapsedSeconds = Math.floor((now - startTime) / 1000);
        const remainingSeconds = Math.max(0, durationInSeconds - elapsedSeconds);
        
        setTimeLeft(remainingSeconds);
        setLoading(false);
      } catch (err) {
        setError(err.response?.data?.msg || 'Failed to load test');
        setLoading(false);
      }
    };
    
    fetchTestDetails();
  }, [testPaperId, applicationId]);


  // Timer effect
  useEffect(() => {
    if (timeLeft <= 0 || !testPaper) return;

    const timer = setInterval(() => {
      setTimeLeft(prevTime => {
        if (prevTime <= 1) {
          clearInterval(timer);
          handleSubmitTest(); // Auto-submit when time expires
          return 0;
        }
        return prevTime - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft, testPaper]);

  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds < 10 ? '0' : ''}${remainingSeconds}`;
  };

  const handleOptionSelect = (optionId) => {
    const updatedAnswers = [...answers];
    const currentAnswer = updatedAnswers[currentQuestion];
    const question = testPaper.questions[currentQuestion];

    if (question.type === 'single-choice') {
      // For single choice, replace the selection
      currentAnswer.selectedOptions = [optionId];
    } else if (question.type === 'multiple-choice') {
      // For multiple choice, toggle the selection
      if (currentAnswer.selectedOptions.includes(optionId)) {
        currentAnswer.selectedOptions = currentAnswer.selectedOptions.filter(id => id !== optionId);
      } else {
        currentAnswer.selectedOptions.push(optionId);
      }
    }

    setAnswers(updatedAnswers);
  };

  const handleTextAnswer = (e) => {
    const updatedAnswers = [...answers];
    updatedAnswers[currentQuestion].textAnswer = e.target.value;
    setAnswers(updatedAnswers);
  };

  const handleNextQuestion = () => {
    if (currentQuestion < testPaper.questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    }
  };

  const handlePrevQuestion = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(currentQuestion - 1);
    }
  };

  const handleSubmitTest = async () => {
    if (submitting) return;

    if (!window.confirm('Are you sure you want to submit your test? You cannot make changes after submission.')) {
      return;
    }

    setSubmitting(true);
    try {
      await axios.post('/api/test-submissions', {
        testPaperId,
        applicationId,
        answers,
        isSubmission: true
      });

      navigate('/test-submissions');
    } catch (err) {
      setError('Failed to submit test');
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex justify-center items-center">
        <div className="text-center">
          <div className="relative">
            <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-indigo-500 mx-auto"></div>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="h-6 w-6 bg-indigo-500 rounded-full animate-pulse"></div>
            </div>
          </div>
          <p className="mt-4 text-gray-600 font-medium">Loading your test...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex justify-center items-center">
        <div className="bg-white rounded-2xl shadow-xl border border-red-200 p-8 text-center max-w-md">
          <div className="h-16 w-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="h-8 w-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Test Access Error</h3>
          <p className="text-red-600 mb-4">{error}</p>
          <button
            onClick={() => navigate('/dashboard')}
            className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
          >
            Return to Dashboard
          </button>
        </div>
      </div>
    );
  }

  if (!testPaper || !testPaper.questions || testPaper.questions.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex justify-center items-center">
        <div className="bg-white rounded-2xl shadow-xl border border-gray-200 p-8 text-center max-w-md">
          <div className="h-16 w-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="h-8 w-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Test Not Available</h3>
          <p className="text-gray-600 mb-4">This test paper doesn't exist or contains no questions.</p>
          <button
            onClick={() => navigate('/dashboard')}
            className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
          >
            Return to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const currentQuestionData = testPaper.questions[currentQuestion];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Test Header with Timer */}
        <div className="bg-white rounded-t-2xl shadow-lg border border-gray-100 p-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{testPaper.title}</h1>
              <p className="text-gray-600 mt-1">Complete all questions before the timer runs out</p>
            </div>
            <div className={`px-4 py-2 rounded-lg ${
              timeLeft < 300 
                ? 'bg-red-100 text-red-800 animate-pulse' 
                : timeLeft < 600 
                  ? 'bg-orange-100 text-orange-800'
                  : 'bg-blue-100 text-blue-800'
            }`}>
              <div className="flex items-center font-bold text-lg">
                <svg className="h-5 w-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {formatTime(timeLeft)}
              </div>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="w-full h-2 bg-gray-200 rounded-full mt-4">
            <div 
              className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full"
              style={{ width: `${((currentQuestion + 1) / testPaper.questions.length) * 100}%` }}
            ></div>
          </div>
        </div>

        {/* Question Content */}
        <div className="bg-white shadow-lg border border-t-0 border-gray-100 p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-gray-800">
              Question {currentQuestion + 1} of {testPaper.questions.length}
            </h2>
            <div className="flex items-center">
              {currentQuestionData.type === 'single-choice' && (
                <span className="px-3 py-1 bg-indigo-100 text-indigo-800 text-sm rounded-full flex items-center">
                  <svg className="h-4 w-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Single Choice
                </span>
              )}
              {currentQuestionData.type === 'multiple-choice' && (
                <span className="px-3 py-1 bg-purple-100 text-purple-800 text-sm rounded-full flex items-center">
                  <svg className="h-4 w-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Multiple Choice
                </span>
              )}
              {currentQuestionData.type === 'text' && (
                <span className="px-3 py-1 bg-green-100 text-green-800 text-sm rounded-full flex items-center">
                  <svg className="h-4 w-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                  Text Answer
                </span>
              )}
            </div>
          </div>

          <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 mb-6">
            <p className="text-gray-900 font-medium">{currentQuestionData.questionText}</p>
          </div>

          <div className="my-6">
            {(currentQuestionData.type === 'single-choice' || currentQuestionData.type === 'multiple-choice') && (
              <div className="space-y-3">
                {currentQuestionData.options.map((option, index) => (
                  <div 
                    key={option._id}
                    className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                      answers[currentQuestion].selectedOptions.includes(option._id)
                        ? 'bg-indigo-50 border-indigo-200'
                        : 'bg-white border-gray-200 hover:bg-gray-50'
                    }`}
                    onClick={() => handleOptionSelect(option._id)}
                  >
                    <div className="flex items-center">
                      <div className="flex items-center h-5">
                        {currentQuestionData.type === 'single-choice' ? (
                          <div className={`rounded-full h-5 w-5 flex items-center justify-center border ${
                            answers[currentQuestion].selectedOptions.includes(option._id)
                              ? 'border-indigo-600'
                              : 'border-gray-300'
                          }`}>
                            {answers[currentQuestion].selectedOptions.includes(option._id) && (
                              <div className="rounded-full h-3 w-3 bg-indigo-600"></div>
                            )}
                          </div>
                        ) : (
                          <div className={`rounded-md h-5 w-5 flex items-center justify-center border ${
                            answers[currentQuestion].selectedOptions.includes(option._id)
                              ? 'bg-indigo-600 border-indigo-600'
                              : 'border-gray-300'
                          }`}>
                            {answers[currentQuestion].selectedOptions.includes(option._id) && (
                              <svg className="h-3 w-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                              </svg>
                            )}
                          </div>
                        )}
                      </div>
                      <div className="ml-3">
                        <label className="text-gray-700 select-none">
                          {option.text}
                        </label>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {currentQuestionData.type === 'text' && (
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Your Answer:</label>
                <textarea
                  value={answers[currentQuestion].textAnswer}
                  onChange={handleTextAnswer}
                  rows="8"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-colors resize-none"
                  placeholder="Type your detailed answer here..."
                ></textarea>
              </div>
            )}
          </div>

          {/* Navigation Buttons */}
          <div className="flex justify-between items-center mt-8">
            <button
              onClick={handlePrevQuestion}
              disabled={currentQuestion === 0}
              className={`px-5 py-2 rounded-lg flex items-center transition-colors ${
                currentQuestion === 0 
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed' 
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              <svg className="h-5 w-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Previous
            </button>
            
            {currentQuestion < testPaper.questions.length - 1 ? (
              <button
                onClick={handleNextQuestion}
                className="px-5 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors flex items-center"
              >
                Next
                <svg className="h-5 w-5 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            ) : (
              <button
                onClick={handleSubmitTest}
                disabled={submitting}
                className="px-5 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center"
              >
                {submitting ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Submitting...
                  </>
                ) : (
                  <>
                    Submit Test
                    <svg className="h-5 w-5 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Question Navigation */}
        <div className="bg-white rounded-b-2xl shadow-lg border border-t-0 border-gray-100 p-6">
          <h3 className="text-sm font-medium text-gray-700 mb-3">Question Navigator</h3>
          <div className="flex flex-wrap gap-2">
            {testPaper.questions.map((_, index) => {
              const isAnswered = answers[index].selectedOptions.length > 0 || answers[index].textAnswer;
              const isCurrent = currentQuestion === index;
              
              return (
                <button
                  key={index}
                  onClick={() => setCurrentQuestion(index)}
                  className={`w-10 h-10 rounded-lg flex items-center justify-center text-sm transition-all ${
                    isCurrent 
                      ? 'bg-indigo-600 text-white shadow-md transform scale-110' 
                      : isAnswered
                        ? 'bg-green-100 text-green-800 border border-green-300'
                        : 'bg-gray-100 text-gray-800 border border-gray-300 hover:bg-gray-200'
                  }`}
                  title={`Question ${index + 1}`}
                >
                  {isAnswered && !isCurrent ? (
                    <div className="relative">
                      {index + 1}
                      <svg className="h-3 w-3 absolute -top-1 -right-1 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                    </div>
                  ) : (
                    index + 1
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Instructions */}
        <div className="mt-6 bg-blue-50 border border-blue-100 rounded-xl p-4 text-sm text-blue-800">
          <div className="flex items-start">
            <svg className="h-5 w-5 text-blue-500 mr-2 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div>
              <p className="font-medium mb-1">Instructions:</p>
              <ul className="list-disc list-inside space-y-1 ml-1">
                <li>Answer all questions before submitting</li>
                <li>Use the navigation buttons or question navigator to move between questions</li>
                <li>Your test will be automatically submitted when the timer reaches zero</li>
                <li>Once submitted, you cannot change your answers</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TakeTest;

