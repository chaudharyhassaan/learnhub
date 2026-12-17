import { useState } from 'react'
import { flushSync } from 'react-dom'
import { Moon, Sun } from 'react-bootstrap-icons'
import { applyTheme, saveTheme } from '../../utils/theme'

// Capture the current page first so the new colours can be revealed over it.
export default function ThemeToggle() {
  const [dark, setDark] = useState(() => document.documentElement.dataset.bsTheme === 'dark')

  function toggleTheme() {
    const root = document.documentElement
    if (root.hasAttribute('data-theme-wipe')) return
    const nextTheme = dark ? 'light' : 'dark'
    function update() {
      applyTheme(nextTheme)
      setDark(!dark)
      saveTheme(nextTheme)
    }

    if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      update()
      return
    }

    root.setAttribute('data-theme-wipe', '')
    const transition = document.startViewTransition(() => flushSync(update))
    // A hidden tab or a resized viewport can skip the animation after the theme is set.
    const finish = () => root.removeAttribute('data-theme-wipe')
    transition.finished.then(finish, finish)
  }

  return <button type="button" className="btn btn-outline-primary lh-theme-toggle"
    aria-label="Dark mode" aria-pressed={dark} title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
    onClick={toggleTheme}>
    {dark ? <Sun aria-hidden="true" size={20} /> : <Moon aria-hidden="true" size={20} />}
  </button>
}
