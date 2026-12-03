// Skeleton genérico mientras carga el contenido de una sección.
export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-[1240px] px-4 pb-20 pt-6 sm:px-6 lg:px-10 lg:pt-10" aria-busy="true" aria-label="Cargando">
      <div className="animate-pulse motion-reduce:animate-none">
        <div className="h-3 w-40 rounded bg-night/10" />
        <div className="mt-4 h-14 w-80 max-w-full rounded bg-night/10" />
        <div className="mt-3 h-4 w-96 max-w-full rounded bg-night/[0.07]" />
        <div className="mt-10 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className={`h-[148px] rounded-md ${i === 0 ? "bg-night/20" : "bg-night/[0.06]"}`} />
          ))}
        </div>
        <div className="mt-12 grid gap-12 xl:grid-cols-[1fr_340px]">
          <div className="flex flex-col gap-4">
            <div className="h-8 w-52 rounded bg-night/10" />
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-20 rounded bg-night/[0.05]" />
            ))}
          </div>
          <div className="hidden h-80 rounded-md bg-night/[0.05] xl:block" />
        </div>
      </div>
    </div>
  );
}
