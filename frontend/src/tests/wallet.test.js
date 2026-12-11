import { expect, test } from "vitest";

import { formatCents, parseDollarsToCents } from "../utils/wallet";

test("formats cents as dollars", () => {
  expect(formatCents(0)).toBe("$0.00");
  expect(formatCents(5)).toBe("$0.05");
  expect(formatCents(1234)).toBe("$12.34");
  expect(formatCents(100000)).toBe("$1,000.00");
  expect(formatCents(-250)).toBe("-$2.50");
});

test("parses dollar amounts into integer cents", () => {
  expect(parseDollarsToCents("12")).toBe(1200);
  expect(parseDollarsToCents("12.3")).toBe(1230);
  expect(parseDollarsToCents("12.34")).toBe(1234);
  expect(parseDollarsToCents("$12.34")).toBe(1234);
  expect(parseDollarsToCents(" 0.05 ")).toBe(5);
  expect(parseDollarsToCents("0")).toBe(0);
});

test("rejects invalid dollar amounts", () => {
  expect(parseDollarsToCents("")).toBeNull();
  expect(parseDollarsToCents("abc")).toBeNull();
  expect(parseDollarsToCents("-5")).toBeNull();
  expect(parseDollarsToCents("12.345")).toBeNull();
  expect(parseDollarsToCents("1,000")).toBeNull();
  expect(parseDollarsToCents("12.")).toBeNull();
  expect(parseDollarsToCents(12.34)).toBeNull();
  expect(parseDollarsToCents(null)).toBeNull();
});
