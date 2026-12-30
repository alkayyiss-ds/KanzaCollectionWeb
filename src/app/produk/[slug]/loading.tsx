export default function ProductDetailLoading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 animate-pulse">
      <div className="h-4 w-48 rounded-md bg-[#EAE5DC]/70" />
      <div className="mt-5 grid gap-8 md:grid-cols-2">
        <div className="aspect-[3/4] w-full rounded-3xl bg-[#EAE5DC]/70" />
        <div className="space-y-4">
          <div className="h-6 w-28 rounded-full bg-[#EAE5DC]/70" />
          <div className="h-8 w-3/4 rounded-lg bg-[#EAE5DC]/80" />
          <div className="h-7 w-40 rounded-lg bg-[#EAE5DC]/70" />
          <div className="mt-6 h-24 w-full rounded-2xl bg-[#EAE5DC]/50" />
          <div className="mt-6 flex gap-3">
            <div className="h-12 flex-1 rounded-2xl bg-[#EAE5DC]/80" />
            <div className="h-12 flex-1 rounded-2xl bg-[#EAE5DC]/60" />
          </div>
        </div>
      </div>
    </div>
  );
}
