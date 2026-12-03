import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { motion } from "motion/react";

import {
  ArrowLeft,
  ArrowUpRight,
  Download,
  Pencil,
  Trash2,
  FileText,
  CalendarDays,
  User,
  GitBranch,
  FolderOpen,
  AlertCircle,
  RefreshCw,
  Maximize2,
  X,
} from "lucide-react";

import Navbar from "../components/Navbar";

import {
  deleteEvidence,
  getEvidenceById,
  getCaseTimeline,
} from "../utils/api";

import "../Evidence.css";

const API_BASE = (import.meta.env.DEV ? "http://127.0.0.1:5000/api" : "/api");

function EvidenceDetails() {
  const { id, evidenceId } = useParams();
  const navigate = useNavigate();

  const [evidence, setEvidence] = useState(null);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [previewError, setPreviewError] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");
  const [fullscreen, setFullscreen] = useState(false);

  const fileUrl =
    `${API_BASE}/evidence/${evidenceId}/file`;

  useEffect(() => {
    let active = true;

    const loadEvidence = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await getEvidenceById(evidenceId);

        if (!active) return;

        if (String(data.case_id) !== String(id)) {
          throw new Error(
            "This evidence does not belong to this case."
          );
        }

        setEvidence(data);

        try {
          const timeline = await getCaseTimeline(id);

          if (active) {
            setEvents(
              timeline.events ||
              timeline.timeline_events ||
              []
            );
          }
        } catch {
          if (active) setEvents([]);
        }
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

  const mimeType = evidence?.mime_type || "";

  const isImage = [
    "image/png",
    "image/jpeg",
    "image/gif",
    "image/webp",
    "image/bmp",
  ].includes(mimeType);

  const isPDF = mimeType === "application/pdf";
  const isVideo = mimeType.startsWith("video/");

  useEffect(() => {
    if (!evidence?.original_filename || !isImage) {
      setPreviewUrl("");
      return;
    }

    let active = true;
    let objectUrl;

    setPreviewError("");

    fetch(fileUrl, {
      credentials: "include",
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error("Unable to load the file preview.");
        }

        return response.blob();
      })
      .then((blob) => {
        if (!active) return;

        objectUrl = URL.createObjectURL(blob);
        setPreviewUrl(objectUrl);
      })
      .catch((err) => {
        if (active) setPreviewError(err.message);
      });

    return () => {
      active = false;

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [evidence, fileUrl, isImage]);

  useEffect(() => {
    if (!fullscreen) return;

    const handleKey = (event) => {
      if (event.key === "Escape") {
        setFullscreen(false);
      }
    };

    window.addEventListener("keydown", handleKey);

    return () =>
      window.removeEventListener("keydown", handleKey);
  }, [fullscreen]);

  const handleDelete = async () => {
    if (deleting) return;

    if (
      !window.confirm(
        "Delete this evidence and its attached file? This cannot be undone."
      )
    ) return;

    try {
      setDeleting(true);
      setError("");

      await deleteEvidence(evidenceId);
      navigate(`/case/${id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const formatDate = (date) => {
    if (!date) return "Not assigned";

    const value = date.split("T")[0];

    return new Date(
      `${value}T00:00:00`
    ).toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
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
                <h3>Opening evidence...</h3>
              </>
            ) : (
              <>
                <AlertCircle size={32} />
                <h3>Unable to open evidence.</h3>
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

  const hasFile = Boolean(evidence.original_filename);
  const eventIds = evidence.event_ids || [];

  return (
    <div className="ev-page">
      <Navbar />

      <main className="ev-main">
        <Link to={`/case/${id}`} className="ev-back">
          <ArrowLeft size={17} />
          Back to case
        </Link>

        <header className="ev-header">
          <div>
            <div className="ev-kicker">
              EVIDENCE RECORD / {String(evidenceId).padStart(3, "0")}
            </div>

            <span className="ev-type">
              <FileText size={15} />
              {evidence.evidence_type || "Other"}
            </span>

            <h1>{evidence.title}</h1>
          </div>

          <div className="ev-actions">
            <Link
              to={`/case/${id}/evidence/${evidenceId}/edit`}
              className="ws-button ws-outline"
            >
              <Pencil size={17} />
              Edit evidence
            </Link>

            {hasFile && (
              <a
                href={`${fileUrl}?download=1`}
                className="ws-button ws-dark"
              >
                <Download size={17} />
                Download
              </a>
            )}
          </div>
        </header>

        {error && (
          <div className="alert alert-danger" role="alert">
            {error}
          </div>
        )}

        <div className="ev-layout">

          {/* FILE VIEWER */}

          <section className="ev-viewer">
            <div className="ev-panel-heading">
              <div>
                <div className="ev-kicker">
                  ORIGINAL RECORD
                </div>

                <h2>Evidence viewer.</h2>
              </div>

              {isImage && previewUrl && (
                <button
                  type="button"
                  className="ev-icon-button"
                  onClick={() => setFullscreen(true)}
                  aria-label="Expand image preview"
                >
                  <Maximize2 size={20} />
                </button>
              )}
            </div>

            <div className="ev-file-preview">
              {!hasFile ? (
                <div className="ev-placeholder">
                  <FolderOpen size={65} strokeWidth={1} />
                  <h3>No file attached</h3>
                  <p>This is a metadata-only record.</p>
                </div>
              ) : previewError ? (
                <div className="ev-placeholder">
                  <AlertCircle size={40} />
                  <p>{previewError}</p>
                </div>
              ) : isImage ? (
                previewUrl ? (
                  <img
                    src={previewUrl}
                    alt={evidence.title}
                    onError={() =>
                      setPreviewError("Image preview unavailable.")
                    }
                  />
                ) : (
                  <RefreshCw
                    size={30}
                    className="ws-spinning"
                  />
                )
              ) : isVideo ? (
                <video src={fileUrl} controls preload="metadata" />
              ) : (
                <div className="ev-placeholder">
                  <FileText size={70} strokeWidth={1} />

                  <h3>
                    {isPDF
                      ? "PDF document"
                      : "Supporting document"}
                  </h3>

                  <p>{evidence.original_filename}</p>

                  {isPDF && (
                    <a
                      href={fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ws-button ws-lime"
                    >
                      Open PDF preview
                      <ArrowUpRight size={17} />
                    </a>
                  )}
                </div>
              )}
            </div>

            <div className="ev-file-footer">
              <FileText size={19} />

              <span>
                {evidence.original_filename ||
                  "No attached file"}
              </span>

              {hasFile && (
                <a
                  href={`${fileUrl}?download=1`}
                  aria-label="Download original file"
                >
                  <Download size={20} />
                </a>
              )}
            </div>

            <div className="ev-description">
              <div className="ev-kicker">
                RECORD DESCRIPTION
              </div>

              <p>
                {evidence.description ||
                  "No description added."}
              </p>
            </div>
          </section>

          {/* METADATA */}

          <aside className="ev-sidebar">
            <section className="ev-panel">
              <div className="ev-kicker">
                THE DETAILS
              </div>

              <h2>About this record.</h2>

              {[
                {
                  icon: FileText,
                  label: "Evidence type",
                  value: evidence.evidence_type || "Other",
                },
                {
                  icon: CalendarDays,
                  label: "Date of evidence",
                  value: formatDate(evidence.date_assigned),
                },
                {
                  icon: User,
                  label: "Person involved",
                  value: evidence.linked_person || "Not specified",
                },
                {
                  icon: GitBranch,
                  label: "Timeline connections",
                  value: `${eventIds.length} linked event(s)`,
                },
              ].map((item) => {
                const Icon = item.icon;

                return (
                  <div className="ev-meta-row" key={item.label}>
                    <div className="ev-meta-icon">
                      <Icon size={20} />
                    </div>

                    <div>
                      <small>{item.label}</small>
                      <strong>{item.value}</strong>
                    </div>
                  </div>
                );
              })}
            </section>

            <section className="ev-panel">
              <div className="ev-kicker">
                CONNECTED RECORDS
              </div>

              <h2>Part of the story.</h2>

              {eventIds.length ? (
                eventIds.map((eventId) => {
                  const event = events.find(
                    (item) =>
                      String(item.id) === String(eventId)
                  );

                  return (
                    <Link
                      key={eventId}
                      to={`/case/${id}/timeline`}
                      className="ev-linked-event"
                    >
                      <GitBranch size={18} />

                      <span>
                        {event?.title || `Event #${eventId}`}
                      </span>

                      <ArrowUpRight size={16} />
                    </Link>
                  );
                })
              ) : (
                <p className="ev-muted">
                  This evidence has not been linked to
                  a timeline event yet.
                </p>
              )}

              <Link
                to={`/case/${id}/evidence/${evidenceId}/edit`}
                className="ws-button ws-outline"
              >
                Manage connections
                <ArrowUpRight size={15} />
              </Link>
            </section>

            <button
              type="button"
              className="ev-delete"
              onClick={handleDelete}
              disabled={deleting}
            >
              <Trash2 size={17} />

              {deleting
                ? "Deleting..."
                : "Delete evidence"}
            </button>
          </aside>
        </div>
      </main>

      {fullscreen && previewUrl && (
        <motion.div
          className="ev-fullscreen"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          onClick={() => setFullscreen(false)}
        >
          <button
            type="button"
            aria-label="Close fullscreen preview"
            autoFocus
            onClick={() => setFullscreen(false)}
          >
            <X size={28} />
          </button>

          <img
            src={previewUrl}
            alt={evidence.title}
            onClick={(event) => event.stopPropagation()}
          />
        </motion.div>
      )}
    </div>
  );
}

export default EvidenceDetails;