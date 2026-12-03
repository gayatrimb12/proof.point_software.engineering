import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { motion } from "motion/react";

import {
  ArrowLeft,
  ArrowRight,
  UploadCloud,
  Image,
  FileText,
  ScanLine,
  Receipt,
  Video,
  FolderOpen,
  Check,
  X,
  CalendarDays,
  User,
  GitBranch,
  AlertCircle,
  ShieldCheck,
  RefreshCw,
} from "lucide-react";

import Navbar from "../components/Navbar";

import {
  getCaseById,
  getCaseTimeline,
  uploadEvidence,
} from "../utils/api";

import "../UploadEvidence.css";

const evidenceTypes = [
  { name: "Image", icon: Image },
  { name: "Document", icon: FileText },
  { name: "Screenshot", icon: ScanLine },
  { name: "Receipt", icon: Receipt },
  { name: "Video", icon: Video },
  { name: "Other", icon: FolderOpen },
];

function UploadEvidence() {
  const { id } = useParams();
  const navigate = useNavigate();
  const fileInput = useRef(null);

  const [caseData, setCaseData] = useState(null);
  const [timelineEvents, setTimelineEvents] = useState([]);

  const [title, setTitle] = useState("");
  const [evidenceType, setEvidenceType] = useState("Image");
  const [dateAssigned, setDateAssigned] = useState("");
  const [linkedPerson, setLinkedPerson] = useState("");
  const [eventId, setEventId] = useState("");
  const [description, setDescription] = useState("");

  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [dragging, setDragging] = useState(false);

  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [error, setError] = useState("");
  const [duplicateWarning, setDuplicateWarning] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const loadPage = async () => {
      try {
        setPageLoading(true);

        const [caseResponse, timelineResponse] =
          await Promise.all([
            getCaseById(id),
            getCaseTimeline(id),
          ]);

        setCaseData(caseResponse.case || caseResponse);

        setTimelineEvents(
          timelineResponse.timeline_events ||
          timelineResponse.events ||
          (Array.isArray(timelineResponse)
            ? timelineResponse
            : [])
        );
      } catch (err) {
        setError(err.message);
      } finally {
        setPageLoading(false);
      }
    };

    loadPage();
  }, [id]);

  useEffect(() => {
    if (!file || !file.type.startsWith("image/")) {
      setPreview("");
      return;
    }

    const url = URL.createObjectURL(file);
    setPreview(url);

    return () => URL.revokeObjectURL(url);
  }, [file]);

  const chooseFile = (selectedFile) => {
    if (!selectedFile || loading || saved) return;

    setFile(selectedFile);
    setError("");
    setDuplicateWarning("");

    if (!title.trim()) {
      setTitle(
        selectedFile.name.replace(/\.[^/.]+$/, "")
      );
    }

    if (selectedFile.type.startsWith("image/")) {
      setEvidenceType("Image");
    } else if (selectedFile.type.startsWith("video/")) {
      setEvidenceType("Video");
    } else if (
      selectedFile.type === "application/pdf" ||
      selectedFile.type.includes("document") ||
      selectedFile.type.startsWith("text/")
    ) {
      setEvidenceType("Document");
    }
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragging(false);

    chooseFile(event.dataTransfer.files?.[0]);
  };

  const removeFile = () => {
    setFile(null);

    if (fileInput.current) {
      fileInput.current.value = "";
    }
  };

  const formatSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;

    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const selectedEvent = timelineEvents.find(
    (event) => String(event.id) === String(eventId)
  );

  const SelectedIcon =
    evidenceTypes.find(
      (item) => item.name === evidenceType
    )?.icon || FileText;

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (loading || saved) return;

    if (!title.trim()) {
      setError("Please enter an evidence title.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setDuplicateWarning("");

      const formData = new FormData();

      formData.append("title", title.trim());
      formData.append("evidence_type", evidenceType);
      formData.append("description", description.trim());
      formData.append("linked_person", linkedPerson.trim());

      if (dateAssigned) {
        formData.append("date_assigned", dateAssigned);
      }

      if (eventId) {
        formData.append("event_ids", eventId);
      }

      if (file) {
        formData.append("file", file);
      }

      const result = await uploadEvidence(id, formData);

      setSaved(true);

      if (result.duplicate_of?.length > 0) {
        setDuplicateWarning(
          `Matching evidence ID: ${result.duplicate_of.join(", ")}`
        );

        return;
      }

      navigate(`/case/${id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (pageLoading) {
    return (
      <div className="ue-page">
        <Navbar />

        <main className="ue-main">
          <div className="ws-empty">
            <RefreshCw
              size={32}
              className="ws-spinning"
            />

            <h3>Preparing your upload...</h3>
          </div>
        </main>
      </div>
    );
  }

  if (!caseData) {
    return (
      <div className="ue-page">
        <Navbar />

        <main className="ue-main">
          <div className="ws-empty">
            <AlertCircle size={32} />
            <h3>Unable to open this case.</h3>
            <p>{error}</p>

            <Link
              to="/dashboard"
              className="ws-button ws-dark"
            >
              Back to workspace
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="ue-page">
      <Navbar />

      <main className="ue-main">
        <Link
          to={`/case/${id}`}
          className="ue-back"
        >
          <ArrowLeft size={17} />
          Back to case
        </Link>

        <header className="ue-heading">
          <div className="ue-kicker">
            EVIDENCE / NEW RECORD
          </div>

          <h1>
            Keep the proof<span>.</span>
          </h1>

          <p>
            Every record adds another piece to your story.
          </p>

          <div className="ue-case-label">
            <FolderOpen size={17} />
            {caseData.title}
          </div>
        </header>

        {error && (
          <div className="alert alert-danger" role="alert">
            {error}
          </div>
        )}

        {duplicateWarning && (
          <div className="ue-duplicate" role="alert">
            <AlertCircle size={26} />

            <div>
              <h3>Possible duplicate detected</h3>

              <p>
                Your evidence was saved, but another file
                contains the same content.
              </p>

              <p>{duplicateWarning}</p>

              <Link
                to={`/case/${id}`}
                className="ws-button ws-dark"
              >
                Return to case
                <ArrowRight size={17} />
              </Link>
            </div>
          </div>
        )}

        <div className="ue-layout">
          <form onSubmit={handleSubmit}>

            <fieldset disabled={loading || saved}>

              {/* FILE UPLOAD */}

              <section className="ue-section">
                <div className="ue-section-heading">
                  <span>01</span>

                  <div>
                    <h2>Add your file.</h2>

                    <p>
                      Upload a supporting file or create
                      an evidence record without one.
                    </p>
                  </div>
                </div>

                <input
                  ref={fileInput}
                  type="file"
                  hidden
                  onChange={(event) =>
                    chooseFile(event.target.files?.[0])
                  }
                />

                {!file ? (
                  <button
                    type="button"
                    className={`ue-dropzone ${
                      dragging ? "dragging" : ""
                    }`}
                    onClick={() => fileInput.current.click()}
                    onDragOver={(event) => {
                      event.preventDefault();
                      setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={handleDrop}
                  >
                    <motion.div
                      className="ue-upload-icon"
                      whileHover={{ y: -5 }}
                    >
                      <UploadCloud size={34} strokeWidth={1.5} />
                    </motion.div>

                    <h3>Drop your evidence here</h3>

                    <p>or click to browse your files</p>

                    <span>
                      Images, documents, receipts, videos
                    </span>
                  </button>
                ) : (
                  <div className="ue-selected-file">
                    {preview ? (
                      <img
                        src={preview}
                        alt="Selected evidence preview"
                      />
                    ) : (
                      <div className="ue-file-icon">
                        <SelectedIcon size={32} />
                      </div>
                    )}

                    <div className="ue-file-info">
                      <strong>{file.name}</strong>
                      <small>{formatSize(file.size)}</small>

                      <span>
                        <Check size={14} />
                        Ready to upload
                      </span>
                    </div>

                    <button
                      type="button"
                      aria-label="Remove selected file"
                      onClick={removeFile}
                      className="ue-remove"
                    >
                      <X size={21} />
                    </button>
                  </div>
                )}
              </section>

              {/* EVIDENCE TYPE */}

              <section className="ue-section">
                <div className="ue-section-heading">
                  <span>02</span>

                  <div>
                    <h2>What kind of evidence?</h2>
                    <p>Choose the appropriate record type.</p>
                  </div>
                </div>

                <div className="ue-types">
                  {evidenceTypes.map((item) => {
                    const Icon = item.icon;

                    return (
                      <button
                        type="button"
                        key={item.name}
                        className={`ue-type ${
                          evidenceType === item.name
                            ? "selected"
                            : ""
                        }`}
                        onClick={() =>
                          setEvidenceType(item.name)
                        }
                        aria-pressed={
                          evidenceType === item.name
                        }
                      >
                        <Icon size={25} strokeWidth={1.5} />
                        <span>{item.name}</span>

                        {evidenceType === item.name && (
                          <Check size={15} className="ue-type-check" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* RECORD INFORMATION */}

              <section className="ue-section">
                <div className="ue-section-heading">
                  <span>03</span>

                  <div>
                    <h2>Tell us about this record.</h2>
                    <p>Add context so you can find it later.</p>
                  </div>
                </div>

                <div className="ue-field">
                  <label htmlFor="evidence-title">
                    Evidence name
                  </label>

                  <input
                    id="evidence-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Example: Ceiling damage photo"
                    required
                  />
                </div>

                <div className="ue-field-row">
                  <div className="ue-field">
                    <label htmlFor="evidence-date">
                      Date of evidence
                    </label>

                    <input
                      id="evidence-date"
                      type="date"
                      value={dateAssigned}
                      onChange={(e) =>
                        setDateAssigned(e.target.value)
                      }
                    />
                  </div>

                  <div className="ue-field">
                    <label htmlFor="evidence-person">
                      Person involved
                    </label>

                    <input
                      id="evidence-person"
                      value={linkedPerson}
                      onChange={(e) =>
                        setLinkedPerson(e.target.value)
                      }
                      placeholder="Example: Property manager"
                    />
                  </div>
                </div>

                <div className="ue-field">
                  <label htmlFor="evidence-description">
                    Description
                  </label>

                  <textarea
                    id="evidence-description"
                    rows="4"
                    value={description}
                    onChange={(e) =>
                      setDescription(e.target.value)
                    }
                    placeholder="What does this evidence show? Why is it important?"
                  />
                </div>
              </section>

              {/* TIMELINE LINK */}

              <section className="ue-section">
                <div className="ue-section-heading">
                  <span>04</span>

                  <div>
                    <h2>Connect the dots.</h2>

                    <p>
                      Link this record to a timeline event.
                    </p>
                  </div>
                </div>

                {timelineEvents.length ? (
                  <div className="ue-event-options">
                    <button
                      type="button"
                      className={`ue-event-option ${
                        !eventId ? "selected" : ""
                      }`}
                      onClick={() => setEventId("")}
                      aria-pressed={!eventId}
                    >
                      <FolderOpen size={20} />

                      <div>
                        <strong>Link later</strong>
                        <small>Save evidence without an event</small>
                      </div>

                      {!eventId && <Check size={18} />}
                    </button>

                    {timelineEvents.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className={`ue-event-option ${
                          String(item.id) === eventId
                            ? "selected"
                            : ""
                        }`}
                        onClick={() =>
                          setEventId(String(item.id))
                        }
                        aria-pressed={String(item.id) === eventId}
                      >
                        <GitBranch size={20} />

                        <div>
                          <strong>{item.title}</strong>

                          <small>
                            {item.event_date || "No date"}
                          </small>
                        </div>

                        {String(item.id) === eventId && (
                          <Check size={18} />
                        )}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="ue-empty-events">
                    <GitBranch size={27} />

                    <div>
                      <strong>No timeline events yet.</strong>

                      <p>
                        You can save this evidence now
                        and link it to an event later.
                      </p>

                      <Link to={`/case/${id}/timeline`}>
                        Open timeline
                        <ArrowRight size={15} />
                      </Link>
                    </div>
                  </div>
                )}
              </section>

              <div className="ue-actions">
                <Link
                  to={`/case/${id}`}
                  className="ws-button ws-outline"
                >
                  Cancel
                </Link>

                <button
                  type="submit"
                  className="ws-button ws-dark"
                  disabled={loading || saved}
                >
                  {saved
                    ? "Evidence saved"
                    : loading
                    ? "Saving evidence..."
                    : "Save evidence"}

                  {saved
                    ? <Check size={19} />
                    : <ArrowRight size={19} />}
                </button>
              </div>

            </fieldset>
          </form>

          {/* LIVE PREVIEW */}

          <aside className="ue-sidebar">
            <div className="ue-preview-label">
              <span className="ws-dot" />
              LIVE RECORD PREVIEW
            </div>

            <div className="ue-preview">
              <div className="ue-preview-cover">
                {preview ? (
                  <img
                    src={preview}
                    alt="Evidence preview"
                  />
                ) : (
                  <SelectedIcon size={85} strokeWidth={0.8} />
                )}

                <span>{evidenceType}</span>
              </div>

              <div className="ue-preview-content">
                <small>DRAFT EVIDENCE</small>

                <h2>{title || "Your evidence name"}</h2>

                <p>
                  {description ||
                    "Your evidence description will appear here."}
                </p>

                <div className="ue-preview-detail">
                  <CalendarDays size={17} />
                  {dateAssigned || "Date not assigned"}
                </div>

                <div className="ue-preview-detail">
                  <User size={17} />
                  {linkedPerson || "No person specified"}
                </div>

                <div className="ue-preview-detail">
                  <GitBranch size={17} />
                  {selectedEvent?.title || "Not linked to an event"}
                </div>

                <div className="ue-preview-detail">
                  <FileText size={17} />
                  {file ? file.name : "No file attached"}
                </div>
              </div>
            </div>

            <div className="ue-tip">
              <ShieldCheck size={26} />

              <div>
                <strong>Every detail matters.</strong>

                <p>
                  Keep original files whenever possible.
                  ProofPoint checks for matching file content
                  when evidence is uploaded.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}

export default UploadEvidence;