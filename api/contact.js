// Saytdagi ariza formasi -> Telegram bot -> egasiga xabar.
// Kerakli Vercel sozlamalari (Environment Variables):
//   TELEGRAM_BOT_TOKEN  — @BotFather bergan token
//   TELEGRAM_CHAT_ID    — @userinfobot bergan ID
const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
const clip = (s, n) => String(s || "").trim().slice(0, n);

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ ok: false, error: "method" });

  let b = req.body || {};
  if (typeof b === "string") { try { b = JSON.parse(b); } catch (e) { b = {}; } }

  // spam botlardan himoya: yashirin maydon to'ldirilgan yoki forma juda tez yuborilgan
  if (b.website) return res.status(200).json({ ok: true });
  if (typeof b.t === "number" && b.t < 2500) return res.status(200).json({ ok: true });

  const name = clip(b.name, 80), contact = clip(b.contact, 120), message = clip(b.message, 1500), lang = clip(b.lang, 5);
  if (!contact) return res.status(400).json({ ok: false, error: "contact" });

  const token = process.env.TELEGRAM_BOT_TOKEN, chat = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chat) return res.status(500).json({ ok: false, error: "config" });

  const ua = clip(req.headers["user-agent"], 160);
  const mob = /Mobile|Android|iPhone/i.test(ua) ? "📱 telefon" : "💻 kompyuter";
  const country = clip(req.headers["x-vercel-ip-country"], 4);
  const text =
    "🆕 <b>Portfoliodan yangi ariza</b>\n\n" +
    "👤 <b>Ism:</b> " + esc(name || "—") + "\n" +
    "📞 <b>Kontakt:</b> " + esc(contact) + "\n" +
    "💬 <b>Xabar:</b> " + esc(message || "—") + "\n\n" +
    "🌐 " + (country || "?") + " · " + mob + (lang ? " · sayt tili: " + esc(lang.toUpperCase()) : "");

  try {
    const r = await fetch("https://api.telegram.org/bot" + token + "/sendMessage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chat, text, parse_mode: "HTML", disable_web_page_preview: true })
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.ok) return res.status(502).json({ ok: false, error: "telegram" });
    return res.status(200).json({ ok: true });
  } catch (e) {
    return res.status(502).json({ ok: false, error: "network" });
  }
};
