"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Search, X } from "lucide-react";

export interface TestAssertionResult {
  title: string;
  fullName: string;
  ancestorTitles: string[];
  status: string;
  duration: number;
  failureMessages: string[];
}

export interface TestSuiteResult {
  name: string;
  type: "unit" | "integration";
  status: string;
  durationMs: number;
  passed: number;
  failed: number;
  total: number;
  assertions: TestAssertionResult[];
}

export interface TestReportData {
  generatedAt: string;
  overallSuccess: boolean;
  totalTests: number;
  passedTests: number;
  failedTests: number;
  passRate: string;
  unitTestsCount: number;
  integrationTestsCount: number;
  totalDurationMs: number;
  suites: TestSuiteResult[];
}

type FilterType = "all" | "unit" | "integration" | "failed";

export default function TestReportViewer({
  report,
}: {
  report: TestReportData;
}) {
  const [activeFilter, setActiveFilter] = useState<FilterType>("all");
  const [searchTerm, setSearchTerm] = useState("");

  const filteredSuites = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return report.suites
      .filter((suite) => {
        if (activeFilter === "unit" && suite.type !== "unit") return false;
        if (activeFilter === "integration" && suite.type !== "integration") {
          return false;
        }
        return true;
      })
      .map((suite) => ({
        ...suite,
        assertions: suite.assertions.filter((a) => {
          if (activeFilter === "failed" && a.status !== "failed") return false;
          if (
            q &&
            !a.fullName.toLowerCase().includes(q) &&
            !suite.name.toLowerCase().includes(q)
          ) {
            return false;
          }
          return true;
        }),
      }))
      .filter((suite) => suite.assertions.length > 0);
  }, [report.suites, activeFilter, searchTerm]);

  const filterButtons: Array<{ id: FilterType; label: string }> = [
    { id: "all", label: `All (${report.totalTests})` },
    { id: "unit", label: `Unit (${report.unitTestsCount})` },
    { id: "integration", label: `Integration (${report.integrationTestsCount})` },
    { id: "failed", label: `Failed (${report.failedTests})` },
  ];

  return (
    <div className="min-h-screen bg-[#f7f8fa] flex flex-col font-sans text-gray-900">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-gray-200">
        <div className="max-w-[1360px] mx-auto px-4 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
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
                Farmart Grocery — Backend Test Report
              </h1>
              <p className="text-[11px] text-gray-500">
                Vitest Unit + Integration Suite (SQLite Backend) • Generated{" "}
                {report.generatedAt}
              </p>
            </div>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${
                report.overallSuccess
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-rose-50 text-rose-700 border-rose-200"
              }`}
            >
              {report.overallSuccess
                ? "ALL TESTS PASSED"
                : `${report.failedTests} FAILED`}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/docs"
              className="text-xs font-bold text-gray-700 hover:text-gray-900 bg-white hover:bg-gray-50 border border-gray-200 px-3 py-1.5 rounded-lg transition-colors"
            >
              Swagger /docs
            </Link>
            <Link
              href="/mermaid"
              className="text-xs font-bold text-gray-700 hover:text-gray-900 bg-white hover:bg-gray-50 border border-gray-200 px-3 py-1.5 rounded-lg transition-colors"
            >
              ER Diagram /mermaid
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 lg:px-8 py-6 space-y-5">
        {/* KPI Cards */}
        <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
          <div className="bg-white border border-gray-200 rounded-2xl p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
              Total Tests
            </div>
            <div className="mt-1.5 text-2xl sm:text-3xl font-black font-mono text-gray-900">
              {report.totalTests}
            </div>
            <div className="mt-1 text-[11px] text-gray-500">
              {report.suites.length} test suites executed
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-2xl p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
              Passed
            </div>
            <div className="mt-1.5 text-2xl sm:text-3xl font-black font-mono text-emerald-600">
              {report.passedTests}
            </div>
            <div className="mt-2.5 h-2 rounded-full bg-gray-100 overflow-hidden">
              <div
                className={`h-full ${
                  report.overallSuccess ? "bg-emerald-500" : "bg-rose-500"
                }`}
                style={{ width: `${report.passRate}%` }}
              />
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-2xl p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
              Failed
            </div>
            <div
              className={`mt-1.5 text-2xl sm:text-3xl font-black font-mono ${
                report.failedTests > 0 ? "text-rose-600" : "text-gray-900"
              }`}
            >
              {report.failedTests}
            </div>
            <div className="mt-1 text-[11px] text-gray-500">
              Pass rate: {report.passRate}%
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-2xl p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
              Unit / Integration
            </div>
            <div className="mt-1.5 text-2xl font-black font-mono text-gray-900">
              {report.unitTestsCount} / {report.integrationTestsCount}
            </div>
            <div className="mt-1 text-[11px] text-gray-500">
              Unit vs Integration tests
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-2xl p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
              Total Duration
            </div>
            <div className="mt-1.5 text-2xl font-black font-mono text-gray-900">
              {report.totalDurationMs} ms
            </div>
            <div className="mt-1 text-[11px] text-gray-500">
              Isolated in-memory SQLite
            </div>
          </div>
        </section>

        {/* Filter & Search Toolbar */}
        <section className="bg-white border border-gray-200 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {filterButtons.map((btn) => {
              const isActive = activeFilter === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => setActiveFilter(btn.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer border ${
                    isActive
                      ? "bg-gray-900 text-white border-gray-900"
                      : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
                  }`}
                >
                  {btn.label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter test cases..."
              className="w-full bg-gray-50 border border-gray-200 rounded-lg pl-8 pr-3 py-1.5 text-xs text-gray-900 focus:outline-none focus:border-amber-400 focus:bg-white"
            />
          </div>
        </section>

        {/* Test Suites */}
        <section className="space-y-3.5">
          {filteredSuites.length === 0 ? (
            <div className="bg-white border border-gray-200 rounded-2xl p-10 text-center text-xs text-gray-500">
              No matching test cases found.
            </div>
          ) : (
            filteredSuites.map((suite) => (
              <article
                key={suite.name}
                className="bg-white border border-gray-200 rounded-2xl overflow-hidden"
              >
                <div className="px-4 sm:px-5 py-3 bg-gray-50/70 border-b border-gray-200 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${
                        suite.type === "unit"
                          ? "bg-sky-50 text-sky-700 border-sky-200"
                          : "bg-purple-50 text-purple-700 border-purple-200"
                      }`}
                    >
                      {suite.type}
                    </span>
                    <span className="font-mono text-xs font-extrabold text-gray-900">
                      {suite.name}
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5 text-xs text-gray-500">
                    <span className="font-mono text-[11px]">
                      {suite.durationMs} ms
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${
                        suite.failed === 0
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-rose-50 text-rose-700 border-rose-200"
                      }`}
                    >
                      {suite.failed === 0
                        ? `${suite.passed}/${suite.total} Passed`
                        : `${suite.failed} Failed`}
                    </span>
                  </div>
                </div>

                <ul className="divide-y divide-gray-100">
                  {suite.assertions.map((assertion, idx) => {
                    const isPass = assertion.status === "passed";
                    return (
                      <li
                        key={`${suite.name}-${idx}`}
                        className="px-4 sm:px-5 py-3 flex items-start justify-between gap-4 text-xs"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span
                            className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                              isPass
                                ? "bg-emerald-50 text-emerald-600"
                                : "bg-rose-50 text-rose-600"
                            }`}
                          >
                            {isPass ? (
                              <Check className="w-3 h-3 stroke-[3]" />
                            ) : (
                              <X className="w-3 h-3 stroke-[3]" />
                            )}
                          </span>
                          <div className="min-w-0">
                            {assertion.ancestorTitles.length > 0 && (
                              <div className="text-[11px] text-gray-400 mb-0.5">
                                {assertion.ancestorTitles.join(" › ")}
                              </div>
                            )}
                            <div className="font-bold text-gray-900">
                              {assertion.title}
                            </div>
                            {assertion.failureMessages.length > 0 && (
                              <pre className="mt-2 p-3 rounded-lg bg-rose-50 border border-rose-200 text-[11px] font-mono text-rose-900 whitespace-pre-wrap overflow-x-auto">
                                {assertion.failureMessages.join("\n\n")}
                              </pre>
                            )}
                          </div>
                        </div>

                        <span className="font-mono text-[11px] text-gray-400 whitespace-nowrap shrink-0">
                          {assertion.duration} ms
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </article>
            ))
          )}
        </section>
      </main>
    </div>
  );
}
