import DiscussionTopicsPage from './pages/DiscussionTopicsPage';
import React from 'react';
import { BrowserRouter as Router, Navigate, Routes, Route } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import MessagesPage from './pages/MessagesPage';
import NoticesPage from './pages/NoticesPage';
import RestaurantsPage from './pages/RestaurantsPage';
import JapanRestaurantsPage from './pages/JapanRestaurantsPage';
import UsersPage from './pages/UsersPage';
import HunterContentPage from './pages/HunterContentPage';
import UserRecordsPage from './pages/UserRecordsPage';
import PushNotificationsPage from './pages/PushNotificationsPage';
import LaunchBannerPage from './pages/LaunchBannerPage';
import EventsPage from './pages/EventsPage';
import GradeVotesPage from './pages/GradeVotesPage';
import RankingPage from './pages/RankingPage';
import OgSettingsPage from './pages/OgSettingsPage';
import EncyclopediaPostsPage from './pages/EncyclopediaPostsPage';
import QuestionsPage from './pages/QuestionsPage';
import AnalyticsPage from './pages/AnalyticsPage';
import PendingPlacesPage from './pages/PendingPlacesPage';
import BadgesPage from './pages/BadgesPage';
import NotFoundPage from './pages/NotFoundPage';
import ProtectedRoute from './components/ProtectedRoute';
import AdminLayout from './components/AdminLayout';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/events" element={<ProtectedRoute><AdminLayout><EventsPage /></AdminLayout></ProtectedRoute>} />
        <Route path="/launch-banner" element={<ProtectedRoute><AdminLayout><LaunchBannerPage /></AdminLayout></ProtectedRoute>} />
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <AdminLayout>
                <DashboardPage />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/messages"
          element={
            <ProtectedRoute>
              <AdminLayout>
                <MessagesPage />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/notices"
          element={
            <ProtectedRoute>
              <AdminLayout>
                <NoticesPage />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/restaurants"
          element={
            <ProtectedRoute>
              <AdminLayout>
                <RestaurantsPage />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/japan-restaurants"
          element={
            <ProtectedRoute>
              <AdminLayout>
                <JapanRestaurantsPage />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/users"
          element={
            <ProtectedRoute>
              <AdminLayout>
                <UsersPage />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/badges"
          element={
            <ProtectedRoute>
              <AdminLayout>
                <BadgesPage />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/ranking"
          element={
            <ProtectedRoute>
              <AdminLayout>
                <RankingPage />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/hunter"
          element={
            <ProtectedRoute>
              <AdminLayout>
                <HunterContentPage />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/hunter-japan"
          element={
            <ProtectedRoute>
              <AdminLayout>
                <HunterContentPage key="JP" country="JP" />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/records"
          element={
            <ProtectedRoute>
              <AdminLayout>
                <UserRecordsPage />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/push"
          element={
            <ProtectedRoute>
              <AdminLayout>
                <PushNotificationsPage />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route path="/discussion-topics" element={<ProtectedRoute><AdminLayout><DiscussionTopicsPage /></AdminLayout></ProtectedRoute>} />
        <Route path="/questions" element={<ProtectedRoute><AdminLayout><QuestionsPage /></AdminLayout></ProtectedRoute>} />
        <Route
          path="/community"
          element={<Navigate to="/records" replace />}
        />
        <Route
          path="/grade-votes"
          element={
            <ProtectedRoute>
              <AdminLayout>
                <GradeVotesPage />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/katsu-news"
          element={
            <ProtectedRoute>
              <AdminLayout>
                <EncyclopediaPostsPage key="news" contentType="news" />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/encyclopedia"
          element={
            <ProtectedRoute>
              <AdminLayout>
                <EncyclopediaPostsPage key="encyclopedia" />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/pending-places"
          element={
            <ProtectedRoute>
              <AdminLayout>
                <PendingPlacesPage />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/analytics"
          element={
            <ProtectedRoute>
              <AdminLayout>
                <AnalyticsPage />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/og"
          element={
            <ProtectedRoute>
              <AdminLayout>
                <OgSettingsPage />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Router>
  );
}

export default App;
