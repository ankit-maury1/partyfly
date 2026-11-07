import SafeImage from "./safe-image";
import Link from "next/link";
import SectionHeading from "@/components/ui/section-heading";

type ServiceItem = {
  title: string;
  imageUrl: string;
  category: string;
};

type ServiceGroup = {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  items: ServiceItem[];
};

const SERVICE_GROUPS: ServiceGroup[] = [
  {
    id: "wedding",
    eyebrow: "Timeless celebrations",
    title: "Wedding",
    subtitle: "Thoughtfully styled spaces for every beautiful wedding moment.",
    items: [
      ["Full wedding decoration", "all-party-decoration", "wedding"],
      ["Bride & groom special entry", "bride-to-be", "wedding"],
      ["Wedding stage", "banquet-stage-decoration", "wedding"],
      ["Wedding gate", "flower-decoration", "wedding"],
      ["Selfie zone", "ring-setup", "wedding"],
      ["Passage", "all-party-decoration", "wedding"],
      ["Mandap", "flower-decoration", "wedding"],
      ["Mahendi decoration", "kids-activities", "wedding"],
      ["Haldi decoration", "holi-decoration", "wedding"],
      ["Ring ceremony", "ring-setup", "engagement"],
      ["Sangeeta setup", "neon-decoration", "wedding"],
      ["Open area", "banquet-stage-decoration", "wedding"],
    ].map(([title, image, category]) => ({
      title,
      imageUrl: `/images/celebrations/${image}.webp`,
      category,
    })),
  },
  {
    id: "photography",
    eyebrow: "Frames worth keeping",
    title: "Photography",
    subtitle: "Cinematic photography experiences for life's most treasured chapters.",
    items: [
      ["Maternity shoot", "baby-shower", "baby-shower"],
      ["New born shoot", "baby-welcome", "baby-welcome"],
      ["Pre birthday shoot", "birthday", "birthday"],
      ["Birthday shoot", "adult-birthday", "birthday"],
      ["Engagement shoot", "proposal-setup", "engagement"],
      ["Wedding package", "wedding-anniversary", "wedding"],
      ["Wedding shoot", "bride-to-be", "wedding"],
      ["Both side wedding shoot", "banquet-stage-decoration", "wedding"],
      ["Pre wedding shoot", "ring-setup", "engagement"],
    ].map(([title, image, category]) => ({
      title,
      imageUrl: `/images/celebrations/${image}.webp`,
      category,
    })),
  },
  {
    id: "kids-celebrations",
    eyebrow: "Little moments, big magic",
    title: "Kids celebrations",
    subtitle: "Playful, colourful experiences designed around your little one's imagination.",
    items: [
      ["Kids decorations", "kids-birthday-decoration", "kids-birthday"],
      ["Entertainment & activities", "kids-activities", "kids-activities"],
      ["Kids birthday games & activities", "carnival", "kids-activities", "kids-celebrations"],
    ].map(([title, image, category, folder = "celebrations"]) => ({
      title,
      imageUrl: `/images/${folder}/${image}.webp`,
      category,
    })),
  },
  {
    id: "baby-celebrations",
    eyebrow: "Soft beginnings",
    title: "Baby celebrations",
    subtitle: "Gentle, photo-ready setups for the sweetest family milestones.",
    items: [
      ["Baby shower", "baby-shower", "baby-shower"],
      ["Baby welcome", "baby-welcome", "baby-welcome"],
      ["Naming ceremony", "baby-welcome", "baby-welcome"],
      ["Annaprashan ceremony", "rice-ceremony", "rice-ceremony"],
    ].map(([title, image, category]) => ({
      title,
      imageUrl: `/images/celebrations/${image}.webp`,
      category,
    })),
  },
];

export default function SpecializedServicesSection() {
  return (
    <>
      {SERVICE_GROUPS.map((group) => (
        <section
          key={group.id}
          id={group.id}
          className="px-4 py-10 sm:px-8 sm:py-14 lg:px-12"
        >
          <div className="mx-auto max-w-7xl">
            <SectionHeading
              label={group.eyebrow}
              heading={group.title}
              subtitle={group.subtitle}
            />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-6">
              {group.items.map((item) => (
                <Link
                  key={item.title}
                  href={`/services?category=${item.category}`}
                  prefetch={false}
                  className="glass-card group overflow-hidden rounded-2xl border border-(--pf-border) transition-all duration-300 hover:-translate-y-1 hover:border-pf-accent"
                >
                  <div className="relative aspect-[4/3] overflow-hidden">
                    <SafeImage
                      fallbackTitle={item.title}
                      useBrandCardFallback={true}
                      src={item.imageUrl}
                      alt={`${item.title} by Partyfly`}
                      fill
                      sizes="(max-width: 640px) 50vw, (max-width: 1280px) 25vw, 16vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-linear-to-t from-black/70 via-black/10 to-transparent" />
                    <span className="absolute bottom-2 left-2 right-2 text-xs font-bold leading-tight text-white sm:text-sm">
                      {item.title}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      ))}
    </>
  );
}
