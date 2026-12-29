import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const DB_FILE = path.resolve(DATA_DIR, 'zaynoor-database.json');
const DB_TEMP_FILE = path.resolve(DATA_DIR, 'zaynoor-database.json.tmp');
const BACKUPS_DIR = path.resolve(DATA_DIR, 'backups');

const BACKUP_ID_REGEX = /^snap-[a-zA-Z0-9_-]+$/;
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export const hashPassword = (password: string): string => {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
};

export const verifyPassword = (password: string, storedHash: string): boolean => {
  if (!storedHash) return false;
  if (storedHash.startsWith('scrypt:')) {
    const [, salt, originalHex] = storedHash.split(':');
    if (!salt || !originalHex) return false;
    const derived = crypto.scryptSync(password, salt, 64);
    const originalBuf = Buffer.from(originalHex, 'hex');
    if (derived.length !== originalBuf.length) return false;
    return crypto.timingSafeEqual(derived, originalBuf);
  }
  return storedHash === password;
};

const stripDangerousKeys = <T>(input: T): T => {
  if (Array.isArray(input)) {
    return input.map((item) => stripDangerousKeys(item)) as unknown as T;
  }
  if (input && typeof input === 'object') {
    const clean: Record<string, any> = {};
    for (const [key, value] of Object.entries(input as Record<string, any>)) {
      if (FORBIDDEN_KEYS.has(key)) continue;
      clean[key] = stripDangerousKeys(value);
    }
    return clean as T;
  }
  return input;
};

const sha256Hex = (content: string): string =>
  crypto.createHash('sha256').update(content, 'utf-8').digest('hex');

export interface DBUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: 'admin' | 'user';
  tier: 'Free' | 'Pro' | 'Enterprise';
  credits: number;
  avatar: string;
  referralCode: string;
  emailVerified?: boolean;
  verificationCode?: string;
  resetToken?: string;
  resetTokenExpiresAt?: string;
  createdAt: string;
}

export type PublicUser = Omit<DBUser, 'passwordHash' | 'verificationCode' | 'resetToken' | 'resetTokenExpiresAt'>;

export const sanitizeUser = (u: DBUser): PublicUser => {
  const { passwordHash: _p, verificationCode: _v, resetToken: _r, resetTokenExpiresAt: _e, ...safe } = u;
  return safe;
};

export interface DBContact {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'unread' | 'read' | 'replied' | 'archived';
  replyNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DBOrder {
  id: string;
  customerName: string;
  email: string;
  projectType: string;
  budget: string;
  details: string;
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  createdAt: string;
  updatedAt: string;
}

export interface DBWalletTransaction {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  type: 'deposit' | 'withdrawal' | 'ad_revenue' | 'referral' | 'task_reward' | 'plan_upgrade';
  amount: number;
  status: 'completed' | 'pending' | 'rejected';
  method: string;
  reference: string;
  accountDetails: string;
  fee: number;
  date: string;
  createdAt: string;
}

export interface DBFeedback {
  id: string;
  name: string;
  email: string;
  rating: number;
  category: string;
  comments: string;
  createdAt: string;
}

export interface DBAuditLog {
  id: string;
  action: string;
  actor: string;
  details: string;
  level: 'info' | 'warn' | 'error';
  timestamp: string;
}

export interface DBConversationMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  model?: string;
  detectedLanguage?: string;
}

