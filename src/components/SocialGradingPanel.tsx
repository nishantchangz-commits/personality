import React, { useMemo, useState } from 'react';
import { Lock, Plus, CheckCircle2, MinusCircle } from 'lucide-react';
import { SiteGrade, SocialSite } from '../types';

interface SocialGradingPanelProps {
  socialAccessAllowed: boolean;
  onToggleAccess: (allowed: boolean) => void;
  sites: SocialSite[];
  onToggleSiteConnected: (siteId: string) => void;
  onUpdateSiteHandle: (siteId: string, handle: string) => void;
  onUpdateSiteRating: (siteId: string, rating: number) => void;
  onAddCustomSite: (site: { name: string; domain: string; grade: SiteGrade; handle: string }) => void;
}

const GRADE_META: Record<
  SiteGrade,
  {
    title: string;
    subtitle: string;
    rule: string;
    textClass: string;
    borderClass: string;
    sliderColor: string;
  }
> = {
  A: {
    title: 'Grade A · Intelligent websites',
    subtitle: 'Learning, reference, engineering, and knowledge platforms.',
    rule: 'Rateable (1–100%)',
    textClass: 'text-emerald-700',
    borderClass: 'border-emerald-200 glow-emerald',
    sliderColor: '#10b981',
  },
  B: {
    title: 'Grade B · Shopping, food & lifestyle',
    subtitle: 'Everyday delivery, food, shopping, and utility websites.',
    rule: 'Rateable (1–100%)',
    textClass: 'text-amber-700',
    borderClass: 'border-amber-200 glow-amber',
    sliderColor: '#f59e0b',
  },
  C: {
    title: 'Grade C · Unable to rate',
    subtitle: 'General social networks, video feeds, and messaging IDs.',
    rule: 'Locked · Only A and B sites can be graded',
    textClass: 'text-slate-500',
    borderClass: 'border-slate-200',
    sliderColor: '#94a3b8',
  },
};

