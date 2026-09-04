import { getServiceBySlug, getSiteConfig } from "@/lib/data-fetchers";
import { notFound, redirect, RedirectType } from "next/navigation";
import BookingForm from "@/components/public/BookingForm";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const result = await getServiceBySlug(slug);
  if (!result || !result.service) return { title: "Book Service | PartyFly" };
  return {
    title: `Book ${result.service.title} | PartyFly`,
    description: `Complete your booking for ${result.service.title}.`,
  };
}

export default async function BookServicePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [result, siteConfig] = await Promise.all([
    getServiceBySlug(slug),
    getSiteConfig(),
  ]);

  if (!result || !result.service) notFound();

  const { service, expectedSlug } = result;

  if (slug !== expectedSlug) {
    redirect(`/book/${expectedSlug}`, RedirectType.replace);
  }

  // We need a clean object to pass to the client component (Mongoose docs have methods that can't be serialized)
  const safeService = {
    _id: service._id.toString(),
    title: service.title,
    slug: service.slug,
    shortId: service.shortId,
    priceActual: service.priceActual,
    priceDiscounted: service.priceDiscounted,
    imageUrl: service.imageUrl,
    duration: service.duration,
    location: service.location,
    category: Array.isArray(service.category) ? service.category[0] : service.category,
  };

  return (
    <main className="min-h-screen bg-transparent pb-20 pt-16 sm:pt-24">

      <div className="relative mx-auto max-w-5xl px-5 sm:px-8">
        <BookingForm
          service={safeService}
          whatsappNumber={
            typeof siteConfig?.contact?.whatsapp === "string"
              ? siteConfig.contact.whatsapp
              : (siteConfig?.contact?.whatsapp as any)?.number
          }
        />
      </div>
    </main>
  );
}
