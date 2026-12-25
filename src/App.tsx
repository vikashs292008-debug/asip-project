import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ThemeProvider } from './context/ThemeContext';
import { BackgroundQualityProvider } from './context/BackgroundQualityContext';
import { CallProvider } from './context/CallContext';
import { GlobalCallOverlay } from './components/call/GlobalCallOverlay';
import { AppShell } from './components/layout/AppShell';
import { Footer } from './components/layout/Footer';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { AICareerCopilot } from './components/ai/AICareerCopilot';

import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/auth/LoginPage';
import { SignupPage } from './pages/auth/SignupPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';

// Lazy-loaded Route Bundles (Code Splitting for fast low-end & mobile load)
const GlobalForestBackground = lazy(() =>
  import('./components/nature/GlobalForestBackground').then((m) => ({ default: m.GlobalForestBackground }))
);
const AsipPrototypePage = lazy(() =>
  import('./pages/AsipPrototypePage').then((m) => ({ default: m.AsipPrototypePage }))
);
const StudentDashboard = lazy(() => import('./pages/student/StudentDashboard').then((m) => ({ default: m.StudentDashboard })));
const MentorDashboard = lazy(() => import('./pages/mentor/MentorDashboard').then((m) => ({ default: m.MentorDashboard })));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard').then((m) => ({ default: m.AdminDashboard })));

const MentorshipHubPage = lazy(() => import('./pages/hubs/MentorshipHubPage').then((m) => ({ default: m.MentorshipHubPage })));
const CareerGrowthHubPage = lazy(() => import('./pages/hubs/CareerGrowthHubPage').then((m) => ({ default: m.CareerGrowthHubPage })));
const CommunityHubPage = lazy(() => import('./pages/hubs/CommunityHubPage').then((m) => ({ default: m.CommunityHubPage })));
const CollaborationHubPage = lazy(() => import('./pages/hubs/CollaborationHubPage').then((m) => ({ default: m.CollaborationHubPage })));
const MessagesHubPage = lazy(() => import('./pages/hubs/MessagesHubPage').then((m) => ({ default: m.MessagesHubPage })));
const FindPeoplePage = lazy(() => import('./pages/FindPeoplePage').then((m) => ({ default: m.FindPeoplePage })));

const MentorDetailPage = lazy(() => import('./pages/MentorDetailPage').then((m) => ({ default: m.MentorDetailPage })));
const ProfilePage = lazy(() => import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage })));
const PublicProfilePage = lazy(() => import('./pages/PublicProfilePage').then((m) => ({ default: m.PublicProfilePage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const OnboardingPage = lazy(() => import('./pages/OnboardingPage').then((m) => ({ default: m.OnboardingPage })));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage })));
const UnauthorizedPage = lazy(() => import('./pages/UnauthorizedPage').then((m) => ({ default: m.UnauthorizedPage })));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })));

const RouteSkeleton: React.FC = () => (
  <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-4 animate-pulse">
    <div className="h-8 w-56 rounded-lg surface-panel" />
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div className="h-32 rounded-xl surface-panel" />
      <div className="h-32 rounded-xl surface-panel" />
      <div className="h-32 rounded-xl surface-panel" />
    </div>
    <div className="h-64 rounded-xl surface-panel" />
  </div>
);

