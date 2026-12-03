import { useState, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { motion } from "motion/react";

import {
  ArrowLeft,
  ArrowRight,
  Users,
  UserPlus,
  Mail,
  Eye,
  Pencil,
  ShieldCheck,
  Lock,
  Link2,
  Copy,
  Check,
  Trash2,
  RefreshCw,
  AlertCircle,
  Crown,
  FileText,
} from "lucide-react";

import Navbar from "../components/Navbar";

import {
  getCaseById,
  getCaseMembers,
  addCaseMember,
  updateCaseMember,
  removeCaseMember,
} from "../utils/api";

import "../ShareCase.css";

const roles = [
  {
    value: "viewer",
    name: "Viewer",
    icon: Eye,
    description: "View case records, evidence and timeline events.",
  },
  {
    value: "editor",
    name: "Editor",
    icon: Pencil,
    description: "Contribute and manage evidence and timeline records.",
  },
];

const memberEmail = (member) =>
  member.email ||
  member.user?.email ||
  member.user_email ||
  "";

const memberName = (member) =>
  member.full_name ||
  member.user?.full_name ||
  member.username ||
  member.user?.username ||
  memberEmail(member) ||
  `Member #${member.user_id || member.id}`;

function ShareCase() {
  const { id } = useParams();

  const [caseData, setCaseData] = useState(null);
  const [members, setMembers] = useState([]);

  const [email, setEmail] = useState("");
  const [role, setRole] = useState("viewer");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [copied, setCopied] = useState(false);

  const loadPage = async () => {
    try {
      setLoading(true);

      const [caseResponse, memberResponse] =
        await Promise.all([
          getCaseById(id),
          getCaseMembers(id),
        ]);

      setCaseData(caseResponse.case || caseResponse);

      setMembers(
        memberResponse.members ||
        (Array.isArray(memberResponse)
          ? memberResponse
          : [])
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setCaseData(null);
    setMembers([]);
    setError("");
    setSuccess("");
    setCopied(false);

    loadPage();
  }, [id]);

  const canManage =
    caseData?.my_role?.toLowerCase() === "owner";

  const caseLink =
    `${window.location.origin}/case/${id}`;

  const editorCount = members.filter(
    (member) => member.role === "editor"
  ).length;

  const viewerCount = members.filter(
    (member) => member.role === "viewer"
  ).length;

  const refreshMembers = async () => {
    const data = await getCaseMembers(id);

    setMembers(
      data.members ||
      (Array.isArray(data) ? data : [])
    );
  };

  const handleAdd = async (event) => {
    event.preventDefault();

    if (!canManage || saving) return;

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      setError("Please enter an email address.");
      setSuccess("");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await addCaseMember(id, {
        email: cleanEmail,
        role,
      });

      setEmail("");
      setRole("viewer");
      setSuccess("Collaborator added successfully.");

      await refreshMembers();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleRoleChange = async (
    memberId,
    newRole
  ) => {
    if (!canManage || saving) return;

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await updateCaseMember(
        id,
        memberId,
        newRole
      );

      setSuccess("Collaborator permissions updated.");

      await refreshMembers();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (member) => {
    if (
      !canManage ||
      saving ||
      member.role === "owner"
    ) return;

    const confirmed = window.confirm(
      `Revoke access for ${memberName(member)}?`
    );

    if (!confirmed) return;

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await removeCaseMember(id, member.id);

      setSuccess("Collaborator access revoked.");

      await refreshMembers();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(caseLink);
      setCopied(true);
    } catch {
      setError(
        "Unable to copy automatically. Select and copy the link manually."
      );
    }
  };

  if (loading || !caseData) {
    return (
      <div className="sc-page">
        <Navbar />

        <main className="sc-main">
          <div className="ws-empty">
            {loading ? (
              <>
                <RefreshCw
                  size={32}
                  className="ws-spinning"
                />

                <h3>Loading case access...</h3>
              </>
            ) : (
              <>
                <AlertCircle size={32} />

                <h3>Unable to open case sharing.</h3>

                <p>{error}</p>

                <Link
                  to="/dashboard"
                  className="ws-button ws-dark"
                >
                  Return to workspace
                </Link>
              </>
            )}
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="sc-page">
      <Navbar />

      <main className="sc-main">
        <Link
          to={`/case/${id}`}
          className="sc-back"
        >
          <ArrowLeft size={17} />
          Back to case
        </Link>

        <header className="sc-heading">
          <div>
            <div className="sc-kicker">
              CASE SHARING / ACCESS CONTROL
            </div>

            <h1>
              Better together<span>.</span>
            </h1>

            <p>
              Share your case while staying in control.
            </p>

            <div className="sc-case-label">
              <FileText size={17} />
              {caseData.title}
            </div>
          </div>

          <div className="sc-private">
            <Lock size={20} />

            <div>
              <strong>Restricted access</strong>
              <small>
                Authorized users only
              </small>
            </div>
          </div>
        </header>

        {error && (
          <div
            className="alert alert-danger"
            role="alert"
          >
            {error}
          </div>
        )}

        {success && (
          <div
            className="sc-success"
            role="status"
          >
            <Check size={19} />
            {success}
          </div>
        )}

        {/* ACCESS OVERVIEW */}

        <section className="sc-stats">
          <div className="sc-stat dark">
            <Users size={27} />

            <strong>{members.length}</strong>

            <span>People with access</span>
          </div>

          <div className="sc-stat">
            <Pencil size={25} />

            <strong>{editorCount}</strong>

            <span>Editors</span>
          </div>

          <div className="sc-stat">
            <Eye size={25} />

            <strong>{viewerCount}</strong>

            <span>Viewers</span>
          </div>
        </section>

        <div className="sc-layout">
          <div>

            {/* ADD COLLABORATOR */}

            {canManage ? (
              <section className="sc-panel">
                <div className="sc-panel-heading">
                  <div className="sc-panel-icon">
                    <UserPlus size={24} />
                  </div>

                  <div>
                    <div className="sc-kicker">
                      INVITE A COLLABORATOR
                    </div>

                    <h2>Share your story.</h2>
                  </div>
                </div>

                <p className="sc-muted">
                  Enter the email address associated
                  with their ProofPoint account.
                </p>

                <form onSubmit={handleAdd}>
                  <fieldset disabled={saving}>
                    <label
                      className="sc-label"
                      htmlFor="share-email"
                    >
                      Email address
                    </label>

                    <div className="sc-email-input">
                      <Mail size={19} />

                      <input
                        id="share-email"
                        type="email"
                        value={email}
                        placeholder="name@example.com"
                        onChange={(e) =>
                          setEmail(e.target.value)
                        }
                        required
                      />
                    </div>

                    <label className="sc-label">
                      Choose their access level
                    </label>

                    <div className="sc-roles">
                      {roles.map((item) => {
                        const Icon = item.icon;

                        return (
                          <button
                            key={item.value}
                            type="button"
                            className={`sc-role ${
                              role === item.value
                                ? "selected"
                                : ""
                            }`}
                            aria-pressed={
                              role === item.value
                            }
                            onClick={() =>
                              setRole(item.value)
                            }
                          >
                            <Icon
                              size={29}
                              strokeWidth={1.5}
                            />

                            <h3>{item.name}</h3>

                            <p>{item.description}</p>

                            {role === item.value && (
                              <span className="sc-role-check">
                                <Check size={15} />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="submit"
                      className="ws-button ws-dark sc-add"
                      disabled={saving}
                    >
                      <UserPlus size={18} />

                      {saving
                        ? "Processing..."
                        : "Grant access"}

                      <ArrowRight size={18} />
                    </button>
                  </fieldset>
                </form>
              </section>
            ) : (
              <section className="sc-panel">
                <div className="sc-panel-heading">
                  <Lock size={27} />

                  <div>
                    <h2>Access permissions</h2>

                    <p className="sc-muted">
                      Only the case owner can manage
                      collaborators.
                    </p>
                  </div>
                </div>

                <p>
                  Your current role:{" "}
                  <strong className="sc-capitalize">
                    {caseData.my_role || "Member"}
                  </strong>
                </p>
              </section>
            )}

            {/* MEMBER LIST */}

            <section className="sc-panel">
              <div className="sc-members-heading">
                <div>
                  <div className="sc-kicker">
                    CASE MEMBERS
                  </div>

                  <h2>People with access.</h2>
                </div>

                <button
                  type="button"
                  className="sc-icon-button"
                  onClick={loadPage}
                  disabled={saving}
                  aria-label="Refresh collaborators"
                >
                  <RefreshCw size={18} />
                </button>
              </div>

              {members.length === 0 && (
                <p className="sc-muted">
                  No members returned.
                </p>
              )}

              {members.map((member) => {
                const isOwner =
                  member.role === "owner";

                return (
                  <motion.div
                    key={member.id}
                    className="sc-member"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                  >
                    <div
                      className={`sc-avatar ${
                        isOwner ? "owner" : ""
                      }`}
                    >
                      {isOwner ? (
                        <Crown size={21} />
                      ) : (
                        memberName(member)
                          .slice(0, 2)
                          .toUpperCase()
                      )}
                    </div>

                    <div className="sc-member-info">
                      <strong>
                        {memberName(member)}
                      </strong>

                      {memberEmail(member) && (
                        <small>
                          {memberEmail(member)}
                        </small>
                      )}

                      <span>
                        {isOwner
                          ? "Case owner"
                          : "Case collaborator"}
                      </span>
                    </div>

                    <div className="sc-member-actions">
                      {isOwner || !canManage ? (
                        <span className="sc-role-badge">
                          {member.role}
                        </span>
                      ) : (
                        <>
                          <select
                            value={member.role}
                            disabled={saving}
                            aria-label={`Role for ${memberName(member)}`}
                            onChange={(e) =>
                              handleRoleChange(
                                member.id,
                                e.target.value
                              )
                            }
                          >
                            <option value="viewer">
                              Viewer
                            </option>

                            <option value="editor">
                              Editor
                            </option>
                          </select>

                          <button
                            type="button"
                            className="sc-icon-button danger"
                            aria-label={`Remove ${memberName(member)}`}
                            title="Revoke access"
                            onClick={() =>
                              handleRemove(member)
                            }
                            disabled={saving}
                          >
                            <Trash2 size={17} />
                          </button>
                        </>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </section>
          </div>

          {/* SIDEBAR */}

          <aside className="sc-sidebar">
            <section className="sc-link-card">
              <Link2 size={35} strokeWidth={1.5} />

              <div className="sc-kicker">
                DIRECT CASE LINK
              </div>

              <h2>One link. Controlled access.</h2>

              <p>
                Send this link to an authorized
                collaborator. They must sign in
                to access the case.
              </p>

              <div className="sc-link-input">
                <input
                  value={caseLink}
                  readOnly
                  aria-label="Direct case link"
                  onFocus={(e) => e.target.select()}
                />

                <button
                  type="button"
                  onClick={handleCopy}
                  aria-label="Copy case link"
                >
                  {copied
                    ? <Check size={19} />
                    : <Copy size={19} />}
                </button>
              </div>

              <button
                type="button"
                className="sc-copy-button"
                onClick={handleCopy}
              >
                {copied
                  ? "Link copied"
                  : "Copy case link"}

                {copied
                  ? <Check size={18} />
                  : <ArrowRight size={18} />}
              </button>

              <small>
                <Lock size={14} />
                Copying a link does not grant access.
              </small>
            </section>

            <section className="sc-panel">
              <div className="sc-kicker">
                PERMISSION GUIDE
              </div>

              <h2>Who's in control?</h2>

              <div className="sc-guide">
                <Crown size={22} />

                <div>
                  <strong>Owner</strong>

                  <p>
                    Full case control, including
                    sharing and deletion.
                  </p>
                </div>
              </div>

              <div className="sc-guide">
                <Pencil size={22} />

                <div>
                  <strong>Editor</strong>

                  <p>
                    Can manage evidence and
                    timeline records.
                  </p>
                </div>
              </div>

              <div className="sc-guide">
                <Eye size={22} />

                <div>
                  <strong>Viewer</strong>

                  <p>
                    Can view records but cannot
                    modify them.
                  </p>
                </div>
              </div>
            </section>

            <div className="sc-security-note">
              <ShieldCheck size={27} />

              <div>
                <strong>Your case, your control.</strong>

                <p>
                  Access permissions are enforced
                  by the server, not just this page.
                </p>
              </div>
            </div>
          </aside>
        </div>

        <footer className="sc-footer">
          <span>PROOFPOINT / CONTROLLED COLLABORATION</span>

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

export default ShareCase;