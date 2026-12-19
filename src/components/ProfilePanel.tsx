import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { LogIn, LogOut, Save, ShieldCheck } from 'lucide-react';
import { PersonCard } from '../types';
import { getAverageScore, getAgeStageInfo } from '../data/seedData';
import { PersonalityRingBadge } from './PersonalityRingBadge';

interface ProfilePanelProps {
  user: User | null;
  authReady: boolean;
  signingIn: boolean;
  profileLoading: boolean;
  authError: string | null;
  selfCard: PersonCard;
  email: string;
  phone: string;
  connectedABCount: number;
  bannedCount: number;
  onSignIn: () => void;
  onSignOut: () => void;
  onOpenCircle: () => void;
  onSaveProfile: (input: {
    displayName: string;
    city: string;
    state: string;
    age: number;
    bio: string;
    phone: string;
  }) => Promise<void>;
}

export const ProfilePanel: React.FC<ProfilePanelProps> = ({
  user,
  authReady,
  signingIn,
  profileLoading,
  authError,
  selfCard,
  email,
  phone,
  connectedABCount,
  bannedCount,
  onSignIn,
  onSignOut,
  onOpenCircle,
  onSaveProfile,
}) => {
  const [name, setName] = useState(selfCard.name);
  const [city, setCity] = useState(selfCard.city);
  const [stateVal, setStateVal] = useState(selfCard.state);
  const [age, setAge] = useState(selfCard.age);
  const [bio, setBio] = useState(selfCard.note);
  const [phoneVal, setPhoneVal] = useState(phone);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName(selfCard.name);
    setCity(selfCard.city);
    setStateVal(selfCard.state);
    setAge(selfCard.age);
    setBio(selfCard.note);
  }, [selfCard.name, selfCard.city, selfCard.state, selfCard.age, selfCard.note]);

  useEffect(() => {
    setPhoneVal(phone);
  }, [phone]);

  const score = getAverageScore(selfCard.factors);
  const stage = getAgeStageInfo(selfCard.age);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveProfile({
        displayName: name.trim() || 'Member',
        city: city.trim(),
        state: stateVal.trim(),
        age: Math.max(1, Math.min(100, Math.round(age || 26))),
        bio: bio.trim(),
        phone: phoneVal.trim(),
      });
    } finally {
      setSaving(false);
    }
  };

  if (!authReady || profileLoading) {
    return (
      <div className="py-24 text-center text-sm text-slate-500">
        Loading your profile...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-xl mx-auto py-12 flex flex-col items-center text-center gap-6">
        <PersonalityRingBadge score={score} size={132} onClick={onOpenCircle} label="Preview circle" />

        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
            Sign in to your profile
          </h1>
          <p className="text-sm text-slate-600 mt-2 max-w-md mx-auto leading-relaxed">
            Log in with Google to save your personal personality card, age ring, top 8 factor percentages, social site grades, and ban list across devices.
          </p>
        </div>

        {authError && (
          <div className="w-full max-w-md p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
            {authError}
          </div>
        )}

        <button
          type="button"
          disabled={signingIn}
          onClick={onSignIn}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-slate-900 hover:bg-cyan-600 disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
        >
          <LogIn className="w-4 h-4" />
          {signingIn ? 'Opening Google sign-in...' : 'Sign in with Google'}
        </button>

        <p className="text-xs text-slate-400">
          Your email and phone number stay private inside your own account.
        </p>
      </div>
    );
  }

  const initials = (name || user.displayName || 'M')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div className="flex flex-col gap-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
            Personal Profile
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Signed in as <span className="font-medium text-slate-900">{email || user.email}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-700 hover:text-rose-600 border border-slate-200 hover:border-rose-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
        >
          <LogOut className="w-4 h-4" />
          Sign out
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Personal Card Summary */}
        <div className="lg:col-span-4 p-6 rounded-xl bg-white border border-cyan-200 glow-cyan flex flex-col items-center text-center gap-5">
          {user.photoURL ? (
            <img
              src={user.photoURL}
              alt={selfCard.name}
              referrerPolicy="no-referrer"
              className="w-20 h-20 rounded-full object-cover border border-slate-200"
            />
          ) : (
            <div className="w-20 h-20 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-xl font-semibold text-slate-700">
              {initials}
            </div>
          )}

          <div>
            <h2 className="text-xl font-semibold text-slate-900">{selfCard.name}</h2>
            <p className="text-xs text-slate-500 mt-1">
              {selfCard.city}, {selfCard.state} · Age{' '}
              <span className="font-mono tabular-nums">{selfCard.age}</span>
            </p>
            <p className="text-xs text-slate-600 mt-1">{stage.stage}</p>
          </div>

          <PersonalityRingBadge
            score={score}
            size={124}
            onClick={onOpenCircle}
            label="Open your nested circle"
          />

          <div className="w-full pt-4 border-t border-slate-100 grid grid-cols-2 gap-4 text-center">
            <div>
              <div className="font-mono text-lg font-semibold text-emerald-700 tabular-nums">
                {connectedABCount}
              </div>
              <div className="text-xs text-slate-500">A &amp; B sites</div>
            </div>
            <div>
              <div className="font-mono text-lg font-semibold text-rose-600 tabular-nums">
                {bannedCount}
              </div>
              <div className="text-xs text-slate-500">Banned cards</div>
            </div>
          </div>
        </div>

        {/* Right: Editable Profile Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-8 p-6 rounded-xl bg-white border border-slate-200 flex flex-col gap-5"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">Your details</h2>
            <span className="inline-flex items-center gap-1 text-xs text-slate-500">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              Saved to your account
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="profile-name" className="block text-xs font-medium text-slate-600 mb-1">
                Full name
              </label>
              <input
                id="profile-name"
                type="text"
                required
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label htmlFor="profile-age" className="block text-xs font-medium text-slate-600 mb-1">
                Age ring (1–100)
              </label>
              <input
                id="profile-age"
                type="number"
                required
                min={1}
                max={100}
                value={age}
                onChange={(e) => setAge(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg font-mono tabular-nums focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label htmlFor="profile-city" className="block text-xs font-medium text-slate-600 mb-1">
                City
              </label>
              <input
                id="profile-city"
                type="text"
                maxLength={60}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label htmlFor="profile-state" className="block text-xs font-medium text-slate-600 mb-1">
                State
              </label>
              <input
                id="profile-state"
                type="text"
                maxLength={60}
                value={stateVal}
                onChange={(e) => setStateVal(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label htmlFor="profile-email" className="block text-xs font-medium text-slate-600 mb-1">
                Email (private)
              </label>
              <input
                id="profile-email"
                type="email"
                disabled
                value={email || user.email || ''}
                className="w-full px-3 py-2 text-sm bg-slate-50 text-slate-500 border border-slate-200 rounded-lg"
              />
            </div>

            <div>
              <label htmlFor="profile-phone" className="block text-xs font-medium text-slate-600 mb-1">
                Phone (private, optional)
              </label>
              <input
                id="profile-phone"
                type="tel"
                maxLength={24}
                placeholder="+91 ..."
                value={phoneVal}
                onChange={(e) => setPhoneVal(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <div>
            <label htmlFor="profile-bio" className="block text-xs font-medium text-slate-600 mb-1">
              Short note
            </label>
            <textarea
              id="profile-bio"
              rows={3}
              maxLength={240}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-cyan-500 resize-none"
            />
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-cyan-600 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
