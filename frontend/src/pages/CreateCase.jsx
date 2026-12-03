import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";

import {
  ArrowLeft,
  ArrowRight,
  House,
  Package,
  BriefcaseBusiness,
  ShieldCheck,
  FolderOpen,
  Check,
  FileText,
  GitBranch,
  Lightbulb,
} from "lucide-react";

import Navbar from "../components/Navbar";
import { createCase } from "../utils/api";
import "../CreateCase.css";

const categories = [
  {
    name: "Housing",
    icon: House,
    description: "Rent, repairs and property issues",
    example: "Apartment maintenance issue",
  },
  {
    name: "Product Issue",
    icon: Package,
    description: "Returns, refunds and damaged items",
    example: "Damaged package delivery",
  },
  {
    name: "Employment",
    icon: BriefcaseBusiness,
    description: "Workplace events and communications",
    example: "Workplace scheduling dispute",
  },
  {
    name: "Insurance",
    icon: ShieldCheck,
    description: "Claims and supporting documents",
    example: "Vehicle insurance claim",
  },
  {
    name: "Other",
    icon: FolderOpen,
    description: "Anything else worth documenting",
    example: "Personal documentation",
  },
];

function CreateCase() {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const selectedCategory = categories.find(
    (item) => item.name === category
  );

  const CategoryIcon =
    selectedCategory?.icon || FolderOpen;

  const completedSteps =
    Number(Boolean(category)) +
    Number(Boolean(title.trim()));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!title.trim()) {
      setError("Please enter a case title.");
      return;
    }

    if (!category) {
      setError("Please select a category.");
      return;
    }

    try {
      setLoading(true);

      const result = await createCase({
        title: title.trim(),
        category,
        description: description.trim(),
      });

      const createdCase = result.case || result;

      if (createdCase?.id) {
        navigate(`/case/${createdCase.id}`);
      } else {
        navigate("/dashboard");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="cc-page">
      <Navbar />

      <main className="cc-main">

        <Link
          to="/dashboard"
          className="cc-back"
        >
          <ArrowLeft size={17} />
          Back to workspace
        </Link>

        {/* INTRODUCTION */}

        <header className="cc-heading">
          <div className="cc-kicker">
            NEW CASE / GETTING STARTED
          </div>

          <h1>
            What happened<span>?</span>
          </h1>

          <p>
            Give your situation a name.
            We'll help you keep the important
            details together.
          </p>
        </header>

        <div className="cc-layout">

          {/* CREATION FORM */}

          <form
            className="cc-form"
            onSubmit={handleSubmit}
          >
            {error && (
              <div
                className="alert alert-danger"
                role="alert"
              >
                {error}
              </div>
            )}

            {/* CATEGORY */}

            <section className="cc-section">
              <div className="cc-section-heading">
                <span className="cc-step-number">
                  01
                </span>

                <div>
                  <h2>What is your case about?</h2>
                  <p>
                    Choose the category that
                    best describes your situation.
                  </p>
                </div>
              </div>

              <div
                className="cc-categories"
                role="group"
                aria-label="Case category"
              >
                {categories.map((item) => {
                  const Icon = item.icon;

                  const isSelected =
                    category === item.name;

                  return (
                    <motion.button
                      type="button"
                      key={item.name}
                      className={`cc-category ${
                        isSelected
                          ? "selected"
                          : ""
                      }`}
                      aria-pressed={isSelected}
                      onClick={() =>
                        setCategory(item.name)
                      }
                      whileTap={
                        reduceMotion
                          ? {}
                          : { scale: 0.98 }
                      }
                    >
                      <div className="cc-category-icon">
                        <Icon
                          size={24}
                          strokeWidth={1.5}
                        />
                      </div>

                      <div className="cc-category-copy">
                        <strong>{item.name}</strong>
                        <small>
                          {item.description}
                        </small>
                      </div>

                      <div className="cc-selection">
                        {isSelected && (
                          <Check size={15} />
                        )}
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </section>

            {/* CASE INFORMATION */}

            <section className="cc-section">
              <div className="cc-section-heading">
                <span className="cc-step-number">
                  02
                </span>

                <div>
                  <h2>Give it a name.</h2>
                  <p>
                    Keep it short and easy
                    to recognize later.
                  </p>
                </div>
              </div>

              <div className="cc-field">
                <label htmlFor="case-title">
                  Case title
                </label>

                <input
                  id="case-title"
                  type="text"
                  placeholder={
                    selectedCategory?.example ||
                    "Example: Apartment dispute"
                  }
                  value={title}
                  onChange={(event) =>
                    setTitle(event.target.value)
                  }
                  required
                />

                {selectedCategory && !title && (
                  <button
                    type="button"
                    className="cc-example"
                    onClick={() =>
                      setTitle(
                        selectedCategory.example
                      )
                    }
                  >
                    <Lightbulb size={15} />

                    Use example:{" "}
                    {selectedCategory.example}
                  </button>
                )}
              </div>

              <div className="cc-field">
                <label htmlFor="case-description">
                  Description
                  <span>Optional</span>
                </label>

                <textarea
                  id="case-description"
                  rows="5"
                  placeholder="What happened? Who was involved? What are you trying to document?"
                  value={description}
                  onChange={(event) =>
                    setDescription(
                      event.target.value
                    )
                  }
                />

                <small>
                  You can update this information
                  at any time.
                </small>
              </div>
            </section>

            {/* ACTIONS */}

            <div className="cc-form-actions">
              <Link
                to="/dashboard"
                className="ws-button ws-outline"
              >
                Cancel
              </Link>

              <motion.button
                type="submit"
                className="ws-button ws-dark"
                disabled={loading}
                whileTap={
                  reduceMotion || loading
                    ? {}
                    : { scale: 0.98 }
                }
              >
                {loading
                  ? "Creating your case..."
                  : "Create my case"}

                <ArrowRight size={19} />
              </motion.button>
            </div>
          </form>

          {/* LIVE CASE PREVIEW */}

          <aside className="cc-sidebar">
            <div className="cc-preview-label">
              <span className="ws-dot" />
              LIVE PREVIEW
            </div>

            <motion.div
              className="cc-preview"
              layout={!reduceMotion}
            >
              <div className="cc-preview-cover">
                <span>
                  {category || "YOUR NEW CASE"}
                </span>

                <motion.div
                  key={category}
                  initial={
                    reduceMotion
                      ? false
                      : { opacity: 0, scale: 0.85 }
                  }
                  animate={{
                    opacity: 1,
                    scale: 1,
                  }}
                >
                  <CategoryIcon
                    size={100}
                    strokeWidth={0.9}
                  />
                </motion.div>
              </div>

              <div className="cc-preview-content">
                <span className="cc-preview-status">
                  Draft preview
                </span>

                <h2>
                  {title.trim() ||
                    "Your case name"}
                </h2>

                <p>
                  {description.trim() ||
                    "Your case description will appear here as you type."}
                </p>

                <div className="cc-preview-metrics">
                  <div>
                    <FileText size={18} />
                    <strong>0</strong>
                    Evidence
                  </div>

                  <div>
                    <GitBranch size={18} />
                    <strong>0</strong>
                    Events
                  </div>
                </div>
              </div>
            </motion.div>

            {/* FORM PROGRESS */}

            <div className="cc-progress-card">
              <div className="cc-progress-heading">
                <strong>Ready to begin?</strong>
                <span>{completedSteps}/2</span>
              </div>

              <div
                className="cc-progress-track"
                role="progressbar"
                aria-label="Case setup progress"
                aria-valuenow={completedSteps}
                aria-valuemin={0}
                aria-valuemax={2}
              >
                <motion.div
                  animate={{
                    width: `${completedSteps * 50}%`,
                  }}
                  transition={{
                    duration: reduceMotion
                      ? 0
                      : 0.3,
                  }}
                />
              </div>

              <div
                className={`cc-check-item ${
                  category ? "complete" : ""
                }`}
              >
                <span>
                  {category && <Check size={12} />}
                </span>

                Choose a category
              </div>

              <div
                className={`cc-check-item ${
                  title.trim() ? "complete" : ""
                }`}
              >
                <span>
                  {title.trim() && (
                    <Check size={12} />
                  )}
                </span>

                Name your case
              </div>
            </div>

            <div className="cc-tip">
              <Lightbulb size={22} />

              <div>
                <strong>Start small.</strong>

                <p>
                  You don't need all your evidence
                  right now. You can add documents
                  and timeline events whenever
                  you're ready.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}

export default CreateCase;