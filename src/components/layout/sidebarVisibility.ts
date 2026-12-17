// Sidebar only. Set either flag to true to restore its menu.
const showContributionInSidebar = false
const showTetikasaInSidebar = false

export function isSidebarLinkVisible(path: string): boolean {
  if (path === '/fandraisan-anjara' || path.startsWith('/fandraisan-anjara/')) return showContributionInSidebar
  if (path === '/tetikasa' || path.startsWith('/tetikasa/')) return showTetikasaInSidebar
  return true
}
