import React from 'react';
import {
  Brain,
  ChevronLeft,
  ChevronRight,
  FileText,
  History,
  Home,
  MessageCircleHeart,
  Mic,
  Plus,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import { Conversation, PrimaryTab, User } from '../../types';
import { resolveUserCompanion } from '../../data/companions';
import { BrandLogo } from '../BrandLogo';
import { ElyaMascot } from '../ElyaMascot';

export type ManageSection = 'history' | 'memory' | 'documents' | 'settings';

export interface CosmicSidebarProps {
  activeTab: PrimaryTab;
  useSubView: 'chat' | 'tools';
  manageSection: ManageSection;
  conversations: Conversation[];
  activeConversationId: string | null;
  user: User | null;
  collapsed: boolean;
  mobileOpen: boolean;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
  onSelectHome: () => void;
  onSelectChat: () => void;
  onSelectTools: () => void;
  onSelectManage: (section: ManageSection) => void;
  onNewChat: () => void;
  onSelectConversation: (id: string) => void;
  onOpenVoice: () => void;
}

export const CosmicSidebar: React.FC<CosmicSidebarProps> = ({
  activeTab,
  useSubView,
  manageSection,
  conversations,
  activeConversationId,
  user,
  collapsed,
  mobileOpen,
  onToggleCollapse,
  onCloseMobile,
  onSelectHome,
  onSelectChat,
  onSelectTools,
  onSelectManage,
  onNewChat,
  onSelectConversation,
  onOpenVoice,
}) => {
  const companion = resolveUserCompanion(user);

  const navItems = [
    {
      id: 'home',
      label: 'Dashboard',
      icon: Home,
      active: activeTab === 'home',
      onClick: onSelectHome,
    },
    {
      id: 'chat',
      label: 'AI Chat',
      icon: MessageCircleHeart,
      active: activeTab === 'use' && useSubView === 'chat',
      onClick: onSelectChat,
    },
    {
      id: 'tools',
      label: 'AI Tools',
      icon: Sparkles,
      active: activeTab === 'use' && useSubView === 'tools',
      onClick: onSelectTools,
    },
    {
      id: 'history',
      label: 'History',
      icon: History,
      active: activeTab === 'manage' && manageSection === 'history',
      onClick: () => onSelectManage('history'),
    },
    {
      id: 'memory',
      label: 'Memory',
      icon: Brain,
      active: activeTab === 'manage' && manageSection === 'memory',
      onClick: () => onSelectManage('memory'),
    },
    {
      id: 'documents',
      label: 'Documents',
      icon: FileText,
      active: activeTab === 'manage' && manageSection === 'documents',
      onClick: () => onSelectManage('documents'),
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: Settings,
      active: activeTab === 'manage' && manageSection === 'settings',
      onClick: () => onSelectManage('settings'),
    },
  ];

  const renderSidebarContent = (isMobileDrawer: boolean) => {
    const isMini = !isMobileDrawer && collapsed;

    return (
      <div className="flex flex-col h-full bg-[#0A1233]/92 backdrop-blur-2xl border-r border-[rgba(8,199,214,0.20)] text-[#FFFFFF] select-none">
        {/* Official Brand Lockup */}
        <div
          className={`px-3 pt-3.5 pb-2 flex items-center ${
            isMini ? 'justify-center' : 'justify-between'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              onSelectHome();
              if (isMobileDrawer) onCloseMobile();
            }}
            aria-label="ELYA AI Dashboard"
            className="flex items-center cursor-pointer rounded-xl py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#08C7D6]"
          >
            {isMini ? (
              <BrandLogo variant="mark-white" size={28} priority />
            ) : (
              <BrandLogo variant="horizontal-white" size={24} priority />
            )}
          </button>

          {isMobileDrawer ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation drawer"
              className="p-2 rounded-xl bg-[#101B3D] border border-[rgba(8,199,214,0.22)] text-[#B8C6D9] hover:text-[#FFFFFF] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          ) : null}
        </div>

        {/* Top Action Area */}
        <div className={`px-3 pb-3 pt-1 flex items-center gap-2 ${isMini ? 'justify-center' : 'justify-between'}`}>
          {!isMini && (
            <button
              type="button"
              onClick={() => {
                onNewChat();
                if (isMobileDrawer) onCloseMobile();
              }}
              className="flex-1 flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-2xl bg-[#08C7D6] hover:bg-[#19D4E2] text-[#02023E] text-xs font-black shadow-[0_8px_24px_rgba(8,199,214,0.25)] cursor-pointer transition-all whitespace-nowrap"
            >
              <Plus className="w-4 h-4 stroke-[2.6]" />
              <span>New Chat</span>
            </button>
          )}

          {isMini && (
            <button
              type="button"
              onClick={onNewChat}
              title="New Chat"
              aria-label="New Chat"
              className="w-10 h-10 rounded-2xl bg-[#08C7D6] hover:bg-[#19D4E2] text-[#02023E] flex items-center justify-center shadow-[0_6px_18px_rgba(8,199,214,0.28)] cursor-pointer transition-all"
            >
              <Plus className="w-4 h-4 stroke-[2.6]" />
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav aria-label="Workspace navigation" className="px-2.5 space-y-1">
          {navItems.map(item => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                title={isMini ? item.label : undefined}
                onClick={() => {
                  item.onClick();
                  if (isMobileDrawer) onCloseMobile();
                }}
                className={`group w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                  isMini ? 'justify-center px-0' : ''
                } ${
                  item.active
                    ? 'bg-gradient-to-r from-[#08C7D6]/24 via-[#0696C8]/18 to-[#0A1233]/55 border border-cyan-400/45 text-[#FFFFFF] shadow-[0_0_20px_rgba(8,199,214,0.25)]'
                    : 'border border-transparent text-[#B8C6D9] hover:text-[#FFFFFF] hover:bg-[#101B3D]/85 hover:border-[rgba(8,199,214,0.2)]'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 transition-all ${
                    item.active
                      ? 'text-[#08C7D6] drop-shadow-[0_0_8px_rgba(8,199,214,0.8)]'
                      : 'text-[#B8C6D9] group-hover:text-cyan-300'
                  }`}
                />
                {!isMini && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {/* Quick Voice Trigger */}
        <div className="px-2.5 pt-3">
          <button
            type="button"
            title={isMini ? 'Talk with ELYA' : undefined}
            onClick={() => {
              onOpenVoice();
              if (isMobileDrawer) onCloseMobile();
            }}
            className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-2xl bg-[#101B3D]/80 hover:bg-[#17264D] border border-[rgba(8,199,214,0.3)] hover:border-sky-400/60 text-xs font-bold text-[#FFFFFF] transition-all cursor-pointer ${
              isMini ? 'justify-center px-0' : ''
            }`}
          >
            <Mic className="w-4 h-4 text-[#0696C8] drop-shadow-[0_0_8px_rgba(8,199,214,0.75)] shrink-0" />
            {!isMini && <span>Voice Assistant</span>}
          </button>
        </div>

        {/* Recent Conversations List in Expanded Mode */}
        {!isMini && (
          <div className="flex-1 min-h-0 flex flex-col px-3 pt-4 pb-2">
            <p className="px-1.5 text-[11px] font-bold text-[#7F93B0] mb-2">
              Recent Chats
            </p>
            <div className="flex-1 overflow-y-auto space-y-1 pr-0.5">
              {conversations.length === 0 ? (
                <p className="px-2 py-2 text-[11px] text-[#7F93B0]">
                  No conversations yet.
                </p>
              ) : (
                conversations.slice(0, 8).map(conv => {
                  const isActiveConv = activeTab === 'use' && conv.id === activeConversationId;
                  return (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() => {
                        onSelectConversation(conv.id);
                        if (isMobileDrawer) onCloseMobile();
                      }}
                      className={`w-full text-left px-2.5 py-2 rounded-xl text-xs truncate transition-colors cursor-pointer ${
                        isActiveConv
                          ? 'bg-[#101B3D] text-[#08C7D6] font-bold border border-cyan-400/30'
                          : 'text-[#B8C6D9] hover:text-[#FFFFFF] hover:bg-[#101B3D]/60 font-medium'
                      }`}
                    >
                      {conv.title}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}

        {isMini && <div className="flex-1" />}

        {/* Bottom Companion Strip + Collapse Toggle */}
        <div className="p-3 border-t border-[rgba(8,199,214,0.2)] space-y-2.5">
          {!isMini && (
            <button
              type="button"
              onClick={() => {
                onSelectManage('settings');
                if (isMobileDrawer) onCloseMobile();
              }}
              className="w-full flex items-center gap-2.5 p-2 rounded-2xl bg-[#101B3D]/75 hover:bg-[#17264D] border border-[rgba(8,199,214,0.24)] transition-colors cursor-pointer text-left"
            >
              <ElyaMascot
                expression="happy"
                customSrc={user ? user.avatar || companion.image : undefined}
                customAlt={companion.name}
                size={32}
                variant="badge"
                animated={false}
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-extrabold text-[#FFFFFF] truncate">
                  {companion.name}
                </p>
                <p className="text-[11px] text-[#B8C6D9] truncate">
                  {companion.category} · Customize
                </p>
              </div>
            </button>
          )}

          {!isMobileDrawer && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="w-full flex items-center justify-center gap-2 py-2 rounded-xl bg-[#0A1233]/80 hover:bg-[#17264D] border border-[rgba(8,199,214,0.24)] text-xs font-semibold text-[#B8C6D9] hover:text-[#FFFFFF] transition-colors cursor-pointer"
            >
              {collapsed ? (
                <ChevronRight className="w-4 h-4 text-cyan-300" />
              ) : (
                <>
                  <ChevronLeft className="w-4 h-4 text-cyan-300" />
                  <span>Collapse</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden md:flex flex-col shrink-0 z-20 transition-all duration-200 ${
          collapsed ? 'w-[72px]' : 'w-60'
        }`}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden flex bg-[#050A24]/75 backdrop-blur-sm animate-fadeIn"
          onClick={onCloseMobile}
        >
          <div
            className="w-68 max-w-[85vw] h-full"
            onClick={e => e.stopPropagation()}
          >
            {renderSidebarContent(true)}
          </div>
        </div>
      )}
    </>
  );
};
