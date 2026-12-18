import {Chat} from '../../Chat';
import React, { useState } from 'react';
import { useNetwork, ActiveTab } from '../../context/NetworkContext';
import {
  House,
  Users,
  FolderKanban,
  Network,
  Lightbulb,
  Share2,
  Building2,
  History,
  Sparkles,
  CalendarDays,
  BookOpen,
  Settings,
  Search,
  Plus,
  Sun,
  Moon,
  Menu,
  X,
  CreditCard,
  QrCode,
  UserCheck,
} from 'lucide-react';

interface AppLayoutProps {
  children: React.ReactNode;
}

export const AppLayout: React.FC<AppLayoutProps> = ({ children }) => {
  const {
    activeTab,
    setActiveTab,
    userProfile,
    theme,
    toggleTheme,
    openModal,
    setSelectedPersonId,
    setSelectedProjectId,
  } = useNetwork();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  // Grouped Navigation items matching reference
  const workspaceNavItems: { id: ActiveTab; label: string; icon: React.ElementType }[] = [
    { id: 'home', label: 'Home', icon: House },
    { id: 'people', label: 'People', icon: Users },
    { id: 'projects', label: 'Projects', icon: FolderKanban },
    { id: 'network', label: 'Network', icon: Network },
    { id: 'opportunities', label: 'Opportunities', icon: Lightbulb },
    { id: 'introductions', label: 'Introductions', icon: Share2 },
    { id: 'organizations', label: 'Organizations', icon: Building2 },
    { id: 'interactions', label: 'Interactions', icon: History },

    { id: 'events', label: 'Events', icon: CalendarDays },
    { id: 'journal', label: 'Journal', icon: BookOpen },
  ];

  const accountNavItems: { id: ActiveTab; label: string; icon: React.ElementType }[] = [
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  React.useEffect(()=>{const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){setQuickAddOpen(false);setMobileMenuOpen(false)}};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[]);
  const handleNavClick = (tab: ActiveTab) => {
    setActiveTab(tab);
    setSelectedPersonId(null);
    setSelectedProjectId(null);
    setMobileMenuOpen(false);
  };

  const getBreadcrumbLabel = () => {
    switch (activeTab) {
      case 'home':
        return 'Home';
      case 'people':
        return 'People';
      case 'projects':
        return 'Projects';
      case 'network':
        return 'Network Graph';
      case 'opportunities':
        return 'Opportunities';
      case 'introductions':
        return 'Introductions';
      case 'organizations':
        return 'Organizations';
      case 'interactions':
        return 'Interactions';
      case 'assistant':
        return 'AI Assistant';
      case 'events':
        return 'Events';
      case 'journal':
        return 'Journal';
      case 'profile':
        return 'Profile';
      case 'settings':
        return 'Settings';
      default:
        return activeTab;
    }
  };

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-[#F6F5F1] dark:bg-[#151916] text-[#202723] dark:text-[#F1F2EC]">
      {/* Mobile Menu Backdrop */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-30 bg-black/40 backdrop-blur-xs md:hidden"
        />
      )}

      {/* Sidebar Navigation */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#F6F5F1] dark:bg-[#151916] border-r border-[#E6E5DF] dark:border-[#354139] flex flex-col transition-transform duration-200 md:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Lockup: Refined identity matching Image 1 */}
        <div className="h-20 flex items-center justify-between px-6 shrink-0">
          <button
            onClick={() => handleNavClick('home')}
            className="flex items-center gap-3 text-left focus:outline-none group"
          >
            <div className="w-8 h-8 rounded-lg bg-[#244B3B] text-white flex items-center justify-center font-serif text-base font-normal tracking-tight shadow-xs">
              <Network size={18} />
            </div>
            <div>
              <span className="font-serif text-[18px] font-normal tracking-tight text-[#202723] dark:text-[#F1F2EC] block leading-tight">
                TapConnet
              </span>
              <span className="text-[9px] font-semibold tracking-[0.14em] uppercase text-[#737B75] dark:text-[#A8B2A9] block mt-0.5">
                YOUR PEOPLE, IN FOCUS
              </span>
            </div>
          </button>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="md:hidden p-1.5 text-[#737B75] hover:text-[#202723] dark:hover:text-[#F1F2EC] rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Global Primary Action Button: + Create & Record */}
        <div className="px-4 pb-3 relative">
          <button
            onClick={() => setQuickAddOpen(!quickAddOpen)}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-[#244B3B] hover:bg-[#1B3A2E] text-white rounded-xl text-xs font-semibold transition-all shadow-xs active:scale-[0.99]"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.2]" />
            <span>Create & Record</span>
          </button>

          {/* Quick Add Dropdown Menu */}
          {quickAddOpen && (
            <div className="absolute left-4 right-4 top-14 z-50 bg-white dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-xl shadow-xl py-1.5 text-xs divide-y divide-[#E6E5DF]/50 dark:divide-[#354139]/60 animate-in fade-in duration-150">
              <div className="py-1">
                <button
                  onClick={() => {
                    setQuickAddOpen(false);
                    openModal('ADD_PERSON');
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-left text-[#202723] dark:text-[#F1F2EC] hover:bg-[#F0EFEA] dark:hover:bg-[#29332D] transition-colors"
                >
                  <Users className="w-3.5 h-3.5 text-[#737B75] dark:text-[#A8B2A9]" />
                  <span>+ Add Person</span>
                </button>
                <button
                  onClick={() => {
                    setQuickAddOpen(false);
                    openModal('ADD_PROJECT');
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-left text-[#202723] dark:text-[#F1F2EC] hover:bg-[#F0EFEA] dark:hover:bg-[#29332D] transition-colors"
                >
                  <FolderKanban className="w-3.5 h-3.5 text-[#737B75] dark:text-[#A8B2A9]" />
                  <span>+ Add Project</span>
                </button>
                <button
                  onClick={() => {
                    setQuickAddOpen(false);
                    openModal('ADD_INTERACTION');
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-left text-[#202723] dark:text-[#F1F2EC] hover:bg-[#F0EFEA] dark:hover:bg-[#29332D] transition-colors"
                >
                  <History className="w-3.5 h-3.5 text-[#737B75] dark:text-[#A8B2A9]" />
                  <span>+ Log Interaction</span>
                </button>
                <button
                  onClick={() => {
                    setQuickAddOpen(false);
                    openModal('ADD_OPPORTUNITY');
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-left text-[#202723] dark:text-[#F1F2EC] hover:bg-[#F0EFEA] dark:hover:bg-[#29332D] transition-colors"
                >
                  <Lightbulb className="w-3.5 h-3.5 text-[#527563] dark:text-[#A9D1B4]" />
                  <span>+ Add Opportunity</span>
                </button>
                <button
                  onClick={() => {
                    setQuickAddOpen(false);
                    openModal('ADD_ORGANIZATION');
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-left text-[#202723] dark:text-[#F1F2EC] hover:bg-[#F0EFEA] dark:hover:bg-[#29332D] transition-colors"
                >
                  <Building2 className="w-3.5 h-3.5 text-[#737B75] dark:text-[#A8B2A9]" />
                  <span>+ Add Organization</span>
                </button>
                <button
                  onClick={() => {
                    setQuickAddOpen(false);
                    openModal('ADD_INTRODUCTION');
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-left text-[#202723] dark:text-[#F1F2EC] hover:bg-[#F0EFEA] dark:hover:bg-[#29332D] transition-colors"
                >
                  <Share2 className="w-3.5 h-3.5 text-[#737B75] dark:text-[#A8B2A9]" />
                  <span>+ New Introduction</span>
                </button>
              </div>
              <div className="pt-1">
                <button
                  onClick={() => {
                    setQuickAddOpen(false);
                    openModal('SCAN_CARD');
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-left hover:bg-[#F0EFEA] dark:hover:bg-[#29332D] text-[#244B3B] dark:text-[#A9D1B4] font-medium transition-colors"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>Scan Business Card (AI)</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Navigation Links with Group Headers */}
        <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-4">
          {/* Workspace Group */}
          <div>
            <div className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#737B75] dark:text-[#A8B2A9]">
              Workspace
            </div>
            <div className="space-y-0.5">
              {workspaceNavItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavClick(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs transition-colors text-left font-medium ${
                      isActive
                        ? 'bg-[#E6EEE7] dark:bg-[#2A3A30] text-[#244B3B] dark:text-[#A9D1B4] font-semibold'
                        : 'text-[#737B75] dark:text-[#A8B2A9] hover:bg-[#F0EFEA] dark:hover:bg-[#1B211D] hover:text-[#202723] dark:hover:text-[#F1F2EC]'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 stroke-[1.8] ${
                        isActive
                          ? 'text-[#244B3B] dark:text-[#A9D1B4]'
                          : 'text-[#737B75] dark:text-[#A8B2A9]'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Account Group */}
          <div>
            <div className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#737B75] dark:text-[#A8B2A9]">
              Account
            </div>
            <div className="space-y-0.5">
              {accountNavItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavClick(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs transition-colors text-left font-medium ${
                      isActive
                        ? 'bg-[#E6EEE7] dark:bg-[#2A3A30] text-[#244B3B] dark:text-[#A9D1B4] font-semibold'
                        : 'text-[#737B75] dark:text-[#A8B2A9] hover:bg-[#F0EFEA] dark:hover:bg-[#1B211D] hover:text-[#202723] dark:hover:text-[#F1F2EC]'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 stroke-[1.8] ${
                        isActive
                          ? 'text-[#244B3B] dark:text-[#A9D1B4]'
                          : 'text-[#737B75] dark:text-[#A8B2A9]'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </nav>

        {/* Bottom User Profile Section matching Image 1 */}
        <div className="p-3 border-t border-[#E6E5DF] dark:border-[#354139] shrink-0">
          <div className="flex items-center justify-between p-2 rounded-xl hover:bg-[#F0EFEA] dark:hover:bg-[#1B211D] transition-colors">
            <button
              onClick={() => handleNavClick('profile')}
              className="flex items-center gap-2.5 text-left min-w-0 flex-1 focus:outline-none"
            >
              <img
                src={userProfile.photo}
                alt={userProfile.fullName}
                className="w-7 h-7 rounded-full object-cover shrink-0 ring-1 ring-[#E6E5DF] dark:ring-[#354139]"
              />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#202723] dark:text-[#F1F2EC] truncate">
                  {userProfile.fullName}
                </div>
                <div className="text-[10px] text-[#737B75] dark:text-[#A8B2A9] truncate">
                  {userProfile.profession}
                </div>
              </div>
            </button>
            <button
              onClick={() => openModal('QR_PROFILE')}
              title="Share Profile via QR"
              className="p-1.5 text-[#737B75] hover:text-[#202723] dark:text-[#A8B2A9] dark:hover:text-[#F1F2EC] rounded-lg transition-colors"
            >
              <QrCode className="w-4 h-4 stroke-[1.8]" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 md:pl-64">
        {/* Top Bar Header */}
        <header className="h-16 bg-[#F6F5F1] dark:bg-[#151916] border-b border-[#E6E5DF] dark:border-[#354139] px-4 md:px-8 flex items-center justify-between shrink-0 z-10">
          {/* Zone 1: Mobile Toggle + Clean Breadcrumb */}
          <div className="flex items-center gap-3">
            <button
              aria-label="Menu" onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-2 text-[#737B75] hover:text-[#202723] dark:hover:text-[#F1F2EC] rounded-lg"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs font-medium text-[#737B75] dark:text-[#A8B2A9]">
              <span className="hidden sm:inline">Your network</span>
              <span className="hidden sm:inline text-[#E6E5DF] dark:text-[#354139]">/</span>
              <span className="text-[#202723] dark:text-[#F1F2EC] font-semibold">
                {getBreadcrumbLabel()}
              </span>
            </div>
          </div>

          {/* Zone 2: Global Search Bar */}
          <div className="flex-1 max-w-md mx-4 hidden sm:block">
            <button
              onClick={() => openModal('GLOBAL_SEARCH')}
              className="w-full flex items-center justify-between px-3.5 py-1.5 text-xs text-[#737B75] dark:text-[#A8B2A9] bg-[#F0EFEA] dark:bg-[#1B211D] hover:bg-[#eae8e1] dark:hover:bg-[#222A25] rounded-xl border border-[#E6E5DF] dark:border-[#354139] transition-all"
            >
              <div className="flex items-center gap-2.5">
                <Search className="w-3.5 h-3.5 stroke-[1.8]" />
                <span>Search people, projects, notes...</span>
              </div>
              <kbd className="hidden lg:inline-block px-1.5 py-0.5 text-[10px] font-mono bg-white dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded text-[#737B75] dark:text-[#A8B2A9]">
                ⌘K
              </kbd>
            </button>
          </div>

          {/* Zone 3: Actions */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => openModal('GLOBAL_SEARCH')}
              className="sm:hidden p-2 text-[#737B75] hover:text-[#202723] dark:hover:text-[#F1F2EC]"
              title="Search"
            >
              <Search className="w-4 h-4" />
            </button>

            <button
              onClick={() => openModal('SCAN_CARD')}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#E6E5DF] dark:border-[#354139] rounded-xl bg-white dark:bg-[#222A25] hover:bg-[#F0EFEA] dark:hover:bg-[#1B211D] text-[#202723] dark:text-[#F1F2EC] transition-colors shadow-2xs"
              title="Scan Business Card"
            >
              <CreditCard className="w-3.5 h-3.5 text-[#527563] dark:text-[#A9D1B4]" />
              <span>Scan Card</span>
            </button>

            <button
              onClick={toggleTheme}
              className="p-2 text-[#737B75] hover:text-[#202723] dark:text-[#A8B2A9] dark:hover:text-[#F1F2EC] rounded-xl hover:bg-[#F0EFEA] dark:hover:bg-[#1B211D] transition-colors"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-300" />
              ) : (
                <Moon className="w-4 h-4 text-[#737B75]" />
              )}
            </button>
          </div>
        </header>

        {/* Viewport Content */}
        <Chat/>
        <main key={activeTab} className="workspace flex-1 min-h-0 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
