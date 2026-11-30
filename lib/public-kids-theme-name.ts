const genericNames: Record<string, string> = {
  "baby shark": "Ocean Friends",
  "boss baby": "Little Boss",
  "boss baby girl": "Little Boss",
  barbie: "Fashion Doll",
  bluey: "Blue Cartoon Pup",
  batman: "Caped Hero",
  "ben 10": "Alien Adventure",
  cocomelon: "Nursery Rhymes",
  frozen: "Winter Wonderland",
  "gabby's doll house": "Dollhouse Adventures",
  "harry porter": "Wizard School",
  "harry potte  r": "Wizard School",
  kuromi: "Gothic Cartoon Friend",
  labubu: "Fuzzy Fantasy Friend",
  lego: "Building Blocks",
  "little boss": "Little Boss",
  "mini mouse": "Cartoon Mouse",
  "mickey mouse": "Cartoon Mouse",
  mickey: "Cartoon Mouse",
  minion: "Yellow Helpers",
  "minnie mouse": "Cartoon Mouse",
  minnie: "Cartoon Mouse",
  micky: "Cartoon Mouse",
  "micky mouse": "Cartoon Mouse",
  "spider man": "Web-Slinging Hero",
  marvel: "Comic Book Heroes",
  avengers: "Superhero Team",
  avenger: "Superhero Team",
  "peppa pig": "Pig Family",
  "pepa pig": "Pig Family",
  pokemon: "Creature Trainers",
  "paw patrol": "Rescue Pups",
  pooh: "Bear Friends",
  shinchan: "Playful Cartoon Kid",
  spiderman: "Web-Slinging Hero",
  "tom & jerry": "Cat and Mouse",
  "tom jerry": "Cat and Mouse",
  "tom and jerry": "Cat and Mouse",
  "taylor swift": "Pop Music Star",
  "bts euphoria jungkook": "K-Pop Music",
  "k-pop demon": "K-Pop Fantasy",
  "experiment with einstein": "Science Explorers",
};

function normalizeThemeKey(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[^a-zA-Z0-9]+/g, " ")
    .trim()
    .toLowerCase();
}

export function getPublicKidsThemeName(name: string, slug?: string): string {
  const bySlug = slug ? genericNames[normalizeThemeKey(slug)] : undefined;
  return bySlug || genericNames[normalizeThemeKey(name)] || name;
}

export function getPublicKidsThemeSlug(name: string, slug?: string): string {
  const publicName = getPublicKidsThemeName(name, slug);
  const hasPublicAlias =
    Boolean(slug && genericNames[normalizeThemeKey(slug)]) ||
    Boolean(genericNames[normalizeThemeKey(name)]);
  if (hasPublicAlias) {
    return publicName
      .normalize("NFKD")
      .replace(/[^a-zA-Z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .toLowerCase();
  }
  return slug || name
    .normalize("NFKD")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();
}
