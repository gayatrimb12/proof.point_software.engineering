import { Fingerprint } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  motion,
  AnimatePresence,
  useReducedMotion,
} from "motion/react";

import {
  ArrowUpRight,
  ArrowRight,
  Plus,
  Search,
  FolderOpen,
  Files,
  GitBranch,
  House,
  Package,
  BriefcaseBusiness,
  ShieldCheck,
  LayoutGrid,
  List,
  RefreshCw,
  ChevronDown,
  UploadCloud,
  Clock3,
  X,
} from "lucide-react";

import Navbar from "../components/Navbar";
import { getCases } from "../utils/api";

const categoryIcons = {
  Housing: House,
  "Product Issue": Package,
  Employment: BriefcaseBusiness,
  Insurance: ShieldCheck,
};

function Dashboard() {
  const [cases, setCases] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [sortOrder, setSortOrder] = useState("recent");
  const [view, setView] = useState("grid");
  const [showGuide, setShowGuide] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const reduceMotion = useReducedMotion();

  const loadCases = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getCases();

      setCases(
        Array.isArray(data)
          ? data
          : data.cases || []
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCases();
  }, []);

  const totalEvidence = cases.reduce(
    (total, item) =>
      total + Number(item.evidence_count || 0),
    0
  );

  const totalEvents = cases.reduce(
    (total, item) =>
      total + Number(item.timeline_event_count || 0),
    0
  );

  const needsAttention = cases.filter(
    (item) =>
      Number(item.evidence_count || 0) === 0 ||
      Number(item.timeline_event_count || 0) === 0
  );

  const categories = [
    ...new Set(
      cases.map((item) => item.category).filter(Boolean)
    ),
  ];

  const filteredCases = cases
    .filter((item) => {
      const searchableText = [
        item.title,
        item.category,
        item.description,
        item.status,
      ]
        .join(" ")
        .toLowerCase();

      return (
        searchableText.includes(
          search.trim().toLowerCase()
        ) &&
        (
          statusFilter === "All" ||
          (item.status || "Active").toLowerCase() ===
            statusFilter.toLowerCase()
        ) &&
        (
          categoryFilter === "All" ||
          item.category === categoryFilter
        )
      );
    })
    .sort((a, b) => {
      if (sortOrder === "name") {
        return (a.title || "").localeCompare(
          b.title || ""
        );
      }

      if (sortOrder === "evidence") {
        return (
          Number(b.evidence_count || 0) -
          Number(a.evidence_count || 0)
        );
      }

      return (
        new Date(b.updated_at || b.created_at || 0) -
        new Date(a.updated_at || a.created_at || 0)
      );
    });

  const formatDate = (date) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleDateString(
      "en-US",
      {
        month: "short",
        day: "numeric",
        year: "numeric",
      }
    );
  };

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("All");
    setCategoryFilter("All");
    setSortOrder("recent");
  };

  const stats = [
    {
      label: "Your cases",
      value: cases.length,
      description: "Situations you're documenting",
      icon: FolderOpen,
      color: "dark",
    },
    {
      label: "Evidence collected",
      value: totalEvidence,
      description: "Records that tell your story",
      icon: Files,
      color: "lime",
    },
    {
      label: "Timeline events",
      value: totalEvents,
      description: "Important moments documented",
      icon: GitBranch,
      color: "light",
    },
  ];

  return (
    <div className="workspace-page">
      <Navbar />

      <main className="workspace-main">
        {/* INTRODUCTION */}

        <section className="workspace-intro">
          <motion.div
            initial={
              reduceMotion
                ? false
                : { opacity: 0, y: 15 }
            }
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="ws-kicker">
              <span className="ws-dot" />
              YOUR PERSONAL WORKSPACE
            </div>

            <h1>
              Make sense of
              <br />
              <em>every detail.</em>
            </h1>

            <p>
              A place for the things you need to
              remember, the evidence you need to keep,
              and the stories you need to document.
            </p>

            <Link
              to="/create-case"
              className="ws-button ws-dark"
            >
              Start a new case
              <ArrowUpRight size={19} />
            </Link>
          </motion.div>

          <div className="workspace-note">
            <span className="ws-kicker">
              A LITTLE REMINDER
            </span>

            <div className="workspace-note-icon">
              <Fingerprint
                size={100}
                strokeWidth={0.8}
              />
            </div>

            <h2>
              Small details.
              <br />
              Bigger picture.
            </h2>

            <p>
              A message, a photograph, a receipt.
              Every record helps complete your story.
            </p>

            <span className="note-index">
              PROOFPOINT / 01
            </span>
          </div>
        </section>

        {/* STATISTICS */}

        <section className="workspace-stats">
          {stats.map((stat, index) => {
            const Icon = stat.icon;

            return (
              <motion.article
                key={stat.label}
                className={`ws-stat ${stat.color}`}
                initial={
                  reduceMotion
                    ? false
                    : { opacity: 0, y: 15 }
                }
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  delay: reduceMotion
                    ? 0
                    : index * 0.1,
                }}
              >
                <div className="ws-stat-top">
                  <span>{stat.label}</span>
                  <Icon size={24} strokeWidth={1.5} />
                </div>

                <motion.strong
                  key={stat.value}
                  initial={
                    reduceMotion
                      ? false
                      : { opacity: 0, y: 7 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                >
                  {loading || error
                    ? "—"
                    : String(stat.value).padStart(2, "0")}
                </motion.strong>

                <span className="ws-stat-description">
                  {stat.description}
                </span>
              </motion.article>
            );
          })}
        </section>

        {/* GETTING STARTED */}

        <section className="workspace-guide">
          <button
            type="button"
            className="guide-toggle"
            onClick={() => setShowGuide(!showGuide)}
            aria-expanded={showGuide}
          >
            <div>
              <span className="ws-kicker">
                A QUICK GUIDE
              </span>

              <h2>New here? Start with the basics.</h2>
            </div>

            <motion.span
              animate={{
                rotate: showGuide ? 180 : 0,
              }}
            >
              <ChevronDown size={23} />
            </motion.span>
          </button>

          <AnimatePresence initial={false}>
            {showGuide && (
              <motion.div
                className="guide-collapse"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{
                  duration: reduceMotion ? 0 : 0.25,
                }}
              >
                <div className="guide-steps">
                  <div className="guide-step">
                    <FolderOpen size={25} />

                    <span>STEP 01</span>

                    <h3>Create your case</h3>

                    <p>
                      Give the situation you're documenting
                      its own workspace.
                    </p>

                    <Link to="/create-case">
                      Create case <ArrowRight size={15} />
                    </Link>
                  </div>

                  <div className="guide-step">
                    <UploadCloud size={25} />

                    <span>STEP 02</span>

                    <h3>Collect your evidence</h3>

                    <p>
                      Upload photos, messages,
                      receipts and documents.
                    </p>

                    <Link
                      to={
                        cases.length
                          ? `/case/${cases[0].id}/upload`
                          : "/create-case"
                      }
                    >
                      {cases.length
                        ? "Add evidence"
                        : "Create a case first"}

                      <ArrowRight size={15} />
                    </Link>
                  </div>

                  <div className="guide-step">
                    <GitBranch size={25} />

                    <span>STEP 03</span>

                    <h3>Connect the timeline</h3>

                    <p>
                      Document what happened and link
                      the evidence that supports it.
                    </p>

                    <Link
                      to={
                        cases.length
                          ? `/case/${cases[0].id}/timeline`
                          : "/create-case"
                      }
                    >
                      {cases.length
                        ? "Open timeline"
                        : "Create a case first"}

                      <ArrowRight size={15} />
                    </Link>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* ATTENTION SECTION */}

        {!loading &&
          !error &&
          needsAttention.length > 0 && (
            <section className="workspace-attention">
              <div>
                <div className="ws-kicker">
                  NEXT STEPS
                </div>

                <h2>Keep building your story.</h2>

                <p>
                  {needsAttention.length}{" "}
                  {needsAttention.length === 1
                    ? "case still needs"
                    : "cases still need"}{" "}
                  evidence or timeline events.
                </p>
              </div>

              <Link
                to={`/case/${needsAttention[0].id}`}
                className="ws-button ws-outline"
              >
                Continue case
                <ArrowUpRight size={17} />
              </Link>
            </section>
          )}

        {/* CASE LIBRARY */}

        <section className="workspace-library">
          <div className="library-heading">
            <div>
              <div className="ws-kicker">
                YOUR COLLECTION
              </div>

              <h2>My cases.</h2>

              <p>
                Open a case to continue
                documenting your evidence.
              </p>
            </div>

            <button
              type="button"
              className="ws-refresh"
              onClick={loadCases}
              disabled={loading}
              title="Refresh cases"
              aria-label="Refresh cases"
            >
              <RefreshCw
                size={18}
                className={loading ? "ws-spinning" : ""}
              />
              Refresh
            </button>
          </div>

          {/* FILTERS */}

          <div className="library-toolbar">
            <div className="ws-search">
              <Search size={19} />

              <input
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                placeholder="Find a case..."
                aria-label="Search cases"
              />

              {search && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearch("")}
                >
                  <X size={17} />
                </button>
              )}
            </div>

            <select
              aria-label="Filter category"
              value={categoryFilter}
              onChange={(event) =>
                setCategoryFilter(event.target.value)
              }
            >
              <option value="All">All categories</option>

              {categories.map((category) => (
                <option
                  value={category}
                  key={category}
                >
                  {category}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter status"
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value)
              }
            >
              <option value="All">All statuses</option>
              <option value="Active">Active</option>
              <option value="Pending">Pending</option>
              <option value="Closed">Closed</option>
            </select>

            <select
              aria-label="Sort cases"
              value={sortOrder}
              onChange={(event) =>
                setSortOrder(event.target.value)
              }
            >
              <option value="recent">Recently updated</option>
              <option value="name">Name A–Z</option>
              <option value="evidence">Most evidence</option>
            </select>

            <div className="ws-view-toggle">
              <button
                type="button"
                className={view === "grid" ? "active" : ""}
                onClick={() => setView("grid")}
                aria-label="Grid view"
                aria-pressed={view === "grid"}
              >
                <LayoutGrid size={19} />
              </button>

              <button
                type="button"
                className={view === "list" ? "active" : ""}
                onClick={() => setView("list")}
                aria-label="List view"
                aria-pressed={view === "list"}
              >
                <List size={21} />
              </button>
            </div>
          </div>

          {!loading && !error && (
            <div className="library-results">
              Showing {filteredCases.length} of{" "}
              {cases.length} cases
            </div>
          )}

          {/* LOADING AND ERROR STATES */}

          {loading ? (
            <div className="ws-empty">
              <RefreshCw
                size={30}
                className="ws-spinning"
              />

              <h3>Loading your workspace...</h3>
            </div>
          ) : error ? (
            <div className="ws-empty" role="alert">
              <h3>Couldn't load your cases.</h3>
              <p>{error}</p>

              <button
                className="ws-button ws-dark"
                onClick={loadCases}
              >
                Try again
              </button>
            </div>
          ) : cases.length === 0 ? (
            <div className="ws-empty">
              <FolderOpen size={48} strokeWidth={1} />

              <h3>Every story starts somewhere.</h3>

              <p>
                Create your first case and give your
                evidence a place to belong.
              </p>

              <Link
                to="/create-case"
                className="ws-button ws-dark"
              >
                <Plus size={18} />
                Create your first case
              </Link>
            </div>
          ) : filteredCases.length === 0 ? (
            <div className="ws-empty">
              <Search size={35} strokeWidth={1.5} />

              <h3>No matching cases</h3>

              <p>Try another search or clear the filters.</p>

              <button
                type="button"
                className="ws-button ws-outline"
                onClick={resetFilters}
              >
                Clear filters
              </button>
            </div>
          ) : (
            <motion.div
              layout={!reduceMotion}
              className={`workspace-cases ${view}`}
            >
              <AnimatePresence initial={false}>
                {filteredCases.map((item) => {
                  const Icon =
                    categoryIcons[item.category] ||
                    FolderOpen;

                  return (
                    <motion.article
                      layout={!reduceMotion}
                      key={item.id}
                      className="ws-case-card"
                      initial={
                        reduceMotion
                          ? false
                          : { opacity: 0, scale: 0.97 }
                      }
                      animate={{
                        opacity: 1,
                        scale: 1,
                      }}
                      exit={
                        reduceMotion
                          ? {}
                          : { opacity: 0, scale: 0.97 }
                      }
                    >
                      <Link
                        to={`/case/${item.id}`}
                        className="ws-case-cover"
                        aria-label={`Open ${item.title}`}
                      >
                        <span className="ws-case-category">
                          {item.category || "General"}
                        </span>

                        <Icon
                          size={65}
                          strokeWidth={0.9}
                        />

                        <span className="ws-cover-arrow">
                          <ArrowUpRight size={22} />
                        </span>
                      </Link>

                      <div className="ws-case-content">
                        <div className="ws-case-heading">
                          <h3>{item.title}</h3>

                          <span
                            className={`ws-status ${
                              (item.status || "Active")
                                .toLowerCase()
                            }`}
                          >
                            {item.status || "Active"}
                          </span>
                        </div>

                        <p>
                          {item.description ||
                            "No description added yet."}
                        </p>

                        <div className="ws-case-metrics">
                          <span>
                            <Files size={16} />
                            {item.evidence_count || 0} evidence
                          </span>

                          <span>
                            <GitBranch size={16} />
                            {item.timeline_event_count || 0} events
                          </span>
                        </div>

                        <div className="ws-case-date">
                          <Clock3 size={14} />
                          Updated {formatDate(item.updated_at)}
                        </div>

                        <div className="ws-case-actions">
                          <Link
                            to={`/case/${item.id}`}
                            className="ws-button ws-dark"
                          >
                            Open case
                            <ArrowRight size={16} />
                          </Link>

                          <Link
                            to={`/case/${item.id}/upload`}
                            className="ws-icon-button"
                            title="Upload evidence"
                            aria-label={`Upload evidence to ${item.title}`}
                          >
                            <UploadCloud size={19} />
                          </Link>

                          <Link
                            to={`/case/${item.id}/timeline`}
                            className="ws-icon-button"
                            title="Open timeline"
                            aria-label={`Open timeline for ${item.title}`}
                          >
                            <GitBranch size={19} />
                          </Link>
                        </div>
                      </div>
                    </motion.article>
                  );
                })}
              </AnimatePresence>

              <Link
                to="/create-case"
                className="ws-new-case"
              >
                <span>
                  <Plus size={30} strokeWidth={1.5} />
                </span>

                <h3>Something else to document?</h3>
                <p>Start a new case.</p>
              </Link>
            </motion.div>
          )}
        </section>

        <footer className="workspace-footer">
          <span>ProofPoint. — Built for clarity.</span>
          <span>YOUR EVIDENCE. YOUR STORY.</span>
        </footer>
      </main>
    </div>
  );
}

export default Dashboard;