export interface DBConversation {
  id: string;
  userId: string;
  title: string;
  language: string;
  model: string;
  messages: DBConversationMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface DBUserPreferences {
  userId: string;
  preferredLanguage: string;
  responseMode: 'text' | 'voice-answer' | 'live-voice';
  voiceGender: 'female' | 'male';
  voiceStyle: 'natural' | 'news-anchor' | 'warm-educator' | 'executive';
  prebuiltVoice: string;
  speechRate: number;
  speechPitch: number;
  speechVolume: number;
  autoPlayVoice: boolean;
  voiceEngine: 'gemini-tts' | 'browser';
  uiLanguage?: 'en' | 'ur';
  uiTheme?: 'dark' | 'light';
  uiCurrency?: 'USD' | 'PKR';
  twoFactorEnabled?: boolean;
  updatedAt: string;
}

export interface DBApiLogEntry {
  id: string;
  endpoint: string;
  method: string;
  statusCode: number;
  latencyMs: number;
  model?: string;
  language?: string;
  tokensEstimated?: number;
  error?: string;
  timestamp: string;
}

export interface DBApiUsage {
  totalRequests: number;
  totalTokensEstimated: number;
  totalErrors: number;
  totalChatCalls: number;
  totalTtsCalls: number;
  totalSttCalls: number;
  totalTranslations: number;
  totalLatencyMs: number;
  recentApiLogs: DBApiLogEntry[];
}

export interface DBPlatformSettings {
  defaultTextModel: 'gemini-4-hydrogen' | 'gemini-3.5-flash-lite';
  fallbackTextModel: 'gemini-3.5-flash-lite' | 'gemini-4-hydrogen';
  ttsModel: 'gemini-3.8-flash-lite-tts' | 'gemini-3.8-flash-tts';
  sttModel: 'gemini-3.5-transcribe';
  defaultLanguage: string;
  rateLimitPerMinute: number;
  enableWebSearchGrounding: boolean;
  announcement: string;
  adminBootstrappedHash?: string;
}

export interface DBVideoScene {
  id: number;
  title: string;
  durationSeconds: number;
  prompt: string;
  narrationEn: string;
  narrationUr: string;
  status: 'pending' | 'generating' | 'completed' | 'failed';
  videoUrl?: string;
}

export interface DBVideoJob {
  id: string;
  title: string;
  topic: string;
  totalDurationMinutes: number;
  aspectRatio: string;
  language: string;
  status: 'queued' | 'processing' | 'completed' | 'failed';
  progress: number;
  scenes: DBVideoScene[];
  createdAt: string;
}

export interface DBVercelDeployment {
  id: string;
  projectName: string;
  target: 'preview' | 'production';
  status: 'QUEUED' | 'BUILDING' | 'READY' | 'ERROR';
  url: string;
  createdAt: string;
  logs: string[];
}

export interface DBProject {
  id: string;
  userId: string;
  name: string;
  type: 'Website' | 'Android App' | 'Image' | 'Video' | 'Tool Output' | 'Script';
  route: string;
  status: string;
  summary?: string;
  createdAt: string;
}

export interface DBBlogPost {
  id: string;
  slug: string;
  titleEn: string;
  titleUr: string;
  excerptEn: string;
  excerptUr: string;
  contentEn: string;
  contentUr: string;
  category: string;
  author: string;
  date: string;
  readTime: string;
  image: string;
  tags: string[];
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DBAdSettings {
  enabled: boolean;
  publisherId: string;
  headerAd: boolean;
  sidebarAd: boolean;
  inContentAd: boolean;
  footerAd: boolean;
  testMode: boolean;
  updatedAt: string;
}

export interface DBCookieConsentRecord {
  id: string;
  accepted: boolean;
  userAgent: string;
  timestamp: string;
}

export interface DBNewsletterSubscriber {
  id: string;
  email: string;
  source: string;
  createdAt: string;
}

export interface DBPromptTemplate {
  id: string;
  title: string;
  category: string;
  prompt: string;
  createdAt: string;
}

export interface DBCustomAgent {
  id: string;
  name: string;
  role: string;
  language: string;
  systemPrompt: string;
  createdAt: string;
}

export interface DBKnowledgeDoc {
  id: string;
  title: string;
  category: string;
  content: string;
  createdAt: string;
}

export interface DBBackupConfig {
  autoBackupEnabled: boolean;
  autoBackupIntervalMinutes: number;
  retentionCount: number;
  lastAutoBackupAt: string | null;
}

export interface DBBackupMetadata {
  id: string;
  filename: string;
  reason: 'manual' | 'auto' | 'pre-restore' | 'boot' | 'imported';
  actor: string;
  createdAt: string;
  sizeBytes: number;
  sha256: string;
  version: string;
  counts: Record<string, number>;
}

export interface DBSeoAudit {
  id: string;
  userId: string;
  url: string;
  seoScore: number;
  geoScore: number;
  aeoScore: number;
  eaoScore: number;
  sitemapValid: boolean;
  robotsValid: boolean;
  openApiValid: boolean;
  securityTxtValid: boolean;
  httpsActive: boolean;
  summary: string;
  createdAt: string;
}

export interface DBToolRun {
  id: string;
  userId: string;
  toolId: string;
  inputPreview: string;
  outputPreview: string;
  language: string;
  tier: string;
  model: string;
  createdAt: string;
}

export interface DBUserApiKey {
  userId: string;
  label: string;
  keyPrefix: string;
  keyHash: string;
  createdAt: string;
  rotatedAt: string;
}

export interface DBEarningEvent {
  id: string;
  userId: string;
  userName: string;
  type: 'adsense' | 'microtask' | 'referral' | 'invoice' | 'daily_bonus';
  amount: number;
  reference: string;
  details: string;
  createdAt: string;
}

export interface DatabaseSchema {
  version: string;
  lastUpdated: string;
  users: DBUser[];
  contacts: DBContact[];
  orders: DBOrder[];
  walletTransactions: DBWalletTransaction[];
  feedback: DBFeedback[];
  auditLogs: DBAuditLog[];
  conversations: DBConversation[];
  userPreferences: Record<string, DBUserPreferences>;
  apiUsage: DBApiUsage;
  platformSettings: DBPlatformSettings;
  videoJobs: DBVideoJob[];
  vercelDeployments: DBVercelDeployment[];
  projects: DBProject[];
  blogPosts: DBBlogPost[];
  adSettings: DBAdSettings;
  cookieConsents: DBCookieConsentRecord[];
  newsletterSubscribers: DBNewsletterSubscriber[];
  dailyClaims: Record<string, string>;
  promptTemplates: DBPromptTemplate[];
  customAgents: DBCustomAgent[];
  knowledgeDocs: DBKnowledgeDoc[];
  seoAudits: DBSeoAudit[];
  toolHistory: DBToolRun[];
  userApiKeys: Record<string, DBUserApiKey>;
  earningEvents: DBEarningEvent[];
  backupConfig: DBBackupConfig;
}

const DEFAULT_API_USAGE: DBApiUsage = {
  totalRequests: 0,
  totalTokensEstimated: 0,
  totalErrors: 0,
  totalChatCalls: 0,
  totalTtsCalls: 0,
  totalSttCalls: 0,
  totalTranslations: 0,
  totalLatencyMs: 0,
  recentApiLogs: [],
};

const DEFAULT_PLATFORM_SETTINGS: DBPlatformSettings = {
  defaultTextModel: 'gemini-4-hydrogen',
  fallbackTextModel: 'gemini-3.5-flash-lite',
  ttsModel: 'gemini-3.8-flash-lite-tts',
  sttModel: 'gemini-3.5-transcribe',
  defaultLanguage: 'auto',
  rateLimitPerMinute: 120,
  enableWebSearchGrounding: false,
  announcement: 'Zaynoor AI Multilingual Voice Conversation, Gemini TTS/STT & Enterprise Security Active.',
};

const DEFAULT_AD_SETTINGS: DBAdSettings = {
  enabled: true,
  publisherId: 'ca-pub-7550936944889241',
  headerAd: true,
  sidebarAd: false,
  inContentAd: true,
  footerAd: true,
  testMode: false,
  updatedAt: new Date().toISOString(),
};

const DEFAULT_BACKUP_CONFIG: DBBackupConfig = {
  autoBackupEnabled: true,
  autoBackupIntervalMinutes: 30,
  retentionCount: 25,
  lastAutoBackupAt: null,
};

const INITIAL_BLOG_POSTS: DBBlogPost[] = [
  {
    id: 'post-1',
    slug: 'autonomous-ai-website-building-2026',
    titleEn: 'Autonomous AI Website Synthesis: From Natural Language to Production in 2026',
    titleUr: 'مصنوعی ذہانت سے مکمل ویب سائٹس کی فوری تیاری: 2026 کا نیا انقلاب',
    excerptEn: 'How generative agents and modern component sandboxes are replacing traditional coding cycles with instantaneous full-stack deployment.',
    excerptUr: 'جانیں کہ کس طرح جدید اے آئی ایجنٹس روایتی کوڈنگ کو چند سیکنڈز کی لائیو ڈیپلائمنٹ میں تبدیل کر رہے ہیں۔',
    contentEn: 'Modern autonomous platforms like Zaynoor AI combine generative reasoning models with sandboxed component environments to produce production-ready code with live interactive previews in seconds.',
    contentUr: 'ویب ڈویلپمنٹ کی دنیا میں ایک انقلابی تبدیلی آ چکی ہے۔ صرف اپنے خیالات کو قدرتی زبان میں بیان کریں اور جدید ویب سائٹ فوراً تیار پائیں۔',
    category: 'Web Engineering',
    author: 'Zaynoor Research Team',
    date: 'October 24, 2026',
    readTime: '6 min read',
    image: '/pwa-512x512.png',
    tags: ['Website Builder', 'Vercel', 'Tailwind', 'AI Development'],
    published: true,
    createdAt: '2026-10-24T10:00:00.000Z',
    updatedAt: '2026-10-24T10:00:00.000Z',
  },
  {
    id: 'post-2',
    slug: 'long-form-ai-video-generation-guide',
    titleEn: 'Mastering Long-Form AI Video: Storyboarding, Narration, and 20-Minute Renders',
    titleUr: 'طویل اے آئی ویڈیوز کی تخلیق: منظر وار اسکرپٹ اور 20 منٹ کی ڈاکومنٹریز',
    excerptEn: 'A comprehensive technical deep-dive into multi-scene video pipelines, bilingual English/Urdu voice synchronization, and retry-tolerant workflows.',
    excerptUr: 'اردو اور انگریزی صوتی بیانیے کے ساتھ 20 منٹ تک کی طویل سنیماٹک ویڈیوز بنانے کا مکمل طریقہ کار۔',
    contentEn: 'Zaynoor AI treats long-form video as a structured multi-scene storyboard with bilingual English and Urdu voice synchronization.',
    contentUr: 'مختصر ویڈیوز کے بعد اب دنیا طویل اے آئی ویڈیوز کی طرف بڑھ چکی ہے۔',
    category: 'Video & Media',
    author: 'Media Lab Lead',
    date: 'October 21, 2026',
    readTime: '8 min read',
    image: '/pwa-512x512.png',
    tags: ['AI Video', 'Long-Form', 'Storyboarding', 'Urdu Voice'],
    published: true,
    createdAt: '2026-10-21T10:00:00.000Z',
    updatedAt: '2026-10-21T10:00:00.000Z',
  },
];

const INITIAL_PROJECTS: DBProject[] = [
  {
    id: 'proj-seed-1',
    userId: 'guest',
    name: 'Zaynoor AI Mobile WebView App',
    type: 'Android App',
    route: 'app-builder',
    status: 'APK Source Ready',
    summary: 'Kotlin WebView wrapper with microphone voice permission and offline caching.',
    createdAt: '2026-12-12T08:00:00.000Z',
  },
  {
    id: 'proj-seed-2',
    userId: 'guest',
    name: 'Zaynoor SEO & Sitemap Suite',
    type: 'Website',
    route: 'seo-audit',
    status: 'XML Validated',
    summary: 'Dynamic /sitemap.xml, /sitemap_index.xml, and robots.txt verification.',
    createdAt: '2026-12-14T12:00:00.000Z',
  },
];

const INITIAL_DATABASE: DatabaseSchema = {
  version: '4.0.0',
  lastUpdated: new Date().toISOString(),
  users: [
    {
      id: 'usr_admin_1',
      name: 'Zaynoor Architect',
      email: 'architect@zaynoor.ai',
      passwordHash: '',
      role: 'admin',
      tier: 'Enterprise',
      credits: 9850,
      avatar: '/icon-192.svg',
      referralCode: 'ZAYNOOR-PRO',
      emailVerified: true,
      createdAt: '2026-10-01T00:00:00.000Z',
    },
    {
      id: 'usr_tariq_2',
      name: 'Tariq Hussain',
      email: 'tariq@example.com',
      passwordHash: '',
      role: 'user',
      tier: 'Pro',
      credits: 4200,
      avatar: '/icon-192.svg',
      referralCode: 'TARIQ-AI',
      emailVerified: true,
      createdAt: '2026-10-15T10:30:00.000Z',
    },
    {
      id: 'usr_sara_3',
      name: 'Sara Khan',
      email: 'sara.k@domain.org',
      passwordHash: '',
      role: 'user',
      tier: 'Free',
      credits: 750,
      avatar: '/icon-192.svg',
      referralCode: 'SARA-PRO',
      emailVerified: true,
      createdAt: '2026-10-20T14:15:00.000Z',
    },
  ],
  contacts: [
    {
      id: 'TCK-892401',
      name: 'Dr. Hamza Siddiqui',
      email: 'hamza.siddiqui@techcorp.pk',
      subject: 'Urdu AI Integration for Healthcare Diagnostics',
      message: 'We are evaluating Zaynoor AI to provide bilingual voice navigation and document transcription for 12 regional hospitals.',
      status: 'unread',
      createdAt: '2026-10-29T11:20:00.000Z',
      updatedAt: '2026-10-29T11:20:00.000Z',
    },
    {
      id: 'TCK-614022',
      name: 'Elena Rostova',
      email: 'elena@vanguardmedia.eu',
      subject: '20-Minute Long Video Studio Enterprise Licensing',
      message: 'Need high-throughput API access for batch rendering 15-minute documentary scenes with synchronized dual voiceovers.',
      status: 'read',
      createdAt: '2026-10-28T09:45:00.000Z',
      updatedAt: '2026-10-28T10:00:00.000Z',
    },
  ],
  orders: [
    {
      id: 'ORD-9021',
      customerName: 'Karachi FinTech Hub',
      email: 'founder@karachifintech.io',
      projectType: 'Website',
      budget: '$1,200',
      details: 'Full dark mode luxury landing page with EasyPaisa, JazzCash, and multi-currency exchange tracking.',
      status: 'in_progress',
      createdAt: '2026-10-27T16:00:00.000Z',
      updatedAt: '2026-10-28T08:00:00.000Z',
    },
    {
      id: 'ORD-8419',
      customerName: 'MobileApps Global',
      email: 'dev@mobileapps.org',
      projectType: 'Android App',
      budget: '$2,500',
      details: 'Jetpack Compose native e-commerce app with Urdu RTL and Material 3 design tokens.',
      status: 'pending',
      createdAt: '2026-10-29T12:00:00.000Z',
      updatedAt: '2026-10-29T12:00:00.000Z',
    },
  ],
  walletTransactions: [
    {
      id: 'TXN-DEP-1049',
      userId: 'usr_tariq_2',
      userName: 'Tariq Hussain',
      userEmail: 'tariq@example.com',
      type: 'deposit',
      amount: 50.0,
      status: 'completed',
      method: 'EASYPAISA',
      reference: 'DEP-8921',
      accountDetails: 'TID: EP-98234190 • 0300-9876543',
      fee: 0,
      date: '2026-10-28 14:30',
      createdAt: '2026-10-28T14:30:00.000Z',
    },
    {
      id: 'TXN-WTH-8812',
      userId: 'usr_sara_3',
      userName: 'Sara Khan',
      userEmail: 'sara.k@domain.org',
      type: 'withdrawal',
      amount: 25.0,
      status: 'pending',
      method: 'JAZZCASH',
      reference: 'WTH-3319',
      accountDetails: '0301-4455667 (Sara Khan)',
      fee: 0,
      date: '2026-10-30 09:15',
      createdAt: '2026-10-30T09:15:00.000Z',
    },
  ],
  feedback: [
    {
      id: 'FB-101',
      name: 'Adnan Malik',
      email: 'adnan@creative.pk',
      rating: 5,
      category: 'Voice',
      comments: 'The Urdu voice recognition and natural speech answer engine is responsive and accurate.',
      createdAt: '2026-10-28T18:00:00.000Z',
    },
  ],
  auditLogs: [
    {
      id: 'LOG-001',
      action: 'SYSTEM_BOOT',
      actor: 'Node/Express Gateway',
      details: 'Persistent atomic file-backed database v4.0 initialized with automated snapshot backups.',
      level: 'info',
      timestamp: new Date().toISOString(),
    },
  ],
  conversations: [],
  userPreferences: {},
  apiUsage: DEFAULT_API_USAGE,
  platformSettings: DEFAULT_PLATFORM_SETTINGS,
  videoJobs: [],
  vercelDeployments: [],
  projects: INITIAL_PROJECTS,
  blogPosts: INITIAL_BLOG_POSTS,
  adSettings: DEFAULT_AD_SETTINGS,
  cookieConsents: [],
  newsletterSubscribers: [],
  dailyClaims: {},
  promptTemplates: [
    {
      id: 'prm-1',
      title: 'Full-Stack SaaS Architecture Plan',
      category: 'Engineering',
      prompt: 'Design a scalable SaaS architecture with authentication, billing, backups, and SEO.',
      createdAt: new Date().toISOString(),
    },
  ],
  customAgents: [
    {
      id: 'agt-1',
      name: 'Zaynoor Bilingual Assistant',
      role: 'Urdu & English Expert',
      language: 'auto',
      systemPrompt: 'Respond clearly and concisely in the user language (Urdu, Roman Urdu, or English).',
      createdAt: new Date().toISOString(),
    },
  ],
  knowledgeDocs: [],
  seoAudits: [],
  toolHistory: [],
  userApiKeys: {},
  earningEvents: [],
  backupConfig: DEFAULT_BACKUP_CONFIG,
};

interface StoredSnapshotEnvelope {
  meta: DBBackupMetadata;
  data: DatabaseSchema;
}

class DatabaseManager {
  private db: DatabaseSchema;

