export interface KidsTheme {
  name: string;
  slug: string;
  icon: string;
  imageUrl?: string;
  gradient: string;
  gender?: "boy" | "girl" | "both";
}

export const kidsThemes: KidsTheme[] = [
  { name: "Ocean Friends", slug: "ocean-friends", icon: "🦈", gradient: "from-blue-400 to-cyan-500", gender: "both" },
  { name: "Little Boss", slug: "little-boss", icon: "👶", gradient: "from-slate-700 to-black", gender: "boy" },
  { name: "Nursery Rhymes", slug: "nursery-rhymes", icon: "🍉", gradient: "from-green-400 to-emerald-600", gender: "both" },
  { name: "Butterfly", slug: "butterfly", icon: "🦋", gradient: "from-purple-400 to-pink-500", gender: "girl" },
  { name: "Winter Wonderland", slug: "winter-wonderland", icon: "❄️", gradient: "from-sky-300 to-blue-500", gender: "girl" },
  { name: "Jungle Safari", slug: "jungle-safari", icon: "🦁", gradient: "from-green-500 to-lime-600", gender: "both" },
  { name: "Mermaid", slug: "mermaid", icon: "🧜‍♀️", gradient: "from-teal-400 to-cyan-600", gender: "girl" },
  { name: "Unicorn", slug: "unicorn", icon: "🦄", gradient: "from-fuchsia-400 to-pink-600", gender: "girl" },
  { name: "Candy Land", slug: "candy-land", icon: "🍭", gradient: "from-pink-400 to-rose-500", gender: "both" },
  { name: "Astronaut", slug: "astronaut", icon: "👨‍🚀", gradient: "from-indigo-600 to-purple-800", gender: "boy" },
  { name: "Carnival", slug: "carnival", icon: "🎪", gradient: "from-red-500 to-orange-600", gender: "both" },
  { name: "Cartoon Mouse", slug: "cartoon-mouse", icon: "🐭", gradient: "from-red-600 to-black", gender: "boy" },
  { name: "Prince", slug: "prince", icon: "👑", gradient: "from-blue-600 to-indigo-800", gender: "boy" },
  { name: "Princess", slug: "princess", icon: "👸", gradient: "from-pink-500 to-purple-600", gender: "girl" },
  { name: "Fashion Doll", slug: "fashion-doll", icon: "👱‍♀️", gradient: "from-pink-400 to-pink-600", gender: "girl" },
  { name: "Superhero Team", slug: "superhero-team", icon: "🦸‍♂️", gradient: "from-red-600 to-blue-800", gender: "boy" },
  { name: "Web-Slinging Hero", slug: "web-slinging-hero", icon: "🕷️", gradient: "from-red-600 to-blue-600", gender: "boy" },
  { name: "Caped Hero", slug: "caped-hero", icon: "🦇", gradient: "from-yellow-500 to-gray-900", gender: "boy" },
  { name: "Creature Trainers", slug: "creature-trainers", icon: "⚡", gradient: "from-yellow-400 to-yellow-600", gender: "boy" },
  { name: "Racing Car", slug: "racing-car", icon: "🏎️", gradient: "from-red-600 to-red-800", gender: "boy" },
  { name: "Pig Family", slug: "pig-family", icon: "🐷", gradient: "from-pink-300 to-red-400", gender: "both" },
  { name: "Rescue Pups", slug: "rescue-pups", icon: "🐶", gradient: "from-blue-500 to-red-500", gender: "both" },
  { name: "Hot air balloon", slug: "hot-air-balloon", icon: "🎈", gradient: "from-orange-400 to-red-500", gender: "both" },
  { name: "Little Krishna", slug: "little-krishna", icon: "🦚", gradient: "from-blue-400 to-indigo-600", gender: "boy" },
  { name: "Teddy Theme", slug: "teddy-theme", icon: "🧸", gradient: "from-amber-600 to-orange-800", gender: "both" },
];

