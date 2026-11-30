import Image from "next/image";
import Link from "next/link";

export const metadata = {
  title: "Celebration Ideas | PartyFly",
  description:
    "Browse celebration decoration styles and service ideas from PartyFly in Kolkata.",
};

const ideas = [
  "birthday.webp",
  "baby-shower.webp",
  "baby-welcome.webp",
  "adult-birthday.webp",
  "ring-setup.webp",
  "flower-decoration.webp",
  "banquet-stage-decoration.webp",
  "first-night-decoration.webp",
  "proposal-setup.webp",
  "kids-birthday.webp",
  "birthday-balloon-gift.webp",
  "house-warming-decoration.webp",
];

export default function GalleryPage() {
  return (
    <main className="mx-auto min-h-[70vh] w-full max-w-7xl px-4 py-12 sm:px-8 sm:py-16">
      <p className="mb-3 text-xs font-bold uppercase tracking-[0.25em] text-pf-accent">
        Celebration inspiration
      </p>
      <h1 className="text-3xl font-black text-pf-text sm:text-5xl">
        Party and event decoration ideas
      </h1>
      <p className="mt-4 max-w-2xl text-sm leading-7 text-pf-text-secondary">
        Browse styles from our service catalogue. These images illustrate
        decoration ideas and are not presented as a record of specific completed
        customer events.
      </p>
      <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
        {ideas.map((image, index) => (
          <div
            key={image}
            className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-pf-border bg-pf-surface"
          >
            <Image
              src={`/images/celebrations/${image}`}
              alt={`PartyFly decoration idea ${index + 1}`}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className="object-cover"
            />
          </div>
        ))}
      </div>
      <div className="mt-10 text-center">
        <Link href="/contact" className="pf-btn pf-btn-primary">Discuss a setup</Link>
      </div>
    </main>
  );
}
