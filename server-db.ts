import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const DB_FILE = path.resolve(DATA_DIR, 'zaynoor-database.json');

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
  // Legacy plain text check only for pre-existing database entries (auto-upgraded on login)
  return storedHash === password;
};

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

const INITIAL_DATABASE: DatabaseSchema = {
  version: '3.0.0',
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
      accountDetails: '0301-4455667 (Sara Khan) • CNIC: 42101-9988771-3',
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
      comments: 'The Urdu voice recognition and natural speech answer engine is by far the most responsive I have ever tested.',
      createdAt: '2026-10-28T18:00:00.000Z',
    },
  ],
  auditLogs: [
    {
      id: 'LOG-001',
      action: 'SYSTEM_BOOT',
      actor: 'Node/Express Gateway',
      details: 'Persistent file-backed database initialized with scrypt auth, voice synthesis, and rate limiting.',
      level: 'info',
      timestamp: new Date().toISOString(),
    },
  ],
  conversations: [],
  userPreferences: {},
  apiUsage: DEFAULT_API_USAGE,
  platformSettings: DEFAULT_PLATFORM_SETTINGS,
};

class DatabaseManager {
  private db: DatabaseSchema;

  constructor() {
    this.ensureDataDir();
    this.db = this.loadDatabase();
  }

  private ensureDataDir() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  }

  private loadDatabase(): DatabaseSchema {
    try {
      if (fs.existsSync(DB_FILE)) {
        const content = fs.readFileSync(DB_FILE, 'utf-8');
        const parsed = JSON.parse(content) as Partial<DatabaseSchema>;
        // Upgrade older schemas smoothly without losing records
        const migrated: DatabaseSchema = {
          ...INITIAL_DATABASE,
          ...parsed,
          conversations: Array.isArray(parsed.conversations) ? parsed.conversations : [],
          userPreferences: parsed.userPreferences || {},
          apiUsage: { ...DEFAULT_API_USAGE, ...(parsed.apiUsage || {}) },
          platformSettings: { ...DEFAULT_PLATFORM_SETTINGS, ...(parsed.platformSettings || {}) },
        };
        // Strip legacy plaintext demo hashes if present
        migrated.users = migrated.users.map((u) =>
          u.passwordHash && !u.passwordHash.startsWith('scrypt:')
            ? { ...u, passwordHash: hashPassword(u.passwordHash) }
            : u
        );
        return migrated;
      }
    } catch (err) {
      console.warn('[Database] Could not read existing database file, seeding default:', err);
    }

    this.persist(INITIAL_DATABASE);
    return INITIAL_DATABASE;
  }

  private persist(data?: DatabaseSchema) {
    try {
      const target = data || this.db;
      target.lastUpdated = new Date().toISOString();
      fs.writeFileSync(DB_FILE, JSON.stringify(target, null, 2), 'utf-8');
    } catch (err) {
      console.error('[Database] Failed to write database to disk:', err);
    }
  }

  public getStats() {
    return {
      version: this.db.version,
      lastUpdated: this.db.lastUpdated,
      totalUsers: this.db.users.length,
      totalContacts: this.db.contacts.length,
      unreadContacts: this.db.contacts.filter((c) => c.status === 'unread').length,
      totalOrders: this.db.orders.length,
      pendingOrders: this.db.orders.filter((o) => o.status === 'pending').length,
      totalTransactions: this.db.walletTransactions.length,
      pendingPayouts: this.db.walletTransactions.filter((t) => t.type === 'withdrawal' && t.status === 'pending').length,
      totalFeedback: this.db.feedback.length,
      totalConversations: this.db.conversations.length,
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
      id: `TXN-${tx.type === 'deposit' ? 'DEP' : tx.type === 'plan_upgrade' ? 'UPG' : 'WTH'}-${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: new Date().toISOString(),
    };
    this.db.walletTransactions.push(newTx);
    this.logAction(
      tx.type === 'deposit' ? 'DEPOSIT_PROCESSED' : 'CASHOUT_REQUESTED',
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

  public exportBackup(): DatabaseSchema {
    const sanitizedUsers = this.db.users.map((u) => ({
      ...u,
      passwordHash: '[REDACTED]',
      verificationCode: undefined,
      resetToken: undefined,
    }));
    const { adminBootstrappedHash: _hidden, ...safeSettings } = this.db.platformSettings;
    return {
      ...this.db,
      users: sanitizedUsers,
      platformSettings: safeSettings,
    };
  }
}

export const db = new DatabaseManager();
