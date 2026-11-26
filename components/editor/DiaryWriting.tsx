"use client";

import { forwardRef, memo, useCallback, useEffect, useImperativeHandle, useRef } from "react";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Highlight from "@tiptap/extension-highlight";
import { Dateline, DatelineGuard, InkSettle } from "@/lib/editor/extensions";
import { docFromEntries, entriesFromDoc, withToday } from "@/lib/editor/doc";
import { paginate, type Block } from "@/lib/paginate/paginate";
import type { Entry } from "@/lib/sync/useEntrySync";
import {
  CONTENT_H,
  CONTENT_LEFT,
  CONTENT_TOP,
  CONTENT_W,
  FIRST_WRITING_PAGE,
  LINE_GAP,
  LINES_PER_PAGE,
  PAGE_W,
} from "@/components/book/pages";
import { FormatBubble } from "./FormatBubble";

export type WritingHandle = {
  html: () => string;
  entries: () => Entry[];
  focusEnd: () => void;
  editor: () => Editor | null;
};

export type WritingProps = {
  initial: Entry[];
  /** Stage x of the spine (0 in single-page mode). */
  spineX: number;
  /** Which writing pages are on screen: page indexes into the book. */
  visiblePages: number[];
  scale: number;
  hidden: boolean;
  onChange: (entries: Entry[]) => void;
  /** The caret moved to a page that isn't on screen. */
  onCaretPage: (pageIndex: number) => void;
  /** Number of writing pages the text needs (from paginate()). */
  onPageCount: (writingPages: number) => void;
  onType?: () => void;
};

/** Top-level blocks → lines, for paginate(). Uses the live column layout. */
function measureBlocks(root: HTMLElement, scale: number): Block[] {
  const blocks: Block[] = [];
  for (const el of Array.from(root.children) as HTMLElement[]) {
    let h = 0;
    for (const r of Array.from(el.getClientRects())) h += r.height / scale;
    const isDate = el.classList.contains("dateline");
    const isHeading = el.tagName === "H2";
    blocks.push({
      lines: Math.max(1, Math.round(h / LINE_GAP)),
      keepTogether: isDate || isHeading,
      keepWithNext: isDate || isHeading,
    });
  }
  return blocks;
}

/**
 * The live, editable text. One editor, laid out in CSS columns: column k is
 * writing page k. It's positioned so the columns for the pages on screen
 * sit exactly in those pages' writing areas, and clipped to them.
 */
export const DiaryWriting = forwardRef<WritingHandle, WritingProps>(function DiaryWriting(
  { initial, spineX, visiblePages, scale, hidden, onChange, onCaretPage, onPageCount, onType },
  ref,
) {
  const changeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const measureTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const visibleRef = useRef(visiblePages);
  visibleRef.current = visiblePages;
  const scaleRef = useRef(scale);
  scaleRef.current = scale;
  const cbs = useRef({ onChange, onCaretPage, onPageCount, onType });
  cbs.current = { onChange, onCaretPage, onPageCount, onType };

  const checkCaret = useCallback((editor: Editor) => {
    if (!editor.isFocused) return;
    const dom = editor.view.dom as HTMLElement;
    try {
      const at = editor.view.coordsAtPos(editor.state.selection.head);
      const box = dom.getBoundingClientRect();
      const x = (at.left - box.left) / scaleRef.current;
      const col = Math.max(0, Math.floor((x + (PAGE_W - CONTENT_W) / 2) / PAGE_W));
      const page = FIRST_WRITING_PAGE + col;
      if (!visibleRef.current.includes(page)) cbs.current.onCaretPage(page);
    } catch {
      /* position not rendered yet */
    }
  }, []);

  const measure = useCallback((editor: Editor) => {
    clearTimeout(measureTimer.current);
    measureTimer.current = setTimeout(() => {
      const layout = paginate(measureBlocks(editor.view.dom as HTMLElement, scaleRef.current), LINES_PER_PAGE);
      cbs.current.onPageCount(layout.pageCount);
    }, 120);
  }, []);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        blockquote: false,
        bold: false,
        italic: false,
        code: false,
        codeBlock: false,
        bulletList: false,
        orderedList: false,
        listItem: false,
        listKeymap: false,
        horizontalRule: false,
        link: false,
        trailingNode: false,
        dropcursor: false,
        heading: { levels: [2] },
      }),
      Highlight,
      Dateline,
      DatelineGuard,
      InkSettle,
    ],
    content: docFromEntries(withToday(initial)),
    editorProps: {
      attributes: {
        class: "dd-flow",
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": "Your diary. Write anything.",
        spellcheck: "false",
        autocapitalize: "sentences",
      },
    },
    onCreate: ({ editor }) => measure(editor),
    onUpdate: ({ editor }) => {
      cbs.current.onType?.();
      measure(editor);
      clearTimeout(changeTimer.current);
      changeTimer.current = setTimeout(() => cbs.current.onChange(entriesFromDoc(editor.getJSON())), 1200);
      requestAnimationFrame(() => checkCaret(editor));
    },
    onSelectionUpdate: ({ editor }) => requestAnimationFrame(() => checkCaret(editor)),
  });

  useImperativeHandle(
    ref,
    () => ({
      html: () => editor?.getHTML() ?? "",
      entries: () => (editor ? entriesFromDoc(editor.getJSON()) : []),
      focusEnd: () => editor?.commands.focus("end"),
      editor: () => editor,
    }),
    [editor],
  );

  // Flush the pending debounce when unmounting.
  useEffect(
    () => () => {
      clearTimeout(changeTimer.current);
      clearTimeout(measureTimer.current);
    },
    [],
  );

  // Where to put the text: the first visible writing page's column goes in that page's writing area.
  const firstVisible = Math.min(...visiblePages);
  const firstCol = firstVisible - FIRST_WRITING_PAGE;
  const firstPageLeft = visiblePages.length === 2 ? 0 : spineX; // spread: left page at x=0
  const flowLeft = firstPageLeft + CONTENT_LEFT - firstCol * PAGE_W;

  // Clip to the visible pages' writing areas (spread: both pages).
  const clipLeft = firstPageLeft;
  const clipWidth = visiblePages.length * PAGE_W;

  return (
    <div
      className="absolute dd-wobble"
      style={{
        left: clipLeft,
        top: CONTENT_TOP,
        width: clipWidth,
        height: CONTENT_H + 8,
        overflow: "clip",
        opacity: hidden ? 0 : 1,
        pointerEvents: hidden ? "none" : "auto",
        zIndex: 5,
      }}
      onClick={(e) => {
        // A click on blank paper below the text: continue writing at the end.
        if (editor && e.target === e.currentTarget) editor.commands.focus("end");
      }}
    >
      <div className="absolute top-0" style={{ left: flowLeft - clipLeft }}>
        <EditorContent editor={editor} />
      </div>
      {editor && <FormatBubble editor={editor} />}
    </div>
  );
});

/** A frozen copy of the text, showing one page's column. Used on pages that are mid-turn. */
export const ReadOnlyColumn = memo(function ReadOnlyColumn({ html, pageIndex }: { html: string; pageIndex: number }) {
  const col = pageIndex - FIRST_WRITING_PAGE;
  if (col < 0) return null;
  return (
    <div className="absolute dd-wobble" style={{ left: CONTENT_LEFT, top: CONTENT_TOP, width: CONTENT_W, height: CONTENT_H + 8, overflow: "clip" }}>
      <div className="absolute top-0" style={{ left: -col * PAGE_W }}>
        <div className="dd-flow" aria-hidden dangerouslySetInnerHTML={{ __html: html }} />
      </div>
    </div>
  );
});
