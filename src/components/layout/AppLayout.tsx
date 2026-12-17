import { Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { PublicNavigation } from './PublicNavigation'

export function AppLayout() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const publicPage = /^\/(accueil|presentation|connexion|inscription|suivi-inscription)\/?$/i.test(pathname)
  return <>{!user && publicPage && <PublicNavigation />}<Outlet /></>
}
