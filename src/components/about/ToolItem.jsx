// Ítem de la cinta de herramientas de /sobre-mi (tarea 34; separado del LogoLoop compartido en la tarea 37):
// logo SVG inline (toolLogos.js, monocromo con currentColor) + nombre visible.
function Logo({ logo }) {
  return logo.strokePaths ? (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true" className="h-full w-auto">
      {logo.strokePaths.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="h-full w-auto">
      <path d={logo.path} />
    </svg>
  );
}

// `brand`: color de marca siempre (fila estática de reduced-motion, atenuada)
export default function ToolItem({ logo, brand = false }) {
  return (
    <li className="group/tool flex shrink-0 items-center gap-3" style={{ '--brand': logo.color }}>
      <span
        className={`h-[26px] md:h-[34px] transition-[color,transform] duration-200 ease-out group-hover/tool:scale-[1.06] group-hover/tool:text-[var(--brand)] ${
          brand ? 'text-[var(--brand)] opacity-75' : 'text-ink-300'
        }`}
      >
        <Logo logo={logo} />
      </span>
      <span className="font-sans text-sm text-ink-300 transition-colors duration-200 group-hover/tool:text-ink-50">
        {logo.name}
      </span>
    </li>
  );
}
