"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Download, FileJson, Loader2 } from "lucide-react";
import { openApiSpec } from "@/lib/openapi";

declare global {
  interface Window {
    SwaggerUIBundle?: (config: Record<string, unknown>) => unknown;
  }
}

const SWAGGER_UI_CSS =
  "https://unpkg.com/swagger-ui-dist@5.18.2/swagger-ui.css";
const SWAGGER_UI_JS =
  "https://unpkg.com/swagger-ui-dist@5.18.2/swagger-ui-bundle.js";

export default function ApiDocsPage() {
  const [status, setStatus] = useState<"loading" | "ready" | "fallback">(
    "loading"
  );

  useEffect(() => {
    let cancelled = false;

    const mountSwagger = () => {
      if (cancelled || !window.SwaggerUIBundle) return;
      window.SwaggerUIBundle({
        spec: openApiSpec,
        dom_id: "#swagger-ui",
        deepLinking: true,
        docExpansion: "list",
        filter: true,
        displayRequestDuration: true,
        tryItOutEnabled: true,
      });
      setStatus("ready");
    };

    // Inject Swagger UI stylesheet once
    if (!document.querySelector(`link[href="${SWAGGER_UI_CSS}"]`)) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = SWAGGER_UI_CSS;
      document.head.appendChild(link);
    }

    if (window.SwaggerUIBundle) {
      mountSwagger();
      return () => {
        cancelled = true;
      };
    }

    const existingScript = document.querySelector<HTMLScriptElement>(
      `script[src="${SWAGGER_UI_JS}"]`
    );

    if (existingScript) {
      existingScript.addEventListener("load", mountSwagger);
      existingScript.addEventListener("error", () => {
        if (!cancelled) setStatus("fallback");
      });
      return () => {
        cancelled = true;
        existingScript.removeEventListener("load", mountSwagger);
      };
    }

    const script = document.createElement("script");
    script.src = SWAGGER_UI_JS;
    script.async = true;
    script.onload = mountSwagger;
    script.onerror = () => {
      if (!cancelled) setStatus("fallback");
    };
    document.body.appendChild(script);

    return () => {
      cancelled = true;
    };
  }, []);

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(openApiSpec, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "farmart-openapi-3.0.3.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-white flex flex-col font-sans">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-gray-200">
        <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-700 hover:text-amber-700 bg-gray-100 hover:bg-amber-50 border border-gray-200 px-3 py-1.5 rounded-lg transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Storefront</span>
            </Link>
            <div>
              <h1 className="text-sm sm:text-base font-black text-gray-900 tracking-tight">
                Farmart Grocery — Swagger API Docs
              </h1>
              <p className="text-[11px] text-gray-500">
                OpenAPI {openApiSpec.openapi} • v{openApiSpec.info.version}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="/api/docs"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-700 hover:text-gray-900 bg-white hover:bg-gray-50 border border-gray-200 px-3 py-1.5 rounded-lg transition-colors"
            >
              <FileJson className="w-3.5 h-3.5 text-amber-600" />
              <span>/api/docs</span>
            </a>
            <button
              type="button"
              onClick={handleDownloadJson}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-900 bg-[#fab528] hover:bg-[#e59d12] px-3.5 py-1.5 rounded-lg transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download JSON</span>
            </button>
          </div>
        </div>
      </header>

      {/* Swagger UI Container */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-2 sm:px-4 lg:px-8 py-4">
        {status === "loading" && (
          <div className="flex items-center justify-center gap-2 py-20 text-sm text-gray-500">
            <Loader2 className="w-4 h-4 animate-spin text-amber-500" />
            <span>Loading Swagger UI...</span>
          </div>
        )}

        <div id="swagger-ui" />

        {status === "fallback" && (
          <div className="my-6 rounded-xl border border-amber-200 bg-amber-50/50 p-5 space-y-3">
            <p className="text-sm font-bold text-amber-950">
              Swagger UI CDN could not be loaded (offline mode). Showing raw
              OpenAPI JSON specification:
            </p>
            <pre className="text-xs bg-white border border-gray-200 rounded-lg p-4 overflow-auto max-h-[70vh] text-gray-800">
              {JSON.stringify(openApiSpec, null, 2)}
            </pre>
          </div>
        )}
      </main>
    </div>
  );
}
