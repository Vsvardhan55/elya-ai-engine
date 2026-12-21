import React, { useMemo, useState } from 'react';
import { Check, MessageSquare, Search, X } from 'lucide-react';
import { User } from '../../types';
import {
  COMPANION_CATEGORIES,
  COMPANION_CHARACTERS,
  CompanionCategory,
  CompanionCharacter,
  resolveUserCompanion,
} from '../../data/companions';
import { Badge, Button, Card, Input, Tabs, useToast } from '../ui';

interface CompanionsViewProps {
  user: User | null;
  onSelectCompanion: (companion: CompanionCharacter) => Promise<void>;
  onStartChatWithCompanion: (companion: CompanionCharacter) => void;
}

export const CompanionsView: React.FC<CompanionsViewProps> = ({
  user,
  onSelectCompanion,
  onStartChatWithCompanion,
}) => {
  const { notify } = useToast();
  const activeCompanion = resolveUserCompanion(user);
  const [category, setCategory] = useState<'All' | CompanionCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return COMPANION_CHARACTERS.filter(item => {
      if (category !== 'All' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.starTag.toLowerCase().includes(q)
      );
    });
  }, [category, searchQuery]);

  const handleChoose = async (companion: CompanionCharacter) => {
    setSavingId(companion.id);
    try {
      await onSelectCompanion(companion);
      notify(`${companion.name} is now your active companion.`, 'success');
    } catch (err: any) {
      notify(err?.message || 'Unable to update companion right now.', 'error');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <main className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-10 py-6 sm:py-8">
      <div className="max-w-6xl mx-auto space-y-6 animate-fadeIn">
        {/* Header & Active Companion Summary */}
        <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-2xl font-bold tracking-tight text-[#FFFFFF]">
              AI Companions
            </h2>
            <p className="text-sm text-[#B8C6D9]">
              Choose from all 24 companion characters. Your selection stays synced with your profile.
            </p>
          </div>

          <Card className="px-4 py-3 flex items-center gap-3 shrink-0">
            <img
              src={user?.avatar || activeCompanion.image}
              alt={activeCompanion.name}
              referrerPolicy="no-referrer"
              className="w-11 h-11 rounded-xl object-contain bg-[#0A1233] border border-[rgba(8,199,214,0.28)] p-0.5 shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-sm font-semibold text-[#FFFFFF]">{activeCompanion.name}</p>
                <Badge variant="cyan">Selected</Badge>
              </div>
              <p className="text-xs text-[#7F93B0]">{activeCompanion.category} · {activeCompanion.starTag}</p>
            </div>
          </Card>
        </section>

        {/* Search & Category Filter */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <Tabs
            variant="pill"
            activeTab={category}
            onChange={setCategory}
            ariaLabel="Filter companions by category"
            tabs={[
              { id: 'All', label: `All (${COMPANION_CHARACTERS.length})` },
              ...COMPANION_CATEGORIES.map(c => ({ id: c, label: c })),
            ]}
          />

          <Input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search companions..."
            aria-label="Search companions"
            wrapperClassName="w-full md:w-64"
            leftIcon={<Search className="w-3.5 h-3.5" />}
            rightSlot={
              searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="text-[#7F93B0] hover:text-[#FFFFFF] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              ) : undefined
            }
          />
        </div>

        {/* Companion Cards Grid */}
        {filtered.length === 0 ? (
          <Card className="p-10 text-center space-y-2">
            <p className="text-sm font-semibold text-[#FFFFFF]">No matching companions found</p>
            <p className="text-xs text-[#B8C6D9]">Try clearing your search filter.</p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filtered.map(item => {
              const isSelected = activeCompanion.id === item.id;
              const isSaving = savingId === item.id;
              return (
                <Card
                  key={item.id}
                  className={`p-4 flex flex-col justify-between gap-4 transition-colors ${
                    isSelected
                      ? 'border-[#08C7D6] bg-[#101B3D] shadow-[0_0_24px_rgba(8,199,214,0.14)]'
                      : 'hover:border-[rgba(8,199,214,0.36)]'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="w-16 h-16 rounded-2xl bg-[#0A1233] border border-[rgba(8,199,214,0.18)] flex items-center justify-center p-1.5 shrink-0">
                        <img
                          src={item.image}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain"
                        />
                      </div>
                      {isSelected && (
                        <Badge variant="cyan">
                          <Check className="w-3 h-3" />
                          <span>Active</span>
                        </Badge>
                      )}
                    </div>

                    <div className="space-y-1">
                      <h3 className="text-sm font-semibold text-[#FFFFFF]">{item.name}</h3>
                      <p className="text-[11px] text-[#7F93B0]">
                        {item.category} · {item.starTag}
                      </p>
                      <p className="text-xs text-[#B8C6D9] leading-relaxed pt-0.5">
                        {item.description}
                      </p>
                    </div>

                    <p className="text-[11px] text-[#9EF4FB]/90 italic leading-relaxed border-t border-[rgba(184,198,217,0.10)] pt-2">
                      &ldquo;{item.welcomeMessage}&rdquo;
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant={isSelected ? 'secondary' : 'primary'}
                      size="sm"
                      className="flex-1"
                      disabled={isSaving}
                      onClick={() => (isSelected ? onStartChatWithCompanion(item) : handleChoose(item))}
                    >
                      {isSelected ? (
                        <>
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>Open Chat</span>
                        </>
                      ) : (
                        <span>{isSaving ? 'Saving...' : 'Select'}</span>
                      )}
                    </Button>
                    {!isSelected && (
                      <Button
                        variant="outline"
                        size="sm"
                        title="Start chat"
                        aria-label={`Start chat with ${item.name}`}
                        onClick={() => onStartChatWithCompanion(item)}
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                      </Button>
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
