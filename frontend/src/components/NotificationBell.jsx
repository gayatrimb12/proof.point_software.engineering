import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, CheckCheck } from "lucide-react";

import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../utils/api";
import { countUnread, formatRelativeTime } from "../utils/notifications";
import "./NotificationBell.css";

const POLL_INTERVAL_MS = 30000;

function NotificationBell() {
  const navigate = useNavigate();
  const containerRef = useRef(null);

  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const data = await getNotifications();
      setNotifications(data.notifications);
      setUnreadCount(data.unread_count);
      setError("");
    } catch {
      // Keep the last known list; the bell simply stays quiet offline.
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [load]);

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const toggleOpen = async () => {
    const nextOpen = !open;
    setOpen(nextOpen);
    if (nextOpen) {
      setLoading(true);
      await load();
      setLoading(false);
    }
  };

  const handleSelect = async (notification) => {
    if (!notification.is_read) {
      setNotifications((current) =>
        current.map((item) =>
          item.id === notification.id ? { ...item, is_read: true } : item
        )
      );
      setUnreadCount((count) => Math.max(0, count - 1));
      try {
        await markNotificationRead(notification.id);
      } catch {
        load();
      }
    }

    if (notification.case_id) {
      setOpen(false);
      navigate(`/case/${notification.case_id}`);
    }
  };

  const handleMarkAllRead = async () => {
    setNotifications((current) =>
      current.map((item) => ({ ...item, is_read: true }))
    );
    setUnreadCount(0);
    try {
      await markAllNotificationsRead();
    } catch {
      setError("Unable to mark notifications as read.");
      load();
    }
  };

  const visibleUnread = Math.max(unreadCount, countUnread(notifications));

  return (
    <div className="notification-bell" ref={containerRef}>
      <button
        type="button"
        className="notification-bell-button"
        onClick={toggleOpen}
        aria-label={
          visibleUnread > 0
            ? `Notifications, ${visibleUnread} unread`
            : "Notifications"
        }
        aria-expanded={open}
      >
        <Bell size={19} />
        {visibleUnread > 0 && (
          <span className="notification-badge">
            {visibleUnread > 99 ? "99+" : visibleUnread}
          </span>
        )}
      </button>

      {open && (
        <div className="notification-dropdown" role="menu">
          <div className="notification-dropdown-header">
            <strong>Notifications</strong>
            {visibleUnread > 0 && (
              <button
                type="button"
                className="notification-mark-all"
                onClick={handleMarkAllRead}
              >
                <CheckCheck size={15} />
                Mark all read
              </button>
            )}
          </div>

          {error && (
            <p className="notification-error" role="alert">
              {error}
            </p>
          )}

          {loading && notifications.length === 0 ? (
            <p className="notification-empty">Loading notifications...</p>
          ) : notifications.length === 0 ? (
            <p className="notification-empty">
              You're all caught up. Activity in your shared cases will show
              up here.
            </p>
          ) : (
            <ul className="notification-list">
              {notifications.map((notification) => (
                <li key={notification.id}>
                  <button
                    type="button"
                    className={`notification-item${
                      notification.is_read ? "" : " unread"
                    }`}
                    onClick={() => handleSelect(notification)}
                  >
                    <span className="notification-message">
                      {notification.message}
                    </span>
                    <span className="notification-time">
                      {formatRelativeTime(notification.created_at)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

export default NotificationBell;
