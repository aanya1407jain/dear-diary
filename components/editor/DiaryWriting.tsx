"use client";

import { forwardRef, memo, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Highlight from "@tiptap/extension-highlight";
import { Color, FontFamily, TextStyle } from "@tiptap/extension-text-style";
import { Dateline, DatelineClick, DatelineGuard, InkSettle, PageBreak } from "@/lib/editor/extensions";
import { docFromEntries, entriesFromDoc, withToday } from "@/lib/editor/doc";
import { paginate, type Block } from "@/lib/paginate/paginate";
import type { Entry } from "@/lib/sync/useEntrySync";
import { FIRST_WRITING_PAGE } from "@/components/book/pages";
import { useGeometry, type Geometry } from "@/lib/book/geometry";
import { FormatBubble } from "./FormatBubble";

/** A day's entry and the book page it starts on. */
export type EntryPlace = { uid: string; date: string; page: number; endPage: number };
export type DiaryLayout = { writingPages: number; entries: EntryPlace[] };

export type WritingHandle = {
  html: () => string;
  entries: () => Entry[];
  focusEnd: () => void;
  /** Book page that a document position is laid out on. */
  pageOf: (pos: number) => number | null;
  /** Remove one day's entry from the document (tear out / burn). */
  removeEntry: (uid: string) => void;
  /** Set the mood sticker on the date line at `pos`. */
  setMood: (pos: number, mood: string | null) => void;
  /** Start a fresh page after the caret (or at the end). */
  newPage: () => void;
  editor: () => Editor | null;
};

export type WritingProps = {
  /** Called once, when the editor is created, for the entries to start with. */
  getInitial: () => Entry[];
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
  /** Where things landed after layout: page count + each day's first page. */
  onLayout: (layout: DiaryLayout) => void;
  /** Each new day starts on a fresh page. */
  newDayNewPage?: boolean;
  /** Pages currently holding writing (so taps on blank pages after them can start a new page there). */
  writingPages?: number;
  onType?: () => void;
};

/** Top-level blocks → lines, for paginate(). Uses the live column layout. */
function measureBlocks(root: HTMLElement, scale: number, lineGap: number, newDayNewPage: boolean): Block[] {
  const blocks: Block[] = [];
  for (const el of Array.from(root.children) as HTMLElement[]) {
    let h = 0;
    for (const r of Array.from(el.getClientRects())) h += r.height / scale;
    const isDate = el.classList.contains("dateline");
    const isHeading = el.tagName === "H2";
    if (el.classList.contains("page-break")) {
      blocks.push({ lines: 0, newPage: true });
      continue;
    }
    blocks.push({
      newPage: isDate && newDayNewPage && blocks.length > 0,
      lines: Math.max(1, Math.round(h / lineGap)),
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
  { getInitial, spineX, visiblePages, scale, hidden, onChange, onCaretPage, onLayout, onType, newDayNewPage = true, writingPages = 1 },
  ref,
) {
  const g = useGeometry();
  // Asked for once, right when the editor is made, so it is never an old copy.
  const [initialEntries] = useState(getInitial);
  const newDayRef = useRef(newDayNewPage);
  newDayRef.current = newDayNewPage;
  const geoRef = useRef<Geometry>(g);
  geoRef.current = g;
  const changeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const measureTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const visibleRef = useRef(visiblePages);
  visibleRef.current = visiblePages;
  const scaleRef = useRef(scale);
  scaleRef.current = scale;
  const cbs = useRef({ onChange, onCaretPage, onLayout, onType });
  cbs.current = { onChange, onCaretPage, onLayout, onType };

  const checkCaret = useCallback((editor: Editor) => {
    if (!editor.view.hasFocus()) return;
    const dom = editor.view.dom as HTMLElement;
    try {
      const at = editor.view.coordsAtPos(editor.state.selection.head);
      const box = dom.getBoundingClientRect();
      const x = (at.left - box.left) / scaleRef.current;
      const { W, contentW } = geoRef.current;
      const col = Math.max(0, Math.floor((x + (W - contentW) / 2) / W));
      const page = FIRST_WRITING_PAGE + col;
      if (!visibleRef.current.includes(page)) cbs.current.onCaretPage(page);
    } catch {
      /* position not rendered yet */
    }
  }, []);

  const measure = useCallback((editor: Editor) => {
    clearTimeout(measureTimer.current);
    measureTimer.current = setTimeout(() => {
      const geo = geoRef.current;
      const root = editor.view.dom as HTMLElement;
      const layout = paginate(measureBlocks(root, scaleRef.current, geo.lineGap, newDayRef.current), geo.lines);
      const entries: EntryPlace[] = [];
      const kids = Array.from(root.children) as HTMLElement[];
      kids.forEach((el, i) => {
        if (!el.classList.contains("dateline")) return;
        const p = layout.placements[i];
        if (!p) return;
        if (entries.length) entries[entries.length - 1].endPage = FIRST_WRITING_PAGE + (layout.placements[i - 1]?.endPage ?? p.page);
        entries.push({ uid: el.dataset.uid ?? "", date: el.dataset.date ?? "", page: FIRST_WRITING_PAGE + p.page, endPage: FIRST_WRITING_PAGE + p.page });
      });
      // Cross-check with the columns the browser actually laid out (they must agree;
      // if a font was still loading when we measured, trust the real layout).
      const realCols = Math.max(1, Math.round((root.scrollWidth + (geo.W - geo.contentW)) / geo.W));
      const pageCount = Math.max(layout.pageCount, realCols);
      if (entries.length) entries[entries.length - 1].endPage = FIRST_WRITING_PAGE + pageCount - 1;
      cbs.current.onLayout({ writingPages: pageCount, entries });
    }, 120);
  }, []);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        blockquote: false,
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
      Highlight.configure({ multicolor: true }),
      TextStyle,
      Color,
      FontFamily,
      Dateline,
      PageBreak,
      DatelineClick,
      DatelineGuard,
      InkSettle,
    ],
    content: docFromEntries(withToday(initialEntries)),
    editorProps: {
      attributes: {
        class: newDayNewPage ? "dd-flow new-day-page" : "dd-flow",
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
      newPage: () => {
        if (!editor) return;
        const chain = editor.chain().focus();
        if (!editor.isFocused) chain.focus("end");
        chain.insertContent([{ type: "pageBreak" }, { type: "paragraph" }]).run();
      },
      setMood: (pos: number, mood: string | null) => {
        if (!editor) return;
        const node = editor.state.doc.nodeAt(pos);
        if (node?.type.name !== "dateline") return;
        editor.view.dispatch(editor.state.tr.setNodeMarkup(pos, undefined, { ...node.attrs, mood }));
      },
      removeEntry: (uid: string) => {
        if (!editor) return;
        const { doc } = editor.state;
        let from = -1;
        let to = doc.content.size;
        doc.forEach((node, offset) => {
          if (node.type.name !== "dateline") return;
          if (node.attrs.uid === uid) from = offset;
          else if (from >= 0 && offset > from && to === doc.content.size) to = offset;
        });
        if (from < 0) return;
        editor
          .chain()
          .command(({ tr }) => {
            tr.delete(from, to).setMeta("allowDateline", true).setMeta("addToHistory", false);
            return true;
          })
          .run();
        // Make sure there's still a page for today.
        const rest = entriesFromDoc(editor.getJSON());
        const withTodayEntries = withToday(rest);
        if (withTodayEntries.length !== rest.length) {
          editor
            .chain()
            .command(({ tr }) => {
              tr.setMeta("allowDateline", true).setMeta("addToHistory", false);
              return true;
            })
            .setContent(docFromEntries(withTodayEntries), { emitUpdate: false })
            .run();
        }
      },
      pageOf: (pos: number) => {
        if (!editor) return null;
        try {
          const at = editor.view.coordsAtPos(pos);
          const box = (editor.view.dom as HTMLElement).getBoundingClientRect();
          const x = (at.left - box.left) / scaleRef.current;
          const { W, contentW } = geoRef.current;
          return FIRST_WRITING_PAGE + Math.max(0, Math.floor((x + (W - contentW) / 2) / W));
        } catch {
          return null;
        }
      },
      editor: () => editor,
    }),
    [editor],
  );

  // Switching "each day on a new page" on/off changes the editor's layout class.
  useEffect(() => {
    if (!editor) return;
    editor.view.dom.classList.toggle("new-day-page", newDayNewPage);
    measure(editor);
  }, [editor, newDayNewPage, measure]);

  // Re-measure when the handwriting font finishes loading or the text area changes size.
  useEffect(() => {
    if (!editor) return;
    let live = true;
    void document.fonts?.ready.then(() => live && measure(editor));
    const ro = new ResizeObserver(() => measure(editor));
    ro.observe(editor.view.dom);
    return () => {
      live = false;
      ro.disconnect();
    };
  }, [editor, measure]);

  // Flush the pending debounce when unmounting.
  useEffect(
    () => () => {
      clearTimeout(changeTimer.current);
      clearTimeout(measureTimer.current);
    },
    [],
  );

  // Where to put the text: the first visible writing page's column goes in that page's writing area.
  // Only the writing pages on screen get the editor (the contents page stays clickable).
  const writingVisible = visiblePages.filter((p) => p >= FIRST_WRITING_PAGE);
  const first = writingVisible.length ? Math.min(...writingVisible) : FIRST_WRITING_PAGE;
  const spread = visiblePages.length === 2;
  const pageX = (p: number) => (spread ? (p % 2 === 1 ? 0 : g.W) : spineX);
  const clipLeft = pageX(first);
  const clipWidth = Math.max(1, writingVisible.length) * g.W;
  const flowLeft = clipLeft + g.contentLeft - (first - FIRST_WRITING_PAGE) * g.W;

  return (
    <div
      className="absolute dd-wobble"
      style={{
        left: clipLeft,
        top: g.contentTop,
        width: clipWidth,
        height: g.contentH + 8,
        overflow: "clip",
        opacity: hidden ? 0 : 1,
        pointerEvents: hidden ? "none" : "auto",
        zIndex: 5,
      }}
      onClick={(e) => {
        if (!editor || e.target !== e.currentTarget) return;
        // Which page did they tap? (the clip spans the visible writing pages)
        const box = (e.currentTarget as HTMLElement).getBoundingClientRect();
        const x = (e.clientX - box.left) / scale;
        const tapped = first + Math.max(0, Math.min(writingVisible.length - 1, Math.floor(x / g.W)));
        const lastWritten = FIRST_WRITING_PAGE + Math.max(1, writingPages) - 1;
        const gap = tapped - lastWritten;
        if (gap <= 0) {
          // Blank space under the text: keep writing at the end.
          editor.commands.focus("end");
          return;
        }
        // A blank page further on: start writing right there, leaving the pages in between blank.
        const content = [];
        for (let i = 0; i < gap; i++) content.push({ type: "pageBreak" }, { type: "paragraph" });
        editor.chain().focus("end").insertContent(content).run();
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
  const g = useGeometry();
  const col = pageIndex - FIRST_WRITING_PAGE;
  if (col < 0) return null;
  return (
    <div className="absolute dd-wobble" style={{ left: g.contentLeft, top: g.contentTop, width: g.contentW, height: g.contentH + 8, overflow: "clip" }}>
      <div className="absolute top-0" style={{ left: -col * g.W }}>
        <div className="dd-flow" aria-hidden dangerouslySetInnerHTML={{ __html: html }} />
      </div>
    </div>
  );
});
