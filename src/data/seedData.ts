import { FactorId, PersonCard, PersonalityFactor, SocialSite } from '../types';

export const IDEAL_FACTORS: PersonalityFactor[] = [
  {
    id: 'integrity',
    name: 'Integrity',
    hindiRoot: 'Satya',
    shortDesc: 'Honest words, kept promises, and steady trust.',
    color: '#06b6d4',
    angleDeg: -90,
  },
  {
    id: 'empathy',
    name: 'Empathy',
    hindiRoot: 'Karuna',
    shortDesc: 'Warmth and respect for family, elders, and strangers.',
    color: '#10b981',
    angleDeg: -45,
  },
  {
    id: 'resilience',
    name: 'Resilience',
    hindiRoot: 'Sankalp',
    shortDesc: 'Calm strength and patience during tough phases.',
    color: '#0ea5e9',
    angleDeg: 0,
  },
  {
    id: 'humility',
    name: 'Humility',
    hindiRoot: 'Vinamrata',
    shortDesc: 'Grounded attitude, polite listening, zero ego.',
    color: '#6366f1',
    angleDeg: 45,
  },
  {
    id: 'curiosity',
    name: 'Curiosity',
    hindiRoot: 'Jigyasa',
    shortDesc: 'Open mind for reading, science, and new skills.',
    color: '#14b8a6',
    angleDeg: 90,
  },
  {
    id: 'discipline',
    name: 'Discipline',
    hindiRoot: 'Niyam',
    shortDesc: 'Reliable daily habits, time sense, and focus.',
    color: '#f59e0b',
    angleDeg: 135,
  },
  {
    id: 'community',
    name: 'Community',
    hindiRoot: 'Seva',
    shortDesc: 'Helping neighbors, teamwork, and civic care.',
    color: '#22c55e',
    angleDeg: 180,
  },
  {
    id: 'balance',
    name: 'Balance',
    hindiRoot: 'Santulan',
    shortDesc: 'Harmony between work, rest, health, and joy.',
    color: '#8b5cf6',
    angleDeg: 225,
  },
];

export interface AgeStageInfo {
  stage: string;
  associate: string;
  note: string;
}

export function getAgeStageInfo(age: number): AgeStageInfo {
  if (age <= 5) {
    return {
      stage: 'Early Childhood',
      associate: 'Home & First Words',
      note: 'Curiosity, safety, and early bonding with family.',
    };
  }
  if (age <= 12) {
    return {
      stage: 'Primary Years',
      associate: 'School & Play',
      note: 'Building kindness, basic habits, and friendships.',
    };
  }
  if (age <= 18) {
    return {
      stage: 'Teen Years',
      associate: 'Board Exams & Discovery',
      note: 'Finding identity, core values, and honest voices.',
    };
  }
  if (age <= 24) {
    return {
      stage: 'Young Adult',
      associate: 'College & First Step',
      note: 'Learning independence, skills, and online habits.',
    };
  }
  if (age <= 32) {
    return {
      stage: 'Early Career',
      associate: 'Work & New Circles',
      note: 'Shaping discipline, trust, and social responsibility.',
    };
  }
  if (age <= 45) {
    return {
      stage: 'Builder Phase',
      associate: 'Career & Family Care',
      note: 'Balancing ambition with empathy and stability.',
    };
  }
  if (age <= 60) {
    return {
      stage: 'Mentor Phase',
      associate: 'Guidance & Leadership',
      note: 'Sharing experience with younger peers and society.',
    };
  }
  if (age <= 75) {
    return {
      stage: 'Elder Phase',
      associate: 'Wisdom & Grace',
      note: 'Calm reflection, health balance, and community respect.',
    };
  }
  return {
    stage: 'Legacy Phase',
    associate: 'Story & Inspiration',
    note: 'A lifetime of values remembered by generations.',
  };
}

export function getAverageScore(factors: Record<FactorId, number>): number {
  const values = IDEAL_FACTORS.map((f) => factors[f.id] ?? 50);
  const sum = values.reduce((acc, v) => acc + v, 0);
  return Math.round(sum / values.length);
}

export const DEFAULT_SITES: SocialSite[] = [
  {
    id: 'wiki',
    name: 'Wikipedia',
    domain: 'wikipedia.org',
    categoryLabel: 'Intelligent website',
    grade: 'A',
    connected: true,
    handle: 'reader',
    rating: 92,
  },
  {
    id: 'github',
    name: 'GitHub',
    domain: 'github.com',
    categoryLabel: 'Intelligent website',
    grade: 'A',
    connected: true,
    handle: '@aarav-dev',
    rating: 88,
  },
  {
    id: 'linkedin',
    name: 'LinkedIn',
    domain: 'linkedin.com',
    categoryLabel: 'Intelligent website',
    grade: 'A',
    connected: true,
    handle: 'in/aarav-sharma',
    rating: 81,
  },
  {
    id: 'coursera',
    name: 'Coursera',
    domain: 'coursera.org',
    categoryLabel: 'Intelligent website',
    grade: 'A',
    connected: false,
    handle: '',
    rating: 85,
  },
  {
    id: 'swiggy',
    name: 'Swiggy',
    domain: 'swiggy.com',
    categoryLabel: 'Food & delivery',
    grade: 'B',
    connected: true,
    handle: 'aarav.s',
    rating: 76,
  },
  {
    id: 'zomato',
    name: 'Zomato',
    domain: 'zomato.com',
    categoryLabel: 'Food & dining',
    grade: 'B',
    connected: true,
    handle: '@aaraveats',
    rating: 74,
  },
  {
    id: 'flipkart',
    name: 'Flipkart',
    domain: 'flipkart.com',
    categoryLabel: 'Shopping',
    grade: 'B',
    connected: true,
    handle: 'aarav_shop',
    rating: 79,
  },
  {
    id: 'amazon-in',
    name: 'Amazon India',
    domain: 'amazon.in',
    categoryLabel: 'Shopping',
    grade: 'B',
    connected: false,
    handle: '',
    rating: 80,
  },
  {
    id: 'instagram',
    name: 'Instagram',
    domain: 'instagram.com',
    categoryLabel: 'General social',
    grade: 'C',
    connected: true,
    handle: '@aarav.lens',
    rating: null,
  },
  {
    id: 'x',
    name: 'X',
    domain: 'x.com',
    categoryLabel: 'General social',
    grade: 'C',
    connected: true,
    handle: '@aarav_s',
    rating: null,
  },
  {
    id: 'whatsapp',
    name: 'WhatsApp',
    domain: 'whatsapp.com',
    categoryLabel: 'Messaging',
    grade: 'C',
    connected: true,
    handle: 'Verified ID',
    rating: null,
  },
  {
    id: 'youtube',
    name: 'YouTube',
    domain: 'youtube.com',
    categoryLabel: 'Video & social',
    grade: 'C',
    connected: false,
    handle: '',
    rating: null,
  },
];

