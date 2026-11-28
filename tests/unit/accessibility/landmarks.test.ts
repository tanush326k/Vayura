/**
 * VAYURA — Air Quality Intelligence Platform
 * tests/unit/accessibility/landmarks.test.ts
 */

import React from "react";
import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/font/google", () => ({
  Newsreader: () => ({ variable: "--font-editorial" }),
  Plus_Jakarta_Sans: () => ({ variable: "--font-sans" }),
  JetBrains_Mono: () => ({ variable: "--font-mono" }),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard",
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children?: React.ReactNode;
    [key: string]: unknown;
  }) => React.createElement("a", { href, ...rest }, children),
}));

import RootLayout from "@/app/layout";
import DashboardPage from "@/app/dashboard/page";
import { GeminiProvider } from "@/components/GeminiProvider";

describe("Dashboard and shared layout accessibility semantics", () => {
  it("renders visually-hidden focusable skip link before main children in RootLayout", () => {
    const html = renderToStaticMarkup(
      React.createElement(
        RootLayout,
        null,
        React.createElement("main", { id: "main-content", tabIndex: -1 }, "Page body")
      )
    );

    const skipHrefIdx = html.indexOf('href="#main-content"');
    const mainIdx = html.indexOf('<main id="main-content"');

    expect(skipHrefIdx).toBeGreaterThan(-1);
    expect(mainIdx).toBeGreaterThan(skipHrefIdx);
    expect(html).toContain("Skip to main content");
    expect(html).toContain("sr-only");
    expect(html).toContain("focus:not-sr-only");
    expect(html.match(/<main\b/g)).toHaveLength(1);
  });

  it("renders exactly one main#main-content landmark and one meaningful H1 on DashboardPage", () => {
    const html = renderToStaticMarkup(
      React.createElement(
        GeminiProvider,
        null,
        React.createElement(DashboardPage)
      )
    );

    const mainMatches = html.match(/<main\b/g) ?? [];
    const h1Matches = html.match(/<h1\b[^>]*>.*?<\/h1>/g) ?? [];

    expect(mainMatches).toHaveLength(1);
    expect(html).toContain('<main id="main-content" tabindex="-1"');
    expect(h1Matches).toHaveLength(1);
    expect(h1Matches[0]).toContain("Environmental Observatory Dashboard");
  });
});
