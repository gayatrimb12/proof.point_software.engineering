import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "motion/react";

import {
  ArrowUpRight,
  ArrowRight,
  Fingerprint,
  FileText,
  ShieldCheck,
  Clock3,
  Layers3,
  Eye,
  EyeOff,
  CheckCircle2,
} from "lucide-react";

function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `${import.meta.env.DEV ? "http://127.0.0.1:5000/api" : "/api"}/auth/login`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email,
            password,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Login failed.");
      }

      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="pp-auth-page">
      <section className="pp-auth-visual">
        <div className="pp-auth-brand">
          <div className="pp-logo">
            <Fingerprint size={26} />
          </div>

          <span>ProofPoint.</span>
        </div>

        <div className="pp-visual-copy">
          <motion.div
            className="pp-eyebrow"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <span className="pp-live-dot" />
            A BETTER WAY TO ORGANIZE EVIDENCE
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            Every detail
            <br />
            matters<span>.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
          >
            Bring your evidence, important records,
            and timelines together into one clear story.
          </motion.p>
        </div>

        <div className="pp-visual-stage">
          <div className="pp-orbit pp-orbit-one" />
          <div className="pp-orbit pp-orbit-two" />
          <div className="pp-orbit pp-orbit-three" />

          <motion.div
            className="pp-floating-card pp-document-card"
            animate={{ y: [0, -10, 0] }}
            transition={{
              duration: 5,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          >
            <div className="pp-document-icon">
              <FileText size={24} />
            </div>

            <small>EVIDENCE RECORD</small>

            <strong>Supporting documents</strong>

            <div className="pp-document-line" />
            <div className="pp-document-line short" />

            <div className="pp-document-footer">
              <CheckCircle2 size={15} />
              Example record
            </div>
          </motion.div>

          <motion.div
            className="pp-floating-card pp-timeline-card"
            animate={{ y: [0, 9, 0] }}
            transition={{
              duration: 6,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          >
            <Clock3 size={21} />

            <strong>Case timeline</strong>

            <div className="pp-mini-event">
              <span />
              Initial report
            </div>

            <div className="pp-mini-event">
              <span />
              Evidence added
            </div>

            <div className="pp-mini-event">
              <span />
              Follow-up
            </div>
          </motion.div>

          <motion.div
            className="pp-floating-card pp-completion-card"
            animate={{ y: [0, -7, 0] }}
            transition={{
              duration: 4,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          >
            <ShieldCheck size={22} />

            <small>CASE COVERAGE</small>

            <strong>100%</strong>

            <div className="pp-mini-progress">
              <span />
            </div>

            <small>Illustrative preview</small>
          </motion.div>
        </div>

        <div className="pp-visual-footer">
          <span>
            <Layers3 size={16} />
            Organize. Connect. Document.
          </span>

          <span>01 / WORKSPACE</span>
        </div>
      </section>

      <section className="pp-auth-content">
        <div className="pp-auth-top">
          <span>New to ProofPoint?</span>

          <Link to="/register">
            Create account
            <ArrowUpRight size={15} />
          </Link>
        </div>

        <motion.div
          className="pp-login-form"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="pp-form-number">01 — SIGN IN</div>

          <h2>Welcome back.</h2>

          <p>
            Your workspace is ready.
            Sign in to continue.
          </p>

          {error && (
            <div className="alert alert-danger">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="pp-field">
              <label htmlFor="login-email">
                Email address
              </label>

              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(event) =>
                  setEmail(event.target.value)
                }
                placeholder="you@example.com"
                autoComplete="email"
                required
              />
            </div>

            <div className="pp-field">
              <label htmlFor="login-password">
                Password
              </label>

              <div className="pp-password-field">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) =>
                    setPassword(event.target.value)
                  }
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                />

                <button
                  type="button"
                  aria-label={
                    showPassword
                      ? "Hide password"
                      : "Show password"
                  }
                  onClick={() =>
                    setShowPassword(!showPassword)
                  }
                >
                  {showPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
              </div>
            </div>

            <motion.button
              type="submit"
              className="pp-signin-button"
              whileHover={loading ? {} : { scale: 1.015 }}
              whileTap={loading ? {} : { scale: 0.98 }}
              disabled={loading}
            >
              <span>
                {loading ? "Signing in..." : "Sign in"}
              </span>

              <ArrowRight size={21} />
            </motion.button>
          </form>

          <div className="pp-login-note">
            <ShieldCheck size={17} />

            <span>
              Your cases and evidence are accessible
              through your account.
            </span>
          </div>
        </motion.div>

        <div className="pp-auth-footer">
          <span>© 2026 ProofPoint</span>
          <span>Built for clarity.</span>
        </div>
      </section>
    </main>
  );
}

export default Login;