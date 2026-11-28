import { createContext, useContext } from 'react'
import type { Page } from './utils/progress'
export interface Route { page: Page; destId?: string }
export const NavCtx = createContext<{ route: Route; go: (page: Page, destId?: string) => void }>({ route: { page: 'home' }, go: () => {} })
export const useNav = () => useContext(NavCtx)
