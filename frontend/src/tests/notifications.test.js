import { expect, test } from "vitest";

import {
  countUnread,
  formatRelativeTime,
} from "../utils/notifications";

test("counts only unread notifications", () => {
  const notifications = [
    { id: 1, is_read: false },
    { id: 2, is_read: true },
    { id: 3, is_read: false },
  ];

  expect(countUnread(notifications)).toBe(2);
  expect(countUnread([])).toBe(0);
});

test("formats recent notification times", () => {
  const now = new Date("2026-12-11T12:00:00Z");

  expect(formatRelativeTime("2026-12-11T11:59:30Z", now)).toBe("just now");
  expect(formatRelativeTime("2026-12-11T11:45:00Z", now)).toBe("15m ago");
  expect(formatRelativeTime("2026-12-11T09:00:00Z", now)).toBe("3h ago");
  expect(formatRelativeTime("2026-12-09T12:00:00Z", now)).toBe("2d ago");
});

test("falls back to a date for older notifications", () => {
  const now = new Date("2026-12-11T12:00:00Z");

  expect(formatRelativeTime("2026-11-01T12:00:00Z", now)).toContain("Nov");
  expect(formatRelativeTime("not-a-date", now)).toBe("");
});
