import { describe, expect, it } from "vitest";
import {
  getPublicKidsThemeName,
  getPublicKidsThemeSlug,
} from "./public-kids-theme-name";

describe("public kids theme labels", () => {
  it("preserves original theme names instead of replacing them with generic aliases", () => {
    expect(getPublicKidsThemeName("Spiderman", "spiderman")).toBe("Spiderman");
    expect(getPublicKidsThemeName("Peppa Pig", "peppa-pig")).toBe("Peppa Pig");
    expect(getPublicKidsThemeName("Mickey Mouse", "mickey-mouse")).toBe(
      "Mickey Mouse"
    );
    expect(getPublicKidsThemeName("Spider-Man", "spider-man")).toBe(
      "Spider-Man"
    );
    expect(getPublicKidsThemeName("Tom & Jerry", "tom-jerry")).toBe(
      "Tom & Jerry"
    );
  });

  it("restores original theme names from slug when stored name is a legacy generic alias", () => {
    expect(getPublicKidsThemeName("Web-Slinging Hero", "spiderman")).toBe(
      "Spiderman"
    );
    expect(getPublicKidsThemeName("Cartoon Mouse", "mickey-mouse")).toBe(
      "Mickey Mouse"
    );
    expect(getPublicKidsThemeName("Fashion Doll", "barbie")).toBe("Barbie");
  });

  it("preserves original slugs for kids themes", () => {
    expect(getPublicKidsThemeSlug("Spiderman", "spiderman")).toBe("spiderman");
    expect(getPublicKidsThemeSlug("Mickey Mouse", "mickey-mouse")).toBe(
      "mickey-mouse"
    );
    expect(getPublicKidsThemeSlug("Tom & Jerry")).toBe("tom-jerry");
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
