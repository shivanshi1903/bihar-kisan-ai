import React, { useState } from 'react';
import {
  BarChart3,
  Bot,
  Bug,
  Calculator,
  CloudRain,
  Database,
  Droplets,
  FileText,
  Info,
  Landmark,
  LayoutDashboard,
  Leaf,
  Menu,
  Package,
  Phone,
  Sprout,
  Stethoscope,
  Store,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { BIHAR_DISTRICTS } from '../data/biharDistricts';
import { useAgriData } from '../context/AgriDataContext';
import type { AppRoute } from '../types/agri';

interface NavItem {
  label: string;
  route: AppRoute;
  icon: React.FC<{ className?: string }>;
  group: 'Overview' | 'AI & Advisory' | 'Markets & Data' | 'Resources';
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Farm Dashboard', route: '/', icon: LayoutDashboard, group: 'Overview' },
  { label: 'Crop Planner', route: '/crop-planner', icon: Sprout, group: 'AI & Advisory' },
  { label: 'FasalDoctor AI', route: '/disease-detection', icon: Stethoscope, group: 'AI & Advisory' },
  { label: 'JalRakshak', route: '/smart-irrigation', icon: Droplets, group: 'AI & Advisory' },
  { label: 'PestGuard', route: '/pest-management', icon: Bug, group: 'AI & Advisory' },
  { label: 'AI Assistant', route: '/farming-assistant', icon: Bot, group: 'AI & Advisory' },
  { label: 'MausamAlert', route: '/weather-advisory', icon: CloudRain, group: 'Markets & Data' },
  { label: 'MandiMitra', route: '/mandi-prices', icon: Store, group: 'Markets & Data' },
  { label: 'Profit Calculator', route: '/profit-calculator', icon: Calculator, group: 'Markets & Data' },
  { label: 'Harvest & Storage', route: '/harvest-management', icon: Package, group: 'Markets & Data' },
  { label: 'Dataset Analytics', route: '/datasets', icon: Database, group: 'Markets & Data' },
  { label: 'Bihar Schemes', route: '/bihar-government-schemes', icon: Landmark, group: 'Resources' },
  { label: 'Saved Reports', route: '/reports', icon: FileText, group: 'Resources' },
  { label: 'About & Sources', route: '/about', icon: Info, group: 'Resources' },
  { label: 'Contact', route: '/contact', icon: Phone, group: 'Resources' },
];

const GROUPS: NavItem['group'][] = ['Overview', 'AI & Advisory', 'Markets & Data', 'Resources'];

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    currentRoute,
    navigate,
    selectedDistrict,
    setSelectedDistrict,
    districtInfo,
    toasts,
    dismissToast,
  } = useAgriData();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const activeNav = NAV_ITEMS.find((item) => item.route === currentRoute) || NAV_ITEMS[0];

  const handleNavClick = (route: AppRoute) => {
    navigate(route);
    setMobileMenuOpen(false);
  };

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#103B27] text-white select-none">
      <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleNavClick('/');
          }}
          className="flex items-center gap-2.5 text-white whitespace-nowrap shrink-0"
        >
          <span className="w-8 h-8 rounded-lg bg-[#F5C542] text-[#103B27] flex items-center justify-center shrink-0">
            <Leaf className="w-5 h-5" />
          </span>
          <span className="font-display font-bold text-base tracking-tight">
            Bihar KisanSathi AI
          </span>
        </a>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-4 py-3 border-b border-white/10">
        <label htmlFor="sidebar-district-select" className="block text-[11px] text-[#A6D96A] mb-1.5">
          Active Bihar District
        </label>
        <select
          id="sidebar-district-select"
          value={selectedDistrict}
          onChange={(e) => setSelectedDistrict(e.target.value)}
          className="w-full bg-[#174D32] text-white text-sm rounded-lg px-3 py-2 border border-white/15 focus:outline-none focus:ring-2 focus:ring-[#F5C542]"
        >
          {BIHAR_DISTRICTS.map((d) => (
            <option key={d.name} value={d.name}>
              {d.name}
            </option>
          ))}
        </select>
        <p className="mt-1.5 text-[11px] text-white/75 truncate">{districtInfo.zone}</p>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Primary Navigation">
        {GROUPS.map((group) => (
          <div key={group}>
            <div className="px-3 mb-1.5 text-[11px] font-medium text-[#A6D96A]/90">
              {group}
            </div>
            <div className="space-y-0.5">
              {NAV_ITEMS.filter((item) => item.group === group).map((item) => {
                const Icon = item.icon;
                const active = currentRoute === item.route;
                return (
                  <button
                    key={item.route}
                    type="button"
                    onClick={() => handleNavClick(item.route)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#F5C542] text-[#103B27]'
                        : 'text-white/85 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-4 border-t border-white/10 text-[11px] text-white/70">
        38 Bihar Districts · Official Open Data &amp; Live Weather
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8FAF2] text-[#1C3025]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-black/45"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ duration: 0.2 }}
              className="relative w-72 max-w-[85vw] h-full z-10"
            >
              {SidebarContent}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean 3-Zone Top Bar */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#DFE6D5] px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#174D32] hover:bg-[#EFF4E8] shrink-0"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="font-display font-semibold text-[#174D32] whitespace-nowrap shrink-0">
                {activeNav.label}
              </span>
              <span className="text-[#9DB0A2] hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="text-[#4B6354] hidden sm:inline truncate">
                {selectedDistrict}, Bihar
              </span>
            </div>
          </div>

          <nav className="hidden xl:flex items-center gap-6 text-sm font-medium text-[#4B6354]">
            <button
              type="button"
              onClick={() => navigate('/crop-planner')}
              className="hover:text-[#174D32] transition-colors whitespace-nowrap shrink-0"
            >
              Crop Planner
            </button>
            <button
              type="button"
              onClick={() => navigate('/disease-detection')}
              className="hover:text-[#174D32] transition-colors whitespace-nowrap shrink-0"
            >
              FasalDoctor
            </button>
            <button
              type="button"
              onClick={() => navigate('/mandi-prices')}
              className="hover:text-[#174D32] transition-colors whitespace-nowrap shrink-0"
            >
              Mandi Prices
            </button>
            <button
              type="button"
              onClick={() => navigate('/bihar-government-schemes')}
              className="hover:text-[#174D32] transition-colors whitespace-nowrap shrink-0"
            >
              Schemes
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => navigate('/datasets')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#174D32] text-white text-xs sm:text-sm font-medium hover:bg-[#103B27] transition-colors whitespace-nowrap shrink-0"
            >
              <BarChart3 className="w-4 h-4 text-[#F5C542]" />
              <span>Data &amp; Analytics</span>
            </button>
          </div>
        </header>

        {/* Page Viewport */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1360px] w-full mx-auto">
          <motion.div
            key={currentRoute}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22 }}
          >
            {children}
          </motion.div>
        </main>

        {/* Clean Footer */}
        <footer className="border-t border-[#DFE6D5] bg-white px-4 sm:px-6 lg:px-8 py-5 text-xs text-[#546B5C]">
          <div className="max-w-[1360px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <p>
              Bihar KisanSathi AI · Transparent agricultural decision support for all 38 districts of Bihar.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => navigate('/about')}
                className="hover:text-[#174D32] underline-offset-2 hover:underline"
              >
                Data Sources &amp; Methodology
              </button>
              <button
                type="button"
                onClick={() => navigate('/reports')}
                className="hover:text-[#174D32] underline-offset-2 hover:underline"
              >
                Saved Reports
              </button>
              <button
                type="button"
                onClick={() => navigate('/contact')}
                className="hover:text-[#174D32] underline-offset-2 hover:underline"
              >
                Contact
              </button>
            </div>
          </div>
        </footer>
      </div>

      {/* Toast Notifications */}
      <div
        className="fixed bottom-4 right-4 z-50 space-y-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
        aria-live="polite"
      >
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              className={`pointer-events-auto rounded-xl border p-3.5 shadow-sm flex items-start justify-between gap-3 ${
                t.tone === 'error'
                  ? 'bg-red-50 border-red-200 text-red-900'
                  : t.tone === 'warning'
                  ? 'bg-[#FFF4C2] border-[#E8AC23] text-[#1C3025]'
                  : 'bg-white border-[#278A4D] text-[#1C3025]'
              }`}
            >
              <div>
                <p className="text-xs font-semibold">{t.title}</p>
                {t.detail && <p className="text-xs opacity-85 mt-0.5">{t.detail}</p>}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                className="text-xs opacity-60 hover:opacity-100"
                aria-label="Dismiss notification"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
};
