export interface Testimonial {
  id: string;
  name: string;
  initials: string;
  rating: number;
  review: string;
  serviceUsed: string;
  date: string;
}

export const testimonials: Testimonial[] = [
  {
    id: "t1",
    name: "Priya Sharma",
    initials: "PS",
    rating: 5,
    review:
      "Absolutely blown away by the birthday decoration! The balloon arch was stunning, and the LED signage added such a magical touch. My daughter was thrilled. PartyFly exceeded all expectations!",
    serviceUsed: "Royal Birthday Bash",
    date: "2026-05-12",
  },
  {
    id: "t2",
    name: "Rahul & Sneha Gupta",
    initials: "RG",
    rating: 5,
    review:
      "Our 10th anniversary setup was nothing short of dreamy. The floral cascade wall and candle pathway created the perfect romantic ambiance. The team was punctual and incredibly professional.",
    serviceUsed: "Dreamy Anniversary Setup",
    date: "2026-04-28",
  },
  {
    id: "t3",
    name: "Ananya Mukherjee",
    initials: "AM",
    rating: 5,
    review:
      "The Haldi-Mehndi decoration was spectacular! Every guest was complimenting the marigold wall and the photogenic swing seat. PartyFly truly understands traditional aesthetics with a modern twist.",
    serviceUsed: "Haldi & Mehndi Fiesta",
    date: "2026-03-15",
  },
  {
    id: "t4",
    name: "Vikram Singh",
    initials: "VS",
    rating: 5,
    review:
      "Booked the engagement package for my sister's ring ceremony. The grand floral stage was breathtaking, and the LED uplighting set the mood perfectly. Worth every rupee!",
    serviceUsed: "Elegant Ring Ceremony",
    date: "2026-02-20",
  },
];
