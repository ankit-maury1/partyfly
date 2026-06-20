export interface Category {
  name: string;
  slug: string;
  icon: string;
  description: string;
  gradient: string;
  count: number;
}

export const categories: Category[] = [
  {
    name: "Birthday",
    slug: "birthday",
    icon: "🎂",
    description: "Magical birthday celebrations for all ages",
    gradient: "from-pink-500 to-rose-600",
    count: 12,
  },
  {
    name: "Anniversary",
    slug: "anniversary",
    icon: "💕",
    description: "Romantic setups to celebrate your love",
    gradient: "from-rose-500 to-red-600",
    count: 8,
  },
  {
    name: "Wedding",
    slug: "wedding",
    icon: "💒",
    description: "Grand wedding and pre-wedding decorations",
    gradient: "from-emerald-500 to-teal-600",
    count: 15,
  },
  {
    name: "Kids Party",
    slug: "kids-party",
    icon: "🎪",
    description: "Fun-filled carnival themes for little ones",
    gradient: "from-amber-500 to-orange-600",
    count: 10,
  },
  {
    name: "Baby Shower",
    slug: "baby-shower",
    icon: "👶",
    description: "Tender pastel-themed celebrations",
    gradient: "from-sky-500 to-cyan-600",
    count: 6,
  },
  {
    name: "Engagement",
    slug: "engagement",
    icon: "💍",
    description: "Elegant ring ceremony & proposal setups",
    gradient: "from-violet-500 to-purple-600",
    count: 9,
  },
];
