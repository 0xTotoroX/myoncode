/**
 * [INPUT]: React Context。
 * [OUTPUT]: 账户主题上下文与类型。
 * [POS]: 与会热更新的Pearl组件图隔离，避免CSS/组件热更新生成另一份上下文身份。
 * [PROTOCOL]: 接口变化时更新本头部与目录地图。
 */
import { createContext } from 'react'
export type Theme = 'dark' | 'light'
export type ThemeContextValue = {
  accent: string
  setAccent: (accent: string) => void
  setTheme: (theme: Theme) => void
  theme: Theme
  toggleTheme: () => void
}
export const ThemeContext = createContext<ThemeContextValue | null>(null)
