import { expect, test } from "vitest";

import {
  buildTransactionFilterParams,
  formatCents,
  hasActiveTransactionFilters,
  parseDollarsToCents,
} from "../utils/wallet";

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


test("builds transaction filter params, dropping empty values", () => {
  expect(buildTransactionFilterParams()).toEqual({});
  expect(
    buildTransactionFilterParams({
      type: "",
      search: "  ",
      dateFrom: "",
      dateTo: "",
    })
  ).toEqual({});
  expect(
    buildTransactionFilterParams({
      type: "debit",
      search: " case export ",
      dateFrom: "2026-12-01",
      dateTo: "2026-12-31",
    })
  ).toEqual({
    type: "debit",
    search: "case export",
    date_from: "2026-12-01",
    date_to: "2026-12-31",
  });
});

test("detects active transaction filters", () => {
  expect(hasActiveTransactionFilters({})).toBe(false);
  expect(hasActiveTransactionFilters({ search: " " })).toBe(false);
  expect(hasActiveTransactionFilters({ type: "credit" })).toBe(true);
  expect(hasActiveTransactionFilters({ dateTo: "2026-12-31" })).toBe(true);
});
