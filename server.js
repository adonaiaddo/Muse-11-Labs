// server.js — backend proxy so your XI_API_KEY stays secret
import express from "express";
import cors from "cors";
import "dotenv/config";
import fetch from "node-fetch";

const app = express();

// Tiny logger so we can SEE what's hitting the server
app.use((req, _res, next) => {
  console.log(`${new Date().toISOString()}  ${req.method} ${req.url}`);
  next();
});

app.use(cors({ origin: true }));
app.use(express.json({ limit: "1mb" }));

// IMPORTANT: trim to remove stray quotes/newlines from .env
const RAW_KEY = process.env.XI_API_KEY ?? "";
const XI_API_KEY = RAW_KEY.trim();

if (!XI_API_KEY) {
  console.error("Missing XI_API_KEY in .env (or it's empty after trim)");
  process.exit(1);
}

// quick health & key debug (safe/masked)
app.get("/health", (_req, res) => res.status(200).send("ok"));
app.get("/debug-key", (_req, res) => {
  const masked =
    XI_API_KEY.length >= 10
      ? `${XI_API_KEY.slice(0, 3)}…${XI_API_KEY.slice(-4)}`
      : "(too short)";
  res.status(200).json({
    present: Boolean(XI_API_KEY),
    length: XI_API_KEY.length,
    masked
  });
});

app.post("/api/compose", async (req, res) => {
  try {
    const { prompt, music_length_ms, model_id = "music_v1" } = req.body || {};
    const output_format = req.query.output_format || "mp3_44100_128";

    const upstream = await fetch(
      `https://api.elevenlabs.io/v1/music?output_format=${encodeURIComponent(output_format)}`,
      {
        method: "POST",
        headers: {
          "xi-api-key": XI_API_KEY,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ prompt, music_length_ms, model_id })
      }
    );

    if (!upstream.ok) {
      const errTxt = await upstream.text();
      // surface exact upstream error to the UI
      return res.status(upstream.status).send(errTxt);
    }

    res.setHeader("Content-Type", "audio/mpeg"); // for mp3_* formats
    const arrayBuffer = await upstream.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    res.end(buffer);
  } catch (e) {
    console.error(e);
    res.status(500).send(String(e));
  }
});

const PORT = process.env.PORT || 8787;
app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});