  constructor() {
    this.ensureDirs();
    this.db = this.loadDatabase();
  }

  private ensureDirs() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(BACKUPS_DIR)) {
      fs.mkdirSync(BACKUPS_DIR, { recursive: true });
    }
  }

  private resolveBackupPath(filename: string): string {
    const resolved = path.resolve(BACKUPS_DIR, filename);
    if (!resolved.startsWith(BACKUPS_DIR + path.sep)) {
      throw new Error('Invalid backup path.');
    }
    return resolved;
  }

  private migrateSchema(parsed: Partial<DatabaseSchema>): DatabaseSchema {
    const clean = stripDangerousKeys(parsed || {});
    const migrated: DatabaseSchema = {
      ...INITIAL_DATABASE,
      ...clean,
      version: '4.1.0',
      users: Array.isArray(clean.users) ? clean.users : INITIAL_DATABASE.users,
      contacts: Array.isArray(clean.contacts) ? clean.contacts : [],
      orders: Array.isArray(clean.orders) ? clean.orders : [],
      walletTransactions: Array.isArray(clean.walletTransactions) ? clean.walletTransactions : [],
      feedback: Array.isArray(clean.feedback) ? clean.feedback : [],
      auditLogs: Array.isArray(clean.auditLogs) ? clean.auditLogs : [],
      conversations: Array.isArray(clean.conversations) ? clean.conversations : [],
      userPreferences: clean.userPreferences && typeof clean.userPreferences === 'object' ? clean.userPreferences : {},
      apiUsage: { ...DEFAULT_API_USAGE, ...(clean.apiUsage || {}) },
      platformSettings: { ...DEFAULT_PLATFORM_SETTINGS, ...(clean.platformSettings || {}) },
      videoJobs: Array.isArray(clean.videoJobs) ? clean.videoJobs : [],
      vercelDeployments: Array.isArray(clean.vercelDeployments) ? clean.vercelDeployments : [],
      projects: Array.isArray(clean.projects) ? clean.projects : INITIAL_PROJECTS,
      blogPosts: Array.isArray(clean.blogPosts) && clean.blogPosts.length > 0 ? clean.blogPosts : INITIAL_BLOG_POSTS,
      adSettings: { ...DEFAULT_AD_SETTINGS, ...(clean.adSettings || {}) },
      cookieConsents: Array.isArray(clean.cookieConsents) ? clean.cookieConsents : [],
      newsletterSubscribers: Array.isArray(clean.newsletterSubscribers) ? clean.newsletterSubscribers : [],
      dailyClaims: clean.dailyClaims && typeof clean.dailyClaims === 'object' ? clean.dailyClaims : {},
      promptTemplates: Array.isArray(clean.promptTemplates) ? clean.promptTemplates : INITIAL_DATABASE.promptTemplates,
      customAgents: Array.isArray(clean.customAgents) ? clean.customAgents : INITIAL_DATABASE.customAgents,
      knowledgeDocs: Array.isArray(clean.knowledgeDocs) ? clean.knowledgeDocs : [],
      seoAudits: Array.isArray(clean.seoAudits) ? clean.seoAudits : [],
      toolHistory: Array.isArray(clean.toolHistory) ? clean.toolHistory : [],
      userApiKeys: clean.userApiKeys && typeof clean.userApiKeys === 'object' ? clean.userApiKeys : {},
      earningEvents: Array.isArray(clean.earningEvents) ? clean.earningEvents : [],
      backupConfig: { ...DEFAULT_BACKUP_CONFIG, ...(clean.backupConfig || {}) },
    };

    migrated.users = migrated.users.map((u) =>
      u.passwordHash && !u.passwordHash.startsWith('scrypt:') && u.passwordHash !== '[REDACTED]'
        ? { ...u, passwordHash: hashPassword(u.passwordHash) }
        : u
    );

    return migrated;
  }

