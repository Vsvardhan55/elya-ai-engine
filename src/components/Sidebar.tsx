import React, { useState } from 'react';
import {
  Plus,
  Search,
  MessageSquare,
  MoreVertical,
  Trash2,
  Edit2,
  Download,
  Check,
  X,
  ChevronLeft,
  ChevronRight,
  Cpu,
} from 'lucide-react';
import { Conversation } from '../types';

interface SidebarProps {
  conversations: Conversation[];
  activeConversationId: string | null;
  onSelectConversation: (id: string) => void;
  onNewChat: () => void;
  onDeleteConversation: (id: string) => void;
  onRenameConversation: (id: string, newTitle: string) => void;
  onClearAll: () => void;
  onExportConversation: (conv: Conversation, format: 'json' | 'markdown' | 'txt') => void;
  ollamaOnline: boolean;
  onOpenModelSettings: () => void;
  isOpen: boolean;
  onToggleOpen: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  conversations,
  activeConversationId,
  onSelectConversation,
  onNewChat,
  onDeleteConversation,
  onRenameConversation,
  onClearAll,
  onExportConversation,
  ollamaOnline,
  onOpenModelSettings,
  isOpen,
  onToggleOpen,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const filteredConversations = conversations.filter(c =>
    c.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const groupConversations = () => {
    const today: Conversation[] = [];
    const yesterday: Conversation[] = [];
    const last7Days: Conversation[] = [];
    const older: Conversation[] = [];

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const yesterdayStart = todayStart - 86400000;
    const last7DaysStart = todayStart - 6 * 86400000;

    filteredConversations.forEach(c => {
      const time = new Date(c.updatedAt).getTime();
      if (time >= todayStart) {
        today.push(c);
      } else if (time >= yesterdayStart) {
        yesterday.push(c);
      } else if (time >= last7DaysStart) {
        last7Days.push(c);
      } else {
        older.push(c);
      }
    });

    return { today, yesterday, last7Days, older };
  };

  const groups = groupConversations();

  const handleStartRename = (conv: Conversation) => {
    setEditingId(conv.id);
    setEditTitle(conv.title);
    setOpenMenuId(null);
  };

  const handleSaveRename = (id: string) => {
    if (editTitle.trim()) {
      onRenameConversation(id, editTitle.trim());
    }
    setEditingId(null);
  };

  if (!isOpen) {
    return (
      <div className="hidden md:flex flex-col items-center py-3 px-2 border-r border-edge bg-surface w-14 justify-between z-20">
        <div className="flex flex-col items-center gap-3">
          <button
            onClick={onToggleOpen}
            className="p-2 rounded-lg text-slate-400 hover:text-violet-300 hover:bg-hover transition-colors cursor-pointer"
            title="Expand Sidebar"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            onClick={onNewChat}
            className="p-2.5 rounded-lg bg-gradient-to-br from-emerald-500 to-blue-600 text-white shadow-md hover:opacity-90 transition-opacity cursor-pointer"
            title="New Chat (⌘K)"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <button
          onClick={onOpenModelSettings}
          className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-hover transition-colors cursor-pointer"
          title="Ollama Status"
        >
          <span
            className={`block w-2.5 h-2.5 rounded-full ${
              ollamaOnline ? 'bg-emerald-400' : 'bg-violet-400'
            }`}
          />
        </button>
      </div>
    );
  }

  return (
    <>
      <div
        className="fixed inset-0 top-14 bg-black/60 backdrop-blur-xs z-30 md:hidden"
        onClick={onToggleOpen}
      />
      <aside className="fixed inset-y-0 top-14 left-0 z-40 md:static md:top-0 md:z-20 w-72 sm:w-80 h-[calc(100vh-3.5rem)] md:h-full border-r border-edge bg-surface flex flex-col justify-between select-none shadow-2xl md:shadow-none">
      {/* Top Header & Search */}
      <div className="p-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <button
            onClick={onNewChat}
            className="flex-1 flex items-center justify-center gap-2 py-2 px-3.5 rounded-lg bg-gradient-to-r from-blue-600 via-emerald-500 to-emerald-600 hover:brightness-110 text-white font-extrabold text-xs shadow-md transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Chat</span>
            <kbd className="hidden sm:inline text-[10px] bg-black/30 px-1.5 py-0.5 rounded font-mono text-violet-300 ml-1">
              ⌘K
            </kbd>
          </button>

          <button
            onClick={onToggleOpen}
            className="ml-2 p-2 rounded-lg text-slate-400 hover:text-violet-300 hover:bg-hover transition-colors cursor-pointer"
            title="Collapse Sidebar"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-blue-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search conversations..."
            className="w-full bg-elevated border border-edge rounded-lg pl-9 pr-8 py-1.5 text-xs text-slate-100 placeholder-slate-400 focus:outline-none focus:border-emerald-400 transition-colors"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-2 text-slate-400 hover:text-violet-300 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Conversations List */}
      <div className="flex-1 overflow-y-auto px-2 space-y-4 py-1">
        {filteredConversations.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-400">
            {searchQuery ? 'No matching conversations' : 'No conversations yet. Start a new chat!'}
          </div>
        ) : (
          <>
            {renderGroup('Today', groups.today)}
            {renderGroup('Yesterday', groups.yesterday)}
            {renderGroup('Previous 7 Days', groups.last7Days)}
            {renderGroup('Older', groups.older)}
          </>
        )}
      </div>

