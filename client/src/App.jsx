import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Login from './components/auth/Login';
import Register from './components/auth/Register';
import Dashboard from './components/dashboard/Dashboard';
import PrivateRoute from './components/routing/PrivateRoute';
import JobList from './components/jobs/JobList';
import JobDetail from './components/jobs/JobDetail';
import JobForm from './components/jobs/JobForm';
import ApplicationForm from './components/applications/ApplicationForm';
import ApplicationsList from './components/applications/ApplicationsList';
import ApplicationDetail from './components/applications/ApplicationDetail';
import JobApplicationsList from './components/applications/JobApplicationsList';
// Import new test paper components
import TestPapersList from './components/tests/TestPapersList';
import TestPaperForm from './components/tests/TestPaperForm';
import TestPaperDetail from './components/tests/TestPaperDetail';
import TestSubmissionsList from './components/tests/TestSubmissionsList';
import TestSubmissionDetail from './components/tests/TestSubmissionDetail';
import TakeTest from './components/tests/TakeTest';
// Import new interview scheduling component (to be created later)
import InterviewScheduler from './components/applications/InterviewScheduler';

function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Navigate to="/login" />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route 
            path="/dashboard" 
            element={
              <PrivateRoute>
                <Dashboard />
              </PrivateRoute>
            } 
          />
          
          {/* Job Routes */}
          <Route path="/jobs" element={<JobList />} />
          <Route path="/jobs/:id" element={<JobDetail />} />
          <Route 
            path="/jobs/create" 
            element={
              <PrivateRoute requiredRole="admin">
                <JobForm />
              </PrivateRoute>
            } 
          />
          <Route 
            path="/jobs/edit/:id" 
            element={
              <PrivateRoute requiredRole="admin">
                <JobForm />
              </PrivateRoute>
            } 
          />
          
          {/* Application Routes */}
          <Route 
            path="/apply/:jobId" 
            element={
              <PrivateRoute requiredRole="candidate">
                <ApplicationForm />
              </PrivateRoute>
            } 
          />
          <Route 
            path="/applications" 
            element={
              <PrivateRoute>
                <ApplicationsList />
              </PrivateRoute>
            } 
          />
          <Route 
            path="/applications/:id" 
            element={
              <PrivateRoute>
                <ApplicationDetail />
              </PrivateRoute>
            } 
          />
          
          {/* Interview Scheduling Route */}
          <Route 
            path="/applications/:id/schedule-interview" 
            element={
              <PrivateRoute requiredRole="admin">
                <InterviewScheduler />
              </PrivateRoute>
            } 
          />
          
          {/* Job applications route */}
          <Route 
            path="/job-applications/:jobId" 
            element={
              <PrivateRoute requiredRole="admin">
                <JobApplicationsList />
              </PrivateRoute>
            } 
          />
          
          {/* Test Paper Routes */}
          <Route 
            path="/test-papers" 
            element={
              <PrivateRoute requiredRole="admin">
                <TestPapersList />
              </PrivateRoute>
            } 
          />
          <Route 
            path="/test-papers/create" 
            element={
              <PrivateRoute requiredRole="admin">
                <TestPaperForm />
              </PrivateRoute>
            } 
          />
          <Route 
            path="/test-papers/edit/:id" 
            element={
              <PrivateRoute requiredRole="admin">
                <TestPaperForm />
              </PrivateRoute>
            } 
          />
          <Route 
            path="/test-papers/:id" 
            element={
              <PrivateRoute requiredRole="admin">
                <TestPaperDetail />
              </PrivateRoute>
            } 
          />
          
          {/* Test Submission Routes */}
          <Route 
            path="/test-submissions" 
            element={
              <PrivateRoute>
                <TestSubmissionsList />
              </PrivateRoute>
            } 
          />
          <Route 
            path="/test-submissions/:id" 
            element={
              <PrivateRoute>
                <TestSubmissionDetail />
              </PrivateRoute>
            } 
          />
          <Route 
            path="/take-test/:testPaperId/:applicationId" 
            element={
              <PrivateRoute requiredRole="candidate">
                <TakeTest />
              </PrivateRoute>
            } 
          />
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;
