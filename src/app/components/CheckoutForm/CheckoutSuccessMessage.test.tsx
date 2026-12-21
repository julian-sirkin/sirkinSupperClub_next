import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { CheckoutSuccessMessage } from "./CheckoutSuccessMessage";

const setClipboard = (writeText: jest.Mock) => {
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
};

const renderMessage = () =>
  render(<CheckoutSuccessMessage tickets={[]} totalPrice={250} customerEmail="jane@example.com" />);

describe("CheckoutSuccessMessage payment options", () => {
  it("shows Zelle before Venmo", () => {
    renderMessage();

    const zelle = screen.getByText(/Pay with Zelle to/);
    const venmo = screen.getByRole("link", { name: "Pay $250.00 with Venmo" });

    expect(zelle.compareDocumentPosition(venmo) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("shows the Zelle number as text so it can be typed by hand", () => {
    renderMessage();

    expect(screen.getByText("(781)-974-2970")).toBeInTheDocument();
  });

  it("copies the digits of the Zelle number when the button is clicked", async () => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    setClipboard(writeText);
    renderMessage();

    fireEvent.click(screen.getByRole("button", { name: "Copy Zelle number" }));

    await waitFor(() => expect(writeText).toHaveBeenCalledWith("7819742970"));
    expect(await screen.findByRole("button", { name: "Number copied!" })).toBeInTheDocument();
  });

  it("tells the guest to type the number when copying is blocked", async () => {
    setClipboard(jest.fn().mockRejectedValue(new Error("denied")));
    renderMessage();

    fireEvent.click(screen.getByRole("button", { name: "Copy Zelle number" }));

    expect(await screen.findByText("Type the number above into Zelle in your banking app.")).toBeInTheDocument();
  });
});
