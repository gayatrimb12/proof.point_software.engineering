import { useState } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";
import {
  Fingerprint,
  ArrowUpRight,
  ArrowRight,
  ArrowDown,
  MessageSquare,
  Camera,
  Mail,
  Check,
  Plus,
  RotateCcw,
  FolderOpen,
  UploadCloud,
  GitBranch,
  House,
  Package,
  BriefcaseBusiness,
} from "lucide-react";

const records = [
  {
    title: "Message to landlord",
    date: "August 3",
    type: "Screenshot",
    event: "Initial complaint",
    icon: MessageSquare,
  },
  {
    title: "Photo of ceiling damage",
    date: "August 6",
    type: "Image",
    event: "Property damage",
    icon: Camera,
  },
  {
    title: "Follow-up email",
    date: "August 8",
    type: "Document",
    event: "Follow-up request",
    icon: Mail,
  },
];

function Landing() {
  const [linked, setLinked] = useState([]);
  const reduceMotion = useReducedMotion();

  const completeness = Math.round(
    (linked.length / records.length) * 100
  );

  const toggleEvidence = (index) => {
    setLinked((previous) =>
      previous.includes(index)
        ? previous.filter((item) => item !== index)
        : [...previous, index]
    );
  };

  const reveal = {
    initial: reduceMotion
      ? false
      : { opacity: 0, y: 25 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.15 },
    transition: { duration: 0.5 },
  };

  return (
    <div className="landing-page">
      <header className="landing-nav">
        <Link to="/" className="landing-brand">
          <span className="landing-logo">
            <Fingerprint size={25} />
          </span>
          ProofPoint.
        </Link>

        <nav className="landing-nav-links">
          <a href="#how-it-works">How it works</a>
          <a href="#use-cases">Use cases</a>
          <a href="#try-demo">Try it</a>
        </nav>

        <div className="landing-nav-actions">
          <Link to="/login" className="landing-signin">
            Sign in
          </Link>

          <Link to="/register" className="landing-button dark">
            Get started <ArrowUpRight size={17} />
          </Link>
        </div>
      </header>

      {/* HERO SECTION */}

      <section className="landing-hero">
        <motion.div
          {...reveal}
          className="landing-hero-content"
        >
          <div className="landing-kicker">
            <span className="landing-dot" />
            WHEN THE DETAILS MATTER
          </div>

          <h1>
            Your story deserves
            <br />
            more than
            <br />
            <span>screenshots.</span>
          </h1>

          <p>
            The messages you saved. The photos you took.
            The receipts you almost lost. Bring it all
            together into one clear, documented timeline.
          </p>

          <div className="landing-hero-actions">
            <Link
              to="/register"
              className="landing-button lime"
            >
              Build your case
              <ArrowUpRight size={19} />
            </Link>

            <a
              href="#try-demo"
              className="landing-button outline"
            >
              See how it works
              <ArrowDown size={17} />
            </a>
          </div>
        </motion.div>

        {/* ANIMATED HERO ILLUSTRATION */}

        <div className="landing-visual" aria-hidden="true">
          <div className="landing-orbit orbit-a" />
          <div className="landing-orbit orbit-b" />

          <motion.div
            className="landing-floating message"
            animate={
              reduceMotion
                ? {}
                : { y: [0, -12, 0] }
            }
            transition={{
              duration: 5,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          >
            <MessageSquare size={25} />
            <small>AUGUST 3</small>
            <strong>Message screenshot</strong>
            <div className="message-bubble">
              Hi, I wanted to report an issue...
            </div>
            <div className="message-bubble reply">
              Thanks for letting us know.
            </div>
          </motion.div>

          <motion.div
            className="landing-floating photo"
            animate={
              reduceMotion
                ? {}
                : { y: [0, 10, 0] }
            }
            transition={{
              duration: 6,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          >
            <Camera size={25} />
            <div className="photo-placeholder">
              <Camera size={44} strokeWidth={1} />
            </div>
            <strong>Damage photo.jpg</strong>
            <small>AUGUST 6</small>
          </motion.div>

          <motion.div
            className="landing-floating result"
            animate={
              reduceMotion
                ? {}
                : { y: [0, -8, 0] }
            }
            transition={{
              duration: 4,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          >
            <div className="result-label">
              <GitBranch size={17} />
              ONE CONNECTED STORY
            </div>

            <h3>Apartment dispute</h3>

            {records.map((record) => (
              <div
                className="result-event"
                key={record.event}
              >
                <Check size={16} />
                <div>
                  <small>{record.date}</small>
                  <strong>{record.event}</strong>
                </div>
              </div>
            ))}

            <div className="result-footer">
              <span>Evidence connected</span>
              <Check size={17} />
            </div>
          </motion.div>
        </div>

        <div className="landing-scroll-note">
          <span>ORGANIZE. CONNECT. DOCUMENT.</span>
          <a href="#how-it-works">
            Explore ProofPoint <ArrowDown size={14} />
          </a>
        </div>
      </section>

      {/* PROBLEM SECTION */}

      <motion.section
        {...reveal}
        className="landing-problem"
      >
        <div className="landing-kicker">
          01 / THE PROBLEM
        </div>

        <h2>
          Finding your evidence shouldn't
          <br />
          be another problem.
        </h2>

        <p>
          When something goes wrong, the information
          you need is often scattered across your
          camera roll, emails, messages and downloads.
          ProofPoint gives those records a place,
          a purpose and a timeline.
        </p>
      </motion.section>

      {/* INTERACTIVE PRODUCT DEMO */}

      <motion.section
        {...reveal}
        id="try-demo"
        className="landing-demo"
      >
        <div className="landing-demo-heading">
          <div>
            <div className="landing-kicker">
              02 / EXPERIENCE IT YOURSELF
            </div>

            <h2>Connect the dots.</h2>

            <p>
              Select the evidence below and watch
              your case come together.
            </p>
          </div>

          <span className="demo-label">
            INTERACTIVE DEMO
          </span>
        </div>

        <div className="demo-grid">
          <div className="demo-evidence-panel">
            <div className="demo-panel-heading">
              <span>01</span>
              <h3>Your evidence</h3>
            </div>

            <p>
              You have three pieces of evidence.
              Click each one to connect it to an event.
            </p>

            {records.map((record, index) => {
              const Icon = record.icon;
              const isLinked = linked.includes(index);

              return (
                <motion.button
                  key={record.title}
                  type="button"
                  className={`demo-evidence-item ${
                    isLinked ? "linked" : ""
                  }`}
                  onClick={() => toggleEvidence(index)}
                  aria-pressed={isLinked}
                  whileTap={
                    reduceMotion
                      ? {}
                      : { scale: 0.98 }
                  }
                >
                  <div className="demo-evidence-icon">
                    <Icon size={23} />
                  </div>

                  <div className="demo-evidence-copy">
                    <strong>{record.title}</strong>
                    <small>
                      {record.date} · {record.type}
                    </small>
                  </div>

                  <div className="demo-link-icon">
                    {isLinked ? (
                      <Check size={19} />
                    ) : (
                      <Plus size={19} />
                    )}
                  </div>
                </motion.button>
              );
            })}

            <button
              className="demo-reset"
              type="button"
              onClick={() => setLinked([])}
            >
              <RotateCcw size={15} />
              Reset demonstration
            </button>
          </div>

          <div className="demo-timeline-panel">
            <div className="demo-panel-heading">
              <span>02</span>
              <h3>Your case timeline</h3>
            </div>

            <h4>Apartment dispute</h4>

            <div className="demo-events">
              {records.map((record, index) => {
                const isLinked = linked.includes(index);

                return (
                  <div
                    key={record.event}
                    className={`demo-event ${
                      isLinked ? "supported" : ""
                    }`}
                  >
                    <div className="demo-event-dot">
                      {isLinked && <Check size={13} />}
                    </div>

                    <div>
                      <small>{record.date}</small>
                      <strong>{record.event}</strong>

                      <span>
                        {isLinked
                          ? "Supporting evidence linked"
                          : "Missing supporting evidence"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="demo-completeness">
              <div>
                <small>CASE COMPLETENESS</small>

                <motion.strong
                  key={completeness}
                  initial={
                    reduceMotion
                      ? false
                      : { opacity: 0, y: 5 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  aria-live="polite"
                >
                  {completeness}%
                </motion.strong>
              </div>

              <span>{linked.length} / 3 events supported</span>
            </div>

            <div
              className="demo-progress"
              role="progressbar"
              aria-label="Case completeness"
              aria-valuenow={completeness}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <motion.div
                animate={{
                  width: `${completeness}%`,
                }}
                transition={{
                  duration: reduceMotion ? 0 : 0.4,
                }}
              />
            </div>

            <p className="demo-feedback" aria-live="polite">
              {completeness === 100
                ? "Every event now has supporting evidence!"
                : "Keep connecting evidence to complete your timeline."}
            </p>
          </div>
        </div>

        <div className="demo-disclaimer">
          This is a sample case. No information is
          uploaded or saved during this demonstration.
        </div>
      </motion.section>

      {/* HOW IT WORKS */}

      <motion.section
        {...reveal}
        id="how-it-works"
        className="landing-how"
      >
        <div className="landing-kicker">
          03 / HOW IT WORKS
        </div>

        <h2>
          Three steps.
          <br />
          A clearer picture.
        </h2>

        <div className="landing-steps">
          {[
            {
              number: "01",
              icon: FolderOpen,
              title: "Create a case.",
              description:
                "Give your situation a name and a dedicated workspace.",
            },
            {
              number: "02",
              icon: UploadCloud,
              title: "Bring your evidence.",
              description:
                "Add screenshots, photos, documents and other important records.",
            },
            {
              number: "03",
              icon: GitBranch,
              title: "Connect the story.",
              description:
                "Build your timeline, link evidence and identify what's missing.",
            },
          ].map((step) => {
            const Icon = step.icon;

            return (
              <article
                key={step.number}
                className="landing-step-card"
              >
                <div className="step-top">
                  <Icon size={31} strokeWidth={1.5} />
                  <span>{step.number}</span>
                </div>

                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </article>
            );
          })}
        </div>
      </motion.section>

      {/* REAL LIFE USE CASES */}

      <motion.section
        {...reveal}
        id="use-cases"
        className="landing-usecases"
      >
        <div className="landing-kicker">
          04 / BUILT FOR REAL LIFE
        </div>

        <h2>Because life gets complicated.</h2>

        <div className="landing-usecase-grid">
          {[
            {
              icon: House,
              title: "Apartment disputes",
              description:
                "Keep maintenance requests, damage photos and landlord communications together.",
            },
            {
              icon: Package,
              title: "Damaged deliveries",
              description:
                "Organize receipts, product photos and customer support conversations.",
            },
            {
              icon: BriefcaseBusiness,
              title: "Workplace issues",
              description:
                "Document important events, communications and supporting records.",
            },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <article
                key={item.title}
                className="landing-usecase"
              >
                <Icon size={30} strokeWidth={1.5} />
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </article>
            );
          })}
        </div>
      </motion.section>

      {/* FINAL CTA */}

      <section className="landing-final">
        <div className="landing-kicker">
          YOUR STORY. YOUR RECORDS.
        </div>

        <h2>
          Don't lose the details
          <br />
          that matter<span>.</span>
        </h2>

        <Link
          to="/register"
          className="landing-button lime"
        >
          Start your first case
          <ArrowRight size={20} />
        </Link>
      </section>

      <footer className="landing-footer">
        <Link to="/" className="landing-brand">
          <Fingerprint size={25} />
          ProofPoint.
        </Link>

        <span>© 2026 ProofPoint</span>

        <span>Built for clarity.</span>
      </footer>
    </div>
  );
}

export default Landing;