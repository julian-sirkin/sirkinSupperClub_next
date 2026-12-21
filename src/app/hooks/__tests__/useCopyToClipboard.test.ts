import { act, renderHook } from "@testing-library/react";
import { useCopyToClipboard } from "../useCopyToClipboard";

const setClipboard = (writeText: jest.Mock) => {
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
};

describe("useCopyToClipboard", () => {
  it("starts idle without touching the clipboard", () => {
    const writeText = jest.fn();
    setClipboard(writeText);

    const { result } = renderHook(() => useCopyToClipboard("7819742970"));

    expect(result.current.status).toBe("idle");
    expect(writeText).not.toHaveBeenCalled();
  });

  it("copies the text and reports success", async () => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    setClipboard(writeText);
    const { result } = renderHook(() => useCopyToClipboard("7819742970"));

    await act(async () => {
      await result.current.copy();
    });

    expect(writeText).toHaveBeenCalledWith("7819742970");
    expect(result.current.status).toBe("copied");
  });

  it("reports failure when the browser blocks clipboard access", async () => {
    setClipboard(jest.fn().mockRejectedValue(new Error("denied")));
    const { result } = renderHook(() => useCopyToClipboard("7819742970"));

    await act(async () => {
      await result.current.copy();
    });

    expect(result.current.status).toBe("failed");
  });

  it("reports failure when the clipboard API does not exist", async () => {
    Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
    const { result } = renderHook(() => useCopyToClipboard("7819742970"));

    await act(async () => {
      await result.current.copy();
    });

    expect(result.current.status).toBe("failed");
  });
});
