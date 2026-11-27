/**
 * Sends the login emails (confirm your email, magic link, password reset)
 * through Brevo. The auth library hands us the finished message; nothing
 * here can read a diary.
 */
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { env, internalAction, internalMutation } from "./_generated/server";

const BREVO_URL = "https://api.brevo.com/v3/smtp/email";
const MAX_ATTEMPTS = 5;

/**
 * Same arguments as the Resend component's `sendEmail`, so the auth library
 * can call it in its place. Queues the delivery and returns straight away.
 */
export const sendEmail = internalMutation({
  args: {
    from: v.string(),
    to: v.array(v.string()),
    subject: v.optional(v.string()),
    text: v.optional(v.string()),
    html: v.optional(v.string()),
    options: v.any(),
    bcc: v.optional(v.array(v.string())),
    cc: v.optional(v.array(v.string())),
    replyTo: v.optional(v.array(v.string())),
    headers: v.optional(v.array(v.object({ name: v.string(), value: v.string() }))),
    idempotencyKey: v.optional(v.string()),
    template: v.optional(v.any()),
  },
  returns: v.string(),
  handler: async (ctx, a): Promise<string> => {
    const id: string = await ctx.scheduler.runAfter(0, internal.email.deliver, {
      from: a.from,
      to: a.to,
      subject: a.subject ?? "Dear Diary",
      text: a.text ?? "",
      attempt: 1,
    });
    return id;
  },
});

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** A small, friendly HTML version of the plain-text message (links become buttons-ish links). */
function toHtml(text: string) {
  const body = escapeHtml(text)
    .replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" style="color:#8a4b2d;word-break:break-all">$1</a>')
    .replace(/\n/g, "<br>");
  return `<div style="font-family:Georgia,serif;font-size:16px;line-height:1.6;color:#2b2233;background:#fbf3e4;padding:28px;max-width:520px;margin:0 auto;border-radius:8px"><p style="font-style:italic;font-size:20px;margin:0 0 16px">dear diary,</p><p style="margin:0">${body}</p></div>`;
}

export const deliver = internalAction({
  args: { from: v.string(), to: v.array(v.string()), subject: v.string(), text: v.string(), attempt: v.number() },
  returns: v.null(),
  handler: async (ctx, a) => {
    const m = /^\s*(.*?)\s*<([^>]+)>\s*$/.exec(a.from);
    const sender = m ? { name: m[1] || "Dear Diary", email: m[2] } : { name: "Dear Diary", email: a.from.trim() };

    let status = 0;
    let detail = "";
    try {
      const res = await fetch(BREVO_URL, {
        method: "POST",
        headers: { "api-key": env.BREVO_API_KEY, "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({
          sender,
          to: a.to.map((email) => ({ email })),
          subject: a.subject,
          textContent: a.text,
          htmlContent: toHtml(a.text),
        }),
      });
      if (res.ok) return null;
      status = res.status;
      detail = (await res.text()).slice(0, 300);
    } catch {
      detail = "network error";
    }

    // Busy or briefly down: try again a little later. Anything else won't fix itself.
    const retryable = status === 0 || status === 429 || status >= 500;
    if (retryable && a.attempt < MAX_ATTEMPTS) {
      await ctx.scheduler.runAfter(30_000 * 2 ** (a.attempt - 1), internal.email.deliver, { ...a, attempt: a.attempt + 1 });
      return null;
    }
    // Never log the message itself (it carries a sign-in link) or who it was for.
    console.error(`Login email was not sent (Brevo ${status || "unreachable"}): ${detail}`);
    return null;
  },
});
