import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  motion,
  AnimatePresence,
  useReducedMotion,
} from "motion/react";

import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Plus,
  CalendarDays,
  GitBranch,
  FileText,
  CheckCircle2,
  AlertCircle,
  Pencil,
  Trash2,
  ChevronDown,
  Link2,
  X,
  Check,
  RefreshCw,
  Clock3,
} from "lucide-react";

import Navbar from "../components/Navbar";

import {
  createTimelineEvent,
  deleteTimelineEvent,
  getCaseById,
  getCaseEvidence,
  getCaseTimeline,
  updateTimelineEvent,
} from "../utils/api";

import "../Timeline.css";

const getEvidenceIds = (event) =>
  Array.isArray(event.evidence_ids)
    ? event.evidence_ids
    : (event.evidence || []).map((item) => item.id);

function Timeline() {
  const { id } = useParams();
  const reduceMotion = useReducedMotion();

  const [caseData, setCaseData] = useState(null);
  const [events, setEvents] = useState([]);
  const [evidenceItems, setEvidenceItems] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingEventId, setEditingEventId] = useState(null);

  const [title, setTitle] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [description, setDescription] = useState("");
  const [selectedEvidence, setSelectedEvidence] = useState([]);

  const [filter, setFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState("oldest");
  const [expandedEvents, setExpandedEvents] = useState([]);

  const loadTimeline = async () => {
    try {
      setLoading(true);
      setError("");

      const [
        caseResponse,
        timelineResponse,
        evidenceResponse,
      ] = await Promise.all([
        getCaseById(id),
        getCaseTimeline(id),
        getCaseEvidence(id),
      ]);

      setCaseData(caseResponse.case || caseResponse);

      setEvents(
        timelineResponse.events ||
        timelineResponse.timeline_events ||
        (Array.isArray(timelineResponse)
          ? timelineResponse
          : [])
      );

      setEvidenceItems(
        evidenceResponse.evidence ||
        evidenceResponse.items ||
        (Array.isArray(evidenceResponse)
          ? evidenceResponse
          : [])
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTimeline();
  }, [id]);

  const resetForm = () => {
    setTitle("");
    setEventDate("");
    setDescription("");
    setSelectedEvidence([]);
    setEditingEventId(null);
    setShowForm(false);
  };

  const openForm = () => {
    resetForm();
    setError("");
    setShowForm(true);
  };

  const handleEvidenceToggle = (evidenceId) => {
    setSelectedEvidence((current) =>
      current.some(
        (item) => String(item) === String(evidenceId)
      )
        ? current.filter(
            (item) => String(item) !== String(evidenceId)
          )
        : [...current, evidenceId]
    );
  };

  const handleEdit = (event) => {
    setEditingEventId(event.id);
    setTitle(event.title || "");

    setEventDate(
      event.event_date
        ? event.event_date.split("T")[0]
        : ""
    );

    setDescription(event.description || "");
    setSelectedEvidence(getEvidenceIds(event));
    setError("");
    setShowForm(true);

    window.scrollTo({
      top: 0,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (saving) return;

    if (!title.trim() || !eventDate) {
      setError("Please enter an event title and date.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const payload = {
        title: title.trim(),
        event_date: eventDate,
        description: description.trim(),
        evidence_ids: selectedEvidence,
      };

      if (editingEventId !== null) {
        await updateTimelineEvent(
          id,
          editingEventId,
          payload
        );
      } else {
        await createTimelineEvent(id, payload);
      }

      resetForm();
      await loadTimeline();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (eventId) => {
    if (saving) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this timeline event?"
    );

    if (!confirmed) return;

    try {
      setSaving(true);
      setError("");

      await deleteTimelineEvent(id, eventId);

      if (editingEventId === eventId) {
        resetForm();
      }

      await loadTimeline();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const supportedCount = events.filter(
    (event) => getEvidenceIds(event).length > 0
  ).length;

  const missingCount = events.length - supportedCount;

  const coverage = events.length
    ? Math.round(supportedCount / events.length * 100)
    : 0;

  const visibleEvents = [...events]
    .filter((event) => {
      const supported = getEvidenceIds(event).length > 0;

      if (filter === "supported") return supported;
      if (filter === "missing") return !supported;

      return true;
    })
    .sort((a, b) => {
      const first = new Date(a.event_date);
      const second = new Date(b.event_date);

      return sortOrder === "oldest"
        ? first - second
        : second - first;
    });

  const toggleExpanded = (eventId) => {
    setExpandedEvents((current) =>
      current.includes(eventId)
        ? current.filter((item) => item !== eventId)
        : [...current, eventId]
    );
  };

  const formatDate = (date) => {
    if (!date) return "No date";

    const value = /^\d{4}-\d{2}-\d{2}$/.test(date)
      ? `${date}T00:00:00`
      : date;

    return new Date(value).toLocaleDateString(
      "en-US",
      {
        month: "long",
        day: "numeric",
        year: "numeric",
      }
    );
  };

  if (loading) {
    return (
      <div className="tl-page">
        <Navbar />

        <main className="tl-main">
          <div className="ws-empty">
            <RefreshCw
              size={32}
              className="ws-spinning"
            />
            <h3>Opening your timeline...</h3>
          </div>
        </main>
      </div>
    );
  }

  if (!caseData) {
    return (
      <div className="tl-page">
        <Navbar />

        <main className="tl-main">
          <div className="ws-empty">
            <AlertCircle size={32} />

            <h3>Unable to load this timeline.</h3>
            <p>{error}</p>

            <button
              type="button"
              className="ws-button ws-dark"
              onClick={loadTimeline}
            >
              Try again
            </button>

            <Link to={`/case/${id}`}>
              Back to case
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="tl-page">
      <Navbar />

      <main className="tl-main">
        <Link to={`/case/${id}`} className="tl-back">
          <ArrowLeft size={17} />
          Back to case
        </Link>

        {/* HEADER */}

        <header className="tl-heading">
          <div>
            <div className="tl-kicker">
              CASE TIMELINE / {String(id).padStart(3, "0")}
            </div>

            <h1>
              Every moment
              <br />
              matters<span>.</span>
            </h1>

            <p>{caseData.title}</p>

            <small>
              Document what happened, when it happened,
              and the evidence behind each event.
            </small>
          </div>

          <button
            type="button"
            className="ws-button ws-dark"
            onClick={openForm}
            disabled={saving}
          >
            <Plus size={20} />
            Add an event
          </button>
        </header>

        {error && (
          <div className="alert alert-danger" role="alert">
            {error}
          </div>
        )}

        {/* COVERAGE OVERVIEW */}

        <section className="tl-overview">
          <div className="tl-coverage">
            <div className="tl-kicker">
              TIMELINE COVERAGE
            </div>

            <div className="tl-coverage-value">
              <strong>{coverage}%</strong>
              <GitBranch size={35} strokeWidth={1.2} />
            </div>

            <div
              className="tl-progress"
              role="progressbar"
              aria-label="Timeline coverage"
              aria-valuenow={coverage}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <motion.div
                initial={{
                  width: reduceMotion
                    ? `${coverage}%`
                    : 0,
                }}
                animate={{ width: `${coverage}%` }}
                transition={{
                  duration: reduceMotion ? 0 : 0.6,
                }}
              />
            </div>

            <small>
              {supportedCount} of {events.length} events supported
            </small>
          </div>

          <button
            type="button"
            className="tl-stat"
            onClick={() => setFilter("all")}
          >
            <Clock3 size={25} />
            <strong>{events.length}</strong>
            <span>Total events</span>
          </button>

          <button
            type="button"
            className="tl-stat supported"
            onClick={() => setFilter("supported")}
          >
            <CheckCircle2 size={25} />
            <strong>{supportedCount}</strong>
            <span>Supported events</span>
          </button>

          <button
            type="button"
            className={`tl-stat ${
              missingCount ? "missing" : ""
            }`}
            onClick={() => setFilter("missing")}
          >
            <AlertCircle size={25} />
            <strong>{missingCount}</strong>
            <span>Need evidence</span>
          </button>
        </section>

        {/* ADD OR EDIT EVENT */}

        <AnimatePresence>
          {showForm && (
            <motion.section
              className="tl-form-card"
              initial={
                reduceMotion
                  ? false
                  : { opacity: 0, y: -10 }
              }
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <div className="tl-form-heading">
                <div>
                  <div className="tl-kicker">
                    {editingEventId !== null
                      ? "UPDATE RECORD"
                      : "A NEW MOMENT"}
                  </div>

                  <h2>
                    {editingEventId !== null
                      ? "Edit your event."
                      : "What happened?"}
                  </h2>
                </div>

                <button
                  type="button"
                  className="tl-icon-button"
                  onClick={resetForm}
                  disabled={saving}
                  aria-label="Close event form"
                >
                  <X size={22} />
                </button>
              </div>

              <form onSubmit={handleSubmit}>
                <fieldset disabled={saving}>
                  <div className="tl-field-row">
                    <div className="tl-field">
                      <label htmlFor="event-title">
                        Event title
                      </label>

                      <input
                        id="event-title"
                        value={title}
                        onChange={(e) =>
                          setTitle(e.target.value)
                        }
                        placeholder="Example: Initial complaint"
                        required
                      />
                    </div>

                    <div className="tl-field">
                      <label htmlFor="event-date">
                        Event date
                      </label>

                      <input
                        id="event-date"
                        type="date"
                        value={eventDate}
                        onChange={(e) =>
                          setEventDate(e.target.value)
                        }
                        required
                      />
                    </div>
                  </div>

                  <div className="tl-field">
                    <label htmlFor="event-description">
                      Description
                    </label>

                    <textarea
                      id="event-description"
                      rows="4"
                      value={description}
                      onChange={(e) =>
                        setDescription(e.target.value)
                      }
                      placeholder="Describe what happened..."
                    />
                  </div>

                  {/* LINK EVIDENCE */}

                  <div className="tl-link-heading">
                    <Link2 size={21} />

                    <div>
                      <h3>Connect supporting evidence.</h3>
                      <p>
                        Select the records that support this event.
                      </p>
                    </div>

                    <span>
                      {selectedEvidence.length} selected
                    </span>
                  </div>

                  {evidenceItems.length === 0 ? (
                    <div className="tl-no-evidence">
                      <FileText size={27} />

                      <div>
                        <strong>No evidence uploaded yet.</strong>

                        <p>
                          Save this event now and link evidence later.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="tl-evidence-options">
                      {evidenceItems.map((item) => {
                        const selected =
                          selectedEvidence.some(
                            (value) =>
                              String(value) === String(item.id)
                          );

                        return (
                          <button
                            type="button"
                            key={item.id}
                            className={`tl-evidence-option ${
                              selected ? "selected" : ""
                            }`}
                            aria-pressed={selected}
                            onClick={() =>
                              handleEvidenceToggle(item.id)
                            }
                          >
                            <FileText size={23} />

                            <div>
                              <strong>
                                {item.title || item.name}
                              </strong>

                              <small>
                                {item.evidence_type ||
                                  item.type ||
                                  "Evidence"}
                              </small>
                            </div>

                            <span className="tl-check">
                              {selected && <Check size={15} />}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div
                    className={`tl-form-feedback ${
                      selectedEvidence.length ? "complete" : ""
                    }`}
                  >
                    {selectedEvidence.length ? (
                      <>
                        <CheckCircle2 size={18} />
                        This event will have supporting evidence.
                      </>
                    ) : (
                      <>
                        <AlertCircle size={18} />
                        This event will be marked as needing evidence.
                      </>
                    )}
                  </div>

                  <div className="tl-form-actions">
                    <button
                      type="button"
                      className="ws-button ws-outline"
                      onClick={resetForm}
                    >
                      Cancel
                    </button>

                    <button
                      type="submit"
                      className="ws-button ws-dark"
                    >
                      {saving
                        ? "Saving..."
                        : editingEventId !== null
                        ? "Save changes"
                        : "Add to timeline"}

                      <ArrowRight size={18} />
                    </button>
                  </div>
                </fieldset>
              </form>
            </motion.section>
          )}
        </AnimatePresence>

        {/* TIMELINE LIBRARY */}

        <section className="tl-library">
          <div className="tl-library-heading">
            <div>
              <div className="tl-kicker">
                THE SEQUENCE OF EVENTS
              </div>

              <h2>Your story, in order.</h2>
            </div>

            <button
              type="button"
              className="ws-button ws-outline"
              onClick={loadTimeline}
              disabled={saving}
            >
              <RefreshCw size={16} />
              Refresh
            </button>
          </div>

          <div className="tl-toolbar">
            <div className="tl-filters">
              {[
                {
                  value: "all",
                  label: "All events",
                  count: events.length,
                },
                {
                  value: "supported",
                  label: "Supported",
                  count: supportedCount,
                },
                {
                  value: "missing",
                  label: "Needs evidence",
                  count: missingCount,
                },
              ].map((item) => (
                <button
                  type="button"
                  key={item.value}
                  className={
                    filter === item.value ? "active" : ""
                  }
                  aria-pressed={filter === item.value}
                  onClick={() => setFilter(item.value)}
                >
                  {item.label}
                  <span>{item.count}</span>
                </button>
              ))}
            </div>

            <select
              aria-label="Timeline sort order"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
            >
              <option value="oldest">
                Oldest first
              </option>

              <option value="newest">
                Newest first
              </option>
            </select>
          </div>

          {visibleEvents.length === 0 ? (
            <div className="ws-empty">
              <GitBranch size={45} strokeWidth={1} />

              <h3>
                {events.length
                  ? "No events match this filter."
                  : "Every story has a beginning."}
              </h3>

              <p>
                {events.length
                  ? "Choose another filter to view your records."
                  : "Add your first event to start building your timeline."}
              </p>

              <button
                type="button"
                className="ws-button ws-dark"
                onClick={() =>
                  events.length
                    ? setFilter("all")
                    : openForm()
                }
              >
                {events.length
                  ? "Show all events"
                  : "Add your first event"}
              </button>
            </div>
          ) : (
            <div className="tl-track">
              {visibleEvents.map((event) => {
                const ids = getEvidenceIds(event);
                const supported = ids.length > 0;

                const expanded =
                  expandedEvents.includes(event.id);

                return (
                  <motion.article
                    key={event.id}
                    layout={!reduceMotion}
                    className={`tl-event ${
                      supported ? "supported" : "missing"
                    }`}
                  >
                    <div className="tl-event-marker">
                      {supported ? (
                        <CheckCircle2 size={24} />
                      ) : (
                        <AlertCircle size={24} />
                      )}
                    </div>

                    <div className="tl-event-date">
                      <CalendarDays size={16} />
                      {formatDate(event.event_date)}
                    </div>

                    <div className="tl-event-card">
                      <button
                        type="button"
                        className="tl-event-toggle"
                        onClick={() =>
                          toggleExpanded(event.id)
                        }
                        aria-expanded={expanded}
                      >
                        <div>
                          <span className="tl-event-status">
                            {supported
                              ? "SUPPORTED EVENT"
                              : "NEEDS EVIDENCE"}
                          </span>

                          <h3>{event.title}</h3>

                          <p>
                            {event.description ||
                              "No description added."}
                          </p>

                          <small>
                            <Link2 size={15} />
                            {ids.length} linked evidence
                            {ids.length === 1 ? " item" : " items"}
                          </small>
                        </div>

                        <ChevronDown
                          size={23}
                          className={
                            expanded ? "rotated" : ""
                          }
                        />
                      </button>

                      <AnimatePresence>
                        {expanded && (
                          <motion.div
                            className="tl-expanded"
                            initial={{ height: 0, opacity: 0 }}
                            animate={{
                              height: "auto",
                              opacity: 1,
                            }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{
                              duration: reduceMotion ? 0 : 0.25,
                            }}
                          >
                            <h4>Supporting records</h4>

                            {ids.length ? (
                              ids.map((evidenceId) => {
                                const record =
                                  evidenceItems.find(
                                    (item) =>
                                      String(item.id) ===
                                      String(evidenceId)
                                  ) ||
                                  (event.evidence || []).find(
                                    (item) =>
                                      String(item.id) ===
                                      String(evidenceId)
                                  );

                                return (
                                  <Link
                                    key={evidenceId}
                                    to={`/case/${id}/evidence/${evidenceId}`}
                                    className="tl-linked-evidence"
                                  >
                                    <FileText size={18} />

                                    {record?.title ||
                                      record?.name ||
                                      `Evidence #${evidenceId}`}

                                    <ArrowUpRight size={16} />
                                  </Link>
                                );
                              })
                            ) : (
                              <p className="tl-missing-message">
                                No supporting evidence has been linked
                                to this event.
                              </p>
                            )}
                          </motion.div>
                        )}
                      </AnimatePresence>

                      <div className="tl-event-actions">
                        <button
                          type="button"
                          className="ws-button ws-outline"
                          onClick={() => handleEdit(event)}
                          disabled={saving}
                        >
                          <Link2 size={16} />
                          {supported
                            ? "Manage evidence"
                            : "Link evidence"}
                        </button>

                        <button
                          type="button"
                          className="tl-icon-button"
                          aria-label={`Edit ${event.title}`}
                          title="Edit event"
                          onClick={() => handleEdit(event)}
                          disabled={saving}
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          type="button"
                          className="tl-icon-button danger"
                          aria-label={`Delete ${event.title}`}
                          title="Delete event"
                          onClick={() =>
                            handleDelete(event.id)
                          }
                          disabled={saving}
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </div>
                  </motion.article>
                );
              })}

              <button
                type="button"
                className="tl-add-bottom"
                onClick={() => {
                  openForm();

                  window.scrollTo({
                    top: 0,
                    behavior: reduceMotion
                      ? "auto"
                      : "smooth",
                  });
                }}
                disabled={saving}
              >
                <Plus size={23} />
                Add another moment
              </button>
            </div>
          )}
        </section>

        <footer className="tl-footer">
          <span>PROOFPOINT / EVERY DETAIL MATTERS</span>

          <Link
            to={`/case/${id}`}
            className="ws-button ws-outline"
          >
            Return to case
            <ArrowRight size={17} />
          </Link>
        </footer>
      </main>
    </div>
  );
}

export default Timeline;