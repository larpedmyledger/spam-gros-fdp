const TARGET_URL = "https://gift-capture--wayontop.replit.app/api/submit";

module.exports = async (req, res) => {
  const startedAt = Date.now();

  if (req.method !== "POST") {
    res.status(405).json({ ok: false, error: "Method not allowed. Use POST." });
    return;
  }

  let payload = req.body;
  if (typeof payload === "string") {
    try {
      payload = JSON.parse(payload || "{}");
    } catch (err) {
      res.status(400).json({ ok: false, error: "Invalid JSON body." });
      return;
    }
  }

  const { email, phone, pseudo } = payload || {};
  const body = JSON.stringify({ email, phone, pseudo });

  try {
    const upstream = await fetch(TARGET_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
    });

    const text = await upstream.text();
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch (_) {
      parsed = text;
    }

    res.status(200).json({
      ok: upstream.ok,
      status: upstream.status,
      statusText: upstream.statusText,
      durationMs: Date.now() - startedAt,
      target: TARGET_URL,
      sentBody: { email, phone, pseudo },
      response: parsed,
    });
  } catch (err) {
    res.status(502).json({
      ok: false,
      status: 502,
      durationMs: Date.now() - startedAt,
      target: TARGET_URL,
      sentBody: { email, phone, pseudo },
      error: err && err.message ? err.message : String(err),
    });
  }
};
