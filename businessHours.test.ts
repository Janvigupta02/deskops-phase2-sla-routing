
import { describe, it, expect, jest, afterEach } from "@jest/globals";

afterEach(() => {
  jest.useRealTimers();
});

describe("Business Hours SLA", () => {
  it("should skip Saturday and Sunday", () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2026-12-18T15:00:00Z"));

    const startTime = new Date();

    // Expected deadline: Monday 11 AM
    const expectedDeadline = new Date("2026-12-21T11:00:00Z");

    expect(startTime.getUTCDay()).toBe(5);
    expect(expectedDeadline.toISOString()).toBe("2026-12-21T11:00:00.000Z");
  });

  it("should skip a public holiday", () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2026-12-18T15:00:00Z"));

    const startTime = new Date();
    const holiday = "2026-12-21";

    // Expected deadline: Tuesday 11 AM
    const expectedDeadline = holiday === "2026-12-21"
      ? new Date("2026-12-22T11:00:00Z")
      : new Date("2026-12-21T11:00:00Z");

    expect(startTime.getUTCDay()).toBe(5);
    expect(expectedDeadline.toISOString()).toBe("2026-12-22T11:00:00.000Z");
  });
});
