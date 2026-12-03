import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";

import {
  Fingerprint,
  ArrowUpRight,
  ArrowRight,
  ArrowLeft,
  Eye,
  EyeOff,
  Check,
  Circle,
  FolderOpen,
  FileText,
  GitBranch,
  ShieldCheck,
} from "lucide-react";

function Register() {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const validLength = password.length >= 8;

  const passwordsMatch =
    password.length > 0 &&
    password === confirmPassword;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!name.trim()) {
      setError("Please enter your name.");
      return;
    }

    if (!validLength) {
      setError(
        "Password must be at least 8 characters."
      );
      return;
    }

    if (!passwordsMatch) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `${import.meta.env.DEV ? "http://127.0.0.1:5000/api" : "/api"}/auth/register`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            full_name: name.trim(),
            email: email.trim(),
            password,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Unable to create account."
        );
      }

      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="pp-auth-page pp-register-page">

      {/* LEFT VISUAL PANEL */}

      <section className="pp-auth-visual">

        <Link to="/" className="pp-auth-brand">
          <div className="pp-logo">
            <Fingerprint size={26} />
          </div>

          <span>ProofPoint.</span>
        </Link>

        <div className="pp-visual-copy">
          <div className="pp-eyebrow">
            <span className="pp-live-dot" />
            YOUR STORY STARTS HERE
          </div>

          <motion.h1
            initial={
              reduceMotion
                ? false
                : { opacity: 0, y: 20 }
            }
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            Give your
            <br />
            evidence
            <br />
            a home<span>.</span>
          </motion.h1>

          <p>
            From the first screenshot to the final
            detail, keep everything that matters
            together in one place.
          </p>
        </div>

        <div className="pp-register-journey">
          {[
            {
              icon: FolderOpen,
              number: "01",
              title: "Create your case",
              description:
                "A dedicated space for your situation.",
            },
            {
              icon: FileText,
              number: "02",
              title: "Collect your evidence",
              description:
                "Your documents, photos and records.",
            },
            {
              icon: GitBranch,
              number: "03",
              title: "Connect the details",
              description:
                "Build a timeline that tells your story.",
            },
          ].map((step, index) => {
            const Icon = step.icon;

            return (
              <motion.div
                key={step.number}
                className="pp-journey-step"
                initial={
                  reduceMotion
                    ? false
                    : { opacity: 0, x: -20 }
                }
                animate={{ opacity: 1, x: 0 }}
                transition={{
                  delay: reduceMotion
                    ? 0
                    : index * 0.15,
                }}
              >
                <div className="pp-journey-icon">
                  <Icon size={24} strokeWidth={1.5} />
                </div>

                <div className="pp-journey-copy">
                  <strong>{step.title}</strong>
                  <small>{step.description}</small>
                </div>

                <span className="pp-journey-number">
                  {step.number}
                </span>
              </motion.div>
            );
          })}
        </div>

        <div className="pp-visual-footer">
          <span>
            <ShieldCheck size={16} />
            Organize. Connect. Document.
          </span>

          <span>02 / GET STARTED</span>
        </div>
      </section>

      {/* RIGHT REGISTRATION PANEL */}

      <section className="pp-auth-content">

        <div className="pp-auth-top">
          <span>Already have an account?</span>

          <Link to="/login">
            Sign in
            <ArrowUpRight size={15} />
          </Link>
        </div>

        <motion.div
          className="pp-login-form pp-register-form"
          initial={
            reduceMotion
              ? false
              : { opacity: 0, y: 20 }
          }
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <Link
            to="/"
            className="pp-back-home"
          >
            <ArrowLeft size={15} />
            Back to home
          </Link>

          <div className="pp-form-number">
            02 — CREATE ACCOUNT
          </div>

          <h2>Let's get started.</h2>

          <p>
            Create your own workspace and start
            bringing the details together.
          </p>

          {error && (
            <div
              className="alert alert-danger"
              role="alert"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>

            {/* NAME */}

            <div className="pp-field">
              <label htmlFor="register-name">
                Full name
              </label>

              <input
                id="register-name"
                type="text"
                value={name}
                onChange={(event) =>
                  setName(event.target.value)
                }
                placeholder="Enter your name"
                autoComplete="name"
                maxLength={80}
                required
              />
            </div>

            {/* EMAIL */}

            <div className="pp-field">
              <label htmlFor="register-email">
                Email address
              </label>

              <input
                id="register-email"
                type="email"
                value={email}
                onChange={(event) =>
                  setEmail(event.target.value)
                }
                placeholder="you@example.com"
                autoComplete="email"
                maxLength={120}
                required
              />
            </div>

            {/* PASSWORD */}

            <div className="pp-field">
              <label htmlFor="register-password">
                Password
              </label>

              <div className="pp-password-field">
                <input
                  id="register-password"
                  type={
                    showPassword
                      ? "text"
                      : "password"
                  }
                  value={password}
                  onChange={(event) =>
                    setPassword(event.target.value)
                  }
                  placeholder="Create a password"
                  autoComplete="new-password"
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

            {/* CONFIRM PASSWORD */}

            <div className="pp-field">
              <label htmlFor="confirm-password">
                Confirm password
              </label>

              <div className="pp-password-field">
                <input
                  id="confirm-password"
                  type={
                    showConfirmPassword
                      ? "text"
                      : "password"
                  }
                  value={confirmPassword}
                  onChange={(event) =>
                    setConfirmPassword(
                      event.target.value
                    )
                  }
                  placeholder="Enter password again"
                  autoComplete="new-password"
                  required
                />

                <button
                  type="button"
                  aria-label={
                    showConfirmPassword
                      ? "Hide confirmation password"
                      : "Show confirmation password"
                  }
                  onClick={() =>
                    setShowConfirmPassword(
                      !showConfirmPassword
                    )
                  }
                >
                  {showConfirmPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
              </div>
            </div>

            {/* LIVE PASSWORD VALIDATION */}

            <div className="pp-password-checks">

              <div
                className={`pp-password-rule ${
                  validLength ? "valid" : ""
                }`}
              >
                {validLength ? (
                  <Check size={16} />
                ) : (
                  <Circle size={13} />
                )}

                At least 8 characters
              </div>

              <div
                className={`pp-password-rule ${
                  passwordsMatch ? "valid" : ""
                }`}
              >
                {passwordsMatch ? (
                  <Check size={16} />
                ) : (
                  <Circle size={13} />
                )}

                Passwords match
              </div>
            </div>

            {/* CREATE ACCOUNT */}

            <motion.button
              type="submit"
              className="pp-signin-button"
              whileHover={
                loading || reduceMotion
                  ? {}
                  : { scale: 1.015 }
              }
              whileTap={
                loading || reduceMotion
                  ? {}
                  : { scale: 0.98 }
              }
              disabled={loading}
            >
              <span>
                {loading
                  ? "Creating your account..."
                  : "Create my account"}
              </span>

              <ArrowRight size={21} />
            </motion.button>

          </form>

          <div className="pp-login-note">
            <ShieldCheck size={17} />

            <span>
              Your workspace keeps your cases and
              evidence connected to your account.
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

export default Register;