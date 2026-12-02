// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { defaultAppTheme } from "@cloudroom/domain";
import {
  APP_THEME_CSS_STORAGE_KEY,
  applyAppThemeCss,
  applyCachedAppThemeCss,
  clearAppThemePreview,
  getAppThemeEpoch,
  previewAppThemeCss,
  resolveAppThemeCss,
} from "./index";

const COMMITTED = ":root { --canvas: white; }";
const PREVIEW = ":root { --canvas: black; }";

function styleText(): string | null {
  return document.getElementById("room-app-theme")?.textContent ?? null;
}

afterEach(() => {
  clearAppThemePreview();
  applyAppThemeCss("");
  localStorage.clear();
});

describe("app theme preview", () => {
  it("applies the neutral default palette before the first render without a cached theme", () => {
    applyCachedAppThemeCss();
    const css = resolveAppThemeCss(defaultAppTheme);
    expect(styleText()).toBe(css);
    // The default look lives in theme.css; the palette layer overrides nothing.
    expect(css).not.toMatch(/--[a-z-]+\s*:/);
  });

  it("preserves a cached non-default theme at startup", () => {
    const css = resolveAppThemeCss({ ...defaultAppTheme, themeId: "nord" });
    localStorage.setItem(APP_THEME_CSS_STORAGE_KEY, css);
    applyCachedAppThemeCss();
    expect(styleText()).toBe(css);
  });

  it("restores the default palette after previewing another palette", () => {
    const defaultCss = resolveAppThemeCss(defaultAppTheme);
    const nordCss = resolveAppThemeCss({ ...defaultAppTheme, themeId: "nord" });
    applyAppThemeCss(defaultCss);

    previewAppThemeCss(nordCss);
    expect(styleText()).toBe(nordCss);
    expect(styleText()).not.toContain(
      "--border: color-mix(in oklab, var(--primary)",
    );

    clearAppThemePreview();
    expect(styleText()).toBe(defaultCss);
    expect(localStorage.getItem(APP_THEME_CSS_STORAGE_KEY)).toBe(defaultCss);
  });

  it("applies preview CSS to the document without persisting it", () => {
    applyAppThemeCss(COMMITTED);
    const epochBefore = getAppThemeEpoch();

    previewAppThemeCss(PREVIEW);

    expect(styleText()).toBe(PREVIEW);
    expect(getAppThemeEpoch()).toBe(epochBefore + 1);
    expect(localStorage.getItem(APP_THEME_CSS_STORAGE_KEY)).toBe(COMMITTED);
  });

  it("restores the committed CSS when the preview is cleared", () => {
    applyAppThemeCss(COMMITTED);
    previewAppThemeCss(PREVIEW);

    clearAppThemePreview();

    expect(styleText()).toBe(COMMITTED);
    expect(localStorage.getItem(APP_THEME_CSS_STORAGE_KEY)).toBe(COMMITTED);
  });

  it("lets a committed theme supersede an active preview", () => {
    applyAppThemeCss(COMMITTED);
    previewAppThemeCss(PREVIEW);

    applyAppThemeCss(PREVIEW);
    clearAppThemePreview();

    expect(styleText()).toBe(PREVIEW);
    expect(localStorage.getItem(APP_THEME_CSS_STORAGE_KEY)).toBe(PREVIEW);
  });

  it("does not bump the epoch when clearing without a preview", () => {
    applyAppThemeCss(COMMITTED);
    const epochBefore = getAppThemeEpoch();

    clearAppThemePreview();

    expect(getAppThemeEpoch()).toBe(epochBefore);
  });
});