      {/* Bottom Hardware / Ollama Status Card */}
      <div className="p-3 border-t border-edge bg-surface space-y-2">
        <div
          onClick={onOpenModelSettings}
          className="p-2.5 rounded-lg bg-elevated hover:bg-hover border border-edge flex items-center justify-between cursor-pointer transition-colors group"
        >
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-md bg-surface text-emerald-400 border border-edge">
              <Cpu className="w-4 h-4" />
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-slate-100">Ollama Engine</span>
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    ollamaOnline ? 'bg-emerald-400' : 'bg-violet-400'
                  }`}
                />
              </div>
              <span className="text-[10px] text-blue-300 font-mono truncate max-w-[140px]">
                {ollamaOnline ? 'Local Connected' : 'Cloud Fallback Ready'}
              </span>
            </div>
          </div>
          <span className="text-[10px] font-mono text-violet-300 bg-surface px-2 py-0.5 rounded border border-edge font-bold">
            Config
          </span>
        </div>

        {conversations.length > 0 && (
          <div className="flex items-center justify-between pt-1 text-[11px] text-slate-400 px-1">
            <span>{conversations.length} conversation{conversations.length !== 1 ? 's' : ''}</span>
            {confirmClearAll ? (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    onClearAll();
                    setConfirmClearAll(false);
                  }}
                  className="text-violet-300 hover:text-violet-200 font-bold transition-colors cursor-pointer"
                >
                  Confirm Clear
                </button>
                <button
                  onClick={() => setConfirmClearAll(false)}
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmClearAll(true)}
                className="text-slate-400 hover:text-violet-300 transition-colors cursor-pointer font-semibold"
              >
                Clear all
              </button>
            )}
          </div>
        )}
      </div>
    </aside>
    </>
  );

  function renderGroup(title: string, items: Conversation[]) {
    if (items.length === 0) return null;
    return (
      <div key={title} className="space-y-0.5">
        <div className="px-2.5 py-1 text-[10px] font-bold text-blue-400/80 uppercase tracking-wider font-mono">
          {title}
        </div>
        {items.map(conv => {
          const isActive = conv.id === activeConversationId;
          const isEditing = conv.id === editingId;

          return (
            <div
              key={conv.id}
              className={`group relative flex items-center justify-between px-2.5 py-2 rounded-lg text-xs transition-colors cursor-pointer ${
                isActive
                  ? 'bg-elevated text-white font-bold border border-blue-500/60 shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-hover border border-transparent'
              }`}
              onClick={() => {
                if (!isEditing) {
                  onSelectConversation(conv.id);
                  if (typeof window !== 'undefined' && window.innerWidth < 768) {
                    onToggleOpen();
                  }
                }
              }}
            >
              <div className="flex items-center gap-2 min-w-0 flex-1 mr-2">
                <MessageSquare className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-violet-300' : 'text-blue-400/70'}`} />
                {isEditing ? (
                  <div className="flex items-center gap-1 w-full" onClick={e => e.stopPropagation()}>
                    <input
                      type="text"
                      value={editTitle}
                      onChange={e => setEditTitle(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter') handleSaveRename(conv.id);
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      autoFocus
                      className="w-full bg-surface border border-emerald-400 rounded px-1.5 py-0.5 text-xs text-white focus:outline-none"
                    />
                    <button
                      onClick={() => handleSaveRename(conv.id)}
                      className="p-1 hover:text-emerald-400 text-slate-300 cursor-pointer"
                    >
                      <Check className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => setEditingId(null)}
                      className="p-1 hover:text-violet-300 text-slate-300 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <span className="truncate">{conv.title}</span>
                )}
              </div>

              {!isEditing && (
                <div className="relative shrink-0 flex items-center">
                  <button
                    onClick={e => {
                      e.stopPropagation();
                      setOpenMenuId(openMenuId === conv.id ? null : conv.id);
                    }}
                    className={`p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity hover:bg-surface text-slate-400 hover:text-violet-300 cursor-pointer ${
                      openMenuId === conv.id ? 'opacity-100 bg-surface' : ''
                    }`}
                  >
                    <MoreVertical className="w-3 h-3" />
                  </button>

                  {openMenuId === conv.id && (
                    <>
                      <div
                        className="fixed inset-0 z-30"
                        onClick={e => {
                          e.stopPropagation();
                          setOpenMenuId(null);
                        }}
                      />
                      <div
                        className="absolute right-0 top-6 w-44 rounded-lg bg-elevated border border-edge shadow-xl p-1 z-40 text-xs"
                        onClick={e => e.stopPropagation()}
                      >
                        <button
                          onClick={() => handleStartRename(conv)}
                          className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded text-slate-200 hover:text-white hover:bg-hover transition-colors cursor-pointer"
                        >
                          <Edit2 className="w-3 h-3 text-violet-400" />
                          <span>Rename</span>
                        </button>

                        <div className="py-0.5 border-t border-edge my-1" />

                        <button
                          onClick={() => {
                            onExportConversation(conv, 'markdown');
                            setOpenMenuId(null);
                          }}
                          className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded text-slate-200 hover:text-white hover:bg-hover transition-colors cursor-pointer"
                        >
                          <Download className="w-3 h-3 text-emerald-400" />
                          <span>Export Markdown</span>
                        </button>

                        <button
                          onClick={() => {
                            onExportConversation(conv, 'json');
                            setOpenMenuId(null);
                          }}
                          className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded text-slate-200 hover:text-white hover:bg-hover transition-colors cursor-pointer"
                        >
                          <Download className="w-3 h-3 text-blue-400" />
                          <span>Export JSON</span>
                        </button>

                        <div className="py-0.5 border-t border-edge my-1" />

                        <button
                          onClick={() => {
                            onDeleteConversation(conv.id);
                            setOpenMenuId(null);
                          }}
                          className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded text-violet-300 hover:bg-hover transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  }
};
