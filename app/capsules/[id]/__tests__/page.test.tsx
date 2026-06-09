import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { STORAGE_KEY, type Capsule } from "@/lib/capsule";
import CapsuleDetailPage from "../page";

const pushMock = vi.fn();
const paramsMock = vi.fn<() => { id: string }>();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
  useParams: () => paramsMock(),
}));

function seed(capsules: Capsule[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(capsules));
}

function readAll(): Capsule[] {
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw === null ? [] : (JSON.parse(raw) as Capsule[]);
}

const future = "2999-01-01T00:00:00.000Z";
const past = "2020-01-01T00:00:00.000Z";

beforeEach(() => {
  localStorage.clear();
  pushMock.mockReset();
  paramsMock.mockReset();
});

afterEach(() => {
  cleanup();
});

describe("CapsuleDetailPage", () => {
  it("renders 'not found' with a link back to /capsules when no capsule matches", async () => {
    paramsMock.mockReturnValue({ id: "missing-id" });

    render(<CapsuleDetailPage />);

    await screen.findByText(/capsule not found/i);
    const link = screen.getByRole("link", { name: /back to capsules/i });
    expect(link).toHaveAttribute("href", "/capsules");
  });

  it("hides the body when the capsule is still locked and shows a countdown", async () => {
    seed([
      {
        id: "locked-1",
        title: "Locked Title",
        body: "SECRET BODY TEXT",
        createdAt: "2026-01-01T00:00:00.000Z",
        unlockAt: future,
        openedAt: null,
      },
    ]);
    paramsMock.mockReturnValue({ id: "locked-1" });

    render(<CapsuleDetailPage />);

    await screen.findByText("Locked Title");

    expect(screen.queryByText(/secret body text/i)).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /open capsule/i })
    ).not.toBeInTheDocument();
    expect(screen.getByText(/sealed/i)).toBeInTheDocument();
    expect(
      screen.getByText(/will reveal itself when the timer hits zero/i)
    ).toBeInTheDocument();
  });

  it("shows the Open button on an unlocked-but-unopened capsule and transitions on click", async () => {
    const user = userEvent.setup();
    seed([
      {
        id: "ready-1",
        title: "Ready Title",
        body: "Hello future you",
        createdAt: "2026-01-01T00:00:00.000Z",
        unlockAt: past,
        openedAt: null,
      },
    ]);
    paramsMock.mockReturnValue({ id: "ready-1" });

    render(<CapsuleDetailPage />);

    await screen.findByText("Ready Title");

    expect(screen.getByText(/hello future you/i)).toBeInTheDocument();
    const openButton = screen.getByRole("button", { name: /open capsule/i });

    await user.click(openButton);

    expect(
      screen.queryByRole("button", { name: /open capsule/i })
    ).not.toBeInTheDocument();
    expect(screen.getByText(/opened on/i)).toBeInTheDocument();

    const persisted = readAll().find((c) => c.id === "ready-1");
    expect(persisted?.openedAt).not.toBeNull();
  });

  it("deletes the capsule after confirmation and navigates back to /capsules", async () => {
    const user = userEvent.setup();
    seed([
      {
        id: "del-1",
        title: "Will Be Deleted",
        body: "bye",
        createdAt: "2026-01-01T00:00:00.000Z",
        unlockAt: past,
        openedAt: null,
      },
    ]);
    paramsMock.mockReturnValue({ id: "del-1" });

    render(<CapsuleDetailPage />);

    await screen.findByText("Will Be Deleted");

    await user.click(screen.getByRole("button", { name: /^delete$/i }));
    await user.click(screen.getByRole("button", { name: /confirm delete/i }));

    expect(pushMock).toHaveBeenCalledWith("/capsules");
    expect(readAll().find((c) => c.id === "del-1")).toBeUndefined();
  });

  it("cancels the delete dialog without deleting", async () => {
    const user = userEvent.setup();
    seed([
      {
        id: "keep-1",
        title: "Keep Me",
        body: "still here",
        createdAt: "2026-01-01T00:00:00.000Z",
        unlockAt: past,
        openedAt: null,
      },
    ]);
    paramsMock.mockReturnValue({ id: "keep-1" });

    render(<CapsuleDetailPage />);

    await screen.findByText("Keep Me");

    await user.click(screen.getByRole("button", { name: /^delete$/i }));
    await user.click(screen.getByRole("button", { name: /^cancel$/i }));

    expect(pushMock).not.toHaveBeenCalled();
    expect(readAll().find((c) => c.id === "keep-1")).toBeDefined();
  });
});
