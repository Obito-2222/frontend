import { useEffect, useRef, useState } from "react";
import { t } from "../copy.js";
import { Busy, Identity } from "./Shared.js";
export function SubmissionRecovery({
  hash,
  saved,
  retry,
}: {
  hash: string;
  saved: boolean;
  retry?: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false),
    [failed, setFailed] = useState(false),
    inFlight = useRef(false);
  // A retry is only offered while this tab holds the signed transaction. Without
  // those bytes the panel falls back to the public hash and offers no action that
  // could start a new wallet approval.
  const retryable = typeof retry === "function";
  useEffect(() => {
    inFlight.current = false;
    setBusy(false);
    setFailed(false);
  }, [hash, retryable]);
  async function handleRetry() {
    if (inFlight.current || !retry) return;
    inFlight.current = true;
    setBusy(true);
    setFailed(false);
    try {
      await retry();
    } catch {
      setFailed(true);
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }
  return (
    <section
      className="notice storage-recovery"
      aria-live="polite"
      data-retryable={retryable ? "true" : "false"}
    >
      <p>
        {t(saved ? "receipt.submission_unknown" : "app.storage_before_send")}
      </p>
      <p>{t("receipt.keep_open")}</p>
      <dl className="review-facts recovery-status">
        <div>
          <dt>{t("receipt.confirmation_status")}</dt>
          <dd data-confirmation-status="unconfirmed">
            {t("receipt.confirmation_unconfirmed")}
          </dd>
        </div>
        <div>
          <dt>{t("receipt.retry_status")}</dt>
          <dd
            data-retry-status={
              !retryable
                ? "unavailable"
                : busy
                  ? "in_progress"
                  : failed
                    ? "failed"
                    : "idle"
            }
            role={failed ? "alert" : "status"}
            aria-live={failed ? "assertive" : "polite"}
          >
            {!retryable ? (
              t("receipt.retry_unavailable")
            ) : busy ? (
              <Busy label={t("receipt.retry_in_progress")} />
            ) : failed ? (
              t("receipt.retry_failed")
            ) : (
              t("receipt.retry_idle")
            )}
          </dd>
        </div>
      </dl>
      <Identity label={t("receipt.hash")} value={hash} />
      <a href={"/receipt/" + hash} target="_blank" rel="noreferrer">
        {t("pending.recovery_link")}
      </a>
      {retryable && (
        <button
          type="button"
          className="button"
          disabled={busy}
          aria-busy={busy}
          onClick={() => void handleRetry()}
        >
          {busy ? (
            <Busy label={t("receipt.retry_in_progress")} />
          ) : (
            t(saved ? "receipt.retry_submit" : "app.storage_continue")
          )}
        </button>
      )}
    </section>
  );
}
