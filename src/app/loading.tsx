export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 animate-pulse">
      <div className="h-12 w-full rounded-2xl bg-[#EAE5DC]/70" />
      <div className="mt-5 h-52 w-full rounded-3xl bg-[#EAE5DC]/70 md:h-72" />
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-5 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, idx) => (
          <div key={idx} className="rounded-2xl bg-white p-3 shadow-xs">
            <div className="aspect-[3/4] w-full rounded-xl bg-[#EAE5DC]/60" />
            <div className="mt-3 h-4 w-3/4 rounded-md bg-[#EAE5DC]/70" />
            <div className="mt-2 h-3 w-1/2 rounded-md bg-[#EAE5DC]/50" />
          </div>
        ))}
      </div>
    </div>
  );
}
