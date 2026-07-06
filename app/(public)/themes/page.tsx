export const metadata = {
  title: "Party Themes",
  description:
    "Explore our wide range of party themes — birthdays, baby showers, weddings, anniversaries, and seasonal celebrations in Kolkata.",
  openGraph: {
    title: "Party Themes | PartyFly",
    description:
      "Discover stunning party themes for every occasion — birthdays, baby showers, weddings & more in Kolkata.",
    url: "https://partyfly.in/themes",
  },
  alternates: {
    canonical: "https://partyfly.in/themes",
  },
};

export default function ThemesPage() {
  return (
    <div className="min-h-screen bg-(--pf-bg) px-5 py-24 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-7xl text-center">
        <h1 className="mb-6 text-4xl font-extrabold sm:text-5xl">Party Themes</h1>
        <p className="text-pf-text-secondary">
          Explore our wide range of party themes.
        </p>
      </div>
    </div>
  );
}
