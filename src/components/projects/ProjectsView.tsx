import React, { useEffect, useState } from 'react';
import {
  FileText,
  FolderKanban,
  MessageSquare,
  Plus,
  Trash2,
} from 'lucide-react';
import { Conversation, DocumentItem, WorkspaceProject } from '../../types';
import { Button, Card, Input, Textarea, useToast } from '../ui';

const STORAGE_KEY = 'elya_workspace_projects_v1';

interface ProjectsViewProps {
  conversations: Conversation[];
  documents: DocumentItem[];
  onOpenConversation: (id: string) => void;
  onOpenDocuments: () => void;
  onNewChat: () => void;
}

export const ProjectsView: React.FC<ProjectsViewProps> = ({
  conversations,
  documents,
  onOpenConversation,
  onOpenDocuments,
  onNewChat,
}) => {
  const { notify } = useToast();
  const [projects, setProjects] = useState<WorkspaceProject[]>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedConvIds, setSelectedConvIds] = useState<string[]>([]);
  const [selectedDocIds, setSelectedDocIds] = useState<string[]>([]);
  const [showCreate, setShowCreate] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
    } catch {
      // Ignore storage errors
    }
  }, [projects]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const item: WorkspaceProject = {
      id: `proj_${Date.now()}`,
      name: name.trim(),
      description: description.trim(),
      conversationIds: selectedConvIds,
      documentIds: selectedDocIds,
      createdAt: new Date().toISOString(),
    };
    setProjects(prev => [item, ...prev]);
    setName('');
    setDescription('');
    setSelectedConvIds([]);
    setSelectedDocIds([]);
    setShowCreate(false);
    notify(`Project "${item.name}" created.`, 'success');
  };

  const handleDelete = (id: string) => {
    setProjects(prev => prev.filter(p => p.id !== id));
    notify('Project removed.', 'info');
  };

  const toggleId = (list: string[], id: string, setter: (next: string[]) => void) => {
    setter(list.includes(id) ? list.filter(item => item !== id) : [...list, id]);
  };

  return (
    <main className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-10 py-6 sm:py-8">
      <div className="max-w-6xl mx-auto space-y-6 animate-fadeIn">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-2xl font-bold tracking-tight text-[#FFFFFF]">My Projects</h2>
            <p className="text-sm text-[#B8C6D9]">
              Organize related conversations and uploaded documents into focused collections.
            </p>
          </div>

          <Button variant="primary" size="sm" onClick={() => setShowCreate(prev => !prev)}>
            <Plus className="w-3.5 h-3.5" />
            <span>{showCreate ? 'Cancel' : 'New Project'}</span>
          </Button>
        </div>

        {showCreate && (
          <Card className="p-5">
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#B8C6D9]">Project name</label>
                  <Input
                    type="text"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="e.g., Product Research"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#B8C6D9]">Description</label>
                  <Textarea
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    rows={1}
                    placeholder="Brief goal or context for this project"
                  />
                </div>
              </div>

              {conversations.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-[#B8C6D9]">Link conversations</p>
                  <div className="flex flex-wrap gap-1.5">
                    {conversations.slice(0, 10).map(conv => {
                      const active = selectedConvIds.includes(conv.id);
                      return (
                        <button
                          key={conv.id}
                          type="button"
                          onClick={() => toggleId(selectedConvIds, conv.id, setSelectedConvIds)}
                          className={`px-2.5 py-1 rounded-lg text-xs border transition-colors cursor-pointer max-w-[220px] truncate ${
                            active
                              ? 'bg-[#08C7D6] border-[#08C7D6] text-[#02023E] font-semibold'
                              : 'bg-[#0A1233] border-[rgba(8,199,214,0.2)] text-[#B8C6D9] hover:text-[#FFFFFF]'
                          }`}
                        >
                          {conv.title}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {documents.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-[#B8C6D9]">Link documents</p>
                  <div className="flex flex-wrap gap-1.5">
                    {documents.slice(0, 10).map(doc => {
                      const active = selectedDocIds.includes(doc.id);
                      return (
                        <button
                          key={doc.id}
                          type="button"
                          onClick={() => toggleId(selectedDocIds, doc.id, setSelectedDocIds)}
                          className={`px-2.5 py-1 rounded-lg text-xs border transition-colors cursor-pointer max-w-[220px] truncate ${
                            active
                              ? 'bg-[#08C7D6] border-[#08C7D6] text-[#02023E] font-semibold'
                              : 'bg-[#0A1233] border-[rgba(8,199,214,0.2)] text-[#B8C6D9] hover:text-[#FFFFFF]'
                          }`}
                        >
                          {doc.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setShowCreate(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" disabled={!name.trim()}>
                  Create Project
                </Button>
              </div>
            </form>
          </Card>
        )}

        {projects.length === 0 ? (
          <Card className="p-10 text-center space-y-3">
            <div className="w-11 h-11 mx-auto rounded-xl bg-[#0A1233] border border-[rgba(8,199,214,0.22)] flex items-center justify-center text-[#08C7D6]">
              <FolderKanban className="w-5 h-5" />
            </div>
            <div className="space-y-1 max-w-md mx-auto">
              <p className="text-sm font-semibold text-[#FFFFFF]">No projects yet</p>
              <p className="text-xs text-[#B8C6D9]">
                Group your conversations and documents together to keep longer work organized.
              </p>
            </div>
            <div className="flex items-center justify-center gap-2 pt-1">
              <Button variant="primary" size="sm" onClick={() => setShowCreate(true)}>
                <Plus className="w-3.5 h-3.5" />
                <span>Create First Project</span>
              </Button>
              <Button variant="secondary" size="sm" onClick={onNewChat}>
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Start a Chat</span>
              </Button>
            </div>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {projects.map(project => {
              const linkedConvs = conversations.filter(c => project.conversationIds.includes(c.id));
              const linkedDocs = documents.filter(d => project.documentIds.includes(d.id));
              return (
                <Card key={project.id} className="p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-[#FFFFFF] truncate">{project.name}</h3>
                        <p className="text-[11px] text-[#7F93B0] tabular-nums mt-0.5">
                          {linkedConvs.length} chats · {linkedDocs.length} files · {new Date(project.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDelete(project.id)}
                        aria-label={`Delete project ${project.name}`}
                        className="p-1.5 rounded-lg text-[#7F93B0] hover:text-rose-300 hover:bg-[#17264D] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {project.description && (
                      <p className="text-xs text-[#B8C6D9] leading-relaxed">{project.description}</p>
                    )}

                    {linkedConvs.length > 0 && (
                      <div className="space-y-1 pt-1 border-t border-[rgba(184,198,217,0.10)]">
                        {linkedConvs.map(c => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => onOpenConversation(c.id)}
                            className="w-full flex items-center gap-2 text-left py-1 text-xs text-[#B8C6D9] hover:text-[#08C7D6] truncate cursor-pointer"
                          >
                            <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{c.title}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    {linkedDocs.length > 0 && (
                      <div className="space-y-1 pt-1 border-t border-[rgba(184,198,217,0.10)]">
                        {linkedDocs.map(d => (
                          <button
                            key={d.id}
                            type="button"
                            onClick={onOpenDocuments}
                            className="w-full flex items-center gap-2 text-left py-1 text-xs text-[#B8C6D9] hover:text-[#08C7D6] truncate cursor-pointer"
                          >
                            <FileText className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{d.name}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
};
