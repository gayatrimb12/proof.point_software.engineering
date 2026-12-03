import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import {
  ArrowLeft,
  ArrowRight,
  FileText,
  GitBranch,
  Check,
  Save,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

import Navbar from "../components/Navbar";

import {
  getEvidenceById,
  getCaseTimeline,
  updateEvidence,
} from "../utils/api";

import "../Evidence.css";

const evidenceTypes = [
  "Image",
  "Document",
  "Screenshot",
  "Receipt",
  "Video",
  "Email",
  "Other",
];

function EditEvidence() {
  const { id, evidenceId } = useParams();
  const navigate = useNavigate();

  const [evidence, setEvidence] = useState(null);
  const [events, setEvents] = useState([]);

  const [title, setTitle] = useState("");
  const [evidenceType, setEvidenceType] = useState("Image");
  const [dateAssigned, setDateAssigned] = useState("");
  const [linkedPerson, setLinkedPerson] = useState("");
  const [description, setDescription] = useState("");
  const [selectedEvents, setSelectedEvents] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const detailsPath =
    `/case/${id}/evidence/${evidenceId}`;

  useEffect(() => {
    let active = true;

    const loadEvidence = async () => {
      try {
        setLoading(true);
        setError("");

        const [data, timeline] = await Promise.all([
          getEvidenceById(evidenceId),
          getCaseTimeline(id),
        ]);

        if (!active) return;

        if (String(data.case_id) !== String(id)) {
          throw new Error(
            "This evidence does not belong to this case."
          );
        }

        setEvidence(data);
        setTitle(data.title || "");
        setEvidenceType(data.evidence_type || "Image");

        setDateAssigned(
          data.date_assigned
            ? data.date_assigned.split("T")[0]
            : ""
        );

        setLinkedPerson(data.linked_person || "");
        setDescription(data.description || "");
        setSelectedEvents(data.event_ids || []);

        setEvents(
          timeline.events ||
          timeline.timeline_events ||
          []
        );
      } catch (err) {
        if (active) {
          setEvidence(null);
          setError(err.message);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadEvidence();

    return () => {
      active = false;
    };
  }, [id, evidenceId]);

  const toggleEvent = (eventId) => {
    setSelectedEvents((previous) =>
      previous.some(
        (item) => String(item) === String(eventId)
      )
        ? previous.filter(
            (item) => String(item) !== String(eventId)
          )
        : [...previous, eventId]
    );
  };

  const hasChanges = evidence && (
    title !== (evidence.title || "") ||
    evidenceType !== (evidence.evidence_type || "Image") ||
    dateAssigned !== (evidence.date_assigned || "").split("T")[0] ||
    linkedPerson !== (evidence.linked_person || "") ||
    description !== (evidence.description || "") ||
    JSON.stringify(selectedEvents.map(String).sort()) !==
      JSON.stringify((evidence.event_ids || []).map(String).sort())
  );

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (saving) return;

    if (!title.trim()) {
      setError("Please enter an evidence title.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      await updateEvidence(evidenceId, {
        title: title.trim(),
        evidence_type: evidenceType,
        date_assigned: dateAssigned || null,
        linked_person: linkedPerson.trim(),
        description: description.trim(),
        event_ids: selectedEvents.map(Number),
      });

      navigate(detailsPath);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading || !evidence) {
    return (
      <div className="ev-page">
        <Navbar />

        <main className="ev-main">
          <div className="ws-empty">
            {loading ? (
              <>
                <RefreshCw
                  size={30}
                  className="ws-spinning"
                />
                <h3>Loading evidence...</h3>
              </>
            ) : (
              <>
                <AlertCircle size={32} />
                <h3>Unable to edit evidence.</h3>
                <p>{error}</p>

                <Link
                  to={`/case/${id}`}
                  className="ws-button ws-dark"
                >
                  Back to case
                </Link>
              </>
            )}
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="ev-page">
      <Navbar />

      <main className="ev-main">
        <Link to={detailsPath} className="ev-back">
          <ArrowLeft size={17} />
          Back to evidence
        </Link>

        <header className="ev-header">
          <div>
            <div className="ev-kicker">
              EVIDENCE / UPDATE RECORD
            </div>

            <h1>Refine the details.</h1>

            <p className="ev-muted">
              Update your record and its timeline connections.
            </p>
          </div>
        </header>

        {error && (
          <div className="alert alert-danger" role="alert">
            {error}
          </div>
        )}

        <div className="ev-layout">
          <form onSubmit={handleSubmit}>
            <fieldset disabled={saving}>
              <section className="ev-panel">
                <div className="ev-section-title">
                  <span>01</span>
                  <h2>Record information.</h2>
                </div>

                <div className="ev-field">
                  <label htmlFor="edit-evidence-title">
                    Evidence name
                  </label>

                  <input
                    id="edit-evidence-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    maxLength={150}
                    required
                  />
                </div>

                <div className="ev-field-row">
                  <div className="ev-field">
                    <label htmlFor="edit-evidence-type">
                      Evidence type
                    </label>

                    <select
                      id="edit-evidence-type"
                      value={evidenceType}
                      onChange={(e) =>
                        setEvidenceType(e.target.value)
                      }
                    >
                      {[...new Set([
                        ...evidenceTypes,
                        evidenceType,
                      ])].map((type) => (
                        <option key={type}>{type}</option>
                      ))}
                    </select>
                  </div>

                  <div className="ev-field">
                    <label htmlFor="edit-evidence-date">
                      Date of evidence
                    </label>

                    <input
                      id="edit-evidence-date"
                      type="date"
                      value={dateAssigned}
                      onChange={(e) =>
                        setDateAssigned(e.target.value)
                      }
                    />
                  </div>
                </div>

                <div className="ev-field">
                  <label htmlFor="edit-evidence-person">
                    Person involved
                  </label>

                  <input
                    id="edit-evidence-person"
                    value={linkedPerson}
                    onChange={(e) =>
                      setLinkedPerson(e.target.value)
                    }
                    maxLength={120}
                  />
                </div>

                <div className="ev-field">
                  <label htmlFor="edit-evidence-description">
                    Description
                  </label>

                  <textarea
                    id="edit-evidence-description"
                    rows="5"
                    value={description}
                    onChange={(e) =>
                      setDescription(e.target.value)
                    }
                  />
                </div>
              </section>

              <section className="ev-panel">
                <div className="ev-section-title">
                  <span>02</span>
                  <h2>Connect the timeline.</h2>
                </div>

                <p className="ev-muted">
                  Select the events supported by this record.
                  You can select more than one.
                </p>

                {events.length === 0 ? (
                  <p className="ev-empty-note">
                    No timeline events are available yet.
                  </p>
                ) : (
                  <div className="ev-event-options">
                    {events.map((event) => {
                      const selected =
                        selectedEvents.some(
                          (item) =>
                            String(item) === String(event.id)
                        );

                      return (
                        <button
                          type="button"
                          key={event.id}
                          className={`ev-event-option ${
                            selected ? "selected" : ""
                          }`}
                          aria-pressed={selected}
                          onClick={() => toggleEvent(event.id)}
                        >
                          <GitBranch size={22} />

                          <div>
                            <strong>{event.title}</strong>

                            <small>
                              {(event.event_date || "").split("T")[0]}
                            </small>
                          </div>

                          <span className="ev-check">
                            {selected && <Check size={15} />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="ev-connection-count">
                  <GitBranch size={17} />
                  {selectedEvents.length} event(s) selected
                </div>
              </section>

              <div className="ev-form-actions">
                <Link
                  to={detailsPath}
                  className="ws-button ws-outline"
                >
                  Cancel
                </Link>

                <button
                  type="submit"
                  className="ws-button ws-dark"
                  disabled={saving || !hasChanges}
                >
                  <Save size={17} />

                  {saving
                    ? "Saving..."
                    : "Save changes"}

                  <ArrowRight size={17} />
                </button>
              </div>
            </fieldset>
          </form>

          {/* LIVE PREVIEW */}

          <aside className="ev-sidebar">
            <div className="ev-kicker ev-preview-label">
              LIVE RECORD PREVIEW
            </div>

            <section className="ev-panel ev-draft">
              <div className="ev-draft-cover">
                <FileText size={75} strokeWidth={1} />
              </div>

              <div className="ev-draft-content">
                <span className="ev-type">
                  {evidenceType}
                </span>

                <h2>{title || "Evidence name"}</h2>

                <p className="ev-muted">
                  {description || "No description"}
                </p>

                <div className="ev-draft-line">
                  Date: {dateAssigned || "Not assigned"}
                </div>

                <div className="ev-draft-line">
                  Person: {linkedPerson || "Not specified"}
                </div>

                <div className="ev-draft-line">
                  {selectedEvents.length} timeline connection(s)
                </div>
              </div>
            </section>

            <section className="ev-panel">
              <div className="ev-kicker">CHANGE STATUS</div>

              <h2>
                {hasChanges
                  ? "Unsaved changes."
                  : "You're up to date."}
              </h2>

              <p className="ev-muted">
                {hasChanges
                  ? "Save your changes to update the evidence record."
                  : "Your record matches the saved information."}
              </p>

              <div className="ev-empty-note">
                Your original uploaded file will remain unchanged.
              </div>
            </section>
          </aside>
        </div>
      </main>
    </div>
  );
}

export default EditEvidence;