export const SocialGradingPanel: React.FC<SocialGradingPanelProps> = ({
  socialAccessAllowed,
  onToggleAccess,
  sites,
  onToggleSiteConnected,
  onUpdateSiteHandle,
  onUpdateSiteRating,
  onAddCustomSite,
}) => {
  const [gradeFilter, setGradeFilter] = useState<'all' | SiteGrade>('all');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDomain, setNewDomain] = useState('');
  const [newGrade, setNewGrade] = useState<SiteGrade>('A');
  const [newHandle, setNewHandle] = useState('');

  const summary = useMemo(() => {
    const rateableConnected = sites.filter((s) => s.connected && (s.grade === 'A' || s.grade === 'B'));
    const avg =
      rateableConnected.length > 0
        ? Math.round(
            rateableConnected.reduce((acc, s) => acc + (s.rating ?? 0), 0) /
              rateableConnected.length
          )
        : 0;
    return {
      aCount: sites.filter((s) => s.connected && s.grade === 'A').length,
      bCount: sites.filter((s) => s.connected && s.grade === 'B').length,
      cCount: sites.filter((s) => s.connected && s.grade === 'C').length,
      avgRating: avg,
    };
  }, [sites]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onAddCustomSite({
      name: newName.trim(),
      domain: newDomain.trim() || `${newName.trim().toLowerCase().replace(/\s+/g, '')}.in`,
      grade: newGrade,
      handle: newHandle.trim(),
    });
    setNewName('');
    setNewDomain('');
    setNewHandle('');
    setShowAddForm(false);
  };

  const visibleGrades: SiteGrade[] =
    gradeFilter === 'all' ? ['A', 'B', 'C'] : [gradeFilter];

  return (
    <div className="flex flex-col gap-8">
      {/* Header & Permission Control */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
            Social IDs &amp; Site Grading
          </h1>
          <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
            Manage the social networks you use after turning on access. Grade only{' '}
            <span className="font-semibold text-emerald-700">A</span> (intelligent) and{' '}
            <span className="font-semibold text-amber-700">B</span> (shopping, food, etc.) sites.{' '}
            <span className="font-semibold text-slate-600">C</span> sites remain unable to rate.
          </p>
        </div>

        <label className="inline-flex items-center gap-3 px-4 py-3 rounded-xl border border-slate-200 bg-white cursor-pointer shrink-0 select-none hover:border-cyan-300 transition-colors">
          <input
            type="checkbox"
            checked={socialAccessAllowed}
            onChange={(e) => onToggleAccess(e.target.checked)}
            className="sr-only"
          />
          <span
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              socialAccessAllowed ? 'bg-cyan-500' : 'bg-slate-200'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                socialAccessAllowed ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </span>
          <span className="text-sm font-medium text-slate-900 whitespace-nowrap">
            {socialAccessAllowed ? 'Social access allowed' : 'Allow social access'}
          </span>
        </label>
      </div>

      {/* Consent Gate */}
      {!socialAccessAllowed ? (
        <div className="py-16 px-6 text-center rounded-2xl border border-slate-200 bg-slate-50/60 max-w-2xl mx-auto">
          <Lock className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <h2 className="text-lg font-semibold text-slate-900">
            Permission needed first
          </h2>
          <p className="text-sm text-slate-600 mt-2 max-w-md mx-auto leading-relaxed">
            Turn on access to choose which social networks and websites are linked to your card. Preferences stay local in your browser.
          </p>
          <button
            type="button"
            onClick={() => onToggleAccess(true)}
            className="mt-6 px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-cyan-600 rounded-lg transition-colors cursor-pointer"
          >
            Allow access to my social networks
          </button>
        </div>
      ) : (
        <>
          {/* Clean inline summary strip (no pill boxes) */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-6 text-sm">
              <div>
                <span className="text-slate-500">Grade A: </span>
                <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                  {summary.aCount}
                </span>
              </div>
              <div>
                <span className="text-slate-500">Grade B: </span>
                <span className="font-mono font-semibold text-amber-700 tabular-nums">
                  {summary.bCount}
                </span>
              </div>
              <div>
                <span className="text-slate-500">Grade C: </span>
                <span className="font-mono font-semibold text-slate-600 tabular-nums">
                  {summary.cCount}
                </span>
              </div>
              <div className="pl-6 border-l border-slate-200">
                <span className="text-slate-500">Avg A &amp; B grade: </span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {summary.avgRating}%
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1 p-1 bg-slate-50 border border-slate-200 rounded-lg">
                {(['all', 'A', 'B', 'C'] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGradeFilter(g)}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      gradeFilter === g
                        ? 'bg-white text-slate-900 border border-slate-200'
                        : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    {g === 'all' ? 'All grades' : `Grade ${g}`}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setShowAddForm((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-900 border border-slate-200 hover:border-cyan-400 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Add website
              </button>
            </div>
          </div>

          {/* Add Custom Site Form */}
          {showAddForm && (
            <form
              onSubmit={handleAdd}
              className="p-5 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 md:grid-cols-5 gap-4 items-end"
            >
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Website name
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Stack Overflow"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Domain</label>
                <input
                  type="text"
                  value={newDomain}
                  onChange={(e) => setNewDomain(e.target.value)}
                  placeholder="stackoverflow.com"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Handle / ID</label>
                <input
                  type="text"
                  value={newHandle}
                  onChange={(e) => setNewHandle(e.target.value)}
                  placeholder="@yourname"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Category</label>
                <select
                  value={newGrade}
                  onChange={(e) => setNewGrade(e.target.value as SiteGrade)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-cyan-500"
                >
                  <option value="A">A — Intelligent site</option>
                  <option value="B">B — Shopping / Food</option>
                  <option value="C">C — Unable to rate</option>
                </select>
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex-1 py-2 px-4 text-sm font-semibold text-white bg-slate-900 hover:bg-cyan-600 rounded-lg transition-colors cursor-pointer"
                >
                  Add
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="py-2 px-3 text-sm text-slate-600 bg-white border border-slate-200 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {/* Sections by Grade A, B, C */}
          <div className="flex flex-col gap-8">
            {visibleGrades.map((grade) => {
              const meta = GRADE_META[grade];
              const groupSites = sites.filter((s) => s.grade === grade);
              const isRateable = grade === 'A' || grade === 'B';

              return (
                <section key={grade} className="flex flex-col gap-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-slate-200">
                    <div>
                      <h2 className={`text-base font-semibold ${meta.textClass}`}>
                        {meta.title}
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">{meta.subtitle}</p>
                    </div>
                    <span className="text-xs font-medium text-slate-500">{meta.rule}</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {groupSites.map((site) => (
                      <div
                        key={site.id}
                        className={`p-4 rounded-xl bg-white border transition-all ${
                          site.connected ? meta.borderClass : 'border-slate-200 opacity-75'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-semibold text-slate-900">
                                {site.name}
                              </span>
                              <span className="text-xs text-slate-400">{site.domain}</span>
                            </div>
                            <p className="text-xs text-slate-500 mt-0.5">{site.categoryLabel}</p>
                          </div>

                          <button
                            type="button"
                            onClick={() => onToggleSiteConnected(site.id)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              site.connected
                                ? 'bg-slate-900 text-white border-slate-900 hover:bg-slate-700'
                                : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
                            }`}
                          >
                            {site.connected ? (
                              <>
                                <CheckCircle2 className="w-3 h-3" /> Selected
                              </>
                            ) : (
                              <>
                                <MinusCircle className="w-3 h-3" /> Select
                              </>
                            )}
                          </button>
                        </div>

                        {site.connected && (
                          <div className="mt-4 pt-3 border-t border-slate-100 flex flex-col gap-3">
                            <div className="flex items-center gap-2">
                              <label className="text-xs text-slate-500 w-16 shrink-0">
                                Social ID
                              </label>
                              <input
                                type="text"
                                value={site.handle}
                                onChange={(e) => onUpdateSiteHandle(site.id, e.target.value)}
                                placeholder="Add your handle"
                                className="flex-1 px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:bg-white focus:border-cyan-500"
                              />
                            </div>

                            {isRateable ? (
                              <div>
                                <div className="flex items-center justify-between text-xs mb-1.5">
                                  <span className="text-slate-600">Your grade score</span>
                                  <span
                                    className="font-mono font-semibold tabular-nums"
                                    style={{ color: meta.sliderColor }}
                                  >
                                    {site.rating ?? 50}%
                                  </span>
                                </div>
                                <input
                                  type="range"
                                  min={1}
                                  max={100}
                                  value={site.rating ?? 50}
                                  aria-label={`Rate ${site.name}`}
                                  onChange={(e) =>
                                    onUpdateSiteRating(site.id, Number(e.target.value))
                                  }
                                  className="w-full neon-range"
                                  style={
                                    { '--thumb-color': meta.sliderColor } as React.CSSProperties
                                  }
                                />
                              </div>
                            ) : (
                              <div className="flex items-center gap-2 text-xs text-slate-500">
                                <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <span>Unable to rate — only Grade A and B sites are graded.</span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
