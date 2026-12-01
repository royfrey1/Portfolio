// Cara de la tarjeta: color SÓLIDO opaco (token --color-card-solid, medido sobre la tarjeta en reposo) y, encima,
// un degradado vertical también opaco con la misma media (--color-card-top → --color-card-bottom). Mientras la
// tarjeta se mueve solo se dibuja el sólido; el degradado y el brillo superior son una capa que se enciende en reposo.
// Sin backdrop-filter (una tarjeta que se mueve en 3D + blur rinde mal).
export const CARD_SOLID = 'var(--color-card-solid)';
export const CARD_GRADIENT = 'linear-gradient(180deg, var(--color-card-top), var(--color-card-bottom))';
export const CARD_HIGHLIGHT = 'inset 0 1px 0 rgb(255 255 255 / 0.08)';
// Para el esqueleto y la pila invisible (no se mueven): cara en reposo completa
export const CARD_STYLE = {
  background: `${CARD_GRADIENT}, ${CARD_SOLID}`,
};
// Caja de la tarjeta: padding y centrado (igual para la tarjeta visible, la pila invisible y el esqueleto)
export const CARD_LAYOUT = 'flex flex-1 flex-col justify-center rounded-3xl px-8 py-[clamp(24px,3svh,40px)] md:px-10';
// Borde y brillo superior: los tiene la pila invisible y el esqueleto; la tarjeta visible los pone BorderGlow
// (mismo borde de 1 px, así la altura reservada es exacta)
export const CARD_FRAME = 'border border-white/10 shadow-[inset_0_1px_0_rgb(255_255_255/0.08)]';

// ----- Oscurecimiento "hacia el fondo" (tarea 21) -----
// La cara de la tarjeta se oscurece SOLA, sin capa semitransparente encima. La curva de "niebla" f (0 = reposo,
// 1 = igual al fondo de la página) la anima motion sobre la variable CSS --fog del elemento de la cara, y la cara
// usa una mezcla lineal en RGB entre su color de reposo y ink-950, siempre con alpha 1.
export const FOG_FACE = 'color-mix(in srgb, var(--color-card-solid) calc((1 - var(--fog, 0)) * 100%), var(--color-ink-950))';
// El texto/avatar/enlace seguían la misma curva (antes los cubría la niebla): opacidad = 1 − k·f. Con k = 1 el contenido
// queda como con el overlay anterior (el overlay mezclaba hacia ink-950 con el mismo factor).
export const FOG_CONTENT_K = 1;
export const FOG_CONTENT_OPACITY = `calc(1 - ${FOG_CONTENT_K} * var(--fog, 0))`;
// Borde de 1 px: color OPACO (white/10 sobre la cara: 22·0,9+25,5 / 26·0,9+25,5 → rgb 45/49/45) que también sigue a la
// niebla: a niebla 1 es igual al fondo de la página (invisible), a 0 es el borde de reposo. Sin alpha.
export const FOG_BORDER = 'color-mix(in srgb, var(--color-card-border) calc((1 - var(--fog, 0)) * 100%), var(--color-ink-950))';
