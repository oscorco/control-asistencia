/**
 * Temas de color de la app. Cada tema define la escala `primary` (50–900).
 * applyTheme() escribe los canales RGB en variables CSS (--primary-*), que
 * Tailwind usa para todas las clases `primary-*` (ver tailwind.config.js).
 */
export type ThemeName = 'primary' | 'blue' | 'emerald' | 'violet' | 'amber'

export const DEFAULT_THEME: ThemeName = 'primary'

export const THEME_PALETTES: Record<ThemeName, Record<string, string>> = {
  primary: { 50: '#E0F2FE', 100: '#BAE6FD', 200: '#7DD3FC', 300: '#38BDF8', 400: '#0EA5E9', 500: '#0284C7', 600: '#0369A1', 700: '#075985', 800: '#0C4A6E', 900: '#082F49' },
  blue: { 50: '#EFF6FF', 100: '#DBEAFE', 200: '#BFDBFE', 300: '#93C5FD', 400: '#60A5FA', 500: '#3B82F6', 600: '#2563EB', 700: '#1D4ED8', 800: '#1E40AF', 900: '#1E3A8A' },
  emerald: { 50: '#ECFDF5', 100: '#D1FAE5', 200: '#A7F3D0', 300: '#6EE7B7', 400: '#34D399', 500: '#10B981', 600: '#059669', 700: '#047857', 800: '#065F46', 900: '#064E3B' },
  violet: { 50: '#F5F3FF', 100: '#EDE9FE', 200: '#DDD6FE', 300: '#C4B5FD', 400: '#A78BFA', 500: '#8B5CF6', 600: '#7C3AED', 700: '#6D28D9', 800: '#5B21B6', 900: '#4C1D95' },
  amber: { 50: '#FFFBEB', 100: '#FEF3C7', 200: '#FDE68A', 300: '#FCD34D', 400: '#FBBF24', 500: '#F59E0B', 600: '#D97706', 700: '#B45309', 800: '#92400E', 900: '#78350F' },
}

function hexToChannels(hex: string): string {
  const h = hex.replace('#', '')
  const r = parseInt(h.slice(0, 2), 16)
  const g = parseInt(h.slice(2, 4), 16)
  const b = parseInt(h.slice(4, 6), 16)
  return `${r} ${g} ${b}`
}

/** Aplica un tema escribiendo las variables CSS --primary-* en :root. */
export function applyTheme(theme: ThemeName | string | undefined | null): void {
  const name = (theme && theme in THEME_PALETTES ? theme : DEFAULT_THEME) as ThemeName
  const palette = THEME_PALETTES[name]
  const root = document.documentElement
  for (const [shade, hex] of Object.entries(palette)) {
    root.style.setProperty(`--primary-${shade}`, hexToChannels(hex))
  }
}
