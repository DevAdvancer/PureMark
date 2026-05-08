import {
  ChangeEvent,
  DragEvent,
  KeyboardEvent,
  ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { marked } from "marked";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Bold,
  CircleHelp,
  Command,
  Code2,
  Columns2,
  Download,
  Eye,
  FileCode2,
  FileDown,
  Heading1,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Monitor,
  OctagonAlert,
  Maximize2,
  Minimize2,
  PanelRightClose,
  PanelRightOpen,
  Pencil,
  Rows2,
  Save,
  Settings2,
  ShieldAlert,
} from "lucide-react";
import { Scene3D } from "./Scene3D";
import { ThemeSwitcher, ThemeKey, themes } from "./ThemeSwitcher";
import { toast } from "sonner";

const SAMPLE = `# Welcome to Pure Mark ✨

A focused markdown workspace with live preview, clean export, and image-friendly authoring.

## Try the editor tools

- Use the toolbar to insert **bold**, _italic_, headings, lists, links, and code
- Drag an image into the editor to embed it directly in your markdown
- Export your work as Markdown, styled HTML, or PDF

> Pure writing, clear previews, polished exports.

### Example code

\`\`\`ts
const saveDocument = async () => {
  return "Saved successfully";
};
\`\`\`

Happy writing.
`;

const STORAGE_KEY = "pure-mark-draft-v1";
const META_KEY = "pure-mark-meta-v1";
const SETTINGS_KEY = "pure-mark-settings-v1";

type Layout = "split" | "stack";
type PageSize = "a4" | "letter" | "legal" | "a3" | "a5";

interface ExportSettings {
  pageSize: PageSize;
  orientation: "portrait" | "landscape";
  margin: number;
  includeBackground: boolean;
  autosaveEnabled: boolean;
}

const defaultSettings: ExportSettings = {
  pageSize: "a4",
  orientation: "portrait",
  margin: 12,
  includeBackground: false,
  autosaveEnabled: true,
};

