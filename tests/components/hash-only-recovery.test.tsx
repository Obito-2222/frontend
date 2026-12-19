// @vitest-environment happy-dom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { HashOnlyRecovery } from "../../src/components/HashOnlyRecovery.js";
import { t } from "../../src/copy.js";

let host: HTMLDivElement, root: Root;
beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(() => root.unmount());
  host.remove();
  vi.restoreAllMocks();
});

it("offers only a public hash lookup, never a retry or a fresh signature", async () => {
  const onCheck = vi.fn();
  const walletSign = vi.fn();
  await act(() =>
    root.render(createElement(HashOnlyRecovery, { checking: false, onCheck })),
  );

  expect(host.textContent).toContain(t("receipt.hash_only_heading"));
  expect(host.textContent).toContain(t("receipt.hash_only_body"));
  expect(host.textContent).toContain(t("receipt.retry_unavailable"));
  expect(host.textContent).not.toContain(t("receipt.retry_submit"));
  expect(host.textContent).not.toContain(t("app.storage_continue"));

  const buttons = Array.from(host.querySelectorAll("button"));
  expect(buttons).toHaveLength(1);
  expect(buttons[0]!.textContent).toBe(t("receipt.hash_only_check"));
  expect(
    host.querySelector("[data-hash-only-recovery]")?.getAttribute(
      "data-hash-only-recovery",
    ),
  ).toBe("true");

  await act(async () => buttons[0]!.click());
  expect(onCheck).toHaveBeenCalledTimes(1);
  expect(walletSign).not.toHaveBeenCalled();
  expect(host.querySelector('[role="alert"]')).toBeNull();
});

it("disables the lookup while a check is already running", async () => {
  const onCheck = vi.fn();
  await act(() =>
    root.render(createElement(HashOnlyRecovery, { checking: true, onCheck })),
  );
  const button = host.querySelector<HTMLButtonElement>("button")!;
  expect(button.disabled).toBe(true);
  await act(async () => button.click());
  expect(onCheck).not.toHaveBeenCalled();
});
