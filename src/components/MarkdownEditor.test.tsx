import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MarkdownEditor } from "./MarkdownEditor";

vi.mock("./Scene3D", () => ({
  Scene3D: () => <div data-testid="scene-3d" />,
}));

const saveMock = vi.fn();
const getMock = vi.fn();
const fromMock = vi.fn();
const toPdfMock = vi.fn();
const setMock = vi.fn();
const workerMock = {
  set: setMock,
  from: fromMock,
  toPdf: toPdfMock,
  get: getMock,
  save: saveMock,
};
const html2pdfMock = vi.fn(() => workerMock);

vi.mock("html2pdf.js", () => ({
  default: html2pdfMock,
}));

describe("MarkdownEditor PDF export", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();

    setMock.mockReturnValue(workerMock);
    fromMock.mockImplementation((element: HTMLElement) => {
      expect(element.isConnected).toBe(true);
      return workerMock;
    });
    toPdfMock.mockReturnValue(workerMock);
    getMock.mockResolvedValue({
      internal: {
        getNumberOfPages: () => 1,
        pageSize: {
          getWidth: () => 210,
          getHeight: () => 297,
        },
      },
      setPage: vi.fn(),
      setFont: vi.fn(),
      setFontSize: vi.fn(),
      setTextColor: vi.fn(),
      text: vi.fn(),
    });
    saveMock.mockResolvedValue(undefined);
  });

  it("attaches the generated PDF document before saving and removes it afterwards", async () => {
    render(<MarkdownEditor />);

    fireEvent.click(screen.getByRole("button", { name: "PDF" }));

    await waitFor(() => expect(fromMock).toHaveBeenCalled());
    const exportElement = fromMock.mock.calls[0][0] as HTMLElement;
    expect(exportElement.querySelector(".pdf-export-title")).toHaveTextContent(
      "Untitled Document"
    );

    await waitFor(() => expect(saveMock).toHaveBeenCalled());
    await waitFor(() => expect(exportElement.isConnected).toBe(false));
  });
});