export function App() {
  const guard = (el: React.ReactNode) => <ProtectedRoute>{el}</ProtectedRoute>;
  const studentGuard = (el: React.ReactNode) => (
    <ProtectedRoute allowedRoles={['student', 'admin']}>{el}</ProtectedRoute>
  );

  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <BackgroundQualityProvider>
          <Suspense fallback={null}>
            <GlobalForestBackground />
          </Suspense>
          <div className="relative z-10 min-h-dvh flex flex-col">
            <AuthProvider>
              <ToastProvider>
                <CallProvider>
                  <Router basename={import.meta.env.BASE_URL}>
                    <AppShell>
                    <main className="flex-1">
                      <Suspense fallback={<RouteSkeleton />}>
                        <Routes>
                          {/* Public Entry & Authentication */}
                          <Route path="/" element={<LandingPage />} />
                          <Route path="/landing" element={<Navigate to="/" replace />} />
                          <Route path="/asip" element={<AsipPrototypePage />} />
                          <Route path="/asip/digest" element={<Navigate to="/asip?phase=phase1" replace />} />
                          <Route path="/asip/moderation" element={<Navigate to="/asip?phase=phase2" replace />} />
                          <Route path="/asip/resources" element={<Navigate to="/asip?phase=phase3" replace />} />
                      <Route path="/about" element={<Navigate to="/" replace />} />
                      <Route path="/features" element={<Navigate to="/" replace />} />
                      <Route path="/login" element={<LoginPage />} />
                      <Route path="/signup" element={<SignupPage />} />
                      <Route path="/forgot-password" element={<ForgotPasswordPage />} />

                      {/* Module 1: Personalized Role Dashboards */}
                      <Route path="/student" element={<Navigate to="/student/dashboard" replace />} />
                      <Route path="/mentor" element={<Navigate to="/mentor/dashboard" replace />} />
                      <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
                      <Route
                        path="/student/dashboard"
                        element={
                          <ProtectedRoute allowedRoles={['student', 'admin']}>
                            <StudentDashboard />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/mentor/dashboard"
                        element={
                          <ProtectedRoute allowedRoles={['mentor', 'admin']}>
                            <MentorDashboard />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/admin/dashboard"
                        element={
                          <ProtectedRoute allowedRoles={['admin']}>
                            <AdminDashboard />
                          </ProtectedRoute>
                        }
                      />
                      <Route path="/analytics" element={guard(<AnalyticsPage />)} />
                      <Route path="/onboarding" element={studentGuard(<OnboardingPage />)} />

                      {/* Module 2: Intelligent Mentorship Hub */}
                      <Route path="/mentorship" element={guard(<MentorshipHubPage />)} />
                      <Route path="/mentors" element={guard(<MentorshipHubPage initialTab="discover" />)} />
                      <Route path="/mentors/:id" element={guard(<MentorDetailPage />)} />
                      <Route path="/consultation-room" element={guard(<MentorshipHubPage initialTab="consultation" />)} />
                      <Route path="/skill-exchange" element={guard(<MentorshipHubPage initialTab="exchange" />)} />

                      {/* Module 3: Career Growth Hub (+ Atria Growth Intelligence) */}
                      <Route path="/career" element={guard(<CareerGrowthHubPage />)} />
                      <Route path="/roadmap" element={guard(<CareerGrowthHubPage initialTab="roadmap" />)} />
                      <Route path="/opportunities" element={guard(<CareerGrowthHubPage initialTab="opportunities" />)} />
                      <Route path="/jobs" element={<Navigate to="/career?tab=opportunities" replace />} />
                      <Route path="/referrals" element={<Navigate to="/career?tab=opportunities" replace />} />
                      <Route path="/companies" element={<Navigate to="/career?tab=opportunities" replace />} />
                      <Route path="/resume-review" element={guard(<CareerGrowthHubPage initialTab="clinic" />)} />
                      <Route path="/interview-prep" element={guard(<CareerGrowthHubPage initialTab="clinic" />)} />
                      <Route path="/tasks" element={studentGuard(<CareerGrowthHubPage initialTab="execution" />)} />
                      <Route path="/goals" element={studentGuard(<CareerGrowthHubPage initialTab="execution" />)} />
                      <Route path="/focus" element={studentGuard(<CareerGrowthHubPage initialTab="execution" />)} />
                      <Route path="/vault" element={studentGuard(<CareerGrowthHubPage initialTab="execution" />)} />
                      <Route path="/calendar" element={studentGuard(<CareerGrowthHubPage initialTab="execution" />)} />
                      <Route path="/habits" element={<Navigate to="/career?tab=execution" replace />} />
                      <Route path="/planner" element={<Navigate to="/career?tab=execution" replace />} />

                      {/* Module 4: Professional Community & Find People */}
                      <Route path="/find-people" element={guard(<FindPeoplePage />)} />
                      <Route path="/community" element={guard(<CommunityHubPage />)} />
                      <Route path="/feed" element={guard(<CommunityHubPage initialTab="discussions" />)} />
                      <Route path="/doubts" element={guard(<CommunityHubPage initialTab="qa" />)} />
                      <Route path="/rooms" element={guard(<CommunityHubPage initialTab="rooms" />)} />
                      <Route path="/stories" element={guard(<CommunityHubPage initialTab="stories" />)} />
                      <Route path="/network" element={guard(<CommunityHubPage initialTab="network" />)} />

                      {/* Module 5: Collaboration & Events */}
                      <Route path="/collaboration" element={guard(<CollaborationHubPage />)} />
                      <Route path="/projects" element={guard(<CollaborationHubPage initialTab="projects" />)} />
                      <Route path="/events" element={guard(<CollaborationHubPage initialTab="events" />)} />
                      <Route path="/drives" element={guard(<CollaborationHubPage initialTab="drives" />)} />
                      <Route path="/squads" element={guard(<CollaborationHubPage initialTab="squads" />)} />
                      <Route path="/startups" element={guard(<CollaborationHubPage initialTab="startups" />)} />

                      {/* Module 6: Communication Center */}
                      <Route path="/messages" element={guard(<MessagesHubPage initialTab="inbox" />)} />
                      <Route path="/student/messages" element={guard(<MessagesHubPage initialTab="inbox" />)} />
                      <Route path="/mentor/messages" element={guard(<MessagesHubPage initialTab="inbox" />)} />
                      <Route path="/notifications" element={guard(<MessagesHubPage initialTab="notifications" />)} />

                      {/* Profiles, Settings & Retired Gimmick Redirects */}
                      <Route path="/student/profile" element={<ProtectedRoute allowedRoles={['student', 'admin']}><ProfilePage /></ProtectedRoute>} />
                      <Route path="/mentor/profile" element={<ProtectedRoute allowedRoles={['mentor', 'admin']}><ProfilePage /></ProtectedRoute>} />
                      <Route path="/in/:id" element={guard(<PublicProfilePage />)} />
                      <Route path="/profile/:id" element={guard(<PublicProfilePage />)} />
                      <Route path="/settings" element={guard(<SettingsPage />)} />
                      <Route path="/universe" element={<Navigate to="/community?tab=network" replace />} />
                      <Route path="/galaxy" element={<Navigate to="/community?tab=network" replace />} />
                      <Route path="/passport" element={<Navigate to="/career?tab=intelligence" replace />} />

                      {/* Errors */}
                      <Route path="/403" element={<UnauthorizedPage />} />
                      <Route path="/404" element={<NotFoundPage />} />
                      <Route path="*" element={<NotFoundPage />} />
                    </Routes>
                  </Suspense>
                </main>
                <Footer />
              </AppShell>
              <AICareerCopilot />
              <GlobalCallOverlay />
            </Router>
            </CallProvider>
          </ToastProvider>
        </AuthProvider>
      </div>
    </BackgroundQualityProvider>
    </ThemeProvider>
    </MotionConfig>
  );
}

export default App;
