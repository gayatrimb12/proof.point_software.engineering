import { useState } from "react";
import {
  Link,
  NavLink,
  useNavigate,
} from "react-router-dom";

import {
  Fingerprint,
  LayoutGrid,
  Plus,
  LogOut,
  ArrowUpRight,
  Wallet,
} from "lucide-react";

function Navbar() {
  const navigate = useNavigate();

  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState("");

  const handleLogout = async () => {
    try {
      setLoggingOut(true);
      setError("");

      const response = await fetch(
        "http://127.0.0.1:5000/api/auth/logout",
        {
          method: "POST",
          credentials: "include",
        }
      );

      if (!response.ok) {
        throw new Error("Unable to sign out.");
      }

      navigate("/login", { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <header className="workspace-nav">
      <div className="workspace-nav-inner">
        <Link
          to="/dashboard"
          className="workspace-brand"
        >
          <span className="workspace-logo">
            <Fingerprint size={25} />
          </span>

          <span>ProofPoint.</span>
        </Link>

        <nav className="workspace-nav-center">
          <NavLink
            to="/dashboard"
            className={({ isActive }) =>
              `workspace-nav-link ${
                isActive ? "selected" : ""
              }`
            }
          >
            <LayoutGrid size={17} />
            Workspace
          </NavLink>

          <Link
            to="/"
            className="workspace-nav-link"
          >
            About ProofPoint
            <ArrowUpRight size={14} />
          </Link>
        </nav>

        <div className="workspace-nav-actions">
          <NavLink
            to="/wallet"
            className={({ isActive }) =>
              `workspace-nav-link ${isActive ? "selected" : ""}`
            }
          >
            <Wallet size={17} />
            Wallet
          </NavLink>

          <Link
            to="/create-case"
            className="ws-button ws-lime"
          >
            <Plus size={18} />
            New case
          </Link>

          <button
            type="button"
            className="workspace-logout"
            onClick={handleLogout}
            disabled={loggingOut}
          >
            <LogOut size={18} />

            <span>
              {loggingOut
                ? "Signing out..."
                : "Sign out"}
            </span>
          </button>
        </div>
      </div>

      {error && (
        <div className="workspace-nav-error" role="alert">
          {error}
        </div>
      )}
    </header>
  );
}

export default Navbar;