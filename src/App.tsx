import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { Navbar } from "@/components/Navbar";
import { PageLoader } from "@/components/PageLoader";
import Index from "./pages/Index";
import Login from "./pages/Login";
import Register from "./pages/Register";
import CaseAnalyzer from "./pages/CaseAnalyzer";
import Dashboard from "./pages/Dashboard";
import LawyerMarketplace from "./pages/LawyerMarketplace";
import LawyerDashboard from "./pages/LawyerDashboard";
import AdminPanel from "./pages/AdminPanel";
import Profile from "./pages/Profile";
import Messages from "./pages/Messages";
import Conversation from "./pages/Conversation";
import InfoPage from "./pages/InfoPage";
import NotFound from "./pages/NotFound";
import CompleteLawyer from "./pages/CompleteLawyer";
import ResetPassword from "./pages/ResetPassword";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { GOOGLE_ROLE_KEY } from "@/components/GoogleButton";

const queryClient = new QueryClient();

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center text-muted-foreground">Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

/** After a Google sign-in where "Lawyer" was chosen, send brand-new lawyers to finish their profile. */
function GoogleRoleHandler() {
  const { user } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    if (!user || localStorage.getItem(GOOGLE_ROLE_KEY) !== 'lawyer') return;
    localStorage.removeItem(GOOGLE_ROLE_KEY);
    supabase.from('lawyers').select('id').eq('user_id', user.id).maybeSingle().then(({ data }) => {
      if (!data) navigate('/complete-lawyer');
    });
  }, [user, navigate]);
  return null;
}

const AppRoutes = () => {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const start = Date.now();
    const MIN_MS = 1200;

    const finish = () => {
      const elapsed = Date.now() - start;
      const remaining = Math.max(0, MIN_MS - elapsed);
      window.setTimeout(() => setLoading(false), remaining);
    };

    if (document.readyState === "complete") {
      finish();
      return;
    }
    window.addEventListener("load", finish, { once: true });
    const fallback = window.setTimeout(finish, 10000);
    return () => {
      window.removeEventListener("load", finish);
      clearTimeout(fallback);
    };
  }, []);

  return (
  <>
    {loading && <PageLoader />}
    <Navbar />
    <GoogleRoleHandler />
    <Routes>
      <Route path="/complete-lawyer" element={<ProtectedRoute><CompleteLawyer /></ProtectedRoute>} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/" element={<Index />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/analyzer" element={<ProtectedRoute><CaseAnalyzer /></ProtectedRoute>} />
      <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
      <Route path="/lawyers" element={<ProtectedRoute><LawyerMarketplace /></ProtectedRoute>} />
      <Route path="/lawyer-dashboard" element={<ProtectedRoute><LawyerDashboard /></ProtectedRoute>} />
      <Route path="/admin" element={<ProtectedRoute><AdminPanel /></ProtectedRoute>} />
      <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
      <Route path="/messages" element={<ProtectedRoute><Messages /></ProtectedRoute>} />
      <Route path="/messages/:conversationId" element={<ProtectedRoute><Conversation /></ProtectedRoute>} />
      <Route path="/info/:slug" element={<InfoPage />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  </>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <AuthProvider>
        <LanguageProvider>
          <ThemeProvider>
            <BrowserRouter>
              <AppRoutes />
            </BrowserRouter>
          </ThemeProvider>
        </LanguageProvider>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
