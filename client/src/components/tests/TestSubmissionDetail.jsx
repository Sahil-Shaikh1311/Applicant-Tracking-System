import { useState, useEffect, useContext } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../../context/AuthContext';

const TestSubmissionDetail = () => {
  const { id } = useParams();
  const [submission, setSubmission] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { role } = useContext(AuthContext);

  useEffect(() => {
    const fetchSubmission = async () => {
      try {
        const res = await axios.get(`/api/test-submissions/${id}`);
        setSubmission(res.data);
        setLoading(false);
      } catch (err) {
        setError('Failed to fetch submission details');
        setLoading(false);
      }
    };

    fetchSubmission();
  }, [id]);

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
          <p className="mt-4 text-gray-600 font-medium">Loading test submission details...</p>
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
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Error Loading Test Submission</h3>
          <p className="text-red-600 mb-4">{error}</p>
          <Link 
            to="/test-submissions" 
            className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
          >
            Return to Test Submissions
          </Link>
        </div>
      </div>
    );
  }

  if (!submission) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex justify-center items-center">
        <div className="bg-white rounded-2xl shadow-xl border border-gray-200 p-8 text-center max-w-md">
          <div className="h-16 w-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="h-8 w-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Test Submission Not Found</h3>
          <p className="text-gray-600 mb-4">The test submission you're looking for doesn't exist or has been removed.</p>
          <Link 
            to="/test-submissions" 
            className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
          >
            Browse Test Submissions
          </Link>
        </div>
      </div>
    );
  }

  const isPassed = submission.totalScore >= submission.testPaper.passingScore;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Back Navigation */}
        <div className="mb-8">
          <Link to="/test-submissions" className="inline-flex items-center text-indigo-600 hover:text-indigo-700 font-medium transition-colors group">
            <svg className="h-5 w-5 mr-2 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Test Submissions
          </Link>
        </div>

        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
          {/* Header with Status */}
          <div className="relative">
            <div className="absolute top-0 left-0 w-full h-24 bg-gradient-to-r from-indigo-500 to-purple-600 opacity-75"></div>
            <div className="relative pt-10 pb-4 px-8">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                  <div className="flex items-center mb-2">
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getStatusBadgeClasses(submission.status)}`}>
                      <StatusIcon status={submission.status} className="h-4 w-4 mr-1" />
                      {submission.status}
                    </span>
                    <span className="ml-3 text-sm text-gray-600">
                      Taken on {new Date(submission.startTime).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </span>
                  </div>
                  <h1 className="text-3xl font-bold text-gray-900">{submission.testPaper.title}</h1>
                  {submission.application && submission.application.job && (
                    <p className="text-gray-600 flex items-center mt-1">
                      <svg className="h-4 w-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2-2v2m8 0H8m8 0v2a2 2 0 01-2 2H10a2 2 0 01-2-2V6m8 0V4a2 2 0 00-2-2h-4a2 2 0 00-2-2v2" />
                      </svg>
                      Job: {submission.application.job.title}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Candidate Info - For Admin Only */}
          {role === 'admin' && (
            <div className="px-8 py-5 border-t border-b border-gray-200 bg-gray-50">
              <div className="flex items-center">
                <div className="h-12 w-12 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full flex items-center justify-center text-white font-bold text-lg mr-4">
                  {submission.candidate.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">{submission.candidate.name}</h2>
                  <p className="text-gray-600 flex items-center">
                    <svg className="h-4 w-4 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                    {submission.candidate.email}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Test Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 px-8 py-6">
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-5 border border-blue-100">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-blue-800">Start Time</p>
                  <p className="text-xl font-bold text-blue-900 mt-1">
                    {new Date(submission.startTime).toLocaleTimeString('en-US', { 
                      hour: '2-digit', 
                      minute: '2-digit'
                    })}
                  </p>
                  <p className="text-xs text-blue-700 mt-1">
                    {new Date(submission.startTime).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric'
                    })}
                  </p>
                </div>
                <div className="p-2 bg-blue-100 rounded-full">
                  <svg className="h-6 w-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
              </div>
            </div>
            <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl p-5 border border-purple-100">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-purple-800">End Time</p>
                  <p className="text-xl font-bold text-purple-900 mt-1">
                    {submission.endTime ? 
                      new Date(submission.endTime).toLocaleTimeString('en-US', { 
                        hour: '2-digit', 
                        minute: '2-digit'
                      }) : 
                      'Not completed'}
                  </p>
                  {submission.endTime && (
                    <p className="text-xs text-purple-700 mt-1">
                      {new Date(submission.endTime).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric'
                      })}
                    </p>
                  )}
                </div>
                <div className="p-2 bg-purple-100 rounded-full">
                  <svg className="h-6 w-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              </div>
            </div>
            <div className="bg-gradient-to-r from-teal-50 to-green-50 rounded-xl p-5 border border-teal-100">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-teal-800">Duration</p>
                  <p className="text-xl font-bold text-teal-900 mt-1">
                    {submission.endTime ? 
                      `${Math.round((new Date(submission.endTime) - new Date(submission.startTime)) / 60000)}` : 
                      '—'}
                    <span className="text-sm ml-1">{submission.endTime ? 'minutes' : ''}</span>
                  </p>
                  <p className="text-xs text-teal-700 mt-1">
                    {submission.endTime ? 
                      `(${Math.round((new Date(submission.endTime) - new Date(submission.startTime)) / 1000)} seconds)` : 
                      'Test not yet completed'}
                  </p>
                </div>
                <div className="p-2 bg-teal-100 rounded-full">
                  <svg className="h-6 w-6 text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              </div>
            </div>
          </div>

          {/* Test Results */}
          {submission.status === 'Completed' && (
            <div className="px-8 py-6 border-t border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
                <svg className="h-5 w-5 mr-2 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                </svg>
                Test Results
              </h2>
              
              <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                  <div className="flex items-center">
                    <div className="relative h-24 w-24">
                      <svg className="w-full h-full" viewBox="0 0 36 36">
                        <path
                          d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                          fill="none"
                          stroke="#E5E7EB"
                          strokeWidth="3"
                          strokeDasharray="100, 100"
                        />
                        <path
                          d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                          fill="none"
                          stroke={isPassed ? "#10B981" : "#EF4444"}
                          strokeWidth="3"
                          strokeDasharray={`${submission.totalScore}, 100`}
                        />
                      </svg>
                      <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-center">
                        <div className="text-2xl font-bold">{submission.totalScore}%</div>
                      </div>
                    </div>
                    <div className="ml-6">
                      <h3 className="text-xl font-bold flex items-center">
                        <span className={isPassed ? "text-green-600" : "text-red-600"}>
                          {isPassed ? "PASSED" : "FAILED"}
                        </span>
                      </h3>
                      <p className="text-gray-600 mt-1">
                        Passing score: {submission.testPaper.passingScore}%
                      </p>
                      <p className="text-gray-600 mt-1">
                        {getCorrectAnswersCount(submission)} out of {submission.answers.length} questions answered correctly
                      </p>
                    </div>
                  </div>
                  
                  {/* Visual Score Card */}
                  <div className="bg-gradient-to-r from-indigo-50 to-blue-50 rounded-lg p-4 border border-indigo-100 flex flex-col items-center justify-center min-w-[200px]">
                    <div className="text-center mb-2">
                      <div className="text-gray-500 text-sm">Overall Score</div>
                      <div className={`text-3xl font-bold ${isPassed ? 'text-green-600' : 'text-red-600'}`}>
                        {submission.totalScore}%
                      </div>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2.5 mb-1">
                      <div 
                        className={`h-2.5 rounded-full ${isPassed ? 'bg-green-600' : 'bg-red-600'}`}
                        style={{ width: `${submission.totalScore}%` }}
                      ></div>
                    </div>
                    <div className="w-full flex justify-between text-xs text-gray-500">
                      <span>0%</span>
                      <span>{submission.testPaper.passingScore}%</span>
                      <span>100%</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Answers Section */}
          <div className="px-8 py-6 border-t border-gray-200 bg-gray-50">
            <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
              <svg className="h-5 w-5 mr-2 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Question Responses {submission.answers.length > 0 ? `(${submission.answers.length})` : ''}
            </h2>
            
            {submission.answers.length === 0 ? (
              <div className="bg-white p-8 rounded-xl border border-gray-200 text-center">
                <div className="mx-auto h-16 w-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                  <svg className="h-8 w-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">No Answers Submitted</h3>
                <p className="text-gray-600">The candidate has not provided any answers to this test yet.</p>
              </div>
            ) : (
              <div className="space-y-6">
                {submission.answers.map((answer, index) => {
                  // Find the corresponding question
                  const question = submission.testPaper.questions.find(q => 
                    q._id.toString() === answer.questionId.toString()
                  );
                  
                  if (!question) return null;
                  
                  return (
                    <div key={answer.questionId} className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                      <div className="flex justify-between items-center bg-gray-50 px-6 py-4 border-b border-gray-200">
                        <div className="flex items-center">
                          <div className="h-8 w-8 bg-indigo-600 rounded-full flex items-center justify-center text-white font-bold mr-3">
                            {index + 1}
                          </div>
                          <h3 className="font-medium text-gray-900">Question {index + 1}</h3>
                        </div>
                        <div className="flex items-center">
                          {answer.isCorrect !== null && (
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              answer.isCorrect ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                            }`}>
                              {answer.isCorrect ? (
                                <svg className="h-4 w-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                </svg>
                              ) : (
                                <svg className="h-4 w-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                              )}
                              {answer.isCorrect ? 'Correct' : 'Incorrect'}
                            </span>
                          )}
                          {answer.score !== null && (
                            <span className="ml-3 text-sm font-medium text-gray-700">
                              {answer.score} / {question.points} pts
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="p-6">
                        <div className="mb-5">
                          <div className="flex items-start mb-2">
                            <svg className="h-5 w-5 text-indigo-500 mt-0.5 mr-2 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <p className="text-gray-900 font-medium">{question.questionText}</p>
                          </div>
                          <div className="ml-7 text-xs text-gray-500 flex items-center">
                            <span className={`px-2 py-1 rounded-full ${getQuestionTypeBadgeClass(question.type)}`}>
                              {formatQuestionType(question.type)}
                            </span>
                            <span className="mx-2">•</span>
                            <span>{question.points} point{question.points !== 1 ? 's' : ''}</span>
                          </div>
                        </div>
                        
                        {question.type === 'text' ? (
                          <div className="ml-7">
                            <p className="text-sm font-medium text-gray-700 mb-2">Candidate's Answer:</p>
                            <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 text-gray-800">
                              {answer.textAnswer ? 
                                answer.textAnswer : 
                                <span className="italic text-gray-500">No answer provided</span>
                              }
                            </div>
                            {role === 'admin' && (
                              <div className="mt-4 bg-amber-50 p-3 rounded-lg border border-amber-100 text-sm">
                                <div className="flex items-start">
                                  <svg className="h-5 w-5 text-amber-500 mr-2 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m-1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                  </svg>
                                  <div>
                                    <p className="font-medium text-amber-800">Manual Review Required</p>
                                    <p className="text-amber-700 mt-1">Text answers need to be reviewed and scored manually by an administrator.</p>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="ml-7">
                            <p className="text-sm font-medium text-gray-700 mb-2">Answer Options:</p>
                            <div className="space-y-2">
                              {question.options.map((option, optIndex) => {
                                const isSelected = answer.selectedOptions && 
                                  answer.selectedOptions.includes(option._id.toString());
                                
                                return (
                                  <div 
                                    key={optIndex} 
                                    className={`p-3 rounded-lg border ${
                                      isSelected && option.isCorrect ? 'bg-green-50 border-green-200' :
                                      isSelected && !option.isCorrect ? 'bg-red-50 border-red-200' :
                                      !isSelected && option.isCorrect ? 'bg-blue-50 border-blue-200' :
                                      'bg-gray-50 border-gray-200'
                                    }`}
                                  >
                                    <div className="flex items-center">
                                      <div className="mr-3">
                                        {isSelected && option.isCorrect && (
                                          <svg className="h-5 w-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                          </svg>
                                        )}
                                        {isSelected && !option.isCorrect && (
                                          <svg className="h-5 w-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                          </svg>
                                        )}
                                        {!isSelected && option.isCorrect && (
                                          <svg className="h-5 w-5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                          </svg>
                                        )}
                                        {!isSelected && !option.isCorrect && (
                                          <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                          </svg>
                                        )}
                                      </div>
                                      <div>
                                        <span className={`font-medium ${
                                          isSelected && option.isCorrect ? 'text-green-800' :
                                          isSelected && !option.isCorrect ? 'text-red-800' :
                                          !isSelected && option.isCorrect ? 'text-blue-800' :
                                          'text-gray-700'
                                        }`}>
                                          {option.text}
                                        </span>
                                        <div className="text-xs mt-1">
                                          {isSelected && <span className="text-gray-500">Selected by candidate</span>}
                                          {!isSelected && option.isCorrect && <span className="text-blue-700">Correct answer (not selected)</span>}
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Summary Footer */}
          {submission.status === 'Completed' && (
            <div className="px-8 py-6 bg-gray-100 border-t border-gray-200">
              <div className="flex flex-col md:flex-row justify-between items-center">
                <div className="flex items-center mb-4 md:mb-0">
                  <div className={`p-2 rounded-full ${isPassed ? 'bg-green-100' : 'bg-red-100'} mr-3`}>
                    <svg className={`h-6 w-6 ${isPassed ? 'text-green-600' : 'text-red-600'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      {isPassed ? (
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      ) : (
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      )}
                    </svg>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Final Result</p>
                    <p className={`text-lg font-bold ${isPassed ? 'text-green-600' : 'text-red-600'}`}>
                      {isPassed ? 'PASSED' : 'FAILED'} - {submission.totalScore}%
                    </p>
                  </div>
                </div>

                {role === 'admin' && (
                  <Link 
                    to={submission.application ? `/applications/${submission.application._id}` : '/applications'}
                    className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
                  >
                    <svg className="h-5 w-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
                    View Application
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Helper functions for styling and display
const getStatusBadgeClasses = (status) => {
  switch (status) {
    case 'In Progress':
      return 'bg-blue-100 text-blue-800 border border-blue-200';
    case 'Completed':
      return 'bg-green-100 text-green-800 border border-green-200';
    case 'Expired':
      return 'bg-red-100 text-red-800 border border-red-200';
    default:
      return 'bg-gray-100 text-gray-800 border border-gray-200';
  }
};

const StatusIcon = ({ status, className }) => {
  switch (status) {
    case 'In Progress':
      return (
        <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      );
    case 'Completed':
      return (
        <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      );
    case 'Expired':
      return (
        <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      );
    default:
      return null;
  }
};

const getQuestionTypeBadgeClass = (type) => {
  switch (type) {
    case 'single-choice':
      return 'bg-indigo-100 text-indigo-800';
    case 'multiple-choice':
      return 'bg-purple-100 text-purple-800';
    case 'text':
      return 'bg-green-100 text-green-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
};

const formatQuestionType = (type) => {
  switch (type) {
    case 'single-choice':
      return 'Single Choice';
    case 'multiple-choice':
      return 'Multiple Choice';
    case 'text':
      return 'Text Answer';
    default:
      return type;
  }
};

const getCorrectAnswersCount = (submission) => {
  return submission.answers.filter(answer => answer.isCorrect).length;
};

// Helper function to get status color
const getStatusColor = (status) => {
  switch (status) {
    case 'In Progress':
      return 'bg-blue-100 text-blue-800';
    case 'Completed':
      return 'bg-green-100 text-green-800';
    case 'Expired':
      return 'bg-red-100 text-red-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
};

export default TestSubmissionDetail;