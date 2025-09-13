import React, { useMemo, useState } from "react";
import "./App.css";

/**
 * Centered producer UI:
 * - The whole app is one centered column (no header/footer rows).
 * - Uses a single .frame container with CSS grid place-items:center.
 * - Result card appears beneath the form, still centered.
 */

export default function App() {
  const [prompt, setPrompt] = useState("");
  const [lengthMs, setLengthMs] = useState(30000);
  const [showOptions, setShowOptions] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [audioUrl, setAudioUrl] = useState("");
  const [error, setError] = useState("");

  const lengthLabel = useMemo(() => {
    const s = Math.round(lengthMs / 1000);
    return s >= 60 ? `${Math.floor(s / 60)}m ${s % 60 || ""}s`.trim() : `${s}s`;
  }, [lengthMs]);

  async function handleGenerate(e) {
    e.preventDefault();
    if (!prompt.trim()) return;

    setIsLoading(true);
    setError("");
    setAudioUrl("");

    try {
      const res = await fetch(
        "http://localhost:8787/api/compose?output_format=mp3_44100_128",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            prompt: prompt.trim(),
            music_length_ms: Math.max(10000, Math.min(300000, lengthMs)),
            model_id: "music_v1"
          })
        }
      );

      if (!res.ok) {
        const txt = await res.text();
        throw new Error(txt || `HTTP ${res.status}`);
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      setAudioUrl(url);
    } catch (err) {
      setError(err.message || String(err));
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="frame">
      <div className="stack">
        {/* Brand */}
        <div className="brand">
          <div className="brand__logo" aria-hidden>🎛️</div>
          <div className="brand__text">
            <div className="brand__title">Muse-Sick Studio</div>
            <div className="brand__tag">The best legally-trained model</div>
          </div>
        </div>

        {/* Form Panel */}
        <section className="panel">
          <form className="compose" onSubmit={handleGenerate}>
            <label htmlFor="prompt" className="compose__label">Prompt</label>

            <div className="compose__field">
              <textarea
                id="prompt"
                className="compose__textarea"
                placeholder="Describe genre, mood, tempo, instrumentation, and structure. 
e.g., euphoric house, 124 BPM, lush pads + plucky arp lead, side-chained bass, 
8-bar intro → 16-bar chorus → 8-bar break. No vocals."
                rows={5}
                maxLength={2000}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
              />
              <div className="compose__chars">{prompt.length}/2000</div>
            </div>

            <button
              type="button"
              className="disclosure"
              aria-expanded={showOptions}
              aria-controls="advanced"
              onClick={() => setShowOptions((v) => !v)}
            >
              <span className={`chev ${showOptions ? "chev--open" : ""}`}>▾</span>
              <span>Options</span>
              {!showOptions && <span className="muted">Length: {lengthLabel}</span>}
            </button>

            {showOptions && (
              <div id="advanced" className="tray">
                <div className="tray__row">
                  <label htmlFor="length" className="tray__label">Length</label>
                  <select
                    id="length"
                    className="tray__select"
                    value={lengthMs}
                    onChange={(e) => setLengthMs(parseInt(e.target.value, 10))}
                  >
                    <option value={10000}>10s</option>
                    <option value={15000}>15s</option>
                    <option value={30000}>30s</option>
                    <option value={45000}>45s</option>
                    <option value={60000}>60s</option>
                    <option value={120000}>2m</option>
                    <option value={180000}>3m</option>
                    <option value={300000}>5m</option>
                  </select>
                </div>
              </div>
            )}

            <button className="btn btn--primary" type="submit" disabled={isLoading || !prompt.trim()}>
              {isLoading ? "Composing…" : "Generate Track"}
            </button>

            {isLoading && (
              <div className="loading">
                <div className="loading__bar" />
                <div className="loading__hint">Rendering stems & mixing…</div>
              </div>
            )}

            {error && (
              <div className="alert" role="alert">
                <div className="alert__title">Request failed</div>
                <pre className="alert__body">{error}</pre>
              </div>
            )}
          </form>
        </section>

        {/* Result */}
        {audioUrl && (
          <section className="panel panel--result">
            <div className="result">
              <div className="artwork" aria-hidden>
                <div className="artwork__vinyl"><div className="artwork__label" /></div>
              </div>
              <div className="result__body">
                <div className="result__title">Your Track</div>
                <div className="result__meta">{lengthLabel} • MP3 44.1k • Stereo</div>
                <audio className="player" src={audioUrl} controls />
                <div className="result__actions">
                  <a className="btn btn--ghost" href={audioUrl} download={`eleven-music-${Date.now()}.mp3`}>
                    Download MP3
                  </a>
                  <button className="btn btn--ghost" type="button" onClick={() => navigator.clipboard.writeText(prompt)}>
                    Copy Prompt
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        <div className="foot">
          <span className="muted">
            Pro tip: Specify <b>genre + mood + tempo</b>, list lead instruments, and outline a simple form (intro → chorus → break).
          </span>
        </div>
      </div>
    </div>
  );
}