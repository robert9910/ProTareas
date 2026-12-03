// Recetas de botones y superficies reutilizables (ProTareas 2.0:
// tinta night sobre papel, esquinas discretas). Cambiar aquí actualiza
// formularios y acciones en toda la app.

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-dark";

export const btnPrimary =
  `inline-flex h-10 items-center justify-center gap-1.5 rounded-md bg-night px-4 text-sm font-semibold text-paper transition hover:bg-night-soft active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none ${focus}`;

export const btnSecondary =
  `inline-flex h-10 items-center justify-center gap-1.5 rounded-md border border-night/15 bg-white/70 px-4 text-sm font-semibold text-night transition hover:border-night/40 hover:bg-white active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none ${focus}`;

export const btnDanger =
  `inline-flex h-10 items-center justify-center gap-1.5 rounded-md border border-status-rejected/30 bg-white/70 px-4 text-sm font-semibold text-[#b91c1c] transition hover:bg-status-rejected/5 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none ${focus}`;

export const btnSuccess =
  `inline-flex h-10 items-center justify-center gap-1.5 rounded-md bg-[#15803d] px-4 text-sm font-semibold text-white transition hover:bg-[#166534] active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none ${focus}`;

export const inputClass =
  "rounded-md border border-night/15 bg-white/70 px-3 py-2.5 text-night placeholder:text-night/40 transition focus:border-night/40 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/25";

export const card = "rounded-md border border-night/10 bg-white/70 p-5";
