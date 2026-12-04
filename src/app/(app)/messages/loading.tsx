// Skeleton de la bandeja de mensajes.
export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-[1240px] px-4 pb-20 pt-6 sm:px-6 lg:px-10 lg:pt-10" aria-busy="true" aria-label="Cargando mensajes">
      <div className="animate-pulse motion-reduce:animate-none">
        <div className="h-3 w-24 rounded bg-night/10" />
        <div className="mt-4 h-12 w-56 rounded bg-night/10" />
        <div className="mt-8 flex flex-col divide-y divide-night/10 border-y border-night/10">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-center gap-4 py-4">
              <div className="size-10 shrink-0 rounded-md bg-night/10" />
              <div className="flex-1">
                <div className="h-4 w-1/3 rounded bg-night/10" />
                <div className="mt-2 h-3 w-2/3 rounded bg-night/[0.06]" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