export const INITIAL_PEOPLE: PersonCard[] = [
  {
    id: 'self',
    name: 'Aarav Sharma',
    city: 'Pune',
    state: 'Maharashtra',
    age: 26,
    role: 'My Card',
    online: true,
    isSelf: true,
    relationStatus: 'connected',
    socialIds: [
      { platform: 'GitHub', handle: '@aarav-dev', grade: 'A' },
      { platform: 'Swiggy', handle: 'aarav.s', grade: 'B' },
      { platform: 'Instagram', handle: '@aarav.lens', grade: 'C' },
    ],
    factors: {
      integrity: 88,
      empathy: 82,
      resilience: 79,
      humility: 76,
      curiosity: 91,
      discipline: 74,
      community: 80,
      balance: 70,
    },
    note: 'Curious builder who values plain honesty and steady growth.',
  },
  {
    id: 'ananya',
    name: 'Ananya Iyer',
    city: 'Bengaluru',
    state: 'Karnataka',
    age: 29,
    role: 'Product Designer',
    online: true,
    relationStatus: 'banned',
    socialIds: [
      { platform: 'LinkedIn', handle: 'in/ananya-iyer', grade: 'A' },
      { platform: 'Zomato', handle: '@ananya.dines', grade: 'B' },
      { platform: 'X', handle: '@ananya_iyer', grade: 'C' },
    ],
    factors: {
      integrity: 90,
      empathy: 92,
      resilience: 81,
      humility: 85,
      curiosity: 88,
      discipline: 79,
      community: 86,
      balance: 77,
    },
    note: 'Currently banned — tap Remove ban on her circle to reconnect.',
  },
  {
    id: 'rohan',
    name: 'Rohan Verma',
    city: 'Jaipur',
    state: 'Rajasthan',
    age: 34,
    role: 'Civil Engineer',
    online: true,
    relationStatus: 'connected',
    socialIds: [
      { platform: 'Wikipedia', handle: 'rohan-jaipur', grade: 'A' },
      { platform: 'Flipkart', handle: 'rohan.v', grade: 'B' },
    ],
    factors: {
      integrity: 84,
      empathy: 78,
      resilience: 90,
      humility: 82,
      curiosity: 71,
      discipline: 89,
      community: 85,
      balance: 76,
    },
    note: 'Disciplined planner focused on civic spaces and family time.',
  },
  {
    id: 'meera',
    name: 'Meera Nair',
    city: 'Kochi',
    state: 'Kerala',
    age: 41,
    role: 'Biology Teacher',
    online: true,
    relationStatus: 'connected',
    socialIds: [
      { platform: 'Coursera', handle: 'meera-nair', grade: 'A' },
      { platform: 'Amazon India', handle: 'meera_k', grade: 'B' },
      { platform: 'WhatsApp', handle: 'Verified ID', grade: 'C' },
    ],
    factors: {
      integrity: 94,
      empathy: 95,
      resilience: 86,
      humility: 91,
      curiosity: 89,
      discipline: 88,
      community: 93,
      balance: 84,
    },
    note: 'Mentor voice encouraging reading habits and kindness.',
  },
  {
    id: 'kabir',
    name: 'Kabir Mehta',
    city: 'Ahmedabad',
    state: 'Gujarat',
    age: 22,
    role: 'Student',
    online: false,
    relationStatus: 'blocked',
    socialIds: [
      { platform: 'GitHub', handle: '@kabir-codes', grade: 'A' },
      { platform: 'Swiggy', handle: 'kabir.m', grade: 'B' },
      { platform: 'Instagram', handle: '@kabir.m', grade: 'C' },
    ],
    factors: {
      integrity: 74,
      empathy: 70,
      resilience: 78,
      humility: 66,
      curiosity: 86,
      discipline: 64,
      community: 72,
      balance: 68,
    },
    note: 'Blocked from sending new connection requests.',
  },
  {
    id: 'priya',
    name: 'Priya Kulkarni',
    city: 'Hyderabad',
    state: 'Telangana',
    age: 52,
    role: 'Hospital Pharmacist',
    online: true,
    relationStatus: 'connected',
    socialIds: [
      { platform: 'Wikipedia', handle: 'priya-k', grade: 'A' },
      { platform: 'Amazon India', handle: 'priya.hyd', grade: 'B' },
    ],
    factors: {
      integrity: 92,
      empathy: 89,
      resilience: 91,
      humility: 87,
      curiosity: 75,
      discipline: 93,
      community: 90,
      balance: 82,
    },
    note: 'Steady mentor with deep community roots.',
  },
];