  private loadDatabase(): DatabaseSchema {
    try {
      if (fs.existsSync(DB_FILE)) {
        const content = fs.readFileSync(DB_FILE, 'utf-8');
        const parsed = JSON.parse(content) as Partial<DatabaseSchema>;
        const migrated = this.migrateSchema(parsed);
        this.persist(migrated);
        return migrated;
      }
    } catch (err) {
      console.warn('[Database] Primary DB unreadable, checking backups...', err);
      const backups = this.listBackups();
      for (const meta of backups) {
        try {
          const envelope = this.readSnapshotEnvelope(meta.id);
          if (envelope) {
            const recovered = this.migrateSchema(envelope.data);
            this.persist(recovered);
            console.log(`[Database] Auto-recovered from backup snapshot ${meta.id}`);
            return recovered;
          }
        } catch {
          // continue checking older snapshots
        }
      }
    }

    this.persist(INITIAL_DATABASE);
    return INITIAL_DATABASE;
  }

  // Atomic disk write: write temp file then rename over main DB file
  private persist(data?: DatabaseSchema) {
    try {
      this.ensureDirs();
      const target = data || this.db;
      target.lastUpdated = new Date().toISOString();
      const serialized = JSON.stringify(target, null, 2);
      fs.writeFileSync(DB_TEMP_FILE, serialized, 'utf-8');
      fs.renameSync(DB_TEMP_FILE, DB_FILE);
    } catch (err) {
      console.error('[Database] Failed atomic write to disk:', err);
    }
  }

  public getDatabaseDiskSizeBytes(): number {
    try {
      return fs.statSync(DB_FILE).size;
    } catch {
      return 0;
    }
  }

  public getCollectionCounts(): Record<string, number> {
    return {
      users: this.db.users.length,
      contacts: this.db.contacts.length,
      orders: this.db.orders.length,
      walletTransactions: this.db.walletTransactions.length,
      feedback: this.db.feedback.length,
      conversations: this.db.conversations.length,
      videoJobs: this.db.videoJobs.length,
      vercelDeployments: this.db.vercelDeployments.length,
      projects: this.db.projects.length,
      blogPosts: this.db.blogPosts.length,
      newsletterSubscribers: this.db.newsletterSubscribers.length,
      cookieConsents: this.db.cookieConsents.length,
      promptTemplates: this.db.promptTemplates.length,
      customAgents: this.db.customAgents.length,
      knowledgeDocs: this.db.knowledgeDocs.length,
      seoAudits: this.db.seoAudits.length,
      toolHistory: this.db.toolHistory.length,
      userApiKeys: Object.keys(this.db.userApiKeys).length,
      earningEvents: this.db.earningEvents.length,
      auditLogs: this.db.auditLogs.length,
    };
  }

  public getStats() {
    const counts = this.getCollectionCounts();
    return {
      version: this.db.version,
      lastUpdated: this.db.lastUpdated,
      dbSizeBytes: this.getDatabaseDiskSizeBytes(),
      atomicWrites: true,
      totalUsers: counts.users,
      totalContacts: counts.contacts,
      unreadContacts: this.db.contacts.filter((c) => c.status === 'unread').length,
      totalOrders: counts.orders,
      pendingOrders: this.db.orders.filter((o) => o.status === 'pending').length,
      totalTransactions: counts.walletTransactions,
      pendingPayouts: this.db.walletTransactions.filter((t) => t.type === 'withdrawal' && t.status === 'pending').length,
      totalFeedback: counts.feedback,
      totalConversations: counts.conversations,
      totalProjects: counts.projects,
      totalVideoJobs: counts.videoJobs,
      totalDeployments: counts.vercelDeployments,
      totalBlogPosts: counts.blogPosts,
      totalSubscribers: counts.newsletterSubscribers,
      counts,
    };
  }

  // ================= USERS CRUD =================
  public getUsers(): PublicUser[] {
    return [...this.db.users].reverse().map(sanitizeUser);
  }

  public getUserById(id: string): DBUser | undefined {
    return this.db.users.find((u) => u.id === id);
  }

  public getUserByEmail(email: string): DBUser | undefined {
    return this.db.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  }

  public createUser(user: Omit<DBUser, 'id' | 'createdAt'>): DBUser {
    const newUser: DBUser = {
      ...user,
      passwordHash: user.passwordHash && !user.passwordHash.startsWith('scrypt:')
        ? hashPassword(user.passwordHash)
        : user.passwordHash,
      id: `usr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
    };
    this.db.users.push(newUser);
    this.logAction('USER_REGISTERED', newUser.email, `Created account as ${newUser.role} with ${newUser.credits} credits.`);
    this.persist();
    return newUser;
  }

  public updateUser(id: string, updates: Partial<DBUser>): DBUser | null {
    const index = this.db.users.findIndex((u) => u.id === id);
    if (index === -1) return null;
    const safeUpdates = { ...updates };
    if (safeUpdates.passwordHash && !safeUpdates.passwordHash.startsWith('scrypt:')) {
      safeUpdates.passwordHash = hashPassword(safeUpdates.passwordHash);
    }
    this.db.users[index] = { ...this.db.users[index], ...safeUpdates };
    this.logAction('USER_UPDATED', this.db.users[index].email, `Updated fields: ${Object.keys(updates).join(', ')}`);
    this.persist();
    return this.db.users[index];
  }

  public deleteUser(id: string): boolean {
    const index = this.db.users.findIndex((u) => u.id === id);
    if (index === -1) return false;
    const email = this.db.users[index].email;
    this.db.users.splice(index, 1);
    this.logAction('USER_DELETED', 'admin', `Deleted user ${email} (ID: ${id})`);
    this.persist();
    return true;
  }

  // ================= CONVERSATIONS & PREFERENCES =================
  public getConversations(userId?: string): DBConversation[] {
    const list = userId
      ? this.db.conversations.filter((c) => c.userId === userId)
      : this.db.conversations;
    return [...list].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 50);
  }

  public saveConversation(conv: Omit<DBConversation, 'createdAt' | 'updatedAt'> & { id?: string }): DBConversation {
    const now = new Date().toISOString();
    const existingIndex = conv.id ? this.db.conversations.findIndex((c) => c.id === conv.id) : -1;
    if (existingIndex >= 0) {
      const updated: DBConversation = {
        ...this.db.conversations[existingIndex],
        ...conv,
        updatedAt: now,
      };
      this.db.conversations[existingIndex] = updated;
      this.persist();
      return updated;
    }
    const created: DBConversation = {
      id: conv.id || `conv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      userId: conv.userId || 'guest',
      title: conv.title || 'New Conversation',
      language: conv.language || 'auto',
      model: conv.model || 'gemini-3.5-flash-lite',
      messages: conv.messages || [],
      createdAt: now,
      updatedAt: now,
    };
    this.db.conversations.push(created);
    if (this.db.conversations.length > 200) {
      this.db.conversations.shift();
    }
    this.persist();
    return created;
  }

  public deleteConversation(id: string): boolean {
    const idx = this.db.conversations.findIndex((c) => c.id === id);
    if (idx === -1) return false;
    this.db.conversations.splice(idx, 1);
    this.persist();
    return true;
  }

  public getUserPreferences(userId: string): DBUserPreferences {
    return (
      this.db.userPreferences[userId] || {
        userId,
        preferredLanguage: 'auto',
        responseMode: 'voice-answer',
        voiceGender: 'female',
        voiceStyle: 'natural',
        prebuiltVoice: 'Kore',
        speechRate: 1.0,
        speechPitch: 1.0,
        speechVolume: 1.0,
        autoPlayVoice: true,
        voiceEngine: 'gemini-tts',
        updatedAt: new Date().toISOString(),
      }
    );
  }

