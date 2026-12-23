import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { StudioCreditsScope, StudioPaidAction } from "../studio/StudioPaidAction";
jest.mock("../../../../../hooks/useStudioAccount", () => ({ useStudioAccount: () => "clerk:alice" }));
jest.mock("../BuyCreditsModal", () => ({ BuyCreditsModal: ({ isOpen }: any) => (isOpen ? <p>Credit packs</p> : null) }));

describe("one-click priced button", () => {
  const button = (props: Partial<React.ComponentProps<typeof StudioPaidAction>> = {}) => (
    <StudioPaidAction label="Create 2 thumbnails" credits={30} onRun={jest.fn()} {...props} />
  );
  it("shows the price on the button and runs in one click", () => {
    const run = jest.fn();
    render(button({ onRun: run }));
    fireEvent.click(screen.getByRole("button", { name: "Create 2 thumbnails 30 credits" }));
    expect(run).toHaveBeenCalledTimes(1);
  });
  it("reads free work as free", () => {
    render(button({ label: "Apply text", credits: 0 }));
    expect(screen.getByRole("button", { name: "Apply text" })).toBeEnabled();
  });
  it("disables the button when the balance is short, offers credits and re-enables once it covers the price", () => {
    const run = jest.fn();
    const view = render(button({ onRun: run, availableCredits: 5 }));
    expect(screen.getByRole("button", { name: "Create 2 thumbnails 30 credits" })).toBeDisabled();
    expect(screen.getByRole("alert")).toHaveTextContent("Not enough credits");
    fireEvent.click(screen.getByRole("button", { name: "Get credits" }));
    expect(screen.getByText("Credit packs")).toBeInTheDocument();
    view.rerender(button({ onRun: run, availableCredits: 50 }));
    expect(screen.queryByText(/Not enough credits/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Create 2 thumbnails 30 credits" }));
    expect(run).toHaveBeenCalledTimes(1);
  });
  it("explains a 402 from the start with Buy credits, without a balance it contradicts", () => {
    render(button({ availableCredits: 100, state: { problem: { kind: "credits", message: "You do not have enough credits for this." } } }));
    expect(screen.getByRole("alert")).toHaveTextContent(/^Not enough credits/);
    expect(screen.getByRole("alert")).not.toHaveTextContent("you have 100");
    fireEvent.click(screen.getByRole("button", { name: "Get credits" }));
    expect(screen.getByText("Credit packs")).toBeInTheDocument();
  });
  it("shows one notice for a whole tool area, whatever the number of short buttons, and none once covered", () => {
    const area = (available: number) => (
      <StudioCreditsScope availableCredits={available}>
        <StudioPaidAction label="Apply edit" credits={18} availableCredits={available} onRun={jest.fn()} />
        <StudioPaidAction label="Update text" credits={18} availableCredits={available} onRun={jest.fn()} />
        <StudioPaidAction label="Audit this version" credits={2} availableCredits={available} onRun={jest.fn()} />
      </StudioCreditsScope>
    );
    const view = render(area(5));
    expect(screen.getAllByRole("alert")).toHaveLength(1);
    expect(screen.getByRole("alert")).toHaveTextContent("Not enough credits");
    // Each short button stays disabled with its price; the affordable one works.
    expect(screen.getByRole("button", { name: "Apply edit 18 credits" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Update text 18 credits" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Audit this version 2 credits" })).toBeEnabled();
    fireEvent.click(within(screen.getByRole("alert")).getByRole("button", { name: "Get credits" }));
    expect(screen.getByText("Credit packs")).toBeInTheDocument();
    view.rerender(area(40));
    expect(screen.queryByText(/Not enough credits/)).not.toBeInTheDocument();
  });
  it("keeps saved work visible and the button disabled while starts are paused", () => {
    render(button({ unavailable: "Starting new work is paused for now. Your work is saved. Try again later." }));
    expect(screen.getByRole("button", { name: "Create 2 thumbnails 30 credits" })).toBeDisabled();
    expect(screen.getByRole("status")).toHaveTextContent(/paused for now/);
  });
  it("asks once when the price changed, and starts on that click", () => {
    const confirm = jest.fn();
    render(button({ state: { priceChange: { credits: 32 } }, onConfirm: confirm, confirmLabel: "Generate" }));
    expect(screen.getByRole("status")).toHaveTextContent("The price is now 32 credits.");
    fireEvent.click(screen.getByRole("button", { name: "Generate" }));
    expect(confirm).toHaveBeenCalledTimes(1);
  });
  it("adds the HTTP status and code to a refusal only in development", () => {
    const env = process.env.NODE_ENV;
    const problem = { kind: "other" as const, message: "The Studio could not answer just now.", code: "STUDIO_UNAVAILABLE", status: 503 };
    const view = render(button({ state: { problem } }));
    expect(screen.getByRole("alert")).toHaveTextContent(/^The Studio could not answer just now\.$/);
    view.unmount();
    try {
      (process.env as { NODE_ENV?: string }).NODE_ENV = "development";
      render(button({ state: { problem } }));
      expect(screen.getByRole("alert")).toHaveTextContent("The Studio could not answer just now.(HTTP 503 · STUDIO_UNAVAILABLE)");
    } finally {
      (process.env as { NODE_ENV?: string }).NODE_ENV = env;
    }
  });
  it("says it is starting while its click is handled, keeps the focus and takes no second click", () => {
    const onRun = jest.fn();
    const view = render(button({ onRun }));
    screen.getByRole("button").focus();
    view.rerender(button({ onRun, working: true }));
    const starting = screen.getByRole("button", { name: "Starting…" });
    expect(starting).toHaveAttribute("aria-disabled", "true");
    expect(starting).toHaveFocus();
    fireEvent.click(starting);
    expect(onRun).not.toHaveBeenCalled();
  });
});
