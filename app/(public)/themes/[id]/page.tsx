export default async function ThemeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  
  return (
    <div className="min-h-screen bg-[var(--pf-bg)] px-5 py-24 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-7xl text-center">
        <h1 className="mb-6 text-4xl font-extrabold sm:text-5xl">Theme: {id}</h1>
        <p className="text-[var(--pf-text-secondary)]">
          Theme details coming soon.
        </p>
      </div>
    </div>
  );
}
