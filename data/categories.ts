export * from "@/config/celebration-categories";

export interface Category {
  name: string;
  slug: string;
  icon: string;
  imageUrl?: string;
  description: string;
  gradient: string;
  count: number;
}

export const categories: Category[] = [
  {
    name: "Birthday",
    slug: "birthday",
    icon: "🎂",
    imageUrl: "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&q=80&w=400",
    description: "Magical birthday celebrations for all ages",
    gradient: "from-pink-500 to-rose-600",
    count: 12,
  },
  {
    name: "Anniversary",
    slug: "anniversary",
    icon: "💕",
    imageUrl: "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&q=80&w=400",
    description: "Romantic setups to celebrate your love",
    gradient: "from-rose-500 to-red-600",
    count: 8,
  },
  {
    name: "Wedding",
    slug: "wedding",
    icon: "💒",
    imageUrl: "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&q=80&w=400",
    description: "Grand wedding and pre-wedding decorations",
    gradient: "from-emerald-500 to-teal-600",
    count: 15,
  },
  {
    name: "Kids Party",
    slug: "kids-party",
    icon: "🎪",
    imageUrl: "https://images.unsplash.com/photo-1516997121675-4c2d1684aa3e?auto=format&fit=crop&q=80&w=400",
    description: "Fun-filled carnival themes for little ones",
    gradient: "from-amber-500 to-orange-600",
    count: 10,
  },
  {
    name: "Baby Shower",
    slug: "baby-shower",
    icon: "👶",
    imageUrl: "https://images.unsplash.com/photo-1519689680058-324335c77eba?auto=format&fit=crop&q=80&w=400",
    description: "Tender pastel-themed celebrations",
    gradient: "from-sky-500 to-cyan-600",
    count: 6,
  },
  {
    name: "Engagement",
    slug: "engagement",
    icon: "💍",
    imageUrl: "https://images.unsplash.com/photo-1515934751635-c81c6bc9a2d8?auto=format&fit=crop&q=80&w=400",
    description: "Elegant ring ceremony & proposal setups",
    gradient: "from-violet-500 to-purple-600",
    count: 9,
  },
];
