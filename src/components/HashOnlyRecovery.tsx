import { t } from "../copy.js";
import { Busy } from "./Shared.js";
// Recovery when only the public hash survived: the signed transaction is not
// stored in the browser, so nothing here can resend it. The only action offered
// is a chain lookup of the hash, which never asks the wallet to sign.
export function HashOnlyRecovery({
  checking,
  onCheck,
}: {
  checking: boolean;
  onCheck: () => void;
}) {
  return (
    <section
      className="notice hash-only-recovery"
      data-hash-only-recovery="true"
      aria-labelledby="hash-only-recovery-heading"
    >
      <h2 id="hash-only-recovery-heading">{t("receipt.hash_only_heading")}</h2>
      <p>{t("receipt.hash_only_body")}</p>
      <p>{t("receipt.retry_unavailable")}</p>
      <button
        type="button"
        className="button secondary"
        data-hash-only-check="true"
        disabled={checking}
        onClick={onCheck}
      >
        {checking ? <Busy /> : t("receipt.hash_only_check")}
      </button>
    </section>
  );
}
