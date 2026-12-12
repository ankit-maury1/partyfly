const originalThemeNames: Record<string, string> = {
  "baby shark": "Baby Shark",
  "boss baby": "Boss Baby",
  "boss baby girl": "Boss Baby Girl",
  barbie: "Barbie",
  bluey: "Bluey",
  batman: "Batman",
  "ben 10": "Ben 10",
  cocomelon: "Cocomelon",
  frozen: "Frozen",
  "gabby s doll house": "Gabby's Doll House",
  "harry porter": "Harry Porter",
  "harry potte r": "Harry Potter",
  kuromi: "Kuromi",
  labubu: "Labubu",
  lego: "Lego",
  "little boss": "Little Boss",
  "mini mouse": "Mini Mouse",
  "mickey mouse": "Mickey Mouse",
  mickey: "Mickey",
  minion: "Minion",
  "minnie mouse": "Minnie Mouse",
  minnie: "Minnie",
  micky: "Micky",
  "micky mouse": "Micky Mouse",
  "spider man": "Spider-Man",
  marvel: "Marvel",
  avengers: "Avengers",
  avenger: "Avenger",
  "peppa pig": "Peppa Pig",
  "pepa pig": "Pepa Pig",
  pokemon: "Pokemon",
  "paw patrol": "Paw Patrol",
  pooh: "Pooh",
  shinchan: "Shinchan",
  spiderman: "Spiderman",
  "tom jerry": "Tom & Jerry",
  "tom and jerry": "Tom and Jerry",
  "taylor swift": "Taylor Swift",
  "bts euphoria jungkook": "BTS Euphoria Jungkook",
  "k pop demon": "K-Pop Demon",
  "experiment with einstein": "Experiment With Einstein",
};

const legacyGenericNames = new Set([
  "ocean friends",
  "little boss",
  "fashion doll",
  "blue cartoon pup",
  "caped hero",
  "alien adventure",
  "nursery rhymes",
  "winter wonderland",
  "dollhouse adventures",
  "wizard school",
  "gothic cartoon friend",
  "fuzzy fantasy friend",
  "building blocks",
  "cartoon mouse",
  "yellow helpers",
  "web slinging hero",
  "comic book heroes",
  "superhero team",
  "pig family",
  "creature trainers",
  "rescue pups",
  "bear friends",
  "playful cartoon kid",
  "cat and mouse",
  "pop music star",
  "k pop music",
  "k pop fantasy",
  "science explorers",
]);

function normalizeThemeKey(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[^a-zA-Z0-9]+/g, " ")
    .trim()
    .toLowerCase();
}

export function getPublicKidsThemeName(name: string, slug?: string): string {
  // If the stored name is still a legacy generic alias, restore the original name from the slug.
  if (slug && legacyGenericNames.has(normalizeThemeKey(name))) {
    const originalBySlug = originalThemeNames[normalizeThemeKey(slug)];
    if (originalBySlug) {
      return originalBySlug;
    }
  }
  return name;
}

export function getPublicKidsThemeSlug(name: string, slug?: string): string {
  return (
    slug ||
    name
      .normalize("NFKD")
      .replace(/[^a-zA-Z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .toLowerCase()
  );
}
