"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  FileCode2,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from "lucide-react";

const MERMAID_UMD_URL =
  "https://cdn.jsdelivr.net/npm/mermaid@11.4.1/dist/mermaid.min.js";

declare global {
  interface Window {
    mermaid?: {
      initialize: (config: Record<string, unknown>) => void;
      render: (id: string, text: string) => Promise<{ svg: string }>;
    };
  }
}

export default function MermaidViewer({ source }: { source: string }) {
  const [svgMarkup, setSvgMarkup] = useState<string>("");
  const [status, setStatus] = useState<"loading" | "ready" | "offline">(
    "loading"
  );
  const [scale, setScale] = useState(1);
  const [copied, setCopied] = useState(false);
  const renderCounter = useRef(0);

  useEffect(() => {
    let cancelled = false;

    const renderDiagram = async () => {
      if (cancelled || !window.mermaid) return;
      try {
        window.mermaid.initialize({
          startOnLoad: false,
          theme: "base",
          themeVariables: {
            primaryColor: "#fef3c7",
            primaryBorderColor: "#d97706",
            primaryTextColor: "#111827",
            lineColor: "#6b7280",
            secondaryColor: "#f9fafb",
            tertiaryColor: "#ffffff",
            fontFamily:
              "-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif",
          },
          er: {
            layoutDirection: "TB",
            useMaxWidth: false,
          },
        });
        renderCounter.current += 1;
        const { svg } = await window.mermaid.render(
          `farmart-er-${renderCounter.current}`,
          source
        );
        if (!cancelled) {
          setSvgMarkup(svg);
          setStatus("ready");
        }
      } catch {
        if (!cancelled) setStatus("offline");
      }
    };

    if (window.mermaid) {
      renderDiagram();
      return () => {
        cancelled = true;
      };
    }

    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${MERMAID_UMD_URL}"]`
    );
    if (existing) {
      existing.addEventListener("load", renderDiagram);
      existing.addEventListener("error", () => {
        if (!cancelled) setStatus("offline");
      });
      return () => {
        cancelled = true;
        existing.removeEventListener("load", renderDiagram);
      };
    }

    const script = document.createElement("script");
    script.src = MERMAID_UMD_URL;
    script.async = true;
    script.onload = renderDiagram;
    script.onerror = () => {
      if (!cancelled) setStatus("offline");
    };
    document.body.appendChild(script);

    return () => {
      cancelled = true;
    };
  }, [source]);

  const updateZoom = (next: number) => {
    setScale(Math.min(2.5, Math.max(0.4, Number(next.toFixed(2)))));
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(source);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownload = () => {
    const blob = new Blob([`${source}\n`], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "farmart-database.mmd";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#f7f8fa] flex flex-col font-sans text-gray-900">
      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-gray-200">
        <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-700 hover:text-amber-700 bg-gray-100 hover:bg-amber-50 border border-gray-200 px-3 py-1.5 rounded-lg transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Storefront</span>
            </Link>
            <div>
              <h1 className="text-sm sm:text-base font-black tracking-tight text-gray-900">
                Farmart Grocery — SQLite Database ER Diagram
              </h1>
              <p className="text-[11px] text-gray-500">
                Source: <code>.agents/skills/database/references/schema.mmd</code>{" "}
                (<code>data/farmart.db</code> • 8 tables)
              </p>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-extrabold uppercase tracking-wider">
              Mermaid ER
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/docs"
              className="text-xs font-bold text-gray-700 hover:text-gray-900 bg-white hover:bg-gray-50 border border-gray-200 px-3 py-1.5 rounded-lg transition-colors"
            >
              Swagger /docs
            </Link>
            <Link
              href="/test-report"
              className="text-xs font-bold text-gray-700 hover:text-gray-900 bg-white hover:bg-gray-50 border border-gray-200 px-3 py-1.5 rounded-lg transition-colors"
            >
              Test Report
            </Link>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-700 hover:text-gray-900 bg-white hover:bg-gray-50 border border-gray-200 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copied ? "Copied!" : "Copy Source"}</span>
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-900 bg-[#fab528] hover:bg-[#e59d12] px-3.5 py-1.5 rounded-lg transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download .mmd</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 lg:px-8 py-6 space-y-6">
        {/* Diagram Card */}
        <section className="bg-white border border-gray-200 rounded-2xl shadow-2xs overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-200 bg-gray-50/60 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-gray-900">
              Entity Relationship Diagram
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => updateZoom(scale - 0.15)}
                className="p-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 cursor-pointer"
                aria-label="Zoom out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="text-[11px] font-mono text-gray-500 min-w-[44px] text-center">
                {Math.round(scale * 100)}%
              </span>
              <button
                type="button"
                onClick={() => updateZoom(scale + 0.15)}
                className="p-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 cursor-pointer"
                aria-label="Zoom in"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => updateZoom(1)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-xs font-bold text-gray-700 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          {status === "offline" && (
            <div className="mx-5 mt-4 p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-900">
              Could not load Mermaid.js from CDN (offline mode). You can still
              inspect or copy the raw Mermaid source below.
            </div>
          )}

          <div
            className="p-6 overflow-auto min-h-[520px]"
            style={{
              backgroundImage: "radial-gradient(#e5e7eb 1px, transparent 1px)",
              backgroundSize: "20px 20px",
            }}
          >
            {status === "loading" ? (
              <div className="py-24 text-center text-xs font-semibold text-gray-400">
                Rendering Mermaid ER Diagram...
              </div>
            ) : svgMarkup ? (
              <div
                className="inline-block min-w-full origin-top-left transition-transform duration-150"
                style={{ transform: `scale(${scale})` }}
                dangerouslySetInnerHTML={{ __html: svgMarkup }}
              />
            ) : null}
          </div>
        </section>

        {/* Source Code Card */}
        <section className="bg-white border border-gray-200 rounded-2xl shadow-2xs overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-200 bg-gray-50/60 flex items-center gap-2">
            <FileCode2 className="w-4 h-4 text-amber-600" />
            <span className="text-xs font-extrabold text-gray-900">
              Mermaid Format Source (<code>erDiagram</code>)
            </span>
          </div>
          <pre className="m-0 p-5 text-xs leading-relaxed font-mono bg-slate-900 text-slate-100 overflow-x-auto">
            {source}
          </pre>
        </section>
      </main>
    </div>
  );
}
