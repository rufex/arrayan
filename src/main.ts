import { Plugin, WorkspaceLeaf } from "obsidian";
import { HighlightsView, HIGHLIGHTS_VIEW_TYPE } from "./view";

export default class Arrayan extends Plugin {
  private statusBarItem!: HTMLElement;

  async onload() {
    this.registerStatusBarItem();

    this.registerView(
      HIGHLIGHTS_VIEW_TYPE,
      (leaf: WorkspaceLeaf) => new HighlightsView(leaf, this),
    );

    this.addRibbonIcon("highlighter", "Show highlights", () => {
      void this.activateView();
    });

    this.addCommand({
      id: "show-highlights-panel",
      name: "Show highlights panel",
      callback: () => void this.activateView(),
    });

    // Live update on keystrokes, but debounce to avoid excessive refreshes.
    this.registerEvent(
      this.app.workspace.on("editor-change", () => {
        this.getHighlightsView()?.scheduleRefresh();
      }),
    );

    // Immediate refresh when the user switches files.
    // Skip when focus moves to the panel itself to avoid clearing the list.
    this.registerEvent(
      this.app.workspace.on("active-leaf-change", (leaf) => {
        if (leaf?.view instanceof HighlightsView) return;
        this.getHighlightsView()?.immediateRefresh();
      }),
    );
  }

  private async activateView(): Promise<void> {
    const existing = this.app.workspace.getLeavesOfType(HIGHLIGHTS_VIEW_TYPE);
    if (existing.length > 0) {
      await this.app.workspace.revealLeaf(existing[0]!);
      return;
    }

    const leaf = this.app.workspace.getRightLeaf(false);
    if (!leaf) return;

    await leaf.setViewState({ type: HIGHLIGHTS_VIEW_TYPE, active: true });
    await this.app.workspace.revealLeaf(leaf);
  }

  private getHighlightsView(): HighlightsView | null {
    const leaf = this.app.workspace.getLeavesOfType(HIGHLIGHTS_VIEW_TYPE)[0];
    if (!leaf) return null;

    return leaf.view instanceof HighlightsView ? leaf.view : null;
  }

  private registerStatusBarItem(): void {
    this.statusBarItem = this.addStatusBarItem();
    this.statusBarItem.addClass("mod-clickable");
    this.statusBarItem.setText("0 highlights");
    this.statusBarItem.addEventListener("click", () => {
      void this.activateView();
    });
  }

  updateStatusBar(count: number): void {
    const label = count === 1 ? "1 highlight" : `${count} highlights`;
    this.statusBarItem.setText(label);
  }
}
