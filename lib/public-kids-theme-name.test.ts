import { describe, expect, it } from "vitest";
import {
  getPublicKidsThemeName,
  getPublicKidsThemeSlug,
} from "./public-kids-theme-name";

describe("public kids theme labels", () => {
  it("replaces protected names from either the stored name or slug", () => {
    expect(getPublicKidsThemeName("Spiderman", "spiderman")).toBe(
      "Web-Slinging Hero"
    );
    expect(getPublicKidsThemeName("Peppa Pig", "peppa-pig")).toBe("Pig Family");
    expect(getPublicKidsThemeName("Any title", "mickey-mouse")).toBe(
      "Cartoon Mouse"
    );
    expect(getPublicKidsThemeName("Spider-Man", "spider-man")).toBe(
      "Web-Slinging Hero"
    );
    expect(getPublicKidsThemeName("Tom & Jerry", "tom-jerry")).toBe(
      "Cat and Mouse"
    );
  });

  it("creates generic public slugs for protected theme names", () => {
    expect(getPublicKidsThemeSlug("Spiderman", "spiderman")).toBe(
      "web-slinging-hero"
    );
    expect(getPublicKidsThemeSlug("Any title", "mickey-mouse")).toBe(
      "cartoon-mouse"
    );
  });

  it("preserves identifiers for unrelated themes", () => {
    expect(getPublicKidsThemeName("Science Explorers", "science")).toBe(
      "Science Explorers"
    );
    expect(getPublicKidsThemeSlug("Science Explorers", "science")).toBe(
      "science"
    );
  });
});
