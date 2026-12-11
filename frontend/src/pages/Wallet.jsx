import { useCallback, useEffect, useState } from "react";
import { ArrowDownCircle, ArrowUpCircle, Wallet as WalletIcon } from "lucide-react";

import Navbar from "../components/Navbar";
import {
  exportWalletTransactionsCsv,
  getWallet,
  getWalletTransactions,
  spendFromWallet,
  topUpWallet,
} from "../utils/api";
import {
  buildTransactionFilterParams,
  formatCents,
  hasActiveTransactionFilters,
  parseDollarsToCents,
} from "../utils/wallet";
import "../Workspace.css";
import "./Wallet.css";

const PRESET_TOP_UPS_CENTS = [500, 1000, 2500, 5000];
const HISTORY_PAGE_SIZE = 20;
const EMPTY_FILTERS = { type: "", search: "", dateFrom: "", dateTo: "" };

function Wallet() {
  const [wallet, setWallet] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [customAmount, setCustomAmount] = useState("");
  const [spendAmount, setSpendAmount] = useState("");
  const [spendDescription, setSpendDescription] = useState("");

  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [totalTransactions, setTotalTransactions] = useState(0);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [exporting, setExporting] = useState(false);

  const activeFilters = { ...filters, search: debouncedSearch };
  const filtersActive = hasActiveTransactionFilters(activeFilters);

  const load = useCallback(async () => {
    try {
      const data = await getWallet();
      setWallet(data.wallet);
      setError("");
    } catch (err) {
      setError(err.message || "Unable to load your wallet.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Debounce the search box so typing does not fire a request per keystroke.
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(filters.search), 300);
    return () => clearTimeout(timer);
  }, [filters.search]);

  const loadTransactions = useCallback(
    async (offset = 0) => {
      const data = await getWalletTransactions({
        ...buildTransactionFilterParams({
          type: filters.type,
          search: debouncedSearch,
          dateFrom: filters.dateFrom,
          dateTo: filters.dateTo,
        }),
        limit: HISTORY_PAGE_SIZE,
        offset,
      });
      setTotalTransactions(data.total ?? data.count);
      setTransactions((current) =>
        offset === 0 ? data.transactions : [...current, ...data.transactions]
      );
      return data;
    },
    [filters.type, filters.dateFrom, filters.dateTo, debouncedSearch]
  );

  useEffect(() => {
    let cancelled = false;
    const refresh = async () => {
      try {
        await loadTransactions(0);
        if (!cancelled) setError("");
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Unable to load transactions.");
        }
      } finally {
        if (!cancelled) setHistoryLoading(false);
      }
    };
    refresh();
    return () => {
      cancelled = true;
    };
  }, [loadTransactions]);

  const handleLoadMore = async () => {
    setLoadingMore(true);
    try {
      await loadTransactions(transactions.length);
    } catch (err) {
      setError(err.message || "Unable to load more transactions.");
    } finally {
      setLoadingMore(false);
    }
  };

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const blob = await exportWalletTransactionsCsv(
        buildTransactionFilterParams(activeFilters)
      );
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "proofpoint-transactions.csv";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message || "Unable to export transactions.");
    } finally {
      setExporting(false);
    }
  };

  const updateFilter = (name, value) => {
    setHistoryLoading(true);
    setFilters((current) => ({ ...current, [name]: value }));
  };

  const clearFilters = () => {
    setHistoryLoading(true);
    setFilters(EMPTY_FILTERS);
  };

  const applyResult = async (data, message) => {
    setWallet(data.wallet);
    setNotice(message);
    setError("");
    // Refresh the history so it stays correct under the current filters.
    try {
      await loadTransactions(0);
    } catch {
      setTransactions((current) => [data.transaction, ...current]);
    }
  };

  const handleTopUp = async (amountCents) => {
    setSubmitting(true);
    setNotice("");
    try {
      const data = await topUpWallet({
        amount_cents: amountCents,
        reference: crypto.randomUUID(),
      });
      await applyResult(data, `Added ${formatCents(amountCents)} to your wallet.`);
      setCustomAmount("");
    } catch (err) {
      setError(err.message || "Top-up failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCustomTopUp = (event) => {
    event.preventDefault();
    const amountCents = parseDollarsToCents(customAmount);
    if (amountCents === null || amountCents < 100 || amountCents > 100000) {
      setError("Enter a top-up amount between $1.00 and $1,000.00.");
      return;
    }
    handleTopUp(amountCents);
  };

  const handleSpend = async (event) => {
    event.preventDefault();
    const amountCents = parseDollarsToCents(spendAmount);
    if (amountCents === null || amountCents <= 0) {
      setError("Enter a valid amount to spend.");
      return;
    }

    setSubmitting(true);
    setNotice("");
    try {
      const data = await spendFromWallet({
        amount_cents: amountCents,
        description: spendDescription.trim() || undefined,
        reference: crypto.randomUUID(),
      });
      await applyResult(data, `Spent ${formatCents(amountCents)} from your wallet.`);
      setSpendAmount("");
      setSpendDescription("");
    } catch (err) {
      setError(err.message || "Spend failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="workspace-page">
      <Navbar />

      <main className="wallet-main">
        <section className="wallet-balance-card">
          <div className="wallet-balance-label">
            <WalletIcon size={20} />
            <span>Wallet balance</span>
          </div>
          <strong className="wallet-balance">
            {loading ? "..." : formatCents(wallet?.balance_cents ?? 0)}
          </strong>
          <p className="wallet-test-note">
            Top-ups are test-mode for now — no real money moves until a
            payment provider is connected.
          </p>
        </section>

        {error && (
          <p className="wallet-error" role="alert">
            {error}
          </p>
        )}
        {notice && (
          <p className="wallet-notice" role="status">
            {notice}
          </p>
        )}

        <section className="wallet-panel">
          <h2>Add funds</h2>
          <div className="wallet-presets">
            {PRESET_TOP_UPS_CENTS.map((amountCents) => (
              <button
                key={amountCents}
                type="button"
                className="wallet-preset"
                disabled={submitting || loading}
                onClick={() => handleTopUp(amountCents)}
              >
                {formatCents(amountCents)}
              </button>
            ))}
          </div>
          <form className="wallet-form" onSubmit={handleCustomTopUp}>
            <label>
              Custom amount (USD)
              <input
                type="text"
                inputMode="decimal"
                placeholder="20.00"
                value={customAmount}
                onChange={(event) => setCustomAmount(event.target.value)}
              />
            </label>
            <button
              type="submit"
              className="ws-button ws-lime"
              disabled={submitting || loading}
            >
              Top up
            </button>
          </form>
        </section>

        <section className="wallet-panel">
          <h2>Spend</h2>
          <form className="wallet-form" onSubmit={handleSpend}>
            <label>
              Amount (USD)
              <input
                type="text"
                inputMode="decimal"
                placeholder="5.00"
                value={spendAmount}
                onChange={(event) => setSpendAmount(event.target.value)}
              />
            </label>
            <label>
              Description
              <input
                type="text"
                placeholder="What is this for?"
                value={spendDescription}
                onChange={(event) => setSpendDescription(event.target.value)}
              />
            </label>
            <button
              type="submit"
              className="ws-button ws-dark"
              disabled={submitting || loading}
            >
              Spend
            </button>
          </form>
        </section>

        <section className="wallet-panel">
          <h2>Transaction history</h2>

          <div className="wallet-filters">
            <label>
              Type
              <select
                value={filters.type}
                onChange={(event) => updateFilter("type", event.target.value)}
              >
                <option value="">All</option>
                <option value="credit">Top-ups</option>
                <option value="debit">Spends</option>
              </select>
            </label>
            <label className="wallet-filter-search">
              Search
              <input
                type="search"
                placeholder="Search descriptions"
                value={filters.search}
                onChange={(event) =>
                  updateFilter("search", event.target.value)
                }
              />
            </label>
            <label>
              From
              <input
                type="date"
                value={filters.dateFrom}
                onChange={(event) =>
                  updateFilter("dateFrom", event.target.value)
                }
              />
            </label>
            <label>
              To
              <input
                type="date"
                value={filters.dateTo}
                onChange={(event) =>
                  updateFilter("dateTo", event.target.value)
                }
              />
            </label>
            <div className="wallet-filter-actions">
              <button
                type="button"
                className="wallet-filter-button"
                disabled={!filtersActive && !filters.search}
                onClick={clearFilters}
              >
                Clear filters
              </button>
              <button
                type="button"
                className="wallet-filter-button"
                disabled={exporting}
                onClick={handleExportCsv}
              >
                {exporting ? "Exporting..." : "Export CSV"}
              </button>
            </div>
          </div>

          {loading || historyLoading ? (
            <p className="wallet-empty">Loading transactions...</p>
          ) : transactions.length === 0 ? (
            <p className="wallet-empty">
              {filtersActive
                ? "No transactions match these filters."
                : "No transactions yet. Add funds to get started."}
            </p>
          ) : (
            <ul className="wallet-transactions">
              {transactions.map((transaction) => (
                <li key={transaction.id} className="wallet-transaction">
                  {transaction.type === "credit" ? (
                    <ArrowDownCircle size={20} className="wallet-credit-icon" />
                  ) : (
                    <ArrowUpCircle size={20} className="wallet-debit-icon" />
                  )}
                  <div className="wallet-transaction-details">
                    <span>{transaction.description || "Wallet transaction"}</span>
                    <small>
                      {new Date(transaction.created_at).toLocaleString()}
                      {" · Balance after "}
                      {formatCents(transaction.balance_after_cents)}
                    </small>
                  </div>
                  <strong
                    className={
                      transaction.type === "credit"
                        ? "wallet-credit"
                        : "wallet-debit"
                    }
                  >
                    {transaction.type === "credit" ? "+" : "-"}
                    {formatCents(transaction.amount_cents)}
                  </strong>
                </li>
              ))}
            </ul>
          )}

          {!historyLoading && totalTransactions > 0 && (
            <div className="wallet-history-footer">
              <span>
                Showing {transactions.length} of {totalTransactions}
              </span>
              {transactions.length < totalTransactions && (
                <button
                  type="button"
                  className="wallet-filter-button"
                  disabled={loadingMore}
                  onClick={handleLoadMore}
                >
                  {loadingMore ? "Loading..." : "Load more"}
                </button>
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default Wallet;
