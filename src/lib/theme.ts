/** Lys/mørk modus: følg telefonen, eller tving lys eller mørk. Lagres per enhet. */
export type ThemeChoice = 'system' | 'light' | 'dark'

const KEY = 'jobbsmart.theme'
const media = () => window.matchMedia('(prefers-color-scheme: dark)')

export function getTheme(): ThemeChoice {
  try {
    const v = localStorage.getItem(KEY)
    return v === 'light' || v === 'dark' ? v : 'system'
  } catch {
    return 'system'
  }
}

export function applyTheme(choice = getTheme()): void {
  const dark = choice === 'dark' || (choice === 'system' && media().matches)
  document.documentElement.classList.toggle('dark', dark)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#1b1f24' : '#ffffff')
}

export function setTheme(choice: ThemeChoice): void {
  try {
    if (choice === 'system') localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, choice)
  } catch {
    /* ignorer */
  }
  applyTheme(choice)
}

/** Følger endringer i telefonens innstilling når valget er «system». */
export function watchSystemTheme(): void {
  media().addEventListener('change', () => applyTheme())
}
