import { Extension, Node, mergeAttributes } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { ReplaceStep } from "@tiptap/pm/transform";
import { moodEmoji } from "@/lib/mood";

export const longDate = (isoDay: string) => {
  const on = new Date(`${isoDay}T12:00:00`);
  const say = (weekday: "long" | "short") => new Intl.DateTimeFormat("en-IN", { weekday, day: "numeric", month: "long", year: "numeric" }).format(on);
  // The heading has one line. "Wednesday, 30 September 2026" doesn't fit it, so long ones say "Wed".
  const full = say("long");
  return full.length > 24 ? say("short") : full;
};

/** Local calendar day, e.g. "2026-11-26". */
export const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/**
 * The handwritten date heading that starts each day's entry. It's an atom:
 * you can write after it but not inside it, and you can't delete it by
 * accident (see DatelineGuard).
 */
export const Dateline = Node.create({
  name: "dateline",
  group: "block",
  atom: true,
  selectable: false,
  draggable: false,
  addAttributes() {
    return {
      uid: { default: null, parseHTML: (el) => el.getAttribute("data-uid"), renderHTML: () => ({}) },
      date: { default: null, parseHTML: (el) => el.getAttribute("data-date"), renderHTML: () => ({}) },
      mood: { default: null, parseHTML: (el) => el.getAttribute("data-mood"), renderHTML: () => ({}) },
    };
  },
  parseHTML() {
    return [{ tag: "div[data-dateline]" }];
  },
  renderHTML({ node, HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, {
        "data-dateline": "",
        "data-uid": node.attrs.uid,
        "data-date": node.attrs.date,
        "data-mood": node.attrs.mood ?? "",
        class: "dateline",
        contenteditable: "false",
        title: "tap to add how you feel",
      }),
      node.attrs.date ? longDate(node.attrs.date) : "",
      ["span", { class: "mood-sticker", "aria-label": node.attrs.mood ? `mood: ${node.attrs.mood}` : "add a mood" }, moodEmoji(node.attrs.mood) || "＋"],
    ];
  },
});

const countDatelines = (doc: import("@tiptap/pm/model").Node) => {
  let n = 0;
  doc.forEach((child) => {
    if (child.type.name === "dateline") n++;
  });
  return n;
};

/** Refuse any edit that would remove a date heading (tearing out a page is a separate, deliberate action). */
/**
 * Tapping a day's date opens the mood picker (the app listens for the
 * "dd-mood" event with the node's position).
 */
export const DatelineClick = Extension.create({
  name: "datelineClick",
  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey("datelineClick"),
        props: {
          handleClickOn(_view, _pos, node, nodePos, event) {
            if (node.type.name !== "dateline") return false;
            const el = event.target as HTMLElement;
            const r = (el.closest(".dateline") ?? el).getBoundingClientRect();
            window.dispatchEvent(
              new CustomEvent("dd-mood", {
                detail: { pos: nodePos, uid: node.attrs.uid, date: node.attrs.date, mood: node.attrs.mood, x: r.left, y: r.bottom },
              }),
            );
            return true;
          },
        },
      }),
    ];
  },
});

export const DatelineGuard = Extension.create({
  name: "datelineGuard",
  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey("datelineGuard"),
        filterTransaction(tr, state) {
          if (!tr.docChanged || tr.getMeta("allowDateline")) return true;
          return countDatelines(tr.doc) >= countDatelines(state.doc);
        },
      }),
    ];
  },
});

const inkKey = new PluginKey<DecorationSet>("inkSettle");
const INK_MS = 650;
/**
 * Phones type through the keyboard's word composer. Wrapping letters in spans
 * mid-word makes the editor redraw the word under the composer on every key,
 * which is what makes typing stutter there: so no ink effect on touch screens.
 */
const plainTyping = () => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;

/**
 * Freshly typed letters fade in like wet ink: each new character gets a
 * short-lived decoration (pure CSS animation). The text itself is untouched.
 */
export const InkSettle = Extension.create({
  name: "inkSettle",
  addProseMirrorPlugins() {
    return [
      new Plugin<DecorationSet>({
        key: inkKey,
        state: {
          init: () => DecorationSet.empty,
          apply(tr, set) {
            if (tr.getMeta(inkKey) === "clear") return DecorationSet.empty;
            set = set.map(tr.mapping, tr.doc);
            if (!tr.docChanged || tr.getMeta("addToHistory") === false || plainTyping()) return set;
            const added: Decoration[] = [];
            tr.steps.forEach((step, i) => {
              if (!(step instanceof ReplaceStep)) return;
              const size = step.slice.size;
              // Typing (a few characters). Big pastes/loads don't animate.
              if (size === 0 || size > 4) return;
              const map = tr.mapping.slice(i + 1);
              const from = map.map((step as unknown as { from: number }).from);
              const to = from + size;
              if (to <= tr.doc.content.size) added.push(Decoration.inline(from, to, { class: "ink-new" }));
            });
            return added.length ? set.add(tr.doc, added) : set;
          },
        },
        props: {
          decorations: (state) => inkKey.getState(state),
        },
        view: (view) => {
          let timer: ReturnType<typeof setTimeout> | undefined;
          return {
            update(v) {
              const set = inkKey.getState(v.state);
              if (!set || set === DecorationSet.empty) return;
              clearTimeout(timer);
              timer = setTimeout(() => {
                if (!view.isDestroyed) view.dispatch(view.state.tr.setMeta(inkKey, "clear").setMeta("addToHistory", false));
              }, INK_MS + 50);
            },
            destroy() {
              clearTimeout(timer);
            },
          };
        },
      }),
    ];
  },
});

/**
 * "Start a new page": everything after it begins on the next page, like
 * turning to a fresh sheet even if this one isn't full. Ctrl/Cmd+Enter.
 */
export const PageBreak = Node.create({
  name: "pageBreak",
  group: "block",
  atom: true,
  selectable: true,
  parseHTML() {
    return [{ tag: "div[data-page-break]" }];
  },
  renderHTML() {
    return ["div", { "data-page-break": "", class: "page-break", contenteditable: "false", "aria-label": "new page" }];
  },
  addKeyboardShortcuts() {
    return {
      "Mod-Enter": () => this.editor.commands.insertContent([{ type: "pageBreak" }, { type: "paragraph" }]),
    };
  },
});
