import type { ExtensionAPI } from "@oh-my-pi/pi-coding-agent";
import { PluginManager } from "@oh-my-pi/pi-coding-agent/extensibility/plugins/manager";
import { signal, type UiNode } from "@oh-my-pi/pi-tui";
import { defineRolePainter, painterFor, rolePainterRegistrations, type Painter } from "@oh-my-pi/pi-tui/term/paint";
import { stripEscapes } from "@oh-my-pi/pi-tui/text/ansi";
import { spaces, truncate, visibleWidth } from "@oh-my-pi/pi-tui/text/width";
import manifest from "./package.json" with { type: "json" };

const { name, omp: { settings } } = manifest;
type Key = keyof typeof settings;
type Options = Record<Key, string>;
const keys = Object.keys(settings) as Key[];
const defaults = Object.fromEntries(keys.map(key => [key, settings[key].default])) as Options;
const words = new Map<string, [Key, string]>();

// Only the style uses a bare "off" in the command; all three settings store "off".
function token(key: Key, value: string): string {
  if (value === "off" && key === "bubbleLabels") return "no-label";
  if (value === "off" && key === "clock") return "no-clock";
  return value;
}

const usage = keys.map(key => {
  const choices = settings[key].values.map(value => token(key, value));
  return `[${choices.join("|")}]`;
}).join(" ");
for (const key of keys) {
  for (const value of settings[key].values) words.set(token(key, value), [key, value]);
}

interface PromptProps {
  term?: { zoneKey?: { timestamp?: number }; steered?: boolean; reaction?: string };
}

function parse(args: string, current: Options): Options | string {
  const next = { ...current };
  for (const word of args.trim().split(/\s+/)) {
    const choice = words.get(word);
    if (!choice) return `Unknown option: ${word}. /chat-layout ${usage}`;
    next[choice[0]] = choice[1];
  }
  return next;
}

function sentTime(timestamp: number | undefined, clock: Options["clock"]): string {
  if (clock === "off" || !timestamp) return "";
  const sent = new Date(timestamp);
  const date = sent.toDateString() === new Date().toDateString() ? "" : `${sent.toLocaleDateString()} `;
  return date + sent.toLocaleTimeString("en-US", {
    hour: clock === "12h" ? "numeric" : "2-digit",
    minute: "2-digit",
    hourCycle: clock === "12h" ? "h12" : "h23",
  });
}

function decorate(stock: Painter, options: () => Options): Painter {
  return (node, cx) => {
    const { promptStyle: style, promptAlign: align, promptWidth: width, bubbleLabels: labels, clock } = options();
    if (style === "off" || cx.width < 16 || cx.height === 1) return stock(node, cx);
    const { theme } = cx;
    const bubble = style === "bubble" || style === "framed";
    const frame = bubble || style === "wide";
    const fit = bubble && width === "fit";
    const right = bubble && align === "right";
    const available = cx.width - 1; // Keep the frame separate from the fullscreen scrollbar.
    const inner = (fit ? Math.floor(available * 0.75) : available) - (frame ? 2 : 1);

    // Let omp wrap Markdown, style chips and links, and prepare image protocol rows.
    // The native bubble has one padding row at either end, then a blank separator before images.
    const original = stock(node, { ...cx, width: inner });
    const { rows, historyMark } = original;
    const imageStart = rows.indexOf("");
    const end = imageStart < 0 ? rows.length : imageStart;
    if (end < 3) return stock(node, cx);
    const { term } = node.props() as PromptProps;
    const time = sentTime(term?.zoneKey?.timestamp, clock);
    const dot = labels === "small" ? "●" : "⬤";
    const who = !bubble || labels === "off" ? "" : right ? `You ${dot}` : `${dot} You`;
    const title = [term?.steered ? "*" : "", term?.reaction, right ? time : who, right ? who : time].filter(Boolean).join("  ");
    let size = inner;
    if (fit) {
      let longest = 4;
      for (let i = 1; i < end - 1; i++) {
        longest = Math.max(longest, visibleWidth(stripEscapes(rows[i]!).trimEnd()) + 1);
      }
      size = Math.min(inner, longest);
    }
    const indent = right ? spaces(available - size - 2) : "";
    const accent = (text: string) => theme.style("accent strong", text);
    const box = theme.symbols.box;
    const result: string[] = [];
    if (title) {
      const label = truncate(title, available);
      result.push((right ? spaces(available - visibleWidth(label)) : "") + accent(label));
    }
    const rule = frame ? box.horizontal.repeat(size) : "";
    if (frame) result.push(indent + accent(box.topLeft + rule + box.topRight));
    const shift = result.length - 1;
    const edge = accent(frame ? box.vertical : style === "bar" ? "▌" : "❯");
    // Remove only omp's outer fill (also reapplied after nested Markdown resets).
    const bg = style === "bubble" ? "" : theme.bg("userMessageBg", "").slice(0, -"\x1b[49m".length);
    for (let i = 1; i < end - 1; i++) {
      let row = rows[i]!;
      if (bg) row = row.replaceAll(bg, "");
      if (size < inner) row = truncate(row, size, "", true);
      if (frame) result.push(indent + edge + row + edge);
      else result.push((style === "chevron" && i > 1 ? " " : edge) + row);
    }
    if (frame) result.push(indent + accent(box.bottomLeft + rule + box.bottomRight));
    for (let i = end; i < rows.length; i++) result.push(rows[i]!);
    return { ...original, rows: result, historyMark: historyMark && { ...historyMark, row: historyMark.row + shift } };
  };
}

