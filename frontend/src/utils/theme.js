const preferenceKey = 'learnhub_theme'

export function restoreTheme() {
  try {
    if (localStorage.getItem(preferenceKey) === 'dark') applyTheme('dark')
  } catch {
    // The default light theme still works when browser storage is unavailable.
  }
}

export function applyTheme(theme) {
  const root = document.documentElement
  if (theme === 'dark') root.setAttribute('data-bs-theme', 'dark')
  else root.removeAttribute('data-bs-theme')
}

export function saveTheme(theme) {
  try {
    localStorage.setItem(preferenceKey, theme)
  } catch {
    // The theme still applies to the current page when storage is blocked.
  }
}
