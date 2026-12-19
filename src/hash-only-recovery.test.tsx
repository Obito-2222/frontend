// @vitest-environment happy-dom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { rememberPending, type Observation } from "@mierkhat/sdk";
import { ReceiptPage } from "./pages/Activity.js";
import { api, bundles } from "./api.js";
import { t } from "./copy.js";

const walletSign = vi.hoisted(() => vi.fn());
vi.mock("@stellar/freighter-api", () => ({
  isConnected: vi.fn(async () => ({ isConnected: false })),
  getAddress: vi.fn(async () => ({ address: "" })),
  signTransaction: walletSign,
  requestAccess: vi.fn(async () => ({ address: "" })),
}));

vi.mock("./api.js", async (importOriginal) => {
  const real = await importOriginal<typeof import("./api.js")>();
  return { ...real, api: { ...real.api, status: vi.fn() } };
});

const PUBLIC_HASH =
  "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
const bundle = bundles[0]!;

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  localStorage.clear();
  vi.clearAllMocks();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => {
    root.unmount();
  });
  host.remove();
});

describe("public hash recovery after reload (#99)", () => {
  it("explains that the signed bytes are gone, offers only a hash lookup, and never starts a wallet approval", async () => {
    rememberPending(
      {
        environment: "testnet",
        epoch: bundle.epoch,
        hash: PUBLIC_HASH,
        intentHash: "",
        kind: "exit",
        createdAt: "2026-01-01T00:00:00.000Z",
      },
      localStorage,
    );
    const unknown: Observation = {
      hash: PUBLIC_HASH,
      state: "unknown",
      observedAt: "2026-01-01T00:00:01.000Z",
    };
    vi.mocked(api.status).mockResolvedValue(unknown);

    await act(async () => {
      root.render(
        createElement(ReceiptPage, {
          hash: PUBLIC_HASH,
          bundle,
          autoRefreshIntervalMs: 60000,
        }),
      );
    });

    const notice = host.querySelector("[data-hash-only-recovery]")!;
    expect(notice).toBeTruthy();
    expect(notice.textContent).toContain(t("receipt.hash_only_heading"));
    expect(notice.textContent).toContain(t("receipt.hash_only_body"));
    expect(notice.textContent).toContain(t("receipt.retry_unavailable"));

    // No retry affordance: the page never claims it can resend the attempt.
    expect(host.textContent).not.toContain(t("receipt.retry_submit"));
    expect(host.textContent).not.toContain(t("receipt.retry_in_progress"));
    expect(host.textContent).not.toContain(t("app.storage_continue"));

    const callsBefore = vi.mocked(api.status).mock.calls.length;
    const check = notice.querySelector<HTMLButtonElement>(
      "[data-hash-only-check]",
    )!;
    expect(check.textContent).toBe(t("receipt.hash_only_check"));
    await act(async () => {
      check.click();
    });

    // The offered action is a chain lookup of the public hash only.
    expect(vi.mocked(api.status).mock.calls.length).toBeGreaterThan(callsBefore);
    expect(walletSign).not.toHaveBeenCalled();
  });

  it("keeps the explanation out of a terminal receipt", async () => {
    vi.mocked(api.status).mockResolvedValueOnce({
      hash: PUBLIC_HASH,
      state: "succeeded",
      ledger: 123456,
      observedAt: "2026-01-01T00:00:00.000Z",
    });

    await act(async () => {
      root.render(createElement(ReceiptPage, { hash: PUBLIC_HASH, bundle }));
    });

    expect(host.querySelector("[data-hash-only-recovery]")).toBeNull();
    expect(walletSign).not.toHaveBeenCalled();
  });
});
