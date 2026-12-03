import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";

import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  UploadCloud,
  FileText,
  Image,
  Mail,
  GitBranch,
  Users,
  Pencil,
  Trash2,
  Search,
  ChevronDown,
  AlertCircle,
  CheckCircle2,
  FolderOpen,
  RefreshCw,
  X,
} from "lucide-react";

import Navbar from "../components/Navbar";

import {
  deleteCase,
  getCaseById,
  getCaseEvidence,
  getCaseTimeline,
  updateCase,
} from "../utils/api";

import "../CaseDetails.css";

function CaseDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();

  const [caseData, setCaseData] = useState(null);
  const [evidenceItems, setEvidenceItems] = useState([]);
  const [timelineEvents, setTimelineEvents] = useState([]);

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedType, setSelectedType] = useState("All Types");
  const [sortOrder, setSortOrder] = useState("Newest First");

  const [activeTab, setActiveTab] = useState("evidence");
  const [expandedEvents, setExpandedEvents] = useState([]);
  const [onlyMissing, setOnlyMissing] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editDescription, setEditDescription] = useState("");

  const loadCaseData = async () => {
    try {
      setLoading(true);
      setError("");

      const [
        caseResponse,
        evidenceResponse,
        timelineResponse,
      ] = await Promise.all([
        getCaseById(id),
        getCaseEvidence(id),
        getCaseTimeline(id),
      ]);

      const loadedCase =
        caseResponse.case || caseResponse;

      const loadedEvidence =
        evidenceResponse.evidence ||
        evidenceResponse.items ||
        (Array.isArray(evidenceResponse)
          ? evidenceResponse
          : []);

      const loadedTimeline =
        timelineResponse.timeline_events ||
        timelineResponse.events ||
        (Array.isArray(timelineResponse)
          ? timelineResponse
          : []);

      setCaseData(loadedCase);
      setEvidenceItems(loadedEvidence);
      setTimelineEvents(loadedTimeline);

      setEditTitle(loadedCase.title || "");
      setEditCategory(loadedCase.category || "");
      setEditDescription(loadedCase.description || "");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCaseData();
  }, [id]);

  const handleSave = async (event) => {
    event.preventDefault();

    if (!editTitle.trim() || !editCategory.trim()) {
      setError("Please enter a case title and category.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      await updateCase(id, {
        title: editTitle.trim(),
        category: editCategory,
        description: editDescription.trim(),
      });

      setIsEditing(false);
      await loadCaseData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this case? This cannot be undone."
    );

    if (!confirmed) return;

    try {
      await deleteCase(id);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
    }
  };

  const normalizedEvidence = evidenceItems.map((item) => ({
    ...item,
    name: item.title || item.name || "Untitled Evidence",
    type: item.evidence_type || item.type || "Other",
    date: item.date_assigned || item.date || item.created_at,
  }));

  const evidenceTypes = [
    ...new Set(normalizedEvidence.map((item) => item.type)),
  ];

  const filteredEvidence = normalizedEvidence
    .filter((item) => {
      const text = [
        item.name,
        item.description,
        item.linked_person,
        item.type,
      ].join(" ").toLowerCase();

      return (
        text.includes(searchTerm.toLowerCase()) &&
        (
          selectedType === "All Types" ||
          selectedType === item.type
        )
      );
    })
    .sort((a, b) => {
      const first = new Date(a.date || 0);
      const second = new Date(b.date || 0);

      return sortOrder === "Newest First"
        ? second - first
        : first - second;
    });

  const missingEvents = timelineEvents.filter(
    (event) => (event.evidence_ids || []).length === 0
  );

  const supportedEvents =
    timelineEvents.length - missingEvents.length;

  const completeness =
    timelineEvents.length === 0
      ? 0
      : Math.round(
          supportedEvents / timelineEvents.length * 100
        );

  const visibleEvents = timelineEvents
    .filter(
      (event) =>
        !onlyMissing ||
        (event.evidence_ids || []).length === 0
    )
    .sort(
      (a, b) =>
        new Date(a.event_date) - new Date(b.event_date)
    );

  const toggleEvent = (eventId) => {
    setExpandedEvents((previous) =>
      previous.includes(eventId)
        ? previous.filter((item) => item !== eventId)
        : [...previous, eventId]
    );
  };

  const showMissingEvents = () => {
    setActiveTab("timeline");
    setOnlyMissing(true);

    requestAnimationFrame(() => {
      document
        .getElementById("case-library")
        ?.scrollIntoView({
          behavior: reduceMotion ? "auto" : "smooth",
        });
    });
  };

  const formatDate = (date) => {
    if (!date) return "No date";

    const value = /^\d{4}-\d{2}-\d{2}$/.test(date)
      ? `${date}T00:00:00`
      : date;

    return new Date(value).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const getEvidenceIcon = (type) => {
    const value = type.toLowerCase();

    if (
      value.includes("image") ||
      value.includes("photo") ||
      value.includes("screenshot")
    ) {
      return Image;
    }

    if (value.includes("email")) return Mail;

    return FileText;
  };

  if (loading) {
    return (
      <div className="cd-page">
        <Navbar />

        <main className="cd-main">
          <div className="ws-empty">
            <RefreshCw className="ws-spinning" size={30} />
            <h3>Opening your case...</h3>
          </div>
        </main>
      </div>
    );
  }

  if (!caseData) {
    return (
      <div className="cd-page">
        <Navbar />

        <main className="cd-main">
          <div className="ws-empty">
            <AlertCircle size={35} />
            <h3>Unable to open this case.</h3>
            <p>{error}</p>

            <Link
              to="/dashboard"
              className="ws-button ws-dark"
            >
              Return to workspace
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="cd-page">
      <Navbar />

      <main className="cd-main">
        <Link to="/dashboard" className="cd-back">
          <ArrowLeft size={17} />
          Back to workspace
        </Link>

        {error && (
          <div className="alert alert-danger mt-3" role="alert">
            {error}
          </div>
        )}

        {/* CASE HEADER */}

        <section className="cd-header">
          <div>
            <div className="cd-kicker">
              CASE FILE / {String(id).padStart(3, "0")}
            </div>

            <span className="cd-category">
              <FolderOpen size={15} />
              {caseData.category}
            </span>

            <h1>{caseData.title}</h1>

            <p>
              {caseData.description ||
                "No description has been added yet."}
            </p>
          </div>

          <div className="cd-header-actions">
            <button
              type="button"
              className="ws-button ws-outline"
              onClick={() => {
                setEditTitle(caseData.title || "");
                setEditCategory(caseData.category || "");
                setEditDescription(caseData.description || "");
                setIsEditing(!isEditing);
              }}
            >
              <Pencil size={17} />
              Edit case
            </button>

            <Link
              to={`/case/${id}/share`}
              className="ws-button ws-outline"
            >
              <Users size={17} />
              Share
            </Link>
          </div>
        </section>

        {/* EDIT CASE */}

        <AnimatePresence>
          {isEditing && (
            <motion.form
              className="cd-edit-form"
              onSubmit={handleSave}
              initial={reduceMotion ? false : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <div className="cd-section-heading">
                <h2>Edit case information</h2>

                <button
                  type="button"
                  className="cd-plain-button"
                  aria-label="Close edit form"
                  onClick={() => setIsEditing(false)}
                >
                  <X size={20} />
                </button>
              </div>

              <label htmlFor="edit-title">Case title</label>

              <input
                id="edit-title"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                required
              />

              <label htmlFor="edit-category">Category</label>

              <select
                id="edit-category"
                value={editCategory}
                onChange={(e) => setEditCategory(e.target.value)}
              >
                <option>Housing</option>
                <option>Product Issue</option>
                <option>Employment</option>
                <option>Insurance</option>
                <option>Other</option>
              </select>

              <label htmlFor="edit-description">Description</label>

              <textarea
                id="edit-description"
                rows="4"
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
              />

              <button
                className="ws-button ws-dark"
                type="submit"
                disabled={saving}
              >
                {saving ? "Saving..." : "Save changes"}
              </button>
            </motion.form>
          )}
        </AnimatePresence>

        {/* CASE HEALTH */}

        <section className="cd-overview">
          <div className="cd-health">
            <div>
              <div className="cd-kicker">CASE COVERAGE</div>

              <h2>How complete is your story?</h2>

              <p>
                {timelineEvents.length === 0
                  ? "Add your first timeline event to start tracking supporting evidence."
                  : missingEvents.length === 0
                  ? "Every timeline event has supporting evidence."
                  : `${missingEvents.length} timeline event(s) still need supporting evidence.`}
              </p>

              <span className="cd-health-count">
                {supportedEvents} of {timelineEvents.length}
                {" "}events supported
              </span>
            </div>

            <div className="cd-ring">
              <svg
                viewBox="0 0 120 120"
                role="img"
                aria-label={`${completeness}% case coverage`}
              >
                <circle
                  cx="60"
                  cy="60"
                  r="51"
                  fill="none"
                  stroke="#ffffff20"
                  strokeWidth="9"
                />

                <motion.circle
                  cx="60"
                  cy="60"
                  r="51"
                  fill="none"
                  stroke="#d8f36a"
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 51}
                  initial={{
                    strokeDashoffset: 2 * Math.PI * 51,
                  }}
                  animate={{
                    strokeDashoffset:
                      2 * Math.PI * 51 *
                      (1 - completeness / 100),
                  }}
                  transition={{
                    duration: reduceMotion ? 0 : 0.8,
                  }}
                  transform="rotate(-90 60 60)"
                />
              </svg>

              <div className="cd-ring-text">
                <strong>{completeness}%</strong>
                <small>SUPPORTED</small>
              </div>
            </div>
          </div>

          <div className="cd-metrics">
            <button
              className="cd-metric"
              onClick={() => setActiveTab("evidence")}
              type="button"
            >
              <FileText size={23} />
              <strong>{evidenceItems.length}</strong>
              <span>Evidence items</span>
              <ArrowUpRight size={16} />
            </button>

            <button
              className="cd-metric"
              onClick={() => {
                setActiveTab("timeline");
                setOnlyMissing(false);
              }}
              type="button"
            >
              <GitBranch size={23} />
              <strong>{timelineEvents.length}</strong>
              <span>Timeline events</span>
              <ArrowUpRight size={16} />
            </button>

            <button
              className={`cd-metric ${
                missingEvents.length ? "warning" : ""
              }`}
              onClick={showMissingEvents}
              type="button"
            >
              <AlertCircle size={23} />
              <strong>{missingEvents.length}</strong>
              <span>Unsupported events</span>
              <ArrowUpRight size={16} />
            </button>
          </div>
        </section>

        {/* QUICK ACTIONS */}

        <section className="cd-quick-actions">
          <Link to={`/case/${id}/upload`}>
            <div className="cd-action-icon">
              <UploadCloud size={25} />
            </div>

            <div>
              <strong>Add evidence</strong>
              <small>Upload an important record</small>
            </div>

            <ArrowUpRight size={20} />
          </Link>

          <Link to={`/case/${id}/timeline`}>
            <div className="cd-action-icon">
              <GitBranch size={25} />
            </div>

            <div>
              <strong>Manage timeline</strong>
              <small>Document what happened</small>
            </div>

            <ArrowUpRight size={20} />
          </Link>

          <Link to={`/case/${id}/share`}>
            <div className="cd-action-icon">
              <Users size={25} />
            </div>

            <div>
              <strong>Collaborate</strong>
              <small>Manage case access</small>
            </div>

            <ArrowUpRight size={20} />
          </Link>
        </section>

        {/* EVIDENCE AND TIMELINE TABS */}

        <section id="case-library" className="cd-library">
          <div className="cd-section-heading">
            <div>
              <div className="cd-kicker">THE DETAILS</div>
              <h2>Your case records.</h2>
            </div>

            <button
              className="ws-button ws-outline"
              onClick={loadCaseData}
              type="button"
            >
              <RefreshCw size={16} />
              Refresh
            </button>
          </div>

          <div className="cd-tabs">
            <button
              type="button"
              className={activeTab === "evidence" ? "active" : ""}
              onClick={() => setActiveTab("evidence")}
              aria-pressed={activeTab === "evidence"}
            >
              <FileText size={18} />
              Evidence
              <span>{evidenceItems.length}</span>
            </button>

            <button
              type="button"
              className={activeTab === "timeline" ? "active" : ""}
              onClick={() => {
                setActiveTab("timeline");
                setOnlyMissing(false);
              }}
              aria-pressed={activeTab === "timeline"}
            >
              <GitBranch size={18} />
              Timeline
              <span>{timelineEvents.length}</span>
            </button>
          </div>

          {activeTab === "evidence" ? (
            <motion.div
              key="evidence"
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <div className="cd-toolbar">
                <div className="cd-search">
                  <Search size={19} />

                  <input
                    placeholder="Search your evidence..."
                    value={searchTerm}
                    aria-label="Search evidence"
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>

                <select
                  aria-label="Evidence type"
                  value={selectedType}
                  onChange={(e) => setSelectedType(e.target.value)}
                >
                  <option>All Types</option>

                  {evidenceTypes.map((type) => (
                    <option key={type}>{type}</option>
                  ))}
                </select>

                <select
                  aria-label="Evidence sort order"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                >
                  <option>Newest First</option>
                  <option>Oldest First</option>
                </select>
              </div>

              {filteredEvidence.length === 0 ? (
                <div className="ws-empty">
                  <FileText size={40} strokeWidth={1} />

                  <h3>
                    {evidenceItems.length
                      ? "No matching evidence"
                      : "Your evidence starts here."}
                  </h3>

                  <p>
                    {evidenceItems.length
                      ? "Try another search or clear your filters."
                      : "Upload a photo, screenshot or document to begin."}
                  </p>

                  {evidenceItems.length ? (
                    <button
                      className="ws-button ws-outline"
                      onClick={() => {
                        setSearchTerm("");
                        setSelectedType("All Types");
                      }}
                    >
                      Clear filters
                    </button>
                  ) : (
                    <Link
                      to={`/case/${id}/upload`}
                      className="ws-button ws-dark"
                    >
                      Upload evidence
                    </Link>
                  )}
                </div>
              ) : (
                <motion.div layout={!reduceMotion} className="cd-evidence-grid">
                  {filteredEvidence.map((item) => {
                    const Icon = getEvidenceIcon(item.type);

                    const linkedCount = timelineEvents.filter(
                      (event) =>
                        (event.evidence_ids || []).some(
                          (evidenceId) =>
                            String(evidenceId) === String(item.id)
                        )
                    ).length;

                    return (
                      <motion.article
                        layout={!reduceMotion}
                        key={item.id}
                        className="cd-evidence-card"
                      >
                        <div className="cd-evidence-cover">
                          <Icon size={48} strokeWidth={1.2} />
                          <span>{item.type}</span>
                        </div>

                        <div className="cd-evidence-content">
                          <small>{formatDate(item.date)}</small>
                          <h3>{item.name}</h3>

                          <p>
                            {item.description ||
                              "No description added."}
                          </p>

                          <div className="cd-evidence-link-status">
                            <GitBranch size={14} />
                            {linkedCount
                              ? `Linked to ${linkedCount} event(s)`
                              : "Not linked to a timeline event"}
                          </div>

                          <Link
                            to={`/case/${id}/evidence/${item.id}`}
                            className="ws-button ws-outline"
                          >
                            View evidence
                            <ArrowRight size={16} />
                          </Link>
                        </div>
                      </motion.article>
                    );
                  })}
                </motion.div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="timeline"
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <div className="cd-timeline-toolbar">
                <label>
                  <input
                    type="checkbox"
                    checked={onlyMissing}
                    onChange={(e) => setOnlyMissing(e.target.checked)}
                  />
                  Show unsupported events only
                </label>

                <Link
                  to={`/case/${id}/timeline`}
                  className="ws-button ws-dark"
                >
                  Manage events
                  <ArrowUpRight size={16} />
                </Link>
              </div>

              {visibleEvents.length === 0 ? (
                <div className="ws-empty">
                  <GitBranch size={40} strokeWidth={1} />

                  <h3>
                    {timelineEvents.length
                      ? "No unsupported events."
                      : "Start documenting your story."}
                  </h3>

                  <Link
                    to={`/case/${id}/timeline`}
                    className="ws-button ws-outline"
                  >
                    Open timeline
                  </Link>
                </div>
              ) : (
                <div className="cd-timeline">
                  {visibleEvents.map((event) => {
                    const ids = event.evidence_ids || [];
                    const supported = ids.length > 0;
                    const expanded = expandedEvents.includes(event.id);

                    return (
                      <article
                        key={event.id}
                        className={`cd-event ${
                          supported ? "supported" : "unsupported"
                        }`}
                      >
                        <div className="cd-event-marker">
                          {supported
                            ? <CheckCircle2 size={24} />
                            : <AlertCircle size={24} />}
                        </div>

                        <div className="cd-event-body">
                          <button
                            className="cd-event-toggle"
                            type="button"
                            onClick={() => toggleEvent(event.id)}
                            aria-expanded={expanded}
                          >
                            <div>
                              <small>{formatDate(event.event_date)}</small>
                              <h3>{event.title}</h3>

                              <span className="cd-event-status">
                                {supported
                                  ? `${ids.length} supporting evidence item(s)`
                                  : "Missing supporting evidence"}
                              </span>
                            </div>

                            <ChevronDown
                              size={22}
                              className={expanded ? "rotated" : ""}
                            />
                          </button>

                          <AnimatePresence>
                            {expanded && (
                              <motion.div
                                className="cd-event-details"
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: "auto" }}
                                exit={{ opacity: 0, height: 0 }}
                                transition={{
                                  duration: reduceMotion ? 0 : 0.2,
                                }}
                              >
                                <p>
                                  {event.description ||
                                    "No description provided."}
                                </p>

                                {ids.map((evidenceId) => {
                                  const record = normalizedEvidence.find(
                                    (item) =>
                                      String(item.id) === String(evidenceId)
                                  );

                                  return (
                                    <Link
                                      className="cd-linked-record"
                                      key={evidenceId}
                                      to={`/case/${id}/evidence/${evidenceId}`}
                                    >
                                      <FileText size={17} />
                                      {record?.name || `Evidence #${evidenceId}`}
                                      <ArrowUpRight size={15} />
                                    </Link>
                                  );
                                })}

                                {!supported && (
                                  <Link
                                    to={`/case/${id}/timeline`}
                                    className="ws-button ws-outline"
                                  >
                                    Manage supporting evidence
                                    <ArrowRight size={16} />
                                  </Link>
                                )}
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </motion.div>
          )}
        </section>

        <footer className="cd-footer">
          <span>PROOFPOINT / CASE FILE {id}</span>

          <button
            type="button"
            className="cd-delete"
            onClick={handleDelete}
          >
            <Trash2 size={16} />
            Delete case
          </button>
        </footer>
      </main>
    </div>
  );
}

export default CaseDetails;