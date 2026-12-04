import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { withTimeout } from "./with-timeout";

describe("withTimeout", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("rejects on deadline and aborts the request signal even if the action ignores it", async () => {
    let signal: AbortSignal | undefined;
    const request = withTimeout(
      (requestSignal) => {
        signal = requestSignal;
        return new Promise<string>(() => {});
      },
      1_000
    );
    const rejection = expect(request).rejects.toMatchObject({
      name: "AbortError",
    });

    await vi.advanceTimersByTimeAsync(1_000);
    await rejection;

    expect(signal?.aborted).toBe(true);
  });

  it("clears the deadline when the action resolves", async () => {
    await expect(withTimeout(async () => "done", 1_000)).resolves.toBe("done");
    expect(vi.getTimerCount()).toBe(0);
  });
});
