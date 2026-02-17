import { MarkdownView, Notice } from "obsidian";
import type { Highlight } from "./types";

const FRONTMATTER_REGEX = /^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/;

// Matches ==highlight== and also unclosed ==highlight== that spans lines.
// (?!=) prevents matching ===. \S requires a non-space after opening ==.
// (?!\n\n) stops the content at a blank line (paragraph break).
// Closing == is consumed; blank line / end-of-string is a zero-width lookahead.
const HIGHLIGHT_REGEX = /==(?!=)(\S(?:(?!\n\n)[\s\S])*?)(?:==|(?=\n\n|$))/g;

export class MarkdownFile {
  constructor(public content: string) {
    this.content = content;
  }

  extractHighlights(): Highlight[] {
    const { body, offset } = this.stripFrontmatter(this.content);

    // Must reset lastIndex — module-level /g regex is stateful across calls
    HIGHLIGHT_REGEX.lastIndex = 0;
    let match: RegExpExecArray | null;
    const highlights: Highlight[] = [];

    while ((match = HIGHLIGHT_REGEX.exec(body)) !== null) {
      highlights.push({
        text: match[1] ?? "",
        charOffset: offset + match.index,
      });
    }
    return highlights;
  }

  static navigateToHighlight(view: MarkdownView, charOffset: number): void {
    if (view.getMode() === "preview") {
      new Notice("Switch to source mode to navigate to this highlight.");
      return;
    }
    const pos = view.editor.offsetToPos(charOffset);
    view.editor.setCursor(pos);
    view.editor.scrollIntoView({ from: pos, to: pos }, true);
  }

  /** Removes YAML frontmatter from the content and returns the body along with the offset of the body start. */
  private stripFrontmatter(content: string): { body: string; offset: number } {
    const match = FRONTMATTER_REGEX.exec(content);
    if (match) {
      return { body: content.slice(match[0].length), offset: match[0].length };
    }
    return { body: content, offset: 0 };
  }
}
