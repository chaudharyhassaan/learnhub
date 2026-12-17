import { useState } from 'react'
import { flushSync } from 'react-dom'
import { Moon, Sun } from 'react-bootstrap-icons'
import { applyTheme, saveTheme } from '../../utils/theme'

// Capture the current page first so the new colours can be revealed over it.
export default function ThemeToggle() {
  const [dark, setDark] = useState(() => document.documentElement.dataset.bsTheme === 'dark')

  function toggleTheme(event) {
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

    const { left, top, width, height } = event.currentTarget.getBoundingClientRect()
    const x = left + width / 2
    const y = top + height / 2
    // Use the farthest corner so the irregular edge clears the whole viewport.
    const farthest = Math.hypot(Math.max(x, root.clientWidth - x), Math.max(y, root.clientHeight - y))
    const geometry = {
      '--lh-wipe-x': x + 'px',
      '--lh-wipe-y': y + 'px',
      '--lh-wipe-radius': Math.ceil(farthest * 1.72) + 'px',
    }
    for (const [name, value] of Object.entries(geometry)) root.style.setProperty(name, value)

    root.setAttribute('data-theme-wipe', '')
    const transition = document.startViewTransition(() => flushSync(update))
    // A hidden tab or a resized viewport can skip the animation after the theme is set.
    const finish = () => {
      root.removeAttribute('data-theme-wipe')
      for (const name of Object.keys(geometry)) root.style.removeProperty(name)
    }
    transition.finished.then(finish, finish)
  }

  return <button type="button" className="btn btn-outline-primary lh-theme-toggle"
    aria-label="Dark mode" aria-pressed={dark} title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
    onClick={toggleTheme}>
    {dark ? <Sun aria-hidden="true" size={20} /> : <Moon aria-hidden="true" size={20} />}
  </button>
}
