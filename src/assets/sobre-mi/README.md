# Foto de "Sobre mí"

Poné acá la foto con el nombre **`roy.webp`** (también sirven `roy.jpg`, `roy.jpeg`, `roy.png` o `roy.avif`).

- Formato vertical 4:5, recomendado **900 × 1125 px**, WebP, **≤ 150 kB**.
- La sección la detecta sola (`import.meta.glob` en `src/components/about/AboutPhoto.jsx`); no hay que tocar código.
- Si no hay foto, se muestra un marcador con el logo del tucán.
- Se recorta con `object-cover object-top`: dejá la cara en el tercio superior.