  public saveUserPreferences(userId: string, prefs: Partial<DBUserPreferences>): DBUserPreferences {
    const current = this.getUserPreferences(userId);
    const updated: DBUserPreferences = {
      ...current,
      ...prefs,
      userId,
      updatedAt: new Date().toISOString(),
    };
    this.db.userPreferences[userId] = updated;
    this.persist();
    return updated;
  }

  // ================= VIDEO JOBS (PERSISTED) =================
  public getVideoJobs(): DBVideoJob[] {
    return [...this.db.videoJobs].reverse().slice(0, 100);
  }

  public getVideoJobById(id: string): DBVideoJob | undefined {
    return this.db.videoJobs.find((j) => j.id === id);
  }

  public saveVideoJob(job: DBVideoJob): DBVideoJob {
    const idx = this.db.videoJobs.findIndex((j) => j.id === job.id);
    if (idx >= 0) {
      this.db.videoJobs[idx] = job;
    } else {
      this.db.videoJobs.push(job);
      if (this.db.videoJobs.length > 100) this.db.videoJobs.shift();
    }
    this.persist();
    return job;
  }

  // ================= VERCEL DEPLOYMENTS (PERSISTED) =================
  public getVercelDeployments(): DBVercelDeployment[] {
    return [...this.db.vercelDeployments].reverse().slice(0, 100);
  }

  public saveVercelDeployment(dep: DBVercelDeployment): DBVercelDeployment {
    const idx = this.db.vercelDeployments.findIndex((d) => d.id === dep.id);
    if (idx >= 0) {
      this.db.vercelDeployments[idx] = dep;
    } else {
      this.db.vercelDeployments.push(dep);
      if (this.db.vercelDeployments.length > 100) this.db.vercelDeployments.shift();
    }
    this.persist();
    return dep;
  }

  // ================= SAVED USER PROJECTS =================
  public getProjects(userId?: string): DBProject[] {
    const list = userId && userId !== 'all'
      ? this.db.projects.filter((p) => p.userId === userId || p.userId === 'guest')
      : this.db.projects;
    return [...list].reverse().slice(0, 200);
  }

