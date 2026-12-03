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
  ShieldCheck,
  Scale,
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
          <a href="#about">About</a>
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
            <strong>
              All your evidence. One place. A clearer case.
            </strong>
            <br />
            <br />
            Organize screenshots, emails, messages,
            receipts, photos and documents into one
            connected timeline, so you're prepared
            when you need to file a dispute,
            complaint or claim.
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

          <a href="#about">
            Explore ProofPoint <ArrowDown size={14} />
          </a>
        </div>
      </section>

      {/* PURPOSE AND PROBLEM SECTION */}

      <motion.section
        {...reveal}
        id="about"
        className="landing-problem"
      >
        <div className="landing-kicker">
          01 / WHY PROOFPOINT
        </div>

        <h2>
          Finding your evidence shouldn't
          <br />
          be another problem.
        </h2>

        <p>
          When a dispute arises, the last thing you
          want to do is search through months of
          screenshots, emails, messages and documents.
          Important information can be scattered
          across different devices, apps and folders,
          making it difficult to explain what happened.
        </p>

        <p>
          ProofPoint is designed for everyday people
          who need to collect, organize and manage
          supporting evidence in one place. Whether
          you're dealing with a landlord dispute,
          requesting a refund, filing an insurance
          claim or documenting an ongoing issue,
          ProofPoint helps you stay prepared.
        </p>

        <p>
          Build a chronological record of what happened,
          connect supporting evidence to important
          events and identify missing information before
          filing a formal complaint, submitting a claim
          or speaking with a lawyer.
        </p>

        <p>
          <strong>
            Our goal is simple: to make preparing and
            presenting your case easier, more organized
            and less stressful.
          </strong>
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
              Imagine you're preparing to file a
              dispute with your landlord. Select
              the evidence below and watch your
              case come together.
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

              <span>
                {linked.length} / 3 events supported
              </span>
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

            <p
              className="demo-feedback"
              aria-live="polite"
            >
              {completeness === 100
                ? "Every event now has supporting evidence. Your records are organized and ready for review!"
                : "Keep connecting evidence to complete your timeline."}
            </p>
          </div>
        </div>

        <div className="demo-disclaimer">
          This is a sample case. No information is
          uploaded or saved during this demonstration.
          Case completeness measures evidence coverage,
          not the legal strength of a claim.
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
                "Create a dedicated workspace for your dispute, complaint, claim or ongoing issue.",
            },
            {
              number: "02",
              icon: UploadCloud,
              title: "Bring your evidence.",
              description:
                "Collect screenshots, messages, emails, receipts, photos and important documents in one place.",
            },
            {
              number: "03",
              icon: GitBranch,
              title: "Prepare your story.",
              description:
                "Build a chronological timeline, connect supporting evidence and identify missing records before presenting your case.",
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

        <p>
          You don't have to be a legal professional
          to keep an organized record of what happened.
          ProofPoint is built for everyday situations
          where having the right evidence matters.
        </p>

        <div className="landing-usecase-grid">
          {[
            {
              icon: House,
              title: "Housing disputes",
              description:
                "Keep lease documents, maintenance requests, damage photos and landlord communications together before filing a complaint.",
            },
            {
              icon: Package,
              title: "Consumer disputes",
              description:
                "Organize receipts, refund requests, damaged product photos and customer support conversations when resolving a purchase dispute.",
            },
            {
              icon: BriefcaseBusiness,
              title: "Workplace disputes",
              description:
                "Document workplace incidents, important communications and supporting records before reporting an issue.",
            },
            {
              icon: ShieldCheck,
              title: "Insurance claims",
              description:
                "Collect photographs, receipts, damage reports and supporting documents before submitting an insurance claim.",
            },
            {
              icon: MessageSquare,
              title: "Online harassment",
              description:
                "Preserve screenshots, messages and a chronological record of incidents before reporting harassment.",
            },
            {
              icon: Scale,
              title: "Legal preparation",
              description:
                "Prepare an organized record of events and supporting evidence before speaking with a lawyer or pursuing a formal dispute.",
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

        <p>
          Organize your evidence today,
          so you're prepared when it matters tomorrow.
        </p>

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