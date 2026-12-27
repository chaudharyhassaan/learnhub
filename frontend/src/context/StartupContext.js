import { createContext, useContext } from 'react'

// Error screens can replay the same preloader without reloading or losing the current page.
export const StartupContext = createContext(null)

export function useStartup() {
  return useContext(StartupContext)
}