  public createProject(project: Omit<DBProject, 'id' | 'createdAt'>): DBProject {
    const created: DBProject = {
      ...project,
      id: `proj_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
    };
    this.db.projects.push(created);
    if (this.db.projects.length > 500) this.db.projects.shift();
    this.persist();
    return created;
  }

  public getProjectById(id: string): DBProject | undefined {
    return this.db.projects.find((p) => p.id === id);
  }

  public deleteProject(id: string): boolean {
    const idx = this.db.projects.findIndex((p) => p.id === id);
    if (idx === -1) return false;
    this.db.projects.splice(idx, 1);
    this.persist();
    return true;
  }

  // ================= BLOG CMS =================
  public getBlogPosts(includeDrafts = false): DBBlogPost[] {
    const list = includeDrafts ? this.db.blogPosts : this.db.blogPosts.filter((b) => b.published);
    return [...list].reverse();
  }

  public createBlogPost(post: Omit<DBBlogPost, 'id' | 'createdAt' | 'updatedAt'>): DBBlogPost {
    const now = new Date().toISOString();
    const created: DBBlogPost = {
      ...post,
      id: `post-${Date.now().toString().slice(-6)}`,
      createdAt: now,
      updatedAt: now,
    };
    this.db.blogPosts.push(created);
    this.logAction('BLOG_POST_CREATED', 'admin', `Published article: "${created.titleEn}"`);
    this.persist();
    return created;
  }

  public updateBlogPost(id: string, updates: Partial<DBBlogPost>): DBBlogPost | null {
    const idx = this.db.blogPosts.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    this.db.blogPosts[idx] = {
      ...this.db.blogPosts[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.logAction('BLOG_POST_UPDATED', 'admin', `Updated blog post ${id}`);
    this.persist();
    return this.db.blogPosts[idx];
  }

  public deleteBlogPost(id: string): boolean {
    const idx = this.db.blogPosts.findIndex((p) => p.id === id);
    if (idx === -1) return false;
    this.db.blogPosts.splice(idx, 1);
    this.logAction('BLOG_POST_DELETED', 'admin', `Deleted blog post ${id}`);
    this.persist();
    return true;
  }

  // ================= AD SETTINGS & PRIVACY CONSENTS =================
  public getAdSettings(): DBAdSettings {
    return this.db.adSettings || DEFAULT_AD_SETTINGS;
  }

  public updateAdSettings(updates: Partial<DBAdSettings>): DBAdSettings {
    this.db.adSettings = {
      ...this.getAdSettings(),
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.logAction('AD_SETTINGS_UPDATED', 'admin', `Updated ad settings (enabled: ${this.db.adSettings.enabled})`);
    this.persist();
    return this.db.adSettings;
  }

  public recordCookieConsent(accepted: boolean, userAgent: string): DBCookieConsentRecord {
    const rec: DBCookieConsentRecord = {
      id: `CNS-${Date.now().toString().slice(-6)}`,
      accepted,
      userAgent: String(userAgent || '').slice(0, 180),
      timestamp: new Date().toISOString(),
    };
    this.db.cookieConsents.push(rec);
    if (this.db.cookieConsents.length > 500) this.db.cookieConsents.shift();
    this.persist();
    return rec;
  }

  // ================= NEWSLETTER SUBSCRIBERS =================
  public getNewsletterSubscribers(): DBNewsletterSubscriber[] {
    return [...this.db.newsletterSubscribers].reverse();
  }

  public subscribeNewsletter(email: string, source = 'footer'): { created: boolean; subscriber: DBNewsletterSubscriber } {
    const normalized = email.trim().toLowerCase();
    const existing = this.db.newsletterSubscribers.find((s) => s.email === normalized);
    if (existing) {
      return { created: false, subscriber: existing };
    }
    const sub: DBNewsletterSubscriber = {
      id: `SUB-${Math.floor(10000 + Math.random() * 90000)}`,
      email: normalized,
      source: String(source).slice(0, 40),
      createdAt: new Date().toISOString(),
    };
    this.db.newsletterSubscribers.push(sub);
    this.logAction('NEWSLETTER_SUBSCRIBED', normalized, `Subscribed via ${sub.source}`);
    this.persist();
    return { created: true, subscriber: sub };
  }

  public deleteNewsletterSubscriber(id: string): boolean {
    const idx = this.db.newsletterSubscribers.findIndex((s) => s.id === id);
    if (idx === -1) return false;
    this.db.newsletterSubscribers.splice(idx, 1);
    this.persist();
    return true;
  }

  // ================= DAILY BONUS CLAIMS =================
  public getLastDailyClaim(key: string): string {
    return this.db.dailyClaims[key.toLowerCase()] || '';
  }

  public setDailyClaim(key: string, dateStr: string) {
    this.db.dailyClaims[key.toLowerCase()] = dateStr;
    this.persist();
  }

  // ================= PROMPTS, AGENTS & KNOWLEDGE BASE =================
  public getPromptTemplates(): DBPromptTemplate[] {
    return [...this.db.promptTemplates].reverse();
  }

  public createPromptTemplate(tpl: Omit<DBPromptTemplate, 'id' | 'createdAt'>): DBPromptTemplate {
    const created: DBPromptTemplate = {
      ...tpl,
      id: `prm-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    this.db.promptTemplates.push(created);
    this.persist();
    return created;
  }

  public deletePromptTemplate(id: string): boolean {
    const idx = this.db.promptTemplates.findIndex((p) => p.id === id);
    if (idx === -1) return false;
    this.db.promptTemplates.splice(idx, 1);
    this.persist();
    return true;
  }

  public getCustomAgents(): DBCustomAgent[] {
    return [...this.db.customAgents].reverse();
  }

  public createCustomAgent(agent: Omit<DBCustomAgent, 'id' | 'createdAt'>): DBCustomAgent {
    const created: DBCustomAgent = {
      ...agent,
      id: `agt-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    this.db.customAgents.push(created);
    this.persist();
    return created;
  }

  public deleteCustomAgent(id: string): boolean {
    const idx = this.db.customAgents.findIndex((a) => a.id === id);
    if (idx === -1) return false;
    this.db.customAgents.splice(idx, 1);
    this.persist();
    return true;
  }

  public getKnowledgeDocs(): DBKnowledgeDoc[] {
    return [...this.db.knowledgeDocs].reverse();
  }

  public createKnowledgeDoc(doc: Omit<DBKnowledgeDoc, 'id' | 'createdAt'>): DBKnowledgeDoc {
    const created: DBKnowledgeDoc = {
      ...doc,
      id: `doc-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    this.db.knowledgeDocs.push(created);
    this.persist();
    return created;
  }

  public deleteKnowledgeDoc(id: string): boolean {
    const idx = this.db.knowledgeDocs.findIndex((d) => d.id === id);
    if (idx === -1) return false;
    this.db.knowledgeDocs.splice(idx, 1);
    this.persist();
    return true;
  }

  // ================= API USAGE & PLATFORM SETTINGS =================
  public recordApiCall(entry: Omit<DBApiLogEntry, 'id' | 'timestamp'>) {
    const usage = this.db.apiUsage;
    usage.totalRequests += 1;
    usage.totalLatencyMs += entry.latencyMs || 0;
    usage.totalTokensEstimated += entry.tokensEstimated || 0;
    if (entry.statusCode >= 400 || entry.error) usage.totalErrors += 1;
    if (entry.endpoint.includes('/chat')) usage.totalChatCalls += 1;
    if (entry.endpoint.includes('/voice/synthesize') || entry.endpoint.includes('/voice/tts')) usage.totalTtsCalls += 1;
    if (entry.endpoint.includes('/voice/transcribe')) usage.totalSttCalls += 1;
    if (entry.endpoint.includes('/translate')) usage.totalTranslations += 1;

    usage.recentApiLogs.unshift({
      ...entry,
      id: `API-${Date.now().toString().slice(-6)}-${Math.random().toString(36).slice(2, 5)}`,
      timestamp: new Date().toISOString(),
    });
    if (usage.recentApiLogs.length > 100) {
      usage.recentApiLogs.length = 100;
    }
    this.persist();
  }

  public getApiUsage(): DBApiUsage {
    return this.db.apiUsage;
  }

  public getPlatformSettings(): DBPlatformSettings {
    const { adminBootstrappedHash: _hidden, ...publicSettings } = this.db.platformSettings;
    return publicSettings;
  }

  public updatePlatformSettings(updates: Partial<DBPlatformSettings>): DBPlatformSettings {
    this.db.platformSettings = {
      ...this.db.platformSettings,
      ...updates,
    };
    this.logAction('PLATFORM_SETTINGS_UPDATED', 'admin', `Updated settings: ${Object.keys(updates).join(', ')}`);
    this.persist();
    return this.getPlatformSettings();
  }

  public hasBootstrappedAdmin(): boolean {
    return Boolean(this.db.platformSettings.adminBootstrappedHash);
  }

  public setBootstrappedAdminHash(hash: string) {
    this.db.platformSettings.adminBootstrappedHash = hash;
    this.persist();
  }

  public verifyBootstrappedAdmin(passcode: string): boolean {
    if (!this.db.platformSettings.adminBootstrappedHash) return false;
    return verifyPassword(passcode, this.db.platformSettings.adminBootstrappedHash);
  }

  // ================= CONTACTS CRUD =================
  public getContacts(filter?: { status?: string; search?: string }): DBContact[] {
    let list = [...this.db.contacts].reverse();
    if (filter?.status && filter.status !== 'all') {
      list = list.filter((c) => c.status === filter.status);
    }
    if (filter?.search) {
      const q = filter.search.toLowerCase();
      list = list.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          c.subject.toLowerCase().includes(q) ||
          c.id.toLowerCase().includes(q)
      );
    }
    return list;
  }

  public createContact(contact: Omit<DBContact, 'id' | 'status' | 'createdAt' | 'updatedAt'>): DBContact {
    const newContact: DBContact = {
      ...contact,
      id: `TCK-${Math.floor(100000 + Math.random() * 900000)}`,
      status: 'unread',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.db.contacts.push(newContact);
    this.logAction('CONTACT_SUBMITTED', newContact.email, `New inquiry: "${newContact.subject.slice(0, 40)}"`);
    this.persist();
    return newContact;
  }

  public updateContact(id: string, updates: Partial<DBContact>): DBContact | null {
    const index = this.db.contacts.findIndex((c) => c.id === id);
    if (index === -1) return null;
    this.db.contacts[index] = {
      ...this.db.contacts[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.logAction('CONTACT_UPDATED', 'admin', `Updated contact ticket ${id} status to ${updates.status || 'modified'}`);
    this.persist();
    return this.db.contacts[index];
  }

  public deleteContact(id: string): boolean {
    const index = this.db.contacts.findIndex((c) => c.id === id);
    if (index === -1) return false;
    this.db.contacts.splice(index, 1);
    this.logAction('CONTACT_DELETED', 'admin', `Deleted ticket ID ${id}`);
    this.persist();
    return true;
  }

  // ================= ORDERS & INQUIRIES CRUD =================
  public getOrders(): DBOrder[] {
    return [...this.db.orders].reverse();
  }

  public createOrder(order: Omit<DBOrder, 'id' | 'status' | 'createdAt' | 'updatedAt'>): DBOrder {
    const newOrder: DBOrder = {
      ...order,
      id: `ORD-${Math.floor(1000 + Math.random() * 9000)}`,
      status: 'pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.db.orders.push(newOrder);
    this.logAction('ORDER_CREATED', newOrder.email, `Project request: ${newOrder.projectType} (${newOrder.budget})`);
    this.persist();
    return newOrder;
  }

  public updateOrder(id: string, updates: Partial<DBOrder>): DBOrder | null {
    const index = this.db.orders.findIndex((o) => o.id === id);
    if (index === -1) return null;
    this.db.orders[index] = {
      ...this.db.orders[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.logAction('ORDER_UPDATED', 'admin', `Updated order ${id} status: ${updates.status || 'updated'}`);
    this.persist();
    return this.db.orders[index];
  }

  public deleteOrder(id: string): boolean {
    const index = this.db.orders.findIndex((o) => o.id === id);
    if (index === -1) return false;
    this.db.orders.splice(index, 1);
    this.logAction('ORDER_DELETED', 'admin', `Deleted order ID ${id}`);
    this.persist();
    return true;
  }

  // ================= WALLET TRANSACTIONS CRUD =================
  public getWalletTransactions(): DBWalletTransaction[] {
    return [...this.db.walletTransactions].reverse();
  }

  public createTransaction(tx: Omit<DBWalletTransaction, 'id' | 'createdAt'>): DBWalletTransaction {
    const newTx: DBWalletTransaction = {
      ...tx,
      id: `TXN-${tx.type === 'deposit' ? 'DEP' : tx.type === 'plan_upgrade' ? 'UPG' : tx.type === 'task_reward' ? 'RWD' : 'WTH'}-${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: new Date().toISOString(),
    };
    this.db.walletTransactions.push(newTx);
    this.logAction(
      tx.type === 'deposit' ? 'DEPOSIT_PROCESSED' : tx.type === 'task_reward' ? 'BONUS_CLAIMED' : 'CASHOUT_REQUESTED',
      tx.userEmail,
      `${tx.method} amount: $${tx.amount.toFixed(2)} (Ref: ${tx.reference})`
    );
    this.persist();
    return newTx;
  }

  public updateTransactionStatus(id: string, status: 'completed' | 'pending' | 'rejected'): DBWalletTransaction | null {
    const index = this.db.walletTransactions.findIndex((t) => t.id === id);
    if (index === -1) return null;
    this.db.walletTransactions[index].status = status;
    this.logAction('TRANSACTION_STATUS_UPDATED', 'admin', `Transaction ${id} marked as ${status}`);
    this.persist();
    return this.db.walletTransactions[index];
  }

  public deleteTransaction(id: string): boolean {
    const index = this.db.walletTransactions.findIndex((t) => t.id === id);
    if (index === -1) return false;
    this.db.walletTransactions.splice(index, 1);
    this.logAction('TRANSACTION_DELETED', 'admin', `Deleted transaction record ${id}`);
    this.persist();
    return true;
  }

  // ================= FEEDBACK CRUD =================
  public getFeedback(): DBFeedback[] {
    return [...this.db.feedback].reverse();
  }

  public createFeedback(fb: Omit<DBFeedback, 'id' | 'createdAt'>): DBFeedback {
    const newFb: DBFeedback = {
      ...fb,
      id: `FB-${Math.floor(100 + Math.random() * 900)}`,
      createdAt: new Date().toISOString(),
    };
    this.db.feedback.push(newFb);
    this.logAction('FEEDBACK_SUBMITTED', newFb.email, `Rating: ${newFb.rating}★ [${newFb.category}]`);
    this.persist();
    return newFb;
  }

  public deleteFeedback(id: string): boolean {
    const index = this.db.feedback.findIndex((f) => f.id === id);
    if (index === -1) return false;
    this.db.feedback.splice(index, 1);
    this.logAction('FEEDBACK_DELETED', 'admin', `Deleted feedback record ${id}`);
    this.persist();
    return true;
  }

  // ================= AUDIT LOGS =================
  public getAuditLogs(): DBAuditLog[] {
    return [...this.db.auditLogs].reverse().slice(0, 150);
  }

  public logAction(action: string, actor: string, details: string, level: 'info' | 'warn' | 'error' = 'info') {
    const log: DBAuditLog = {
      id: `LOG-${Date.now().toString().slice(-6)}`,
      action,
      actor,
      details,
      level,
      timestamp: new Date().toISOString(),
    };
    this.db.auditLogs.push(log);
    if (this.db.auditLogs.length > 500) {
      this.db.auditLogs.shift();
    }
  }

  // ================= AUTOMATED & MANUAL BACKUP SYSTEM =================
  public getBackupConfig(): DBBackupConfig {
    return { ...DEFAULT_BACKUP_CONFIG, ...(this.db.backupConfig || {}) };
  }

  public updateBackupConfig(updates: Partial<DBBackupConfig>): DBBackupConfig {
    const current = this.getBackupConfig();
    const nextInterval = updates.autoBackupIntervalMinutes !== undefined
      ? Math.min(1440, Math.max(5, Math.floor(Number(updates.autoBackupIntervalMinutes) || 30)))
      : current.autoBackupIntervalMinutes;
    const nextRetention = updates.retentionCount !== undefined
      ? Math.min(100, Math.max(3, Math.floor(Number(updates.retentionCount) || 25)))
      : current.retentionCount;

    this.db.backupConfig = {
      autoBackupEnabled: updates.autoBackupEnabled !== undefined ? Boolean(updates.autoBackupEnabled) : current.autoBackupEnabled,
      autoBackupIntervalMinutes: nextInterval,
      retentionCount: nextRetention,
      lastAutoBackupAt: updates.lastAutoBackupAt !== undefined ? updates.lastAutoBackupAt : current.lastAutoBackupAt,
    };
    this.logAction('BACKUP_CONFIG_UPDATED', 'admin', `Auto-backup: ${this.db.backupConfig.autoBackupEnabled}, every ${nextInterval}m, keep ${nextRetention}`);
    this.persist();
    return this.getBackupConfig();
  }

  public exportBackup(): DatabaseSchema {
    const sanitizedUsers = this.db.users.map((u) => ({
      ...u,
      passwordHash: '[REDACTED]',
      verificationCode: undefined,
      resetToken: undefined,
    }));
    const { adminBootstrappedHash: _hidden, ...safeSettings } = this.db.platformSettings;
    const safeApiKeys: Record<string, DBUserApiKey> = {};
    for (const [k, v] of Object.entries(this.db.userApiKeys || {})) {
      safeApiKeys[k] = { ...v, keyHash: '[REDACTED]' };
    }
    return {
      ...this.db,
      users: sanitizedUsers,
      userApiKeys: safeApiKeys,
      platformSettings: safeSettings,
    };
  }

  public createSnapshot(
    reason: DBBackupMetadata['reason'] = 'manual',
    actor = 'admin'
  ): DBBackupMetadata {
    this.ensureDirs();
    const now = new Date();
    const stamp = now.toISOString().replace(/[:.]/g, '-');
    const id = `snap-${stamp}-${reason}-${Math.random().toString(36).slice(2, 6)}`;
    const filename = `${id}.json`;
    const filePath = this.resolveBackupPath(filename);
    const tempPath = `${filePath}.tmp`;

    const dataCopy = JSON.parse(JSON.stringify(this.db)) as DatabaseSchema;
    const dataString = JSON.stringify(dataCopy);
    const checksum = sha256Hex(dataString);

    const meta: DBBackupMetadata = {
      id,
      filename,
      reason,
      actor,
      createdAt: now.toISOString(),
      sizeBytes: 0,
      sha256: checksum,
      version: dataCopy.version,
      counts: this.getCollectionCounts(),
    };

    const envelope: StoredSnapshotEnvelope = { meta, data: dataCopy };
    const serialized = JSON.stringify(envelope, null, 2);
    meta.sizeBytes = Buffer.byteLength(serialized, 'utf-8');
    envelope.meta.sizeBytes = meta.sizeBytes;

    fs.writeFileSync(tempPath, JSON.stringify(envelope, null, 2), 'utf-8');
    fs.renameSync(tempPath, filePath);

    if (reason === 'auto' || reason === 'boot') {
      this.db.backupConfig = {
        ...this.getBackupConfig(),
        lastAutoBackupAt: meta.createdAt,
      };
    }

    this.logAction('BACKUP_CREATED', actor, `Snapshot ${id} (${reason}, ${meta.sizeBytes} bytes, sha256:${checksum.slice(0, 12)})`);
    this.persist();
    this.pruneOldSnapshots();
    return meta;
  }

  private pruneOldSnapshots() {
    const keep = this.getBackupConfig().retentionCount;
    const all = this.listBackups();
    if (all.length <= keep) return;
    const toRemove = all.slice(keep);
    for (const meta of toRemove) {
      try {
        const p = this.resolveBackupPath(meta.filename);
        if (fs.existsSync(p)) fs.unlinkSync(p);
      } catch {
        // ignore prune error
      }
    }
  }

  public listBackups(): DBBackupMetadata[] {
    this.ensureDirs();
    try {
      const files = fs.readdirSync(BACKUPS_DIR).filter((f) => f.endsWith('.json') && f.startsWith('snap-'));
      const list: DBBackupMetadata[] = [];
      for (const filename of files) {
        try {
          const p = this.resolveBackupPath(filename);
          const raw = fs.readFileSync(p, 'utf-8');
          const parsed = JSON.parse(raw) as StoredSnapshotEnvelope;
          if (parsed?.meta?.id) {
            list.push(parsed.meta);
          }
        } catch {
          // skip unreadable file
        }
      }
      return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    } catch {
      return [];
    }
  }

  private readSnapshotEnvelope(id: string): StoredSnapshotEnvelope | null {
    if (!BACKUP_ID_REGEX.test(id)) return null;
    const filename = `${id}.json`;
    const filePath = this.resolveBackupPath(filename);
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(raw) as StoredSnapshotEnvelope;
  }

  public getSanitizedSnapshotForDownload(id: string): { meta: DBBackupMetadata; data: DatabaseSchema } | null {
    const envelope = this.readSnapshotEnvelope(id);
    if (!envelope) return null;
    const safeUsers = (envelope.data.users || []).map((u) => ({
      ...u,
      passwordHash: '[REDACTED]',
      verificationCode: undefined,
      resetToken: undefined,
    }));
    const { adminBootstrappedHash: _hidden, ...safeSettings } = envelope.data.platformSettings || DEFAULT_PLATFORM_SETTINGS;
    const safeApiKeys: Record<string, DBUserApiKey> = {};
    for (const [k, v] of Object.entries(envelope.data.userApiKeys || {})) {
      safeApiKeys[k] = { ...v, keyHash: '[REDACTED]' };
    }
    return {
      meta: envelope.meta,
      data: {
        ...envelope.data,
        users: safeUsers,
        userApiKeys: safeApiKeys,
        platformSettings: safeSettings,
      },
    };
  }

  public verifySnapshot(id: string): { valid: boolean; sha256Match: boolean; computedSha256?: string; expectedSha256?: string; counts?: Record<string, number>; error?: string } {
    try {
      const envelope = this.readSnapshotEnvelope(id);
      if (!envelope || !envelope.data || !envelope.meta) {
        return { valid: false, sha256Match: false, error: 'Snapshot not found or corrupted envelope.' };
      }
      const computed = sha256Hex(JSON.stringify(envelope.data));
      const match = computed === envelope.meta.sha256;
      return {
        valid: match && Array.isArray(envelope.data.users),
        sha256Match: match,
        computedSha256: computed,
        expectedSha256: envelope.meta.sha256,
        counts: envelope.meta.counts,
      };
    } catch (err: any) {
      return { valid: false, sha256Match: false, error: err?.message || 'Verification failed.' };
    }
  }

  public restoreSnapshot(id: string, actor = 'admin'): { success: boolean; preRestoreBackup?: DBBackupMetadata; stats?: Record<string, number>; error?: string } {
    const envelope = this.readSnapshotEnvelope(id);
    if (!envelope || !envelope.data) {
      return { success: false, error: 'Backup snapshot not found.' };
    }
    const verify = this.verifySnapshot(id);
    if (!verify.sha256Match) {
      return { success: false, error: 'Checksum verification failed. Restore aborted to protect data.' };
    }

    const safety = this.createSnapshot('pre-restore', actor);
    const currentUsersByEmail = new Map(this.db.users.map((u) => [u.email.toLowerCase(), u]));
    const currentAdminHash = this.db.platformSettings.adminBootstrappedHash;

    const restored = this.migrateSchema(envelope.data);
    restored.users = restored.users.map((u) => {
      if (u.passwordHash === '[REDACTED]' || !u.passwordHash) {
        const existing = currentUsersByEmail.get(u.email.toLowerCase());
        return existing ? { ...u, passwordHash: existing.passwordHash } : { ...u, passwordHash: '' };
      }
      return u;
    });
    if (!restored.platformSettings.adminBootstrappedHash && currentAdminHash) {
      restored.platformSettings.adminBootstrappedHash = currentAdminHash;
    }
    const currentKeys = this.db.userApiKeys || {};
    for (const [uid, rec] of Object.entries(restored.userApiKeys || {})) {
      if (rec.keyHash === '[REDACTED]' || !rec.keyHash) {
        if (currentKeys[uid]?.keyHash) {
          restored.userApiKeys[uid] = { ...rec, keyHash: currentKeys[uid].keyHash };
        }
      }
    }

    this.db = restored;
    this.logAction('BACKUP_RESTORED', actor, `Restored database from snapshot ${id} (safety copy: ${safety.id})`, 'warn');
    this.persist();
    return { success: true, preRestoreBackup: safety, stats: this.getCollectionCounts() };
  }

  public importBackupPayload(rawPayload: any, actor = 'admin'): { success: boolean; preRestoreBackup?: DBBackupMetadata; stats?: Record<string, number>; error?: string } {
    const candidate = rawPayload?.data && rawPayload?.meta ? rawPayload.data : rawPayload;
    if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) {
      return { success: false, error: 'Invalid backup JSON structure.' };
    }
    if (!Array.isArray(candidate.users) && !Array.isArray(candidate.contacts) && !Array.isArray(candidate.orders)) {
      return { success: false, error: 'Backup file does not contain recognized Zaynoor collections.' };
    }

    const safety = this.createSnapshot('pre-restore', actor);
    const currentUsersByEmail = new Map(this.db.users.map((u) => [u.email.toLowerCase(), u]));
    const currentAdminHash = this.db.platformSettings.adminBootstrappedHash;
    const currentKeys = this.db.userApiKeys || {};

    const restored = this.migrateSchema(candidate);
    restored.users = restored.users.map((u) => {
      if (u.passwordHash === '[REDACTED]' || !u.passwordHash) {
        const existing = currentUsersByEmail.get(u.email.toLowerCase());
        return existing ? { ...u, passwordHash: existing.passwordHash } : { ...u, passwordHash: '' };
      }
      return u;
    });
    if (!restored.platformSettings.adminBootstrappedHash && currentAdminHash) {
      restored.platformSettings.adminBootstrappedHash = currentAdminHash;
    }
    for (const [uid, rec] of Object.entries(restored.userApiKeys || {})) {
      if (rec.keyHash === '[REDACTED]' || !rec.keyHash) {
        if (currentKeys[uid]?.keyHash) {
          restored.userApiKeys[uid] = { ...rec, keyHash: currentKeys[uid].keyHash };
        }
      }
    }

    this.db = restored;
    this.logAction('BACKUP_IMPORTED', actor, `Imported external backup JSON (safety copy: ${safety.id})`, 'warn');
    this.persist();
    return { success: true, preRestoreBackup: safety, stats: this.getCollectionCounts() };
  }

  public deleteSnapshot(id: string, actor = 'admin'): boolean {
    if (!BACKUP_ID_REGEX.test(id)) return false;
    try {
      const filePath = this.resolveBackupPath(`${id}.json`);
      if (!fs.existsSync(filePath)) return false;
      fs.unlinkSync(filePath);
      this.logAction('BACKUP_DELETED', actor, `Deleted backup snapshot ${id}`);
      this.persist();
      return true;
    } catch {
      return false;
    }
  }

  // ===== SEO Audits =====
  public getSeoAudits(limit = 30): DBSeoAudit[] {
    return this.db.seoAudits.slice(0, limit);
  }

  public createSeoAudit(entry: Omit<DBSeoAudit, 'id' | 'createdAt'>): DBSeoAudit {
    const audit: DBSeoAudit = {
      ...entry,
      id: `seo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
    };
    this.db.seoAudits.unshift(audit);
    if (this.db.seoAudits.length > 100) this.db.seoAudits = this.db.seoAudits.slice(0, 100);
    this.persist();
    return audit;
  }

  // ===== 70+ Tools Generation History =====
  public getToolHistory(userId?: string, toolId?: string, limit = 50): DBToolRun[] {
    let items = this.db.toolHistory;
    if (userId) items = items.filter((t) => t.userId === userId || t.userId === 'guest');
    if (toolId) items = items.filter((t) => t.toolId === toolId);
    return items.slice(0, limit);
  }

  public recordToolRun(entry: Omit<DBToolRun, 'id' | 'createdAt'>): DBToolRun {
    const run: DBToolRun = {
      ...entry,
      id: `run-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
    };
    this.db.toolHistory.unshift(run);
    if (this.db.toolHistory.length > 250) this.db.toolHistory = this.db.toolHistory.slice(0, 250);
    this.persist();
    return run;
  }

  public getToolRunById(id: string): DBToolRun | undefined {
    return this.db.toolHistory.find((t) => t.id === id);
  }

  public deleteToolRun(id: string): boolean {
    const before = this.db.toolHistory.length;
    this.db.toolHistory = this.db.toolHistory.filter((t) => t.id !== id);
    if (this.db.toolHistory.length !== before) {
      this.persist();
      return true;
    }
    return false;
  }

  // ===== User Developer API Keys (stored hashed, never plaintext) =====
  public getUserApiKeyMeta(userId: string): Omit<DBUserApiKey, 'keyHash'> | null {
    const rec = this.db.userApiKeys[userId];
    if (!rec) return null;
    return {
      userId: rec.userId,
      label: rec.label,
      keyPrefix: rec.keyPrefix,
      createdAt: rec.createdAt,
      rotatedAt: rec.rotatedAt,
    };
  }

  public rotateUserApiKey(userId: string, label = 'Default Developer Key'): { key: string; meta: Omit<DBUserApiKey, 'keyHash'> } {
    const rawKey = `zn_live_${crypto.randomBytes(18).toString('base64url')}`;
    const keyPrefix = `${rawKey.slice(0, 12)}...${rawKey.slice(-4)}`;
    const now = new Date().toISOString();
    const existing = this.db.userApiKeys[userId];
    const rec: DBUserApiKey = {
      userId,
      label: label.slice(0, 80),
      keyPrefix,
      keyHash: sha256Hex(rawKey),
      createdAt: existing?.createdAt || now,
      rotatedAt: now,
    };
    this.db.userApiKeys[userId] = rec;
    this.logAction('API_KEY_ROTATED', userId, `Rotated developer API key (${keyPrefix})`);
    this.persist();
    return {
      key: rawKey,
      meta: {
        userId: rec.userId,
        label: rec.label,
        keyPrefix: rec.keyPrefix,
        createdAt: rec.createdAt,
        rotatedAt: rec.rotatedAt,
      },
    };
  }

  // ===== Earning Hub Events (AdSense, Microtasks, Referrals, Invoices) =====
  public getEarningEvents(userId?: string, limit = 60): DBEarningEvent[] {
    const items = userId ? this.db.earningEvents.filter((e) => e.userId === userId) : this.db.earningEvents;
    return items.slice(0, limit);
  }

  public recordEarningEvent(entry: Omit<DBEarningEvent, 'id' | 'createdAt'>): DBEarningEvent {
    const ev: DBEarningEvent = {
      ...entry,
      id: `earn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
    };
    this.db.earningEvents.unshift(ev);
    if (this.db.earningEvents.length > 500) this.db.earningEvents = this.db.earningEvents.slice(0, 500);
    this.persist();
    return ev;
  }
}

export const db = new DatabaseManager();
