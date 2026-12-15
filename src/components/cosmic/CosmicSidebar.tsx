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
      <div className="flex flex-col h-full bg-[#090B1E]/88 backdrop-blur-2xl border-r border-[rgba(139,92,246,0.24)] text-[#F8FAFC] select-none">
        {/* Top Action Area */}
        <div className={`p-3 flex items-center gap-2 ${isMini ? 'justify-center' : 'justify-between'}`}>
          {!isMini && (
            <button
              type="button"
              onClick={() => {
                onNewChat();
                if (isMobileDrawer) onCloseMobile();
              }}
              className="flex-1 flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-2xl bg-gradient-to-r from-[#22D3EE] via-[#3B82F6] to-[#8B5CF6] hover:brightness-110 text-[#070716] text-xs font-black shadow-[0_8px_24px_rgba(34,211,238,0.28)] cursor-pointer transition-all whitespace-nowrap"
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
              className="w-10 h-10 rounded-2xl bg-gradient-to-r from-[#22D3EE] via-[#3B82F6] to-[#8B5CF6] hover:brightness-110 text-[#070716] flex items-center justify-center shadow-[0_6px_18px_rgba(34,211,238,0.3)] cursor-pointer transition-all"
            >
              <Plus className="w-4 h-4 stroke-[2.6]" />
            </button>
          )}

          {isMobileDrawer ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation drawer"
              className="p-2 rounded-xl bg-[#17142D] border border-[rgba(139,92,246,0.28)] text-[#A5B4CC] hover:text-[#F8FAFC] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          ) : null}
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
                    ? 'bg-gradient-to-r from-[#8B5CF6]/35 via-[#3B82F6]/25 to-[#22D3EE]/20 border border-cyan-400/45 text-[#F8FAFC] shadow-[0_0_20px_rgba(139,92,246,0.25)]'
                    : 'border border-transparent text-[#A5B4CC] hover:text-[#F8FAFC] hover:bg-[#17142D]/85 hover:border-[rgba(139,92,246,0.2)]'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 transition-all ${
                    item.active
                      ? 'text-[#22D3EE] drop-shadow-[0_0_8px_rgba(34,211,238,0.8)]'
                      : 'text-[#A5B4CC] group-hover:text-violet-300'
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
            className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-2xl bg-[#17142D]/80 hover:bg-[#221D45] border border-[rgba(217,70,239,0.3)] hover:border-fuchsia-400/60 text-xs font-bold text-[#F8FAFC] transition-all cursor-pointer ${
              isMini ? 'justify-center px-0' : ''
            }`}
          >
            <Mic className="w-4 h-4 text-[#D946EF] drop-shadow-[0_0_8px_rgba(217,70,239,0.75)] shrink-0" />
            {!isMini && <span>Voice Assistant</span>}
          </button>
        </div>

        {/* Recent Conversations List in Expanded Mode */}
        {!isMini && (
          <div className="flex-1 min-h-0 flex flex-col px-3 pt-4 pb-2">
            <p className="px-1.5 text-[11px] font-bold text-[#718096] mb-2">
              Recent Chats
            </p>
            <div className="flex-1 overflow-y-auto space-y-1 pr-0.5">
              {conversations.length === 0 ? (
                <p className="px-2 py-2 text-[11px] text-[#718096]">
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
                          ? 'bg-[#17142D] text-[#22D3EE] font-bold border border-cyan-400/30'
                          : 'text-[#A5B4CC] hover:text-[#F8FAFC] hover:bg-[#17142D]/60 font-medium'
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
        <div className="p-3 border-t border-[rgba(139,92,246,0.2)] space-y-2.5">
          {!isMini && (
            <button
              type="button"
              onClick={() => {
                onSelectManage('settings');
                if (isMobileDrawer) onCloseMobile();
              }}
              className="w-full flex items-center gap-2.5 p-2 rounded-2xl bg-[#17142D]/75 hover:bg-[#1E1A3E] border border-[rgba(139,92,246,0.24)] transition-colors cursor-pointer text-left"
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
                <p className="text-xs font-extrabold text-[#F8FAFC] truncate">
                  {companion.name}
                </p>
                <p className="text-[11px] text-[#A5B4CC] truncate">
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
              className="w-full flex items-center justify-center gap-2 py-2 rounded-xl bg-[#111530]/80 hover:bg-[#1B193D] border border-[rgba(139,92,246,0.24)] text-xs font-semibold text-[#A5B4CC] hover:text-[#F8FAFC] transition-colors cursor-pointer"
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
          className="fixed inset-0 z-50 md:hidden flex bg-[#040510]/75 backdrop-blur-sm animate-fadeIn"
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
