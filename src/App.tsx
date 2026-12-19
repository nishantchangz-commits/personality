import { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { Bell, LogIn, X } from 'lucide-react';
import {
  CircleMode,
  FactorId,
  NotificationItem,
  PersonCard,
  RelationStatus,
  SiteGrade,
  SocialSite,
  ViewTab,
} from './types';
import { DEFAULT_SITES, INITIAL_PEOPLE } from './data/seedData';
import { auth, googleProvider } from './lib/firebase';
import {
  ensureAndLoadUserProfile,
  savePersonalProfile,
  saveSocialAccess,
  saveUserFactors,
  saveUserRelation,
  upsertUserSite,
} from './lib/profileService';
import { NestedCircleStage } from './components/NestedCircleStage';
import { PersonalityRingBadge } from './components/PersonalityRingBadge';
import { PeopleDirectory } from './components/PeopleDirectory';
import { SocialGradingPanel } from './components/SocialGradingPanel';
import { ProfilePanel } from './components/ProfilePanel';
import { NotificationDrawer } from './components/NotificationDrawer';
import { getAverageScore } from './data/seedData';

const STORAGE_KEY = 'circle_persona_state_v1';

interface StoredState {
  people: PersonCard[];
  sites: SocialSite[];
  socialAccessAllowed: boolean;
  notifications: NotificationItem[];
}

function formatNow(): string {
  const d = new Date();
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'welcome-ban-tip',
    title: 'Quick ban removal ready',
    message:
      'Ananya Iyer is currently banned. Tap "Remove ban" directly on her starting circle to lift the ban and get an instant alert.',
    timestamp: formatNow(),
    tone: 'coral',
    read: false,
  },
];

function loadInitialState(): StoredState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredState>;
      if (Array.isArray(parsed.people) && parsed.people.length > 0 && Array.isArray(parsed.sites)) {
        return {
          people: parsed.people,
          sites: parsed.sites,
          socialAccessAllowed: Boolean(parsed.socialAccessAllowed),
          notifications: Array.isArray(parsed.notifications)
            ? parsed.notifications
            : INITIAL_NOTIFICATIONS,
        };
      }
    }
  } catch {
    // Fall back to defaults
  }
  return {
    people: INITIAL_PEOPLE,
    sites: DEFAULT_SITES,
    socialAccessAllowed: true,
    notifications: INITIAL_NOTIFICATIONS,
  };
}

