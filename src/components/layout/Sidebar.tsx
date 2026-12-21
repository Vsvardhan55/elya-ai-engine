import React from 'react';
import {
  BookOpen,
  FolderKanban,
  HelpCircle,
  History,
  Home,
  MessageSquare,
  Mic,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Settings,
  Sparkles,
  UserCircle2,
  Users,
  FileText,
  X,
} from 'lucide-react';
import { User, WorkspaceView } from '../../types';
import { resolveUserCompanion } from '../../data/companions';
import { ElyaLogo } from '../branding';

export interface SidebarProps {
  activeView: WorkspaceView;
  user: User | null;
  collapsed: boolean;
  mobileOpen: boolean;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
  onNavigate: (view: WorkspaceView) => void;
  onNewChat: () => void;
}

interface NavItem {
  id: WorkspaceView | 'new-chat';
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  action: () => void;
  isActive: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  user,
  collapsed,
  mobileOpen,
  onToggleCollapse,
  onCloseMobile,
  onNavigate,
  onNewChat,
}) => {
  const companion = resolveUserCompanion(user);

  const sections: Array<{ title: string; items: NavItem[] }> = [
    {
      title: 'Main',
      items: [
        {
          id: 'home',
          label: 'Home',
          icon: Home,
          action: () => onNavigate('home'),
          isActive: activeView === 'home',
        },
        {
          id: 'new-chat',
          label: 'New Chat',
          icon: Plus,
          action: onNewChat,
          isActive: activeView === 'chat',
        },
        {
          id: 'history',
          label: 'Chat History',
          icon: History,
          action: () => onNavigate('history'),
          isActive: activeView === 'history',
        },
        {
          id: 'tools',
          label: 'AI Tools',
          icon: Sparkles,
          action: () => onNavigate('tools'),
          isActive: activeView === 'tools',
        },
        {
          id: 'companions',
          label: 'AI Companions',
          icon: Users,
          action: () => onNavigate('companions'),
          isActive: activeView === 'companions',
        },
      ],
    },
    {
      title: 'Workspace',
      items: [
        {
          id: 'documents',
          label: 'Documents',
          icon: FileText,
          action: () => onNavigate('documents'),
          isActive: activeView === 'documents',
        },
        {
          id: 'voice',
          label: 'Voice Studio',
          icon: Mic,
          action: () => onNavigate('voice'),
          isActive: activeView === 'voice',
        },
        {
          id: 'projects',
          label: 'My Projects',
          icon: FolderKanban,
          action: () => onNavigate('projects'),
          isActive: activeView === 'projects',
        },
      ],
    },
    {
      title: 'Personal',
      items: [
        {
          id: 'profile',
          label: 'Profile',
          icon: UserCircle2,
          action: () => onNavigate('profile'),
          isActive: activeView === 'profile',
        },
        {
          id: 'settings',
          label: 'Settings',
          icon: Settings,
          action: () => onNavigate('settings'),
          isActive: activeView === 'settings',
        },
        {
          id: 'help',
          label: 'Help & Support',
          icon: HelpCircle,
          action: () => onNavigate('help'),
          isActive: activeView === 'help',
        },
      ],
    },
  ];

  const renderContent = (isMobileDrawer: boolean) => {
    const isMini = !isMobileDrawer && collapsed;

    return (
      <div className="flex flex-col h-full bg-[#0A1233] border-r border-[rgba(8,199,214,0.16)] text-[#FFFFFF] select-none">
        {/* Branding Header */}
        <div
          className={`h-14 px-3.5 border-b border-[rgba(8,199,214,0.12)] flex items-center shrink-0 ${
            isMini ? 'justify-center' : 'justify-between gap-2'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              onNavigate('home');
              if (isMobileDrawer) onCloseMobile();
            }}
            aria-label="ELYA AI Home"
            className="flex items-center cursor-pointer rounded-lg py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#08C7D6]"
          >
            {isMini ? (
              <ElyaLogo variant="mark-white" size={26} priority />
            ) : (
              <ElyaLogo variant="horizontal-white" size={24} priority />
            )}
          </button>

          {isMobileDrawer ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="p-1.5 rounded-lg text-[#B8C6D9] hover:text-[#FFFFFF] hover:bg-[#17264D] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            !isMini && (
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label="Collapse sidebar"
                title="Collapse sidebar"
                className="p-1.5 rounded-lg text-[#7F93B0] hover:text-[#FFFFFF] hover:bg-[#17264D] transition-colors cursor-pointer"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            )
          )}
        </div>

        {/* Navigation Sections */}
        <nav
          aria-label="Primary workspace navigation"
          className="flex-1 overflow-y-auto px-2.5 py-3 space-y-5"
        >
          {sections.map(section => (
            <div key={section.title} className="space-y-1">
              {!isMini && (
                <p className="px-2.5 pb-1 text-[11px] font-semibold tracking-wider uppercase text-[#7F93B0]">
                  {section.title}
                </p>
              )}

              {section.items.map(item => {
                const Icon = item.icon;
                const isNewChat = item.id === 'new-chat';
                return (
                  <button
                    key={item.id}
                    type="button"
                    title={isMini ? item.label : undefined}
                    onClick={() => {
                      item.action();
                      if (isMobileDrawer) onCloseMobile();
                    }}
                    className={`w-full flex items-center gap-2.5 rounded-xl text-[13px] transition-colors duration-150 cursor-pointer ${
                      isMini ? 'justify-center p-2.5' : 'px-2.5 py-2'
                    } ${
                      item.isActive
                        ? 'bg-[#101B3D] text-[#FFFFFF] font-semibold border border-[rgba(8,199,214,0.34)]'
                        : isNewChat
                          ? 'bg-[#08C7D6]/12 hover:bg-[#08C7D6]/20 text-[#9EF4FB] font-semibold border border-[rgba(8,199,214,0.22)]'
                          : 'text-[#B8C6D9] hover:text-[#FFFFFF] hover:bg-[#17264D]/70 border border-transparent font-medium'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        item.isActive
                          ? 'text-[#08C7D6]'
                          : isNewChat
                            ? 'text-[#08C7D6]'
                            : 'text-[#7F93B0]'
                      }`}
                    />
                    {!isMini && <span className="truncate whitespace-nowrap">{item.label}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Bottom Active Companion & Expand Control */}
        <div className="p-2.5 border-t border-[rgba(8,199,214,0.12)] space-y-2 shrink-0">
          {!isMini ? (
            <button
              type="button"
              onClick={() => {
                onNavigate('companions');
                if (isMobileDrawer) onCloseMobile();
              }}
              className="w-full flex items-center gap-2.5 p-2 rounded-xl hover:bg-[#17264D]/75 transition-colors cursor-pointer text-left"
            >
              <img
                src={user?.avatar || companion.image}
                alt={companion.name}
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-lg object-contain bg-[#101B3D] border border-[rgba(8,199,214,0.2)] p-0.5 shrink-0"
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-[#FFFFFF] truncate">
                  {companion.name}
                </p>
                <p className="text-[11px] text-[#7F93B0] truncate">
                  {companion.category} companion
                </p>
              </div>
            </button>
          ) : (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="w-full flex items-center justify-center p-2.5 rounded-xl text-[#B8C6D9] hover:text-[#FFFFFF] hover:bg-[#17264D] transition-colors cursor-pointer"
            >
              <PanelLeftOpen className="w-4 h-4 text-[#08C7D6]" />
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      <aside
        className={`hidden md:flex flex-col shrink-0 z-20 transition-[width] duration-200 ${
          collapsed ? 'w-[68px]' : 'w-[244px]'
        }`}
      >
        {renderContent(false)}
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden flex bg-[#050A24]/75 backdrop-blur-sm animate-fadeIn"
          onClick={onCloseMobile}
        >
          <div className="w-[264px] max-w-[85vw] h-full" onClick={e => e.stopPropagation()}>
            {renderContent(true)}
          </div>
        </div>
      )}
    </>
  );
};

// Unused icon reference guard so tree-shaking stays clean
void BookOpen;
void MessageSquare;
