import {
  Routes,
  Route,
  useLocation,
  Navigate,
} from "react-router-dom";

import { useEffect } from "react";
import { motion, useReducedMotion } from "motion/react";

import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import CreateCase from "./pages/CreateCase";
import CaseDetails from "./pages/CaseDetails";
import UploadEvidence from "./pages/UploadEvidence";
import Timeline from "./pages/Timeline";
import ShareCase from "./pages/ShareCase";
import EvidenceDetails from "./pages/EvidenceDetails";
import EditEvidence from "./pages/EditEvidence";
import Wallet from "./pages/Wallet";

function App() {
  const location = useLocation();
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <motion.div
      key={location.pathname}
      className="app-wrapper"
      initial={
        reduceMotion
          ? false
          : { opacity: 0, y: 10 }
      }
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: reduceMotion ? 0 : 0.28,
        ease: "easeOut",
      }}
    >
      <Routes location={location}>
        <Route path="/" element={<Landing />} />

        <Route path="/login" element={<Login />} />

        <Route path="/register" element={<Register />} />

        <Route path="/dashboard" element={<Dashboard />} />

        <Route path="/create-case" element={<CreateCase />} />

        <Route path="/case/:id" element={<CaseDetails />} />

        <Route
          path="/case/:id/upload"
          element={<UploadEvidence />}
        />

        <Route
          path="/case/:id/timeline"
          element={<Timeline />}
        />

        <Route
          path="/case/:id/share"
          element={<ShareCase />}
        />

        <Route
          path="/case/:id/evidence/:evidenceId"
          element={<EvidenceDetails />}
        />

        <Route
          path="/case/:id/evidence/:evidenceId/edit"
          element={<EditEvidence />}
        />

        <Route path="/wallet" element={<Wallet />} />

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />
      </Routes>
    </motion.div>
  );
}

export default App;