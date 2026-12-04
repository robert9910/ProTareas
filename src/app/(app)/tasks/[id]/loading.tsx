// Skeleton del detalle de un proyecto: encabezado, tarjeta oscura y chat.
export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-[1240px] px-4 pb-20 pt-6 sm:px-6 lg:px-10 lg:pt-10" aria-busy="true" aria-label="Cargando proyecto">
      <div className="animate-pulse motion-reduce:animate-none">
        <div className="h-3 w-28 rounded bg-night/10" />
        <div className="mt-6 grid gap-6 border-b border-night/10 pb-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-12">
          <div>
            <div className="h-3 w-48 rounded bg-night/10" />
            <div className="mt-4 h-12 w-3/4 rounded bg-night/10" />
            <div className="mt-4 h-4 w-full max-w-xl rounded bg-night/[0.07]" />
            <div className="mt-2 h-4 w-2/3 max-w-lg rounded bg-night/[0.07]" />
          </div>
          <div className="h-48 rounded-md bg-night/20" />
        </div>
        <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-12">
          <div className="flex flex-col gap-3">
            <div className="h-8 w-44 rounded bg-night/10" />
            <div className="h-32 rounded-md bg-night/[0.05]" />
            <div className="h-32 rounded-md bg-night/[0.05]" />
          </div>
          <div className="h-72 rounded-md bg-night/[0.05]" />
        </div>
      </div>
    </div>
  );
}
