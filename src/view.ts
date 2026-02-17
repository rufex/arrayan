import {
  ItemView,
  MarkdownView,
  Notice,
  WorkspaceLeaf,
  debounce,
} from "obsidian";
import type { Highlight } from "./types";
import { MarkdownFile } from "./markdown-file";
import type Arrayan from "./main";

export const HIGHLIGHTS_VIEW_TYPE = "arrayan-highlights-view";

export class HighlightsView extends ItemView {
  private currentHighlights: Highlight[] = [];
  private debouncedRefreshContent: () => void;
  private targetView: MarkdownView | null = null;
  private plugin: Arrayan;

  constructor(leaf: WorkspaceLeaf, plugin: Arrayan) {
    super(leaf);
    this.plugin = plugin;
    this.debouncedRefreshContent = debounce(
      () => this.refreshContent(),
      300,
      true,
    );
  }

  getViewType(): string {
    return HIGHLIGHTS_VIEW_TYPE;
  }

  getDisplayText(): string {
    return "Highlights";
  }

  getIcon(): string {
    return "highlighter";
  }

  protected async onOpen(): Promise<void> {
    this.buildContainer();
    this.refreshContent();
  }

  protected async onClose(): Promise<void> {}

  scheduleRefresh(): void {
    this.debouncedRefreshContent();
  }

  immediateRefresh(): void {
    this.refreshContent();
  }

  private buildContainer(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("arrayan-highlights-container");
    contentEl.createEl("div", {
      cls: "arrayan-highlights-header",
      text: "Highlights",
    });
    contentEl.createEl("div", { cls: "arrayan-highlights-list" });
  }

  private findAnyMarkdownView(): MarkdownView | null {
    for (const leaf of this.app.workspace.getLeavesOfType("markdown")) {
      if (leaf.view instanceof MarkdownView) {
        return leaf.view;
      }
    }

    return null;
  }

  private refreshContent(): void {
    const listEl = this.contentEl.querySelector<HTMLElement>(
      ".arrayan-highlights-list",
    );
    if (!listEl) return;

    // getActiveViewOfType returns null when our panel has focus.
    // Fall back to the last known view, then to any open markdown leaf.
    const view =
      this.app.workspace.getActiveViewOfType(MarkdownView) ??
      this.targetView ??
      this.findAnyMarkdownView();

    if (!view) {
      this.renderEmptyState(listEl, "No markdown file open.");
      this.currentHighlights = [];
      this.targetView = null;
      this.plugin.updateStatusBar(0);
      return;
    }

    const markdownFile = new MarkdownFile(view.editor.getValue());
    const highlights = markdownFile.extractHighlights();

    if (highlights.length === 0) {
      this.renderEmptyState(listEl, "No highlights found.");
      this.currentHighlights = [];
      this.targetView = null;
      this.plugin.updateStatusBar(0);
      return;
    }

    if (this.highlightsEqual(this.currentHighlights, highlights)) return;

    this.currentHighlights = highlights;
    this.targetView = view;
    this.renderList(listEl, highlights);
    this.plugin.updateStatusBar(highlights.length);
  }

  private renderEmptyState(listEl: HTMLElement, message: string): void {
    listEl.empty();
    listEl.createEl("div", { cls: "arrayan-empty-state", text: message });
  }

  private renderList(listEl: HTMLElement, highlights: Highlight[]): void {
    listEl.empty();
    for (const highlight of highlights) {
      const firstLine = highlight.text.split("\n")[0] ?? highlight.text;
      const btn = listEl.createEl("button", {
        cls: "arrayan-highlight-item",
        text: firstLine,
        title: highlight.text,
      });
      const capturedOffset = highlight.charOffset;
      btn.addEventListener("click", () => {
        if (!this.targetView) {
          new Notice("No active editor to navigate to.");
          return;
        }
        MarkdownFile.navigateToHighlight(this.targetView, capturedOffset);
      });
    }
  }

  private highlightsEqual(a: Highlight[], b: Highlight[]): boolean {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      const ai = a[i];
      const bi = b[i];
      if (ai === undefined || bi === undefined) return false;
      if (ai.text !== bi.text || ai.charOffset !== bi.charOffset) return false;
    }
    return true;
  }
}
