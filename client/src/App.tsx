import { Routes, Route, Navigate } from "react-router-dom";
import { AppProvider, useApp } from "./context/AppContext";
import DashboardLayout from "./components/layout/DashboardLayout";
import LandingPage from "./pages/LandingPage";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Repositories from "./pages/Repositories";
import PullRequests from "./pages/PullRequests";
import PullRequestDetail from "./pages/PullRequestDetail";
import AIReviews from "./pages/AIReviews";
import SettingsPage from "./pages/Settings";

function ToastStack() {
  const { toasts } = useApp();
  if (toasts.length === 0) return null;

  return (
    <div className="toast-stack" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast-item ${t.type}`}>
          {t.text}
        </div>
      ))}
    </div>
  );
}

function AppRoutes() {
  return (
    <>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<Login />} />
        <Route
          path="/dashboard"
          element={
            <DashboardLayout>
              <Dashboard />
            </DashboardLayout>
          }
        />
        <Route
          path="/repositories"
          element={
            <DashboardLayout>
              <Repositories />
            </DashboardLayout>
          }
        />
        <Route
          path="/pull-requests"
          element={
            <DashboardLayout>
              <PullRequests />
            </DashboardLayout>
          }
        />
        <Route
          path="/pull-requests/:owner/:repo/:number"
          element={
            <DashboardLayout>
              <PullRequestDetail />
            </DashboardLayout>
          }
        />
        <Route
          path="/ai-reviews"
          element={
            <DashboardLayout>
              <AIReviews />
            </DashboardLayout>
          }
        />
        <Route
          path="/settings"
          element={
            <DashboardLayout>
              <SettingsPage />
            </DashboardLayout>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <ToastStack />
    </>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppRoutes />
    </AppProvider>
  );
}
