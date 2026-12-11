import { useCallback, useEffect, useState } from "react";
import { ArrowDownCircle, ArrowUpCircle, Wallet as WalletIcon } from "lucide-react";

import Navbar from "../components/Navbar";
import { getWallet, spendFromWallet, topUpWallet } from "../utils/api";
import { formatCents, parseDollarsToCents } from "../utils/wallet";
import "../Workspace.css";
import "./Wallet.css";

const PRESET_TOP_UPS_CENTS = [500, 1000, 2500, 5000];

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

  const load = useCallback(async () => {
    try {
      const data = await getWallet();
      setWallet(data.wallet);
      setTransactions(data.transactions);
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

  const applyResult = (data, message) => {
    setWallet(data.wallet);
    setTransactions((current) => [data.transaction, ...current]);
    setNotice(message);
    setError("");
  };

  const handleTopUp = async (amountCents) => {
    setSubmitting(true);
    setNotice("");
    try {
      const data = await topUpWallet({
        amount_cents: amountCents,
        reference: crypto.randomUUID(),
      });
      applyResult(data, `Added ${formatCents(amountCents)} to your wallet.`);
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
      applyResult(data, `Spent ${formatCents(amountCents)} from your wallet.`);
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
          {loading ? (
            <p className="wallet-empty">Loading transactions...</p>
          ) : transactions.length === 0 ? (
            <p className="wallet-empty">
              No transactions yet. Add funds to get started.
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
        </section>
      </main>
    </div>
  );
}

export default Wallet;
