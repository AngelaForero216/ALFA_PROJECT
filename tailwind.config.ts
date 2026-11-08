import type { Config } from 'tailwindcss';

/**
 * Tailwind queda instalado y listo para usarse en este proyecto. El diseño
 * visual actual vive en src/styles/main.css (paleta vino/oro/ónix), así que
 * este config no define tokens de color propios — se pueden ir agregando
 * aquí a medida que se migren componentes a clases utilitarias de Tailwind.
 */
export default {
  content: ['./*.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {},
  },
  plugins: [],
} satisfies Config;
