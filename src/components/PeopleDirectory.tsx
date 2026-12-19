import React, { useMemo, useState } from 'react';
import { Ban, Check, Search, ShieldOff, UserCheck, Pencil } from 'lucide-react';
import { PersonCard, RelationStatus } from '../types';
import { getAverageScore, getAgeStageInfo } from '../data/seedData';
import { PersonalityRingBadge } from './PersonalityRingBadge';

interface PeopleDirectoryProps {
  people: PersonCard[];
  activePersonId: string;
  onOpenPersonCircle: (personId: string) => void;
  onSetRelation: (personId: string, status: RelationStatus) => void;
  onUpdateSelf: (patch: Partial<Pick<PersonCard, 'name' | 'city' | 'state' | 'age' | 'note'>>) => void;
}

type FilterKey = 'all' | RelationStatus;

export const PeopleDirectory: React.FC<PeopleDirectoryProps> = ({
  people,
  activePersonId,
  onOpenPersonCircle,
  onSetRelation,
  onUpdateSelf,
}) => {
  const [filter, setFilter] = useState<FilterKey>('all');
  const [query, setQuery] = useState('');
  const [editingSelf, setEditingSelf] = useState(false);

  const selfCard = useMemo(() => people.find((p) => p.isSelf), [people]);
  const [draftName, setDraftName] = useState(selfCard?.name ?? '');
  const [draftCity, setDraftCity] = useState(selfCard?.city ?? '');
  const [draftState, setDraftState] = useState(selfCard?.state ?? '');
  const [draftAge, setDraftAge] = useState(selfCard?.age ?? 26);
  const [draftNote, setDraftNote] = useState(selfCard?.note ?? '');

  const openEditor = () => {
    if (!selfCard) return;
    setDraftName(selfCard.name);
    setDraftCity(selfCard.city);
    setDraftState(selfCard.state);
    setDraftAge(selfCard.age);
    setDraftNote(selfCard.note);
    setEditingSelf(true);
  };

  const saveEditor = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanAge = Math.max(1, Math.min(100, Math.round(draftAge || 26)));
    onUpdateSelf({
      name: draftName.trim() || 'My Name',
      city: draftCity.trim() || 'City',
      state: draftState.trim() || 'India',
      age: cleanAge,
      note: draftNote.trim(),
    });
    setEditingSelf(false);
  };

  const counts = useMemo(() => {
    return {
      all: people.length,
      connected: people.filter((p) => p.relationStatus === 'connected').length,
      blocked: people.filter((p) => p.relationStatus === 'blocked').length,
      banned: people.filter((p) => p.relationStatus === 'banned').length,
    };
  }, [people]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return people.filter((p) => {
      if (filter !== 'all' && p.relationStatus !== filter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q) ||
        p.state.toLowerCase().includes(q) ||
        p.role.toLowerCase().includes(q)
      );
    });
  }, [people, filter, query]);

  return (
    <div className="flex flex-col gap-8">
      {/* Header + Filter bar */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
            People &amp; Cards
          </h1>
          <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
            Every card starts with a nested percentage circle. Block or ban any connection, and tap a banned person&apos;s circle to quickly remove the ban with an instant alert.
          </p>
        </div>

        <button
          type="button"
          onClick={openEditor}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-900 border border-slate-200 hover:border-cyan-400 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start md:self-auto"
        >
          <Pencil className="w-4 h-4 text-cyan-600" />
          Edit my card
        </button>
      </div>

      {/* Inline Self Card Editor */}
      {editingSelf && (
        <form
          onSubmit={saveEditor}
          className="p-5 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 md:grid-cols-4 gap-4"
        >
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Full name</label>
            <input
              type="text"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-cyan-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">City</label>
            <input
              type="text"
              value={draftCity}
              onChange={(e) => setDraftCity(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-cyan-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">State</label>
            <input
              type="text"
              value={draftState}
              onChange={(e) => setDraftState(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-cyan-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Age (1–100)</label>
            <input
              type="number"
              min={1}
              max={100}
              value={draftAge}
              onChange={(e) => setDraftAge(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg font-mono tabular-nums focus:outline-none focus:border-cyan-500"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block text-xs font-medium text-slate-600 mb-1">Short note</label>
            <input
              type="text"
              value={draftNote}
              onChange={(e) => setDraftNote(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-cyan-500"
            />
          </div>
          <div className="flex items-end gap-2">
            <button
              type="submit"
              className="flex-1 py-2 px-4 text-sm font-semibold text-white bg-slate-900 hover:bg-cyan-600 rounded-lg transition-colors cursor-pointer"
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => setEditingSelf(false)}
              className="py-2 px-3 text-sm font-medium text-slate-600 hover:text-slate-900 border border-slate-200 bg-white rounded-lg cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Search + Segmented Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-50 border border-slate-200 rounded-lg w-fit">
          {(
            [
              { key: 'all', label: `All (${counts.all})` },
              { key: 'connected', label: `Connected (${counts.connected})` },
              { key: 'blocked', label: `Blocked (${counts.blocked})` },
              { key: 'banned', label: `Banned (${counts.banned})` },
            ] as { key: FilterKey; label: string }[]
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                filter === tab.key
                  ? 'bg-white text-slate-900 border border-slate-200'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name or city"
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-cyan-500"
          />
        </div>
      </div>

      {/* Cards Grid */}
      {filtered.length === 0 ? (
        <div className="py-12 text-center border border-dashed border-slate-200 rounded-xl text-sm text-slate-500">
          No cards match this filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((person) => {
            const score = getAverageScore(person.factors);
            const stage = getAgeStageInfo(person.age);
            const isSelected = person.id === activePersonId;
            const isBanned = person.relationStatus === 'banned';
            const isBlocked = person.relationStatus === 'blocked';

            return (
              <div
                key={person.id}
                className={`p-5 rounded-xl bg-white border transition-all flex flex-col gap-5 ${
                  isBanned
                    ? 'border-rose-300 glow-coral'
                    : isSelected
                      ? 'border-cyan-300 glow-cyan'
                      : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-4">
                  <PersonalityRingBadge
                    score={score}
                    size={108}
                    status={person.relationStatus}
                    onClick={() => onOpenPersonCircle(person.id)}
                    onQuickUnban={() => onSetRelation(person.id, 'connected')}
                    label={`Open ${person.name}'s nested circle`}
                  />

                  <div className="min-w-0 flex-1">
                    <div className="text-xs text-slate-500 truncate">
                      {person.isSelf ? 'My Card' : person.online ? 'Online' : 'Offline'} · Age{' '}
                      <span className="font-mono tabular-nums">{person.age}</span>
                    </div>
                    <h3 className="text-base font-semibold text-slate-900 truncate mt-0.5">
                      {person.name}
                    </h3>
                    <div className="text-xs text-slate-500 truncate mt-0.5">
                      {person.city}, {person.state}
                    </div>
                    <div className="text-xs text-slate-600 mt-2 leading-snug">
                      {stage.stage}
                    </div>
                  </div>
                </div>

                {/* Plain unboxed social summary */}
                <div className="text-xs text-slate-500 border-t border-slate-100 pt-3 flex flex-wrap gap-x-2 gap-y-1">
                  {person.socialIds.map((sid, idx) => (
                    <span key={`${person.id}-${sid.platform}`}>
                      <span
                        className={
                          sid.grade === 'A'
                            ? 'text-emerald-700 font-medium'
                            : sid.grade === 'B'
                              ? 'text-amber-700 font-medium'
                              : 'text-slate-500'
                        }
                      >
                        {sid.platform} ({sid.grade})
                      </span>
                      {idx < person.socialIds.length - 1 && (
                        <span className="ml-2 text-slate-300">·</span>
                      )}
                    </span>
                  ))}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 mt-auto pt-1">
                  <button
                    type="button"
                    onClick={() => onOpenPersonCircle(person.id)}
                    className="flex-1 py-2 px-3 text-xs font-semibold text-slate-900 bg-slate-50 hover:bg-cyan-50 border border-slate-200 hover:border-cyan-300 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    View circle
                  </button>

                  {!person.isSelf && (
                    <>
                      {isBanned ? (
                        <button
                          type="button"
                          onClick={() => onSetRelation(person.id, 'connected')}
                          className="inline-flex items-center gap-1 py-2 px-3 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Remove ban
                        </button>
                      ) : isBlocked ? (
                        <button
                          type="button"
                          onClick={() => onSetRelation(person.id, 'connected')}
                          className="inline-flex items-center gap-1 py-2 px-3 text-xs font-semibold text-slate-700 hover:text-emerald-700 border border-slate-200 hover:border-emerald-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          Unblock
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => onSetRelation(person.id, 'blocked')}
                            className="inline-flex items-center gap-1 py-2 px-2.5 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 hover:border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            title="Block further connection"
                          >
                            <ShieldOff className="w-3.5 h-3.5" />
                            Block
                          </button>
                          <button
                            type="button"
                            onClick={() => onSetRelation(person.id, 'banned')}
                            className="inline-flex items-center gap-1 py-2 px-2.5 text-xs font-medium text-rose-600 hover:text-rose-700 border border-rose-200 hover:border-rose-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            title="Simple ban (removable right from circle)"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            Ban
                          </button>
                        </>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
