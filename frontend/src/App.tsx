import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { DashboardLayout } from './layouts/DashboardLayout';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { SignupPage } from './pages/SignupPage';
import { DashboardPage } from './pages/DashboardPage';
import { LessonPlannerPage } from './pages/LessonPlannerPage';
import { WorksheetGeneratorPage } from './pages/WorksheetGeneratorPage';
import { AssessmentGeneratorPage } from './pages/AssessmentGeneratorPage';
import { DifferentiationPage } from './pages/DifferentiationPage';
import { StudentsPage } from './pages/StudentsPage';
import { FeedbackGeneratorPage } from './pages/FeedbackGeneratorPage';
import { SavedMaterialsPage } from './pages/SavedMaterialsPage';
import { NotFoundPage } from './pages/NotFoundPage';

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />

            {/* Protected Teacher Workspace Routes */}
            <Route
              element={
                <ProtectedRoute>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/lesson-planner" element={<LessonPlannerPage />} />
              <Route path="/worksheets" element={<WorksheetGeneratorPage />} />
              <Route path="/assessments" element={<AssessmentGeneratorPage />} />
              <Route path="/differentiation" element={<DifferentiationPage />} />
              <Route path="/students" element={<StudentsPage />} />
              <Route path="/feedback" element={<FeedbackGeneratorPage />} />
              <Route path="/materials" element={<SavedMaterialsPage />} />
            </Route>

            {/* 404 */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
