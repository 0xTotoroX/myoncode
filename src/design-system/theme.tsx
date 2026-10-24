/** [INPUT]: Pearl 变量、独立控件、公共布局与 React。[OUTPUT]: ThemeScope、ThemeProvider/useTheme。
 * [POS]: 当前主题唯一入口；不读取账号偏好或本地存储。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md */
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
const ThemeContext = createContext({ dark: false, toggle: () => {} })
export function ThemeScope({ children, dark, onToggle }: { children: ReactNode; dark: boolean; onToggle: () => void }) {
  return <ThemeContext.Provider value={{ dark, toggle: onToggle }}>{children}</ThemeContext.Provider>
}
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [dark, setDark] = useState(false)
  useEffect(() => { document.documentElement.dataset.theme = dark ? 'dark' : 'light' }, [dark])
  return <ThemeContext.Provider value={{ dark, toggle: () => setDark(value => !value) }}>{children}</ThemeContext.Provider>
}
export function useTheme() { return useContext(ThemeContext) }
