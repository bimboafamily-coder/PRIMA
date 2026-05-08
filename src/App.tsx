import { useState, lazy, Suspense } from "react";
import { Routes, Route, useNavigate } from "react-router";
import SplashScreen from "./components/SplashScreen";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import Portfolio from "./components/Portfolio";
import Services from "./components/Services";
import Process from "./components/Process";
import WhyUs from "./components/WhyUs";
import Testimonials from "./components/Testimonials";
import FloatingCTA from "./components/FloatingCTA";
import ScrollToTop from "./components/ScrollToTop";
import Footer from "./components/Footer";
import ContactModal from "./components/ContactModal";
import { useSEO } from "./hooks/useSEO";
import { useSchema } from "./hooks/useSchema";
import "./App.css";

const AdminDashboard = lazy(() => import("./components/admin/AdminDashboard"));
const ProjectsPage = lazy(() => import("./components/ProjectsPage"));
const ProtectedRouteModule = import("./components/admin/ProtectedRoute");
const LazyProtectedRoute = lazy(() =>
  ProtectedRouteModule.then((m) => ({ default: m.ProtectedRoute }))
);

function LandingPage({
  splashDone,
  onSplashComplete,
  contactOpen,
  onOpenContact,
  onCloseContact,
}: {
  splashDone: boolean;
  onSplashComplete: () => void;
  contactOpen: boolean;
  onOpenContact: () => void;
  onCloseContact: () => void;
}) {
  return (
    <>
      <SplashScreen onComplete={onSplashComplete} />
      <Navbar
        onOpenContact={onOpenContact}
        splashDone={splashDone}
      />
      <main className="min-w-0">
        <Hero />
        <Services />
        <Portfolio />
        <Process />
        <WhyUs />
        <Testimonials />
      </main>
      <Footer />
      <ScrollToTop />
      <FloatingCTA onOpenContact={onOpenContact} />
      <ContactModal isOpen={contactOpen} onClose={onCloseContact} />
    </>
  );
}

function AdminFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50">
      <div className="h-12 w-12 animate-spin rounded-full border-4 border-orange-400 border-t-transparent" />
    </div>
  );
}

function App() {
  const [splashDone, setSplashDone] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const navigate = useNavigate();

  // SEO hooks — runs on mount
  useSEO();
  useSchema();

  return (
    <Routes>
      <Route
        path="/"
        element={
          <LandingPage
            splashDone={splashDone}
            onSplashComplete={() => setSplashDone(true)}
            contactOpen={contactOpen}
            onOpenContact={() => setContactOpen(true)}
            onCloseContact={() => setContactOpen(false)}
          />
        }
      />
      <Route
        path="/projects"
        element={
          <Suspense fallback={<AdminFallback />}>
            <ProjectsPage />
          </Suspense>
        }
      />
      <Route
        path="/admin"
        element={
          <Suspense fallback={<AdminFallback />}>
            <LazyProtectedRoute onExit={() => navigate("/")}>
              <AdminDashboard onExit={() => navigate("/")} />
            </LazyProtectedRoute>
          </Suspense>
        }
      />
    </Routes>
  );
}

export default App;