export default function chatLayout(pi: ExtensionAPI) {
  const layout = signal(defaults);
  pi.registerFlag("chat-layout", { type: "string", description: `Prompt layout: ${usage}` });
  // The registry is shared with the host. Only replace the exact role for submitted prompts.
  const role = "omp.user";
  const card = { kind: "card", props: () => ({ role }) } as UiNode;
  let restore: (() => void) | undefined;
  pi.on("session_start", async (_, ctx) => {
    if (ctx.mode !== "tui" || ctx.agent.kind === "sub" || restore) return;
    const saved = await new PluginManager(ctx.cwd).getPluginSettings(name);
    let initial = { ...defaults };
    for (const key of keys) {
      const value = saved[key];
      if (value === undefined) continue;
      if (typeof value === "string" && settings[key].values.includes(value)) {
        initial[key] = value;
      } else {
        ctx.ui.notify(`Invalid ${name} setting: ${key}. Using ${initial[key]}.`, "warning");
      }
    }
    const flag = pi.getFlag("chat-layout");
    if (typeof flag === "string" && flag.trim()) {
      const requested = parse(flag, initial);
      if (typeof requested === "string") ctx.ui.notify(requested, "warning");
      else initial = requested;
    }
    layout.set(initial);
    const stock = painterFor(card);
    if (!stock || !rolePainterRegistrations().has(`card|${role}`)) {
      ctx.ui.notify("Chat layout: omp's user card painter is unavailable.", "warning");
      return;
    }
    const wrapped = decorate(stock, layout);
    defineRolePainter("card", role, wrapped);
    restore = () => {
      if (painterFor(card) === wrapped) defineRolePainter("card", role, stock);
    };
  });
  pi.on("session_shutdown", () => {
    restore?.();
    restore = undefined;
  });
  pi.registerCommand("chat-layout", {
    description: `Style submitted prompts. /chat-layout ${usage} or /chat-layout save`,
    async handler(args, ctx) {
      if (!restore) return ctx.ui.notify("Chat layout is not active in this session.", "warning");
      if (!args.trim()) {
        const current = keys.map(key => token(key, layout()[key])).join(" ");
        return ctx.ui.notify(`${current}\n/chat-layout ${usage}\n/chat-layout save`, "info");
      }
      if (args.trim() === "save") {
        const manager = new PluginManager(ctx.cwd);
        const current = layout();
        for (const key of keys) await manager.setPluginSetting(name, key, current[key]);
        return ctx.ui.notify("Saved the current prompt layout as your global default.", "info");
      }
      const next = parse(args, layout());
      if (typeof next === "string") return ctx.ui.notify(next, "warning");
      layout.set(next);
    },
  });
}
