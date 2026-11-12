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
  Layers,
  Terminal,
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
  ollamaHost: string;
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
  ollamaHost,
  onOpenModelSettings,
  isOpen,
  onToggleOpen,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  // Group conversations by date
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
      <div className="hidden md:flex flex-col items-center py-3 px-2 border-r border-neutral-800/80 bg-neutral-950 w-14 justify-between z-20">
        <div className="flex flex-col items-center gap-3">
          <button
            onClick={onToggleOpen}
            className="p-2 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-900 transition-colors cursor-pointer"
            title="Expand Sidebar"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            onClick={onNewChat}
            className="p-2.5 rounded-lg bg-cyan-600/20 text-cyan-400 hover:bg-cyan-600/30 border border-cyan-800/50 transition-colors cursor-pointer"
            title="New Chat (⌘K)"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <button
          onClick={onOpenModelSettings}
          className="p-2 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-900 transition-colors cursor-pointer"
          title="Ollama Status"
        >
          <span
            className={`block w-2.5 h-2.5 rounded-full ${
              ollamaOnline ? 'bg-emerald-400' : 'bg-cyan-400'
            }`}
          />
        </button>
      </div>
    );
  }

  return (
    <aside className="w-72 sm:w-80 h-full border-r border-neutral-800/80 bg-neutral-950/95 flex flex-col justify-between z-20 select-none">
      {/* Top Header & Search */}
      <div className="p-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <button
            onClick={onNewChat}
            className="flex-1 flex items-center justify-center gap-2 py-2 px-3.5 rounded-lg bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-medium text-xs shadow-md shadow-cyan-900/30 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Chat</span>
            <kbd className="hidden sm:inline text-[10px] bg-black/30 px-1.5 py-0.5 rounded font-mono text-cyan-200 ml-1">
              ⌘K
            </kbd>
          </button>

          <button
            onClick={onToggleOpen}
            className="ml-2 p-2 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-900 transition-colors cursor-pointer"
            title="Collapse Sidebar"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search conversations..."
            className="w-full bg-neutral-900/80 border border-neutral-800 rounded-lg pl-8.5 pr-3 py-1.5 text-xs text-neutral-200 placeholder-neutral-500 focus:outline-none focus:border-cyan-500/70 transition-colors"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-2 text-neutral-500 hover:text-neutral-300"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Conversations List */}
      <div className="flex-1 overflow-y-auto px-2 space-y-4 py-1">
        {filteredConversations.length === 0 ? (
          <div className="p-6 text-center text-xs text-neutral-500">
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
      <div className="p-3 border-t border-neutral-800/80 bg-neutral-950 space-y-2">
        <div
          onClick={onOpenModelSettings}
          className="p-2.5 rounded-lg bg-neutral-900/80 hover:bg-neutral-850 border border-neutral-800 flex items-center justify-between cursor-pointer transition-colors group"
        >
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-md bg-neutral-800 text-neutral-300 group-hover:text-cyan-400 transition-colors">
              <Cpu className="w-4 h-4" />
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-medium text-neutral-200">Ollama Engine</span>
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    ollamaOnline ? 'bg-emerald-400' : 'bg-cyan-400'
                  }`}
                />
              </div>
              <span className="text-[10px] text-neutral-500 font-mono truncate max-w-[140px]">
                {ollamaOnline ? 'Local Connected' : 'Cloud Fallback Ready'}
              </span>
            </div>
          </div>
          <span className="text-[10px] font-mono text-neutral-400 bg-neutral-950 px-2 py-0.5 rounded border border-neutral-800">
            Config
          </span>
        </div>

        {conversations.length > 0 && (
          <div className="flex items-center justify-between pt-1 text-[11px] text-neutral-500 px-1">
            <span>{conversations.length} conversation{conversations.length !== 1 ? 's' : ''}</span>
            <button
              onClick={onClearAll}
              className="text-neutral-500 hover:text-rose-400 transition-colors cursor-pointer"
            >
              Clear all
            </button>
          </div>
        )}
      </div>
    </aside>
  );

  function renderGroup(title: string, items: Conversation[]) {
    if (items.length === 0) return null;
    return (
      <div key={title} className="space-y-0.5">
        <div className="px-2.5 py-1 text-[10px] font-semibold text-neutral-500 uppercase tracking-wider font-mono">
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
                  ? 'bg-neutral-850 text-neutral-100 font-medium border border-neutral-750'
                  : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-900/60'
              }`}
              onClick={() => {
                if (!isEditing) onSelectConversation(conv.id);
              }}
            >
              <div className="flex items-center gap-2 min-w-0 flex-1 mr-2">
                <MessageSquare className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-cyan-400' : 'text-neutral-500'}`} />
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
                      className="w-full bg-neutral-900 border border-cyan-500 rounded px-1.5 py-0.5 text-xs text-white focus:outline-none"
                    />
                    <button
                      onClick={() => handleSaveRename(conv.id)}
                      className="p-1 hover:text-emerald-400 text-neutral-400"
                    >
                      <Check className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => setEditingId(null)}
                      className="p-1 hover:text-rose-400 text-neutral-400"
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
                    className={`p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity hover:bg-neutral-800 text-neutral-400 hover:text-neutral-200 ${
                      openMenuId === conv.id ? 'opacity-100 bg-neutral-800' : ''
                    }`}
                  >
                    <MoreVertical className="w-3 h-3" />
                  </button>

                  {/* Context Menu Dropdown */}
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
                        className="absolute right-0 top-6 w-44 rounded-lg bg-neutral-900 border border-neutral-800 shadow-xl p-1 z-40 text-xs"
                        onClick={e => e.stopPropagation()}
                      >
                        <button
                          onClick={() => handleStartRename(conv)}
                          className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded text-neutral-300 hover:text-white hover:bg-neutral-800 transition-colors"
                        >
                          <Edit2 className="w-3 h-3 text-cyan-400" />
                          <span>Rename</span>
                        </button>

                        <div className="py-0.5 border-t border-neutral-800 my-1" />

                        <button
                          onClick={() => {
                            onExportConversation(conv, 'markdown');
                            setOpenMenuId(null);
                          }}
                          className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded text-neutral-300 hover:text-white hover:bg-neutral-800 transition-colors"
                        >
                          <Download className="w-3 h-3 text-blue-400" />
                          <span>Export Markdown</span>
                        </button>

                        <button
                          onClick={() => {
                            onExportConversation(conv, 'json');
                            setOpenMenuId(null);
                          }}
                          className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded text-neutral-300 hover:text-white hover:bg-neutral-800 transition-colors"
                        >
                          <Download className="w-3 h-3 text-indigo-400" />
                          <span>Export JSON</span>
                        </button>

                        <div className="py-0.5 border-t border-neutral-800 my-1" />

                        <button
                          onClick={() => {
                            onDeleteConversation(conv.id);
                            setOpenMenuId(null);
                          }}
                          className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded text-rose-400 hover:bg-rose-950/30 transition-colors"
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