export default function App() {
  const [initial] = useState<StoredState>(() => loadInitialState());
  const [activeTab, setActiveTab] = useState<ViewTab>('circle');
  const [circleMode, setCircleMode] = useState<CircleMode>('age');
  const [people, setPeople] = useState<PersonCard[]>(initial.people);
  const [sites, setSites] = useState<SocialSite[]>(initial.sites);
  const [socialAccessAllowed, setSocialAccessAllowed] = useState<boolean>(
    initial.socialAccessAllowed
  );
  const [notifications, setNotifications] = useState<NotificationItem[]>(initial.notifications);
  const [activePersonId, setActivePersonId] = useState<string>(initial.people[0]?.id ?? 'self');
  const [selectedAge, setSelectedAge] = useState<number>(initial.people[0]?.age ?? 26);
  const [selectedFactorId, setSelectedFactorId] = useState<FactorId>('integrity');
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [toast, setToast] = useState<NotificationItem | null>(null);

  // Firebase Auth & personal profile state
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [privateEmail, setPrivateEmail] = useState('');
  const [privatePhone, setPrivatePhone] = useState('');

  // Debounce timers so continuous slider drags do not spam Firestore writes
  const factorTimerRef = useRef<number | null>(null);
  const siteTimersRef = useRef<Record<string, number>>({});

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  // Load user's cloud profile when signed in
  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setPrivateEmail('');
      setPrivatePhone('');
      setProfileLoading(false);
      return;
    }

    let cancelled = false;
    setProfileLoading(true);
    setAuthError(null);

    const baseSelf = INITIAL_PEOPLE.find((p) => p.isSelf) ?? INITIAL_PEOPLE[0];
    ensureAndLoadUserProfile(user, baseSelf.factors, DEFAULT_SITES)
      .then((loaded) => {
        if (cancelled) return;
        setPeople((prev) =>
          prev.map((p) => {
            if (p.isSelf) {
              return {
                ...p,
                name: loaded.profile.displayName,
                city: loaded.profile.city,
                state: loaded.profile.state,
                age: loaded.profile.age,
                note: loaded.profile.bio,
                factors: loaded.profile.factors,
              };
            }
            const cloudStatus = loaded.relations[p.id];
            return cloudStatus ? { ...p, relationStatus: cloudStatus } : p;
          })
        );
        setSelectedAge((prev) => (activePersonId === 'self' ? loaded.profile.age : prev));
        setSocialAccessAllowed(loaded.profile.socialAccessAllowed);
        setSites(loaded.sites);
        setPrivateEmail(loaded.privateInfo.email || user.email || '');
        setPrivatePhone(loaded.privateInfo.phone);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error('Failed to load profile:', err);
        setAuthError('Could not load your saved profile. Please try signing in again.');
      })
      .finally(() => {
        if (!cancelled) setProfileLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, user?.uid]);

  // Persist local cache for smooth offline/guest browsing
  useEffect(() => {
    try {
      const payload: StoredState = {
        people,
        sites,
        socialAccessAllowed,
        notifications,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage errors
    }
  }, [people, sites, socialAccessAllowed, notifications]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Cleanup pending debounce timers on unmount
  useEffect(() => {
    return () => {
      if (factorTimerRef.current) window.clearTimeout(factorTimerRef.current);
      Object.values(siteTimersRef.current).forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const activePerson = useMemo(
    () => people.find((p) => p.id === activePersonId) ?? people[0],
    [people, activePersonId]
  );

  const selfCard = useMemo(
    () => people.find((p) => p.isSelf) ?? people[0],
    [people]
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const pushAlert = (
    title: string,
    message: string,
    tone: NotificationItem['tone']
  ) => {
    const item: NotificationItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title,
      message,
      timestamp: formatNow(),
      tone,
      read: false,
    };
    setNotifications((prev) => [item, ...prev].slice(0, 30));
    setToast(item);
  };

  const handleSignIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      pushAlert(
        'Signed in',
        `Welcome back, ${result.user.displayName || result.user.email || 'Member'}.`,
        'emerald'
      );
      setActiveTab('profile');
    } catch (err) {
      const msg =
        err instanceof Error && err.message.includes('popup-closed-by-user')
          ? 'Sign-in popup was closed before finishing.'
          : 'Could not complete Google sign-in. Please allow popups and try again.';
      setAuthError(msg);
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    pushAlert('Signed out', 'You are signed out of your account.', 'cyan');
  };

  const handleOpenPersonCircle = (personId: string) => {
    const target = people.find((p) => p.id === personId);
    if (!target) return;
    setActivePersonId(target.id);
    setSelectedAge(target.age);
    setCircleMode('age');
    setActiveTab('circle');
  };

  const handleChangeFactorValue = (factorId: FactorId, value: number) => {
    const clamped = Math.max(1, Math.min(100, Math.round(value)));
    let updatedSelfFactors: Record<FactorId, number> | null = null;

    setPeople((prev) =>
      prev.map((person) => {
        if (person.id !== activePerson.id) return person;
        const nextFactors = { ...person.factors, [factorId]: clamped };
        if (person.isSelf) {
          updatedSelfFactors = nextFactors;
        }
        return { ...person, factors: nextFactors };
      })
    );

    if (user && activePerson.isSelf && updatedSelfFactors) {
      const snapshot = updatedSelfFactors;
      if (factorTimerRef.current) window.clearTimeout(factorTimerRef.current);
      factorTimerRef.current = window.setTimeout(() => {
        void saveUserFactors(user.uid, snapshot).catch((e) => console.error(e));
      }, 1000);
    }
  };

  const handleSetRelation = (personId: string, status: RelationStatus) => {
    const target = people.find((p) => p.id === personId);
    if (!target) return;
    const previous = target.relationStatus;
    if (previous === status) return;

    setPeople((prev) =>
      prev.map((p) => (p.id === personId ? { ...p, relationStatus: status } : p))
    );

    if (user && !target.isSelf) {
      void saveUserRelation(user.uid, personId, status).catch((e) => console.error(e));
    }

    if (previous === 'banned' && status === 'connected') {
      pushAlert(
        'Ban removed',
        `${target.name}'s ban was removed from their circle. Connection restored.`,
        'emerald'
      );
    } else if (status === 'banned') {
      pushAlert(
        'Person banned',
        `${target.name} is banned. Tap "Remove ban" on their circle anytime to restore.`,
        'coral'
      );
    } else if (status === 'blocked') {
      pushAlert(
        'Person blocked',
        `${target.name} is blocked from connecting further.`,
        'amber'
      );
    } else if (previous === 'blocked' && status === 'connected') {
      pushAlert('Person unblocked', `${target.name} can connect again.`, 'cyan');
    }
  };

  const handleSaveCloudProfile = async (input: {
    displayName: string;
    city: string;
    state: string;
    age: number;
    bio: string;
    phone: string;
  }) => {
    setPeople((prev) =>
      prev.map((p) =>
        p.isSelf
          ? {
              ...p,
              name: input.displayName,
              city: input.city,
              state: input.state,
              age: input.age,
              note: input.bio,
            }
          : p
      )
    );
    if (activePerson.isSelf) {
      setSelectedAge(input.age);
    }
    setPrivatePhone(input.phone);

    if (user) {
      await savePersonalProfile(user.uid, {
        displayName: input.displayName,
        city: input.city,
        state: input.state,
        age: input.age,
        bio: input.bio,
        photoURL: user.photoURL ?? '',
        email: privateEmail || user.email || '',
        phone: input.phone,
      });
    }
    pushAlert('Profile saved', 'Your personal profile details are updated.', 'emerald');
  };

  const handleUpdateSelfQuick = (
    patch: Partial<Pick<PersonCard, 'name' | 'city' | 'state' | 'age' | 'note'>>
  ) => {
    const next = {
      displayName: patch.name ?? selfCard.name,
      city: patch.city ?? selfCard.city,
      state: patch.state ?? selfCard.state,
      age: patch.age ?? selfCard.age,
      bio: patch.note ?? selfCard.note,
      phone: privatePhone,
    };
    void handleSaveCloudProfile(next);
  };

  const scheduleSiteSave = (uid: string, site: SocialSite, delayMs = 1000) => {
    const prevTimer = siteTimersRef.current[site.id];
    if (prevTimer) window.clearTimeout(prevTimer);
    siteTimersRef.current[site.id] = window.setTimeout(() => {
      void upsertUserSite(uid, site).catch((e) => console.error(e));
    }, delayMs);
  };

  const handleToggleSocialAccess = (allowed: boolean) => {
    setSocialAccessAllowed(allowed);
    if (user) {
      void saveSocialAccess(user.uid, allowed).catch((e) => console.error(e));
    }
    pushAlert(
      allowed ? 'Social access turned on' : 'Social access paused',
      allowed
        ? 'You can now pick social IDs and grade A & B websites.'
        : 'Social ID grading is locked until you allow access again.',
      allowed ? 'emerald' : 'amber'
    );
  };

  const handleToggleSiteConnected = (siteId: string) => {
    let updatedSite: SocialSite | null = null;
    setSites((prev) =>
      prev.map((s) => {
        if (s.id !== siteId) return s;
        updatedSite = { ...s, connected: !s.connected };
        return updatedSite;
      })
    );
    if (user && updatedSite) {
      void upsertUserSite(user.uid, updatedSite).catch((e) => console.error(e));
    }
  };

  const handleUpdateSiteHandle = (siteId: string, handle: string) => {
    let updatedSite: SocialSite | null = null;
    setSites((prev) =>
      prev.map((s) => {
        if (s.id !== siteId) return s;
        updatedSite = { ...s, handle };
        return updatedSite;
      })
    );
    if (user && updatedSite) {
      scheduleSiteSave(user.uid, updatedSite, 1200);
    }
  };

  const handleUpdateSiteRating = (siteId: string, rating: number) => {
    let updatedSite: SocialSite | null = null;
    setSites((prev) =>
      prev.map((s) => {
        if (s.id !== siteId) return s;
        if (s.grade === 'C') return { ...s, rating: null };
        updatedSite = { ...s, rating: Math.max(1, Math.min(100, Math.round(rating))) };
        return updatedSite;
      })
    );
    if (user && updatedSite) {
      scheduleSiteSave(user.uid, updatedSite, 1000);
    }
  };

  const handleAddCustomSite = (input: {
    name: string;
    domain: string;
    grade: SiteGrade;
    handle: string;
  }) => {
    const newSite: SocialSite = {
      id: `custom-${Date.now()}`,
      name: input.name,
      domain: input.domain,
      categoryLabel:
        input.grade === 'A'
          ? 'Intelligent website'
          : input.grade === 'B'
            ? 'Shopping, food & lifestyle'
            : 'General social',
      grade: input.grade,
      connected: true,
      handle: input.handle,
      rating: input.grade === 'C' ? null : 75,
    };
    setSites((prev) => [newSite, ...prev]);
    if (user) {
      void upsertUserSite(user.uid, newSite).catch((e) => console.error(e));
    }
    pushAlert(
      'Website added',
      input.grade === 'C'
        ? `${input.name} added under Grade C (unable to rate).`
        : `${input.name} added under Grade ${input.grade} and ready to rate.`,
      input.grade === 'A' ? 'emerald' : input.grade === 'B' ? 'amber' : 'cyan'
    );
  };

  const connectedABCount = useMemo(
    () => sites.filter((s) => s.connected && (s.grade === 'A' || s.grade === 'B')).length,
    [sites]
  );

  const bannedCount = useMemo(
    () => people.filter((p) => p.relationStatus === 'banned').length,
    [people]
  );

  const navItems: { id: ViewTab; label: string }[] = [
    { id: 'circle', label: 'Circle' },
    { id: 'social', label: 'Social IDs' },
    { id: 'people', label: 'People' },
    { id: 'profile', label: 'Profile' },
  ];

  const handleOpenAlerts = () => {
    setAlertsOpen(true);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const firstName = (selfCard.name || user?.displayName || 'Profile').split(' ')[0];

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand wordmark only */}
          <button
            type="button"
            onClick={() => {
              setActiveTab('circle');
              setCircleMode('age');
            }}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Circle Persona
          </button>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav
            className="flex items-center gap-6 text-sm font-medium overflow-x-auto"
            aria-label="Main navigation"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-cyan-500 text-slate-900'
                      : 'border-transparent text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action (Sign in or signed-in person button) */}
          {user ? (
            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 hover:border-cyan-400 text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={firstName}
                  referrerPolicy="no-referrer"
                  className="w-5 h-5 rounded-full object-cover"
                />
              ) : null}
              <span className="truncate max-w-[100px]">{firstName}</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={signingIn}
              onClick={() => void handleSignIn()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-cyan-600 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              {signingIn ? 'Signing in...' : 'Sign in'}
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-10">
        {activeTab === 'circle' && (
          <div className="flex flex-col gap-12">
            {/* Hero intro line + clean mode controls */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <h1 className="text-3xl md:text-4xl font-semibold tracking-tight text-slate-900">
                  {circleMode === 'age'
                    ? 'Nested Age Circle'
                    : 'Percentage & Top 8 Factors'}
                </h1>
                <p className="text-sm text-slate-600 mt-1.5 max-w-xl">
                  {circleMode === 'age'
                    ? 'Rings run from age 100 (outer) to 1 (inner). Click any ring to open its percentage circle.'
                    : 'Rings run from 100% (outer) to 1% (inner). Adjust India’s top 8 ideal personality factors directly on the circle.'}
                </p>
              </div>

              <div className="flex items-center gap-3 self-start md:self-auto">
                <div className="flex items-center gap-1 p-1 bg-slate-50 border border-slate-200 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setCircleMode('age')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      circleMode === 'age'
                        ? 'bg-white text-slate-900 border border-slate-200'
                        : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    Age 100–1
                  </button>
                  <button
                    type="button"
                    onClick={() => setCircleMode('percentage')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      circleMode === 'percentage'
                        ? 'bg-white text-slate-900 border border-slate-200'
                        : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    Percentage 100%–1%
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleOpenAlerts}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 border border-slate-200 hover:border-cyan-400 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Bell className="w-3.5 h-3.5" />
                  Alerts
                  {unreadCount > 0 && (
                    <span className="font-mono font-semibold text-rose-600 tabular-nums">
                      {unreadCount}
                    </span>
                  )}
                </button>
              </div>
            </div>

            {/* Interactive 100-Ring Stage */}
            <NestedCircleStage
              person={activePerson}
              mode={circleMode}
              selectedAge={selectedAge}
              selectedFactorId={selectedFactorId}
              onSelectAge={(age) => setSelectedAge(age)}
              onEnterPercentage={(age) => {
                setSelectedAge(age);
                setCircleMode('percentage');
              }}
              onBackToAge={() => setCircleMode('age')}
              onSelectFactor={(id) => setSelectedFactorId(id)}
              onChangeFactorValue={handleChangeFactorValue}
              onQuickUnban={(id) => handleSetRelation(id, 'connected')}
            />

            {/* Starting Percentage Circles strip */}
            <section className="pt-8 border-t border-slate-200">
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-6">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">Starting Circles</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Tap any circle to inspect it. If banned, tap the circle directly to quickly remove the ban and get an alert.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('people')}
                  className="text-xs font-semibold text-cyan-700 hover:text-cyan-800 cursor-pointer whitespace-nowrap"
                >
                  Manage all cards
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-5">
                {people.map((person) => {
                  const score = getAverageScore(person.factors);
                  const isCurrent = person.id === activePerson.id;
                  return (
                    <div
                      key={person.id}
                      className={`flex flex-col items-center text-center p-3 rounded-xl border transition-colors ${
                        isCurrent
                          ? 'border-cyan-300 bg-cyan-50/20'
                          : person.relationStatus === 'banned'
                            ? 'border-rose-200 bg-rose-50/20'
                            : 'border-slate-100 hover:border-slate-200'
                      }`}
                    >
                      <PersonalityRingBadge
                        score={score}
                        size={96}
                        status={person.relationStatus}
                        onClick={() => handleOpenPersonCircle(person.id)}
                        onQuickUnban={() => handleSetRelation(person.id, 'connected')}
                        label={`Switch to ${person.name}`}
                      />
                      <button
                        type="button"
                        onClick={() => handleOpenPersonCircle(person.id)}
                        className="mt-2.5 text-sm font-semibold text-slate-900 hover:text-cyan-700 truncate max-w-full cursor-pointer"
                      >
                        {person.name.split(' ')[0]}
                      </button>
                      <span className="text-[11px] text-slate-500 tabular-nums">
                        Age {person.age} · {person.city}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {activeTab === 'social' && (
          <SocialGradingPanel
            socialAccessAllowed={socialAccessAllowed}
            onToggleAccess={handleToggleSocialAccess}
            sites={sites}
            onToggleSiteConnected={handleToggleSiteConnected}
            onUpdateSiteHandle={handleUpdateSiteHandle}
            onUpdateSiteRating={handleUpdateSiteRating}
            onAddCustomSite={handleAddCustomSite}
          />
        )}

        {activeTab === 'people' && (
          <PeopleDirectory
            people={people}
            activePersonId={activePerson.id}
            onOpenPersonCircle={handleOpenPersonCircle}
            onSetRelation={handleSetRelation}
            onUpdateSelf={handleUpdateSelfQuick}
          />
        )}

        {activeTab === 'profile' && (
          <ProfilePanel
            user={user}
            authReady={authReady}
            signingIn={signingIn}
            profileLoading={profileLoading}
            authError={authError}
            selfCard={selfCard}
            email={privateEmail}
            phone={privatePhone}
            connectedABCount={connectedABCount}
            bannedCount={bannedCount}
            onSignIn={() => void handleSignIn()}
            onSignOut={() => void handleSignOut()}
            onOpenCircle={() => handleOpenPersonCircle(selfCard.id)}
            onSaveProfile={handleSaveCloudProfile}
          />
        )}
      </main>

      {/* Quiet minimal footer */}
      <footer className="border-t border-slate-100 py-5 px-6">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400">
          <span>Circle Persona</span>
          <span>
            {user
              ? 'Synced to your personal account'
              : 'Sign in to save your profile across devices'}
          </span>
        </div>
      </footer>

      {/* Notifications Drawer */}
      <NotificationDrawer
        open={alertsOpen}
        notifications={notifications}
        onClose={() => setAlertsOpen(false)}
        onMarkAllRead={() =>
          setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
        }
        onClearAll={() => setNotifications([])}
      />

      {/* Live Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-6 right-6 z-40 max-w-sm w-[calc(100%-3rem)] bg-white border rounded-xl p-4 animate-toast flex items-start gap-3 ${
            toast.tone === 'emerald'
              ? 'border-emerald-300 glow-emerald'
              : toast.tone === 'coral'
                ? 'border-rose-300 glow-coral'
                : toast.tone === 'amber'
                  ? 'border-amber-300 glow-amber'
                  : 'border-cyan-300 glow-cyan'
          }`}
        >
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-slate-900">{toast.title}</div>
            <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{toast.message}</p>
          </div>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setToast(null)}
            className="text-slate-400 hover:text-slate-900 p-0.5 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