export const MarkdownEditor = () => {
  const [markdown, setMarkdown] = useState(SAMPLE);
  const [theme, setTheme] = useState<ThemeKey>("aurora");
  const [mobileView, setMobileView] = useState<"edit" | "preview">("edit");
  const [layout, setLayout] = useState<Layout>("split");
  const [fullscreen, setFullscreen] = useState(false);
  const [showPreviewInFs, setShowPreviewInFs] = useState(true);
  const [docTitle, setDocTitle] = useState("Untitled Document");
  const [docAuthor, setDocAuthor] = useState("");
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [settings, setSettings] = useState<ExportSettings>(defaultSettings);
  const [isDraggingImage, setIsDraggingImage] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const hydrated = useRef(false);
  const lastBlockedActionRef = useRef(0);

  useEffect(() => {
    try {
      const draft = localStorage.getItem(STORAGE_KEY);
      if (draft !== null) setMarkdown(draft);

      const meta = localStorage.getItem(META_KEY);
      if (meta) {
        const parsed = JSON.parse(meta);
        if (parsed.title) setDocTitle(parsed.title);
        if (parsed.author) setDocAuthor(parsed.author);
        if (parsed.theme) setTheme(parsed.theme);
        if (parsed.layout) setLayout(parsed.layout);
        if (parsed.savedAt) setSavedAt(new Date(parsed.savedAt));
      }

      const savedSettings = localStorage.getItem(SETTINGS_KEY);
      if (savedSettings) {
        setSettings({ ...defaultSettings, ...JSON.parse(savedSettings) });
      }
    } catch {}

    hydrated.current = true;
  }, []);

  const persistMeta = () => {
    localStorage.setItem(
      META_KEY,
      JSON.stringify({
        title: docTitle,
        author: docAuthor,
        theme,
        layout,
        savedAt: savedAt?.toISOString() ?? null,
      })
    );
  };

  const persistDraft = (withTimestamp = true) => {
    try {
      localStorage.setItem(STORAGE_KEY, markdown);
      const nextSavedAt = withTimestamp ? new Date() : savedAt;
      if (withTimestamp) {
        setSavedAt(nextSavedAt);
      }
      localStorage.setItem(
        META_KEY,
        JSON.stringify({
          title: docTitle,
          author: docAuthor,
          theme,
          layout,
          savedAt: nextSavedAt?.toISOString() ?? null,
        })
      );
      return true;
    } catch {
      return false;
    }
  };

  useEffect(() => {
    if (!hydrated.current || !settings.autosaveEnabled) return;

    const timer = setTimeout(() => {
      persistDraft(true);
    }, 500);

    return () => clearTimeout(timer);
  }, [markdown, docTitle, docAuthor, theme, layout, settings.autosaveEnabled]);

  useEffect(() => {
    if (!hydrated.current) return;
    try {
      persistMeta();
    } catch {}
  }, [docTitle, docAuthor, theme, layout, savedAt]);

  useEffect(() => {
    if (!hydrated.current) return;
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {}
  }, [settings]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  useEffect(() => {
    const showBlockedToast = () => {
      const now = Date.now();
      if (now - lastBlockedActionRef.current < 1200) return;
      lastBlockedActionRef.current = now;
      toast.error("Inspect tools are disabled on this page");
    };

    const handleContextMenu = (event: MouseEvent) => {
      event.preventDefault();
      showBlockedToast();
    };

    const handleGlobalKeyDown = (event: globalThis.KeyboardEvent) => {
      const key = event.key.toLowerCase();
      const ctrlOrMeta = event.ctrlKey || event.metaKey;
      const shift = event.shiftKey;
      const alt = event.altKey;
      const blockedCombo =
        event.key === "F12" ||
        (ctrlOrMeta && shift && ["i", "j", "c"].includes(key)) ||
        (ctrlOrMeta && alt && ["i", "j", "c"].includes(key)) ||
        (ctrlOrMeta && key === "u");

      if (!blockedCombo) return;

      event.preventDefault();
      event.stopPropagation();
      showBlockedToast();
    };

    document.addEventListener("contextmenu", handleContextMenu);
    window.addEventListener("keydown", handleGlobalKeyDown, true);

    return () => {
      document.removeEventListener("contextmenu", handleContextMenu);
      window.removeEventListener("keydown", handleGlobalKeyDown, true);
    };
  }, []);

  const renderState = useMemo(() => {
    const normalizedMarkdown = normalizeMarkdownForPreview(markdown);

    try {
      return {
        html: marked.parse(normalizedMarkdown, {
          breaks: true,
          gfm: true,
        }) as string,
        error: null,
        hint: getRenderHint(markdown),
      };
    } catch (error) {
      return {
        html: "",
        error:
          error instanceof Error
            ? error.message
            : "The markdown preview could not be rendered.",
        hint: buildParserErrorHint(markdown),
      };
    }
  }, [markdown]);

  const stats = useMemo(() => {
    const trimmed = markdown.trim();
    const wordCount = trimmed ? trimmed.split(/\s+/).length : 0;
    return {
      wordCount,
      characterCount: markdown.length,
    };
  }, [markdown]);

  const themeColors = themes.find((t) => t.key === theme)!;

  const statusLabel = savedAt
    ? `${settings.autosaveEnabled ? "Autosaved" : "Saved"} ${formatTime(savedAt)}`
    : settings.autosaveEnabled
      ? "Autosave is on"
      : "Autosave is off";

  const focusEditor = (start?: number, end?: number) => {
    requestAnimationFrame(() => {
      if (!textareaRef.current) return;
      textareaRef.current.focus();
      if (typeof start === "number") {
        textareaRef.current.setSelectionRange(start, end ?? start);
      }
    });
  };

  const updateSelection = (nextValue: string, start: number, end: number) => {
    setMarkdown(nextValue);
    focusEditor(start, end);
  };

  const wrapSelection = (before: string, after = before, fallback = "text") => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = markdown.slice(start, end) || fallback;
    const nextValue =
      markdown.slice(0, start) +
      before +
      selected +
      after +
      markdown.slice(end);

    updateSelection(nextValue, start + before.length, start + before.length + selected.length);
  };

  const prefixSelectedLines = (prefix: string) => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const lineStart = markdown.lastIndexOf("\n", start - 1) + 1;
    const lineEndCandidate = markdown.indexOf("\n", end);
    const lineEnd = lineEndCandidate === -1 ? markdown.length : lineEndCandidate;
    const selectedLines = markdown.slice(lineStart, lineEnd);
    const updatedLines = selectedLines
      .split("\n")
      .map((line) => `${prefix}${line}`)
      .join("\n");
    const nextValue =
      markdown.slice(0, lineStart) + updatedLines + markdown.slice(lineEnd);

    updateSelection(nextValue, lineStart, lineStart + updatedLines.length);
  };

  const insertBlock = (block: string, placeholder = "") => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = markdown.slice(start, end);
    const nextContent = selected || placeholder;
    const nextValue =
      markdown.slice(0, start) +
      block.replace("__CONTENT__", nextContent) +
      markdown.slice(end);

    const cursorStart = start + block.indexOf("__CONTENT__");
    updateSelection(
      nextValue,
      cursorStart,
      cursorStart + nextContent.length
    );
  };

  const insertLink = () => {
    const url = window.prompt("Enter a URL", "https://");
    if (!url) return;
    wrapSelection("[", `](${url})`, "link text");
  };

  const saveNow = () => {
    const ok = persistDraft(true);
    if (ok) {
      toast.success("Document saved");
    } else {
      toast.error("Unable to save your document");
    }
  };

  const handleExportPdf = async () => {
    toast.loading("Generating PDF…", { id: "pdf" });

    let exportHost: HTMLDivElement | null = null;

    try {
      const html2pdfModule = await import("html2pdf.js");
      const html2pdf = html2pdfModule.default ?? html2pdfModule;
      const footerMargin = Math.max(settings.margin, 16);
      const wrapper = buildPdfExportDocument({
        title: docTitle || "Untitled Document",
        author: docAuthor,
        date: new Date().toLocaleDateString(),
        content: renderState.html,
      });
      exportHost = createPdfExportHost(wrapper);
      document.body.appendChild(exportHost);

      const worker = html2pdf()
        .set({
          margin: [
            settings.margin,
            settings.margin,
            footerMargin,
            settings.margin,
          ],
          filename: `${toFileName(docTitle)}.pdf`,
          image: { type: "jpeg", quality: 0.98 },
          html2canvas: {
            scale: 2,
            backgroundColor: "#ffffff",
            logging: false,
            useCORS: true,
            onclone: isolatePdfClone,
          },
          pagebreak: {
            mode: ["css", "legacy"],
            avoid: [
              ".pdf-export-header",
              ".pdf-block",
              "h1",
              "h2",
              "h3",
              "h4",
              "blockquote",
              "pre",
              "table",
              "img",
            ],
          },
          jsPDF: {
            unit: "mm",
            format: settings.pageSize,
            orientation: settings.orientation,
          },
        } as any)
        .from(wrapper)
        .toPdf();

      const pdf = await worker.get("pdf");
      const totalPages = pdf.internal.getNumberOfPages();

      for (let page = 1; page <= totalPages; page += 1) {
        pdf.setPage(page);
        const pageWidth = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(9);
        pdf.setTextColor(17, 17, 17);
        pdf.text(
          docAuthor ? `By ${docAuthor}` : "By Author",
          settings.margin,
          pageHeight - 8
        );
        pdf.text(
          `Page ${page} of ${totalPages}`,
          pageWidth - settings.margin,
          pageHeight - 8,
          { align: "right" }
        );
      }

      await worker.save();

      toast.success("PDF downloaded", { id: "pdf" });
    } catch (error) {
      console.error(error);
      toast.error("Failed to export PDF", { id: "pdf" });
    } finally {
      exportHost?.remove();
    }
  };

  const handleDownloadMd = () => {
    downloadFile(`${toFileName(docTitle)}.md`, new Blob([markdown], { type: "text/markdown" }));
  };

  const handleExportHtml = () => {
    const blob = new Blob(
      [buildStandaloneHtml({ title: docTitle, author: docAuthor, content: renderState.html, theme, includeBackground: settings.includeBackground })],
      { type: "text/html;charset=utf-8" }
    );
    downloadFile(`${toFileName(docTitle)}.html`, blob);
    toast.success("HTML downloaded");
  };

  const insertImages = async (files: File[]) => {
    const images = files.filter((file) => file.type.startsWith("image/"));
    if (!images.length) {
      toast.error("Only image files can be dropped here");
      return;
    }

    try {
      const entries = await Promise.all(
        images.map(async (file) => {
          const dataUrl = await readFileAsDataUrl(file);
          const alt = file.name.replace(/\.[^.]+$/, "");
          return `![${alt}](${dataUrl})`;
        })
      );

      const insertion = `\n${entries.join("\n\n")}\n`;
      const textarea = textareaRef.current;

      if (!textarea) {
        setMarkdown((current) => `${current}${insertion}`);
        return;
      }

      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const nextValue = markdown.slice(0, start) + insertion + markdown.slice(end);
      updateSelection(nextValue, start + insertion.length, start + insertion.length);
      toast.success(`${images.length} image${images.length > 1 ? "s" : ""} embedded`);
    } catch (error) {
      console.error(error);
      toast.error("Failed to embed image");
    }
  };

  const handleImagePicker = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    if (files.length) {
      await insertImages(files);
    }
    event.target.value = "";
  };

  const handleDrop = async (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    setIsDraggingImage(false);
    const files = Array.from(event.dataTransfer.files ?? []);
    if (files.length) {
      await insertImages(files);
    }
  };

  const jumpToEditorFromPreview = () => {
    if (!fullscreen) {
      setMobileView("edit");
    }
    focusEditor();
  };

  const handleEditorKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== "Tab") return;

    event.preventDefault();

    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = markdown.slice(start, end);

    if (selectedText.includes("\n")) {
      const lineStart = markdown.lastIndexOf("\n", start - 1) + 1;
      const lineEndCandidate = markdown.indexOf("\n", end);
      const lineEnd = lineEndCandidate === -1 ? markdown.length : lineEndCandidate;
      const selectedLines = markdown.slice(lineStart, lineEnd);
      const indentedLines = selectedLines
        .split("\n")
        .map((line) => `  ${line}`)
        .join("\n");

      const nextValue =
        markdown.slice(0, lineStart) + indentedLines + markdown.slice(lineEnd);

      updateSelection(nextValue, lineStart, lineStart + indentedLines.length);
      return;
    }

    const nextValue = markdown.slice(0, start) + "  " + markdown.slice(end);
    updateSelection(nextValue, start + 2, start + 2);
  };

  const isStack = layout === "stack";
  const showPreviewDesktop = !fullscreen || showPreviewInFs;

  const gridClasses = fullscreen
    ? showPreviewDesktop
      ? isStack
        ? "grid-cols-1 grid-rows-2"
        : "md:grid-cols-2"
      : "grid-cols-1"
    : isStack
      ? "grid-cols-1 md:grid-rows-2"
      : "md:grid-cols-2";

  const containerHeight = fullscreen
    ? "h-[calc(100vh-90px)]"
    : "h-[calc(100vh-280px)] min-h-[500px]";

  return (
    <div className="relative min-h-screen overflow-hidden">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleImagePicker}
        className="hidden"
      />

      <div className="fixed inset-0 -z-10 opacity-60">
        <Scene3D primaryColor={themeColors.from} accentColor={themeColors.to} />
      </div>
      <div className="fixed inset-0 -z-10 bg-background/40 backdrop-blur-3xl" />

      {!fullscreen && (
        <header className="relative z-10 px-6 md:px-10 pt-8 pb-4 animate-fade-in">
          <div className="max-w-7xl mx-auto mb-4 flex justify-end">
            <div className="inline-flex items-center gap-2 rounded-full glass px-4 py-2 text-xs md:text-sm shadow-[0_20px_60px_rgba(0,0,0,0.22)]">
              <img src="/logo.png" alt="Pure Mark logo" className="h-4 w-4 rounded-md" />
              <span className="text-muted-foreground">Built by</span>
              <span className="font-medium text-foreground">
                DevAdvancer AKA Abhirup Kumar
              </span>
            </div>
          </div>

          <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-2xl glass flex items-center justify-center animate-float overflow-hidden">
                <img src="/logo.png" alt="Pure Mark logo" className="h-full w-full object-cover" />
              </div>
              <div>
                <h1 className="font-display text-3xl md:text-4xl leading-none">
                  <span className="gradient-text">Pure</span> Mark
                </h1>
                <p className="text-xs md:text-sm text-muted-foreground mt-1">
                  {statusLabel}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <ThemeSwitcher active={theme} onChange={setTheme} />
              <div className="hidden md:flex items-center gap-1 glass rounded-xl p-1">
                <Button
                  size="sm"
                  variant={layout === "split" ? "default" : "ghost"}
                  onClick={() => setLayout("split")}
                  className="h-8 px-2"
                  title="Side-by-side"
                >
                  <Columns2 className="h-4 w-4" />
                </Button>
                <Button
                  size="sm"
                  variant={layout === "stack" ? "default" : "ghost"}
                  onClick={() => setLayout("stack")}
                  className="h-8 px-2"
                  title="Stacked"
                >
                  <Rows2 className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex items-center gap-2 rounded-xl glass px-3 py-2">
                <Label htmlFor="autosave-toggle" className="text-xs text-muted-foreground">
                  Autosave
                </Label>
                <Switch
                  id="autosave-toggle"
                  checked={settings.autosaveEnabled}
                  onCheckedChange={(checked) =>
                    setSettings((current) => ({ ...current, autosaveEnabled: checked }))
                  }
                />
              </div>
              <Button variant="outline" onClick={saveNow} className="gap-2">
                <Save className="h-4 w-4" /> Save now
              </Button>
              <HelpPopover />
              <Button
                size="sm"
                variant="outline"
                onClick={() => setFullscreen(true)}
                className="gap-2"
                title="Fullscreen"
              >
                <Maximize2 className="h-4 w-4" />
              </Button>
              <ExportSettingsPopover
                settings={settings}
                onChange={setSettings}
              />
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={handleDownloadMd} className="gap-2">
                  <Download className="h-4 w-4" /> .md
                </Button>
                <Button variant="outline" onClick={handleExportHtml} className="gap-2">
                  <FileCode2 className="h-4 w-4" /> HTML
                </Button>
                <Button onClick={handleExportPdf} className="gap-2 glow-shadow">
                  <FileDown className="h-4 w-4" /> PDF
                </Button>
              </div>
            </div>
          </div>

          <div className="max-w-7xl mx-auto mt-5 grid sm:grid-cols-[2fr_1fr] gap-3">
            <Input
              value={docTitle}
              onChange={(event) => setDocTitle(event.target.value)}
              placeholder="Document title"
              className="glass border-border/60 font-display text-lg h-11"
            />
            <Input
              value={docAuthor}
              onChange={(event) => setDocAuthor(event.target.value)}
              placeholder="Author"
              className="glass border-border/60 h-11"
            />
          </div>
        </header>
      )}

      {fullscreen && (
        <header className="relative z-10 px-4 md:px-6 pt-4 pb-3 flex items-center justify-between gap-3 animate-fade-in">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <img src="/logo.png" alt="Pure Mark logo" className="h-5 w-5 rounded-md shrink-0" />
            <Input
              value={docTitle}
              onChange={(event) => setDocTitle(event.target.value)}
              placeholder="Document title"
              className="glass border-border/60 font-display h-9 max-w-md"
            />
            <span className="text-xs text-muted-foreground hidden sm:inline">
              {statusLabel}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={saveNow}
              className="gap-2"
            >
              <Save className="h-4 w-4" /> Save
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setShowPreviewInFs((value) => !value)}
              className="gap-2"
              title="Toggle preview"
            >
              {showPreviewInFs ? (
                <PanelRightClose className="h-4 w-4" />
              ) : (
                <PanelRightOpen className="h-4 w-4" />
              )}
            </Button>
            <HelpPopover />
            <ExportSettingsPopover
              settings={settings}
              onChange={setSettings}
            />
            <Button onClick={handleExportHtml} size="sm" variant="outline" className="gap-2">
              <FileCode2 className="h-4 w-4" /> HTML
            </Button>
            <Button onClick={handleExportPdf} size="sm" className="gap-2">
              <FileDown className="h-4 w-4" /> PDF
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setFullscreen(false)}
              title="Exit fullscreen"
            >
              <Minimize2 className="h-4 w-4" />
            </Button>
          </div>
        </header>
      )}

      {!fullscreen && (
        <div className="md:hidden px-6 pb-4 flex gap-2">
          <Button
            size="sm"
            variant={mobileView === "edit" ? "default" : "outline"}
            onClick={() => setMobileView("edit")}
            className="flex-1 gap-2"
          >
            <Pencil className="h-4 w-4" /> Editor
          </Button>
          <Button
            size="sm"
            variant={mobileView === "preview" ? "default" : "outline"}
            onClick={() => setMobileView("preview")}
            className="flex-1 gap-2"
          >
            <Eye className="h-4 w-4" /> Preview
          </Button>
        </div>
      )}

      <main
        className={`relative z-10 ${
          fullscreen ? "px-4 md:px-6 pb-4" : "px-6 md:px-10 pb-10"
        } animate-scale-in`}
      >
        <div
          className={`max-w-7xl mx-auto grid gap-4 ${gridClasses} ${containerHeight}`}
        >
          <section
            onDragEnter={(event) => {
              if (Array.from(event.dataTransfer.items ?? []).some((item) => item.type.startsWith("image/"))) {
                setIsDraggingImage(true);
              }
            }}
            onDragOver={(event) => {
              event.preventDefault();
              if (Array.from(event.dataTransfer.items ?? []).some((item) => item.type.startsWith("image/"))) {
                setIsDraggingImage(true);
              }
            }}
            onDragLeave={(event) => {
              if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
              setIsDraggingImage(false);
            }}
            onDrop={handleDrop}
            className={`${
              !fullscreen && mobileView === "edit" ? "flex" : "hidden"
            } md:flex glass rounded-3xl overflow-hidden flex-col min-h-0 relative ${
              isDraggingImage ? "ring-2 ring-primary/80 bg-primary/5" : ""
            }`}
          >
            <div className="px-5 py-3 border-b border-border/60 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-destructive/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-accent/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-primary/70" />
                <span className="ml-3 text-xs font-mono text-muted-foreground">
                  editor.md
                </span>
              </div>
              <div className="text-xs text-muted-foreground">
                {stats.wordCount} words · {stats.characterCount} characters
              </div>
            </div>

            <div className="px-3 py-2 border-b border-border/60 flex flex-wrap items-center gap-2 shrink-0">
              <ToolbarButton
                label="Bold"
                icon={<Bold className="h-4 w-4" />}
                onClick={() => wrapSelection("**")}
              />
              <ToolbarButton
                label="Italic"
                icon={<Italic className="h-4 w-4" />}
                onClick={() => wrapSelection("_")}
              />
              <ToolbarButton
                label="Heading"
                icon={<Heading1 className="h-4 w-4" />}
                onClick={() => prefixSelectedLines("# ")}
              />
              <ToolbarButton
                label="Bullets"
                icon={<List className="h-4 w-4" />}
                onClick={() => prefixSelectedLines("- ")}
              />
              <ToolbarButton
                label="Numbers"
                icon={<ListOrdered className="h-4 w-4" />}
                onClick={() => prefixSelectedLines("1. ")}
              />
              <ToolbarButton
                label="Link"
                icon={<Link2 className="h-4 w-4" />}
                onClick={insertLink}
              />
              <ToolbarButton
                label="Code"
                icon={<Code2 className="h-4 w-4" />}
                onClick={() => insertBlock("```\n__CONTENT__\n```", "const answer = 42;")}
              />
              <ToolbarButton
                label="Image"
                icon={<ImagePlus className="h-4 w-4" />}
                onClick={() => fileInputRef.current?.click()}
              />
              <span className="text-xs text-muted-foreground ml-auto">
                Drop images anywhere in the editor to embed them
              </span>
            </div>

            {isDraggingImage && (
              <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/80 backdrop-blur-sm pointer-events-none">
                <div className="rounded-2xl border border-primary/50 bg-card/90 px-6 py-4 text-center">
                  <div className="font-medium">Drop images to embed them</div>
                  <div className="text-xs text-muted-foreground mt-1">
                    They’ll be inserted as markdown image links for preview and PDF export.
                  </div>
                </div>
              </div>
            )}

            <textarea
              ref={textareaRef}
              value={markdown}
              onChange={(event) => setMarkdown(event.target.value)}
              onKeyDown={handleEditorKeyDown}
              spellCheck={false}
              wrap="soft"
              className="flex-1 min-h-0 w-full h-full bg-transparent resize-none p-4 sm:p-6 font-mono text-xs sm:text-[13px] leading-relaxed outline-none text-foreground placeholder:text-muted-foreground whitespace-pre-wrap break-words overflow-auto"
              placeholder="Start writing markdown…"
            />
          </section>

          {showPreviewDesktop && (
            <section
              className={`${
                !fullscreen && mobileView === "preview" ? "flex" : "hidden"
              } md:flex glass rounded-3xl overflow-hidden flex-col min-h-0`}
              onDoubleClick={jumpToEditorFromPreview}
            >
              <div className="px-5 py-3 border-b border-border/60 flex items-center justify-between shrink-0 gap-2">
                <div className="min-w-0 flex-1">
                  <div className="font-display text-sm truncate">
                    {docTitle || "Untitled Document"}
                  </div>
                  <div className="text-[10px] text-muted-foreground truncate">
                    {docAuthor ? `By ${docAuthor} · ` : ""}
                    {stats.wordCount} words · {stats.characterCount} characters
                  </div>
                </div>
                <span className="text-xs px-2 py-0.5 rounded-full bg-primary/15 text-primary capitalize shrink-0">
                  {theme}
                </span>
              </div>
              <div className="flex-1 min-h-0 overflow-auto p-4 sm:p-8">
                <div
                  className="md-preview break-words"
                  dangerouslySetInnerHTML={{
                    __html:
                      renderState.html ||
                      `<p class="text-muted-foreground">Nothing to preview yet.</p>`,
                  }}
                />
                {(renderState.error || renderState.hint) && (
                  <div className="mt-6 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm">
                    <div className="flex items-start gap-3">
                      <OctagonAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                      <div className="space-y-2">
                        <div className="font-medium text-amber-100">
                          Preview rendering hint
                        </div>
                        {renderState.error && (
                          <p className="text-amber-50/90">
                            {renderState.error}
                          </p>
                        )}
                        {renderState.hint && (
                          <>
                            <p className="text-amber-50/90">
                              {renderState.hint.message}
                            </p>
                            <div className="rounded-xl bg-black/20 p-3 font-mono text-xs text-amber-50/90 whitespace-pre-wrap break-words">
                              {renderState.hint.snippet}
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  );
};

function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatTime(value: Date) {
  return value.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function toFileName(value: string) {
  return (value || "document").trim().replace(/\s+/g, "-").replace(/[^\w-]/g, "") || "document";
}

function downloadFile(fileName: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
}

function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function normalizeMarkdownForPreview(markdown: string) {
  return closeUnclosedCodeFence(escapeUnmatchedInlineBackticks(markdown));
}

function closeUnclosedCodeFence(markdown: string) {
  const fenceCount = (markdown.match(/^```/gm) || []).length;
  if (fenceCount % 2 === 0) return markdown;
  return `${markdown}\n\`\`\``;
}

function escapeUnmatchedInlineBackticks(markdown: string) {
  return markdown
    .split("\n")
    .map((line) => {
      if (line.trim().startsWith("```")) return line;

      let result = "";
      for (let index = 0; index < line.length; ) {
        if (line[index] !== "`") {
          result += line[index];
          index += 1;
          continue;
        }

        let runLength = 1;
        while (line[index + runLength] === "`") {
          runLength += 1;
        }

        if (runLength >= 3) {
          result += "`".repeat(runLength);
          index += runLength;
          continue;
        }

        const marker = "`".repeat(runLength);
        const nextIndex = line.indexOf(marker, index + runLength);

        if (nextIndex === -1) {
          result += "&#96;".repeat(runLength);
        } else {
          result += marker;
        }

        index += runLength;
      }

      return result;
    })
    .join("\n");
}

function getRenderHint(markdown: string) {
  const codeFenceHint = getUnclosedCodeFenceHint(markdown);
  if (codeFenceHint) return codeFenceHint;

  return null;
}

function getUnclosedCodeFenceHint(markdown: string) {
  const lines = markdown.split("\n");
  let openFenceLine: number | null = null;

  lines.forEach((line, index) => {
    if (line.trim().startsWith("```")) {
      openFenceLine = openFenceLine === null ? index + 1 : null;
    }
  });

  if (openFenceLine === null) return null;

  return {
    message: `Possible render issue near line ${openFenceLine}: this code fence looks unclosed, so everything after it may not render the way you expect.`,
    snippet: buildSnippetFromLine(lines, openFenceLine),
  };
}

function buildParserErrorHint(markdown: string) {
  const lines = markdown.split("\n");
  const startLine = Math.max(1, lines.length - 7);

  return {
    message: "The preview failed near the end of the document. Check this last section:",
    snippet: buildSnippetFromLine(lines, startLine),
  };
}

function buildSnippetFromLine(lines: string[], startLine: number) {
  const startIndex = Math.max(0, startLine - 1);
  const endIndex = Math.min(lines.length, startIndex + 8);

  return lines
    .slice(startIndex, endIndex)
    .map((line, index) => `${startIndex + index + 1}: ${line}`)
    .join("\n");
}

function buildPdfExportDocument({
  title,
  author,
  date,
  content,
}: {
  title: string;
  author: string;
  date: string;
  content: string;
}) {
  const wrapper = document.createElement("div");
  wrapper.style.background = "#ffffff";
  wrapper.style.color = "#111111";
  wrapper.style.fontFamily = "'Space Grotesk', Arial, sans-serif";
  wrapper.style.padding = "36px 42px 24px";
  wrapper.style.width = "794px";
  wrapper.style.wordBreak = "normal";
  wrapper.style.overflowWrap = "break-word";

  const style = document.createElement("style");
  style.textContent = `
    .pdf-export {
      color: #111111;
      background: #ffffff;
      font-family: 'Space Grotesk', Arial, sans-serif;
      line-height: 1.7;
      font-size: 14px;
    }
    .pdf-export * {
      box-sizing: border-box;
    }
    .pdf-export-header {
      margin-bottom: 28px;
      padding-bottom: 14px;
      border-bottom: 1.5px solid #111111;
      break-inside: avoid-page;
      page-break-inside: avoid;
      break-after: avoid-page;
      page-break-after: avoid;
    }
    .pdf-export-title {
      font-family: 'Instrument Serif', Georgia, serif;
      font-size: 30px;
      line-height: 1.12;
      margin: 0;
      color: #111111;
    }
    .pdf-export-meta {
      margin-top: 8px;
      font-size: 12px;
      color: #444444;
    }
    .pdf-export-body h1,
    .pdf-export-body h2,
    .pdf-export-body h3,
    .pdf-export-body h4 {
      font-family: 'Instrument Serif', Georgia, serif;
      color: #111111;
      margin: 1.2em 0 0.45em;
      line-height: 1.2;
      page-break-after: avoid;
      break-after: avoid-page;
      break-inside: avoid-page;
      page-break-inside: avoid;
    }
    .pdf-export-body > * {
      break-inside: auto;
      page-break-inside: auto;
      orphans: 3;
      widows: 3;
    }
    .pdf-block {
      break-inside: avoid-page;
      page-break-inside: avoid;
    }
    .pdf-export-body h1 { font-size: 28px; }
    .pdf-export-body h2 { font-size: 22px; }
    .pdf-export-body h3 { font-size: 18px; }
    .pdf-export-body p,
    .pdf-export-body ul,
    .pdf-export-body ol,
    .pdf-export-body blockquote,
    .pdf-export-body pre,
    .pdf-export-body table {
      margin: 0.8em 0;
      color: #111111;
    }
    .pdf-export-body ul,
    .pdf-export-body ol {
      padding-left: 1.35em;
    }
    .pdf-export-body li {
      margin: 0.28em 0;
    }
    .pdf-export-body a {
      color: #111111;
      text-decoration: underline;
    }
    .pdf-export-body code {
      font-family: 'JetBrains Mono', Consolas, monospace;
      background: #f1f1f1;
      color: #111111;
      padding: 0.12em 0.38em;
      border-radius: 4px;
      font-size: 0.92em;
    }
    .pdf-export-body pre {
      background: #f7f7f7;
      border: 1px solid #d9d9d9;
      border-radius: 10px;
      padding: 14px 16px;
      overflow: hidden;
      white-space: pre-wrap;
      word-break: break-word;
      page-break-inside: avoid;
    }
    .pdf-export-body pre code {
      background: transparent;
      padding: 0;
      border-radius: 0;
      display: block;
      white-space: pre-wrap;
      word-break: break-word;
    }
    .pdf-export-body blockquote {
      border-left: 3px solid #444444;
      padding-left: 14px;
      color: #333333;
      font-style: italic;
    }
    .pdf-export-body img {
      max-width: 100%;
      height: auto;
      border-radius: 10px;
      page-break-inside: avoid;
    }
    .pdf-export-body hr {
      border: 0;
      border-top: 1px solid #d9d9d9;
      margin: 1.6em 0;
    }
    .pdf-export-body table {
      width: 100%;
      border-collapse: collapse;
      page-break-inside: avoid;
    }
    .pdf-export-body th,
    .pdf-export-body td {
      border: 1px solid #cfcfcf;
      padding: 8px 10px;
      text-align: left;
      vertical-align: top;
    }
    .pdf-export-body th {
      background: #f3f3f3;
    }
  `;

  wrapper.appendChild(style);
  const exportRoot = document.createElement("div");
  exportRoot.className = "pdf-export";

  const exportHeader = document.createElement("div");
  exportHeader.className = "pdf-export-header";
  exportHeader.innerHTML = `
    <h1 class="pdf-export-title">${escapeHtml(title)}</h1>
    <div class="pdf-export-meta">${
      author ? `By ${escapeHtml(author)} · ` : ""
    }${escapeHtml(date)}</div>
  `;
  exportRoot.appendChild(exportHeader);

  const exportBody = document.createElement("div");
  exportBody.className = "pdf-export-body";

  const contentHolder = document.createElement("div");
  contentHolder.innerHTML = content;
  Array.from(contentHolder.children).forEach((child) => {
    const element = child as HTMLElement;
    if (["H1", "H2", "H3", "H4", "PRE", "BLOCKQUOTE", "TABLE"].includes(element.tagName)) {
      element.classList.add("pdf-block");
    }
    exportBody.appendChild(element);
  });

  exportRoot.appendChild(exportBody);
  wrapper.appendChild(exportRoot);

  return wrapper;
}

function createPdfExportHost(wrapper: HTMLDivElement) {
  const host = document.createElement("div");
  host.style.position = "fixed";
  host.style.left = "-10000px";
  host.style.top = "0";
  host.style.width = "794px";
  host.style.pointerEvents = "none";
  host.style.opacity = "0";
  host.style.zIndex = "-1";
  host.appendChild(wrapper);
  return host;
}

function isolatePdfClone(clonedDocument: Document) {
  const overlay = clonedDocument.querySelector(".html2pdf__overlay");
  const container = clonedDocument.querySelector(".html2pdf__container");
  const exportNode = overlay ?? container;

  if (exportNode) {
    clonedDocument.body.replaceChildren(exportNode);
  }

  clonedDocument.documentElement.style.background = "#ffffff";
  clonedDocument.documentElement.style.color = "#111111";
  clonedDocument.body.style.background = "#ffffff";
  clonedDocument.body.style.color = "#111111";
}

function buildStandaloneHtml({
  title,
  author,
  content,
  theme,
  includeBackground,
}: {
  title: string;
  author: string;
  content: string;
  theme: string;
  includeBackground: boolean;
}) {
  const palette = {
    aurora: { bg: "#090911", fg: "#f3ebff", surface: "#121220", border: "#2d2d46", accent: "#b162ff", link: "#66e3ff" },
    sunset: { bg: "#160d0a", fg: "#fff4eb", surface: "#211311", border: "#4b302b", accent: "#ff7b54", link: "#ffd166" },
    forest: { bg: "#08100b", fg: "#eefcef", surface: "#122017", border: "#294233", accent: "#37c871", link: "#4ce0c0" },
    ocean: { bg: "#08111a", fg: "#edf8ff", surface: "#112130", border: "#2d4f66", accent: "#2bc3ff", link: "#70f0ff" },
    rose: { bg: "#140a10", fg: "#fff0f7", surface: "#24121b", border: "#4b2c39", accent: "#ff5ea8", link: "#ff9f6e" },
    paper: { bg: "#faf7ef", fg: "#1b1b1b", surface: "#ffffff", border: "#ded6c6", accent: "#1f2937", link: "#b45309" },
    cyber: { bg: "#0a0612", fg: "#d7fff6", surface: "#161024", border: "#3e2c5d", accent: "#00ffbf", link: "#ff59f8" },
  } as const;

  const colors = palette[theme as keyof typeof palette] ?? palette.aurora;
  const pageBg = includeBackground ? colors.bg : "#ffffff";
  const pageFg = includeBackground ? colors.fg : "#111111";
  const cardBg = includeBackground ? colors.surface : "#ffffff";
  const border = includeBackground ? colors.border : "#dddddd";

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(title || "Pure Mark Document")}</title>
    <style>
      :root {
        color-scheme: ${theme === "paper" || !includeBackground ? "light" : "dark"};
      }
      * { box-sizing: border-box; }
      body {
        margin: 0;
        padding: 48px 20px;
        background: ${pageBg};
        color: ${pageFg};
        font-family: Inter, Arial, sans-serif;
      }
      .page {
        max-width: 920px;
        margin: 0 auto;
        background: ${cardBg};
        border: 1px solid ${border};
        border-radius: 24px;
        padding: 48px;
        box-shadow: 0 24px 80px rgba(0, 0, 0, 0.18);
      }
      .meta {
        margin-bottom: 32px;
        padding-bottom: 20px;
        border-bottom: 2px solid ${colors.accent};
      }
      h1, h2, h3, h4 {
        line-height: 1.2;
        margin: 1.2em 0 0.45em;
      }
      h1:first-child, h2:first-child, h3:first-child { margin-top: 0; }
      p, ul, ol, blockquote, pre, table {
        margin: 0.9em 0;
      }
      a { color: ${colors.link}; }
      code {
        background: rgba(127, 127, 127, 0.12);
        padding: 0.15em 0.4em;
        border-radius: 6px;
        font-family: "JetBrains Mono", Consolas, monospace;
      }
      pre {
        overflow-x: auto;
        padding: 16px;
        border-radius: 16px;
        border: 1px solid ${border};
        background: rgba(127, 127, 127, 0.10);
      }
      pre code {
        padding: 0;
        background: transparent;
      }
      blockquote {
        border-left: 4px solid ${colors.accent};
        padding-left: 16px;
        opacity: 0.9;
      }
      img {
        max-width: 100%;
        border-radius: 16px;
      }
      table {
        width: 100%;
        border-collapse: collapse;
      }
      th, td {
        border: 1px solid ${border};
        padding: 10px 12px;
      }
      th {
        text-align: left;
        background: rgba(127, 127, 127, 0.08);
      }
      @media (max-width: 720px) {
        body { padding: 20px 12px; }
        .page { padding: 24px 18px; }
      }
    </style>
  </head>
  <body>
    <main class="page">
      <header class="meta">
        <h1>${escapeHtml(title || "Untitled Document")}</h1>
        <p>${author ? `By ${escapeHtml(author)} · ` : ""}${new Date().toLocaleDateString()}</p>
      </header>
      <article>${content}</article>
    </main>
  </body>
</html>`;
}

const ToolbarButton = ({
  label,
  icon,
  onClick,
}: {
  label: string;
  icon: ReactNode;
  onClick: () => void;
}) => (
  <Button
    type="button"
    size="sm"
    variant="ghost"
    onClick={onClick}
    className="h-8 gap-2 px-2"
    title={label}
  >
    {icon}
    <span className="hidden sm:inline">{label}</span>
  </Button>
);

const ShortcutGroup = ({
  title,
  icon,
  items,
}: {
  title: string;
  icon: ReactNode;
  items: { action: string; shortcut: string }[];
}) => (
  <div className="rounded-2xl border border-border/60 bg-background/20 p-3">
    <div className="flex items-center gap-2 text-sm font-medium">
      {icon}
      {title}
    </div>
    <div className="mt-3 space-y-2">
      {items.map((item) => (
        <div key={`${title}-${item.action}`} className="flex items-center justify-between gap-3 text-xs">
          <span className="text-muted-foreground">{item.action}</span>
          <code className="rounded bg-secondary px-2 py-1 text-foreground">{item.shortcut}</code>
        </div>
      ))}
    </div>
  </div>
);

const HelpPopover = () => (
  <Popover>
    <PopoverTrigger asChild>
      <Button size="sm" variant="outline" className="gap-2" title="Workspace help">
        <CircleHelp className="h-4 w-4" />
      </Button>
    </PopoverTrigger>
    <PopoverContent className="w-[360px] glass" align="end">
      <div className="space-y-4">
        <div className="rounded-2xl border border-border/60 bg-background/20 p-4">
          <div className="flex items-center gap-2 text-sm font-medium">
            <ShieldAlert className="h-4 w-4 text-primary" />
            Workspace Instructions
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            Use the editor for markdown authoring, preview, export, and image embedding.
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            Right-click and common inspect shortcuts are disabled on this page as a best-effort client-side restriction.
          </p>
        </div>

        <div className="rounded-2xl border border-border/60 bg-background/20 p-4">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Command className="h-4 w-4 text-primary" />
            Keyboard Shortcuts
          </div>
          <div className="mt-3 grid gap-3">
            <ShortcutGroup
              title="Mac"
              icon={<Command className="h-4 w-4 text-primary" />}
              items={[
                { action: "Undo", shortcut: "⌘ Z" },
                { action: "Redo", shortcut: "⌘ Shift Z" },
                { action: "Save now", shortcut: "Use button" },
                { action: "Indent", shortcut: "Tab" },
              ]}
            />
            <ShortcutGroup
              title="Windows"
              icon={<Monitor className="h-4 w-4 text-primary" />}
              items={[
                { action: "Undo", shortcut: "Ctrl Z" },
                { action: "Redo", shortcut: "Ctrl Y / Ctrl Shift Z" },
                { action: "Save now", shortcut: "Use button" },
                { action: "Indent", shortcut: "Tab" },
              ]}
            />
          </div>
        </div>
      </div>
    </PopoverContent>
  </Popover>
);

const ExportSettingsPopover = ({
  settings,
  onChange,
}: {
  settings: ExportSettings;
  onChange: (s: ExportSettings) => void;
}) => {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button size="sm" variant="outline" className="gap-2" title="Export settings">
          <Settings2 className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 glass" align="end">
        <div className="space-y-4">
          <div>
            <h4 className="font-display text-base mb-1">Export settings</h4>
            <p className="text-xs text-muted-foreground">
              Configure your PDF output
            </p>
          </div>

          <div className="space-y-2">
            <Label className="text-xs">Page size</Label>
            <Select
              value={settings.pageSize}
              onValueChange={(v) =>
                onChange({ ...settings, pageSize: v as PageSize })
              }
            >
              <SelectTrigger className="h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="a4">A4</SelectItem>
                <SelectItem value="letter">Letter</SelectItem>
                <SelectItem value="legal">Legal</SelectItem>
                <SelectItem value="a3">A3</SelectItem>
                <SelectItem value="a5">A5</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label className="text-xs">Orientation</Label>
            <Select
              value={settings.orientation}
              onValueChange={(v) =>
                onChange({
                  ...settings,
                  orientation: v as "portrait" | "landscape",
                })
              }
            >
              <SelectTrigger className="h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="portrait">Portrait</SelectItem>
                <SelectItem value="landscape">Landscape</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between">
              <Label className="text-xs">Margin</Label>
              <span className="text-xs text-muted-foreground">
                {settings.margin}mm
              </span>
            </div>
            <Slider
              value={[settings.margin]}
              min={0}
              max={40}
              step={1}
              onValueChange={([v]) => onChange({ ...settings, margin: v })}
            />
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-border/60">
            <div>
              <Label className="text-sm">Theme background</Label>
              <p className="text-[11px] text-muted-foreground">
                Include themed colors in PDF
              </p>
            </div>
            <Switch
              checked={settings.includeBackground}
              onCheckedChange={(c) =>
                onChange({ ...settings, includeBackground: c })
              }
            />
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
};
