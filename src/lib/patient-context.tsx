/**
 * [INPUT]: Router 的显式患者路径、账号范围内的内存状态。
 * [OUTPUT]: PatientContextProvider、usePatientContext 与 patientIdFromLocation。
 * [POS]: 产品导航的患者选择；不持久化、不合并病历、不提供写入身份。
 * [PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md
 */
import { createContext, useContext, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'

export function patientIdFromLocation(location: { pathname: string; search: string }) {
  const path = location.pathname.replace(/^\/demo(?=\/)/, '')
  const match = path.match(/^\/(?:record|analytics)\/([^/]+)/)
  if (match) {
    try { return decodeURIComponent(match[1]) } catch { return null }
  }
  return new URLSearchParams(location.search).get('patient') || null
}

const PatientContext = createContext<string | null>(null)

export function PatientContextProvider({ children }: { children: ReactNode }) {
  const location = useLocation()
  const explicitId = patientIdFromLocation(location)
  const [lastId, setLastId] = useState<string | null>(explicitId)
  if (explicitId && explicitId !== lastId) setLastId(explicitId)
  return <PatientContext.Provider value={explicitId ?? lastId}>{children}</PatientContext.Provider>
}

export function usePatientContext() {
  const selected = useContext(PatientContext)
  const location = useLocation()
  return patientIdFromLocation(location) ?? selected
}
