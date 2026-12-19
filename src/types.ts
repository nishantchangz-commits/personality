export type ViewTab = 'circle' | 'social' | 'people' | 'profile';

export type CircleMode = 'age' | 'percentage';

export type SiteGrade = 'A' | 'B' | 'C';

export type RelationStatus = 'connected' | 'blocked' | 'banned';

export type FactorId =
  | 'integrity'
  | 'empathy'
  | 'resilience'
  | 'humility'
  | 'curiosity'
  | 'discipline'
  | 'community'
  | 'balance';

export interface PersonalityFactor {
  id: FactorId;
  name: string;
  hindiRoot: string;
  shortDesc: string;
  color: string;
  angleDeg: number;
}

export interface SocialSite {
  id: string;
  name: string;
  domain: string;
  categoryLabel: string;
  grade: SiteGrade;
  connected: boolean;
  handle: string;
  /** Only Grade A and B sites can be rated (1-100). */
  rating: number | null;
}

export interface PersonCard {
  id: string;
  name: string;
  city: string;
  state: string;
  age: number;
  role: string;
  online: boolean;
  isSelf?: boolean;
  relationStatus: RelationStatus;
  socialIds: { platform: string; handle: string; grade: SiteGrade }[];
  factors: Record<FactorId, number>;
  note: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  tone: 'emerald' | 'cyan' | 'amber' | 'coral';
  read: boolean;
}
