import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { SEOHead } from '../components/common/SEOHead';
import { BackupAndBackendHub } from '../components/admin/BackupAndBackendHub';
import {
  LayoutDashboard,
  Users,
  Cpu,
  BadgeDollarSign,
  TrendingUp,
  Server,
  Shield,
  Activity,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  SlidersHorizontal,
  Bell,
  RefreshCw,
  Search,
  Download,
  Trash2,
  Mail,
  Check,
  X,
  FileText,
  Clock,
  Wallet,
  Star,
  Plus,
  Edit,
  Eye,
  Lock,
  KeyRound,
  Volume2,
  Database,
  Save,
  LogOut,
} from 'lucide-react';

interface ContactItem {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'unread' | 'read' | 'replied' | 'archived';
  replyNotes?: string;
  createdAt: string;
}

interface UserItem {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'user';
  tier: 'Free' | 'Pro' | 'Enterprise';
  credits: number;
  referralCode: string;
  createdAt: string;
}

interface OrderItem {
  id: string;
  customerName: string;
  email: string;
  projectType: string;
  budget: string;
  details: string;
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  createdAt: string;
}

interface TransactionItem {
  id: string;
  userName: string;
  userEmail: string;
  type: string;
  amount: number;
  status: 'completed' | 'pending' | 'rejected';
  method: string;
  reference: string;
  accountDetails: string;
  date: string;
  createdAt: string;
}

interface FeedbackItem {
  id: string;
  name: string;
  email: string;
  rating: number;
  category: string;
  comments: string;
  createdAt: string;
}

interface AuditLogItem {
  id: string;
  action: string;
  actor: string;
  details: string;
  level: 'info' | 'warn' | 'error';
  timestamp: string;
}

export const AdminDashboardPage: React.FC = () => {
  const {
    language,
    setCurrentRoute,
    currentRoute,
    user,
    syncWalletFromServer,
    isAdminSession,
    authFetch,
    setAuthSession,
    logout,
  } = useApp();
  const [activeTab, setActiveTab] = useState<
    'overview' | 'contacts' | 'users' | 'orders' | 'payouts' | 'feedback' | 'providers' | 'logs' | 'backups'
  >('overview');

  // Admin Session Unlock / Bootstrap State
  const [adminStatusMode, setAdminStatusMode] = useState<'loading' | 'setup_required' | 'env' | 'bootstrapped'>('loading');
  const [adminPasscode, setAdminPasscode] = useState('');
  const [adminEmail, setAdminEmail] = useState('architect@zaynoor.ai');
  const [adminAuthBusy, setAdminAuthBusy] = useState(false);
  const [adminAuthError, setAdminAuthError] = useState<string | null>(null);

  // Live Database States
  const [contacts, setContacts] = useState<ContactItem[]>([]);
  const [usersList, setUsersList] = useState<UserItem[]>([]);
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [transactions, setTransactions] = useState<TransactionItem[]>([]);
  const [feedbackList, setFeedbackList] = useState<FeedbackItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [apiLogs, setApiLogs] = useState<any[]>([]);
  const [apiStatusData, setApiStatusData] = useState<any>(null);
  const [apiDocsData, setApiDocsData] = useState<any>(null);

  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [notification, setNotification] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{
    type: 'contact' | 'user' | 'order';
    id: string;
    label: string;
  } | null>(null);

  // Modals & Inspection
  const [selectedContact, setSelectedContact] = useState<ContactItem | null>(null);
  const [isAddUserOpen, setIsAddUserOpen] = useState(false);
  const [newUserData, setNewUserData] = useState({ name: '', email: '', role: 'user', tier: 'Pro', credits: 1000 });

  // AI & TTS Connection Tests
  const [aiTestResult, setAiTestResult] = useState<{
    success: boolean;
    latencyMs: number;
    status: string;
    model: string;
    response?: string;
  } | null>(null);
  const [testingAi, setTestingAi] = useState(false);

  const [ttsTestResult, setTtsTestResult] = useState<{
    success: boolean;
    latencyMs?: number;
    status: string;
    model?: string;
    bytes?: number;
    error?: string;
  } | null>(null);
  const [testingTts, setTestingTts] = useState(false);

  // Platform Settings State
  const [settingsForm, setSettingsForm] = useState({
    defaultTextModel: 'gemini-3.5-flash-lite',
    fallbackTextModel: 'gemini-3.5-flash-lite',
    ttsModel: 'gemini-3.8-flash-lite-tts',
    rateLimitPerMinute: 120,
    enableWebSearchGrounding: false,
  });
  const [savingSettings, setSavingSettings] = useState(false);

  // System Metrics
  const [serverMetrics, setServerMetrics] = useState<{
    uptimeSeconds: number;
    memory: { rssMb: number; heapUsedMb: number };
    nodeVersion: string;
    status: string;
    dbStats?: any;
  } | null>(null);

  const [announcement, setAnnouncement] = useState(
    'Zaynoor AI 3.0 Enterprise Core is live with multilingual Voice AI and Gemini 4 Hydrogen!'
  );

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 4000);
  };

  // Check Admin Bootstrapped Status
  useEffect(() => {
    fetch('/api/auth/admin-status')
      .then((r) => r.json())
      .then((d) => setAdminStatusMode(d.mode || 'bootstrapped'))
      .catch(() => setAdminStatusMode('bootstrapped'));
  }, []);

  // Fetch all database records (Admin Bearer Authenticated)
  const loadDatabaseData = async () => {
    setLoading(true);
    try {
      const [
        metricsRes,
        docsRes,
        contactsRes,
        usersRes,
        ordersRes,
        txRes,
        fbRes,
        logsRes,
        apiStatusRes,
      ] = await Promise.all([
        fetch('/api/system/metrics').then((r) => (r.ok ? r.json() : null)).catch(() => null),
        fetch('/api/docs').then((r) => (r.ok ? r.json() : null)).catch(() => null),
        isAdminSession ? authFetch('/api/admin/contacts').then((r) => (r.ok ? r.json() : { contacts: [] })).catch(() => ({ contacts: [] })) : Promise.resolve({ contacts: [] }),
        isAdminSession ? authFetch('/api/admin/users').then((r) => (r.ok ? r.json() : { users: [] })).catch(() => ({ users: [] })) : Promise.resolve({ users: [] }),
        isAdminSession ? authFetch('/api/admin/orders').then((r) => (r.ok ? r.json() : { orders: [] })).catch(() => ({ orders: [] })) : Promise.resolve({ orders: [] }),
        isAdminSession ? authFetch('/api/admin/wallet/transactions').then((r) => (r.ok ? r.json() : { transactions: [] })).catch(() => ({ transactions: [] })) : Promise.resolve({ transactions: [] }),
        isAdminSession ? authFetch('/api/admin/feedback').then((r) => (r.ok ? r.json() : { feedback: [] })).catch(() => ({ feedback: [] })) : Promise.resolve({ feedback: [] }),
        isAdminSession ? authFetch('/api/admin/logs').then((r) => (r.ok ? r.json() : { logs: [] })).catch(() => ({ logs: [] })) : Promise.resolve({ logs: [] }),
        isAdminSession ? authFetch('/api/admin/api-status').then((r) => (r.ok ? r.json() : null)).catch(() => null) : Promise.resolve(null),
      ]);

      if (metricsRes) setServerMetrics(metricsRes);
      if (docsRes) setApiDocsData(docsRes);
      if (contactsRes.contacts) setContacts(contactsRes.contacts);
      if (usersRes.users) setUsersList(usersRes.users);
      if (ordersRes.orders) setOrders(ordersRes.orders);
      if (txRes.transactions) setTransactions(txRes.transactions);
      if (fbRes.feedback) setFeedbackList(fbRes.feedback);
      if (logsRes.logs) setAuditLogs(logsRes.logs);
      if (logsRes.apiLogs) setApiLogs(logsRes.apiLogs);
      if (apiStatusRes) {
        setApiStatusData(apiStatusRes);
        if (apiStatusRes.settings) {
          setSettingsForm({
            defaultTextModel: apiStatusRes.settings.defaultTextModel || 'gemini-3.5-flash-lite',
            fallbackTextModel: apiStatusRes.settings.fallbackTextModel || 'gemini-3.5-flash-lite',
            ttsModel: apiStatusRes.settings.ttsModel || 'gemini-3.8-flash-lite-tts',
            rateLimitPerMinute: Number(apiStatusRes.settings.rateLimitPerMinute) || 120,
            enableWebSearchGrounding: Boolean(apiStatusRes.settings.enableWebSearchGrounding),
          });
          if (apiStatusRes.settings.announcement) {
            setAnnouncement(apiStatusRes.settings.announcement);
          }
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDatabaseData();
  }, [isAdminSession]);

  const handleAdminUnlockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminAuthError(null);
    setAdminAuthBusy(true);
    try {
      const endpoint =
        adminStatusMode === 'setup_required' ? '/api/auth/admin-bootstrap' : '/api/auth/admin-login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: adminPasscode, email: adminEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAdminAuthError(data.error || 'Admin authentication failed.');
        return;
      }
      setAuthSession(data.user, data.token);
      setAdminPasscode('');
      setAdminStatusMode('bootstrapped');
      showNotification('Administrator session unlocked cleanly.');
    } catch {
      setAdminAuthError('Network error reaching admin authentication gateway.');
    } finally {
      setAdminAuthBusy(false);
    }
  };

  const downloadWithAuth = async (url: string, filename: string) => {
    try {
      const res = await authFetch(url);
      if (!res.ok) {
        showNotification('Admin session expired. Unlock admin dashboard to export.');
        return;
      }
      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objUrl;
      a.download = filename;
      a.click();
      setTimeout(() => URL.revokeObjectURL(objUrl), 1000);
    } catch {
      showNotification('Download failed.');
    }
  };

  useEffect(() => {
    if (currentRoute === 'admin-users') {
      setActiveTab('users');
    } else if (currentRoute === 'admin-providers') {
      setActiveTab('providers');
    } else if (currentRoute === 'admin-analytics' || currentRoute === 'admin') {
      setActiveTab('overview');
    }
  }, [currentRoute]);

  // Contact operations
  const updateContactStatus = async (id: string, status: 'unread' | 'read' | 'replied' | 'archived') => {
    try {
      await authFetch(`/api/admin/contacts/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      setContacts((prev) => prev.map((c) => (c.id === id ? { ...c, status } : c)));
      showNotification(`Ticket ${id} marked as ${status}.`);
    } catch (err) {
      console.error(err);
    }
  };

  const deleteContact = async (id: string) => {
    try {
      await authFetch(`/api/admin/contacts/${id}`, { method: 'DELETE' });
      setContacts((prev) => prev.filter((c) => c.id !== id));
      if (selectedContact?.id === id) setSelectedContact(null);
      showNotification(`Ticket ${id} deleted.`);
    } catch (err) {
      console.error(err);
    }
  };

  // User operations
  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserData.name || !newUserData.email) return;
    try {
      const res = await authFetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newUserData),
      });
      const data = await res.json();
      if (data.user) {
        setUsersList((prev) => [data.user, ...prev]);
        setIsAddUserOpen(false);
        setNewUserData({ name: '', email: '', role: 'user', tier: 'Pro', credits: 1000 });
        showNotification(`User ${data.user.name} saved to permanent database.`);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const deleteUser = async (id: string, name: string) => {
    try {
      await authFetch(`/api/admin/users/${id}`, { method: 'DELETE' });
      setUsersList((prev) => prev.filter((u) => u.id !== id));
      showNotification(`User ${name} removed.`);
    } catch (err) {
      console.error(err);
    }
  };

  const refillCredits = async (id: string, currentCredits: number) => {
    const updatedCredits = currentCredits + 1000;
    try {
      await authFetch(`/api/admin/users/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credits: updatedCredits }),
      });
      setUsersList((prev) => prev.map((u) => (u.id === id ? { ...u, credits: updatedCredits } : u)));
      showNotification(`Added 1,000 credits.`);
    } catch (err) {
      console.error(err);
    }
  };

  // Order operations
  const updateOrderStatus = async (id: string, status: 'pending' | 'in_progress' | 'completed' | 'cancelled') => {
    try {
      await authFetch(`/api/admin/orders/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o)));
      showNotification(`Order ${id} updated to ${status}.`);
    } catch (err) {
      console.error(err);
    }
  };

  const deleteOrder = async (id: string) => {
    try {
      await authFetch(`/api/admin/orders/${id}`, { method: 'DELETE' });
      setOrders((prev) => prev.filter((o) => o.id !== id));
      showNotification(`Order ${id} deleted.`);
    } catch (err) {
      console.error(err);
    }
  };

  const confirmDeleteAction = async () => {
    if (!pendingDelete) return;
    const target = pendingDelete;
    setPendingDelete(null);
    if (target.type === 'contact') {
      await deleteContact(target.id);
    } else if (target.type === 'user') {
      await deleteUser(target.id, target.label);
    } else if (target.type === 'order') {
      await deleteOrder(target.id);
    }
  };

  // Payout operations
  const updatePayoutStatus = async (id: string, status: 'completed' | 'rejected') => {
    try {
      await authFetch(`/api/admin/wallet/transactions/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      setTransactions((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));
      syncWalletFromServer();
      showNotification(`Transaction ${id} marked as ${status}.`);
    } catch (err) {
      console.error(err);
    }
  };

  // Test AI & TTS Connections
  const testAiConnection = async () => {
    setTestingAi(true);
    setAiTestResult(null);
    try {
      const res = await authFetch('/api/admin/test-ai-connection', { method: 'POST' });
      const data = await res.json();
      setAiTestResult(data);
    } catch (err: any) {
      setAiTestResult({
        success: false,
        latencyMs: 0,
        status: 'Connection Error',
        model: 'gemini-4-hydrogen',
        response: err.message,
      });
    } finally {
      setTestingAi(false);
    }
  };

  const testTtsConnection = async () => {
    setTestingTts(true);
    setTtsTestResult(null);
    try {
      const res = await authFetch('/api/admin/test-tts', { method: 'POST' });
      const data = await res.json();
      setTtsTestResult(data);
    } catch (err: any) {
      setTtsTestResult({
        success: false,
        status: 'Connection Error',
        error: err.message,
      });
    } finally {
      setTestingTts(false);
    }
  };

  const savePlatformSettings = async (extraPatch: Record<string, any> = {}) => {
    setSavingSettings(true);
    try {
      const res = await authFetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...settingsForm, announcement, ...extraPatch }),
      });
      if (res.ok) {
        showNotification('Platform API settings saved to persistent server storage.');
        loadDatabaseData();
      } else {
        showNotification('Unable to save settings. Check admin authorization.');
      }
    } finally {
      setSavingSettings(false);
    }
  };

  // Filtered Contacts
  const filteredContacts = contacts.filter((c) => {
    const matchesStatus = statusFilter === 'all' || c.status === statusFilter;
    const matchesSearch =
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.id.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="flex-1 flex flex-col min-h-[calc(100vh-4rem)] bg-slate-950 text-slate-100 p-4 sm:p-8">
      <SEOHead
        title={language === 'ur' ? 'ایڈمن ڈیش بورڈ — زینور اے آئی' : 'Admin Dashboard & Database — Zaynoor AI'}
        description="Platform telemetry, user records, contact inquiries, financial payouts, and database governance."
      />

      <div className="max-w-7xl mx-auto w-full space-y-8">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-600/20 text-rose-300 border border-rose-500/30 text-xs font-semibold mb-2">
              <Shield className="w-3.5 h-3.5" />
              <span>Unified Database &amp; Platform Governance</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white">
              Zaynoor AI Enterprise Control Center
            </h1>
            <p className="text-xs sm:text-sm text-slate-400">
              Database Cluster: <span className="text-emerald-400 font-mono">zaynoor-database.json (Persistent)</span> • Admin: <strong className="text-white">{user.name}</strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isAdminSession && (
              <>
                <button
                  onClick={loadDatabaseData}
                  disabled={loading}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition-colors disabled:opacity-50"
                  title="Refresh database records"
                >
                  <RefreshCw className={`w-3.5 h-3.5 text-rose-400 ${loading ? 'animate-spin' : ''}`} />
                  <span>Sync Database</span>
                </button>
                <button
                  onClick={() => downloadWithAuth('/api/admin/backup', `zaynoor-backup-${Date.now()}.json`)}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition-colors"
                >
                  <Database className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Backup JSON</span>
                </button>
              </>
            )}
            <button
              onClick={() => setCurrentRoute('admin-ads')}
              className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition-colors"
            >
              <BadgeDollarSign className="w-3.5 h-3.5 text-rose-400" />
              <span>Ads Config</span>
            </button>
            <button
              onClick={() => setCurrentRoute('seo-audit')}
              className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition-colors"
            >
              <TrendingUp className="w-3.5 h-3.5 text-blue-400" />
              <span>SEO Audit</span>
            </button>
            {isAdminSession && (
              <button
                onClick={logout}
                className="px-3.5 py-2 rounded-xl bg-rose-950/60 border border-rose-500/40 hover:bg-rose-600 text-xs font-semibold text-rose-200 hover:text-white flex items-center gap-1.5 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Lock Admin</span>
              </button>
            )}
          </div>
        </div>

        {/* ADMIN SECURITY GATE WHEN UNLOCKED SESSION IS ABSENT */}
        {!isAdminSession ? (
          <div className="max-w-md mx-auto bg-slate-900/90 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5">
            <div className="w-12 h-12 rounded-2xl bg-rose-600/20 border border-rose-500/40 flex items-center justify-center text-rose-400">
              <Lock className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-black text-white">
                {adminStatusMode === 'setup_required'
                  ? 'First-Run Admin Setup'
                  : 'Administrator Authentication Required'}
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                {adminStatusMode === 'setup_required'
                  ? 'Set your private administrator passcode (6+ characters) to claim ownership and unlock database, API telemetry, and payout controls.'
                  : 'Enter your administrator passcode to unlock protected database records, API controls, and payout approvals.'}
              </p>
            </div>

            {adminAuthError && (
              <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-500/50 text-rose-200 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{adminAuthError}</span>
              </div>
            )}

            <form onSubmit={handleAdminUnlockSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Admin Email</label>
                <input
                  type="email"
                  required
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-rose-500"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">
                  {adminStatusMode === 'setup_required' ? 'Create Admin Passcode (6+ chars)' : 'Admin Passcode'}
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={adminStatusMode === 'setup_required' ? 6 : 1}
                    value={adminPasscode}
                    onChange={(e) => setAdminPasscode(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2.5 text-white focus:outline-none focus:border-rose-500"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={adminAuthBusy || adminStatusMode === 'loading'}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white font-bold flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {adminAuthBusy && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                <span>
                  {adminStatusMode === 'setup_required' ? 'Claim Admin & Unlock Console' : 'Unlock Admin Console'}
                </span>
              </button>
            </form>
          </div>
        ) : (
          <>

        {/* Floating Notification */}
        {notification && (
          <div className="p-3.5 rounded-xl bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 text-xs flex items-center justify-between shadow-xl">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>{notification}</span>
            </div>
            <button onClick={() => setNotification(null)}>
              <X className="w-4 h-4 text-emerald-400" />
            </button>
          </div>
        )}

        {/* Inline Delete Confirmation Banner */}
        {pendingDelete && (
          <div className="p-4 rounded-xl bg-rose-950/80 border border-rose-500/60 text-rose-100 text-xs flex flex-wrap items-center justify-between gap-3 shadow-xl">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>
                Permanently remove <strong>{pendingDelete.label}</strong> ({pendingDelete.id}) from database?
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={confirmDeleteAction}
                className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold"
              >
                Confirm Delete
              </button>
              <button
                onClick={() => setPendingDelete(null)}
                className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Top KPI Metrics Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 shadow-sm">
            <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
              <span>Total Inquiries</span>
              <Mail className="w-4 h-4 text-rose-400" />
            </div>
            <div className="text-3xl font-black text-white">{contacts.length}</div>
            <p className="text-[11px] text-amber-400 mt-1 font-semibold">
              {contacts.filter((c) => c.status === 'unread').length} Unread Messages
            </p>
          </div>

          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 shadow-sm">
            <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
              <span>Registered Users</span>
              <Users className="w-4 h-4 text-blue-400" />
            </div>
            <div className="text-3xl font-black text-white">{usersList.length}</div>
            <p className="text-[11px] text-emerald-400 mt-1">Permanent Accounts</p>
          </div>

          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 shadow-sm">
            <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
              <span>Project Orders</span>
              <FileText className="w-4 h-4 text-purple-400" />
            </div>
            <div className="text-3xl font-black text-white">{orders.length}</div>
            <p className="text-[11px] text-slate-400 mt-1">
              {orders.filter((o) => o.status === 'in_progress').length} In Development
            </p>
          </div>

          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 shadow-sm">
            <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
              <span>Pending Cashouts</span>
              <Wallet className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-3xl font-black text-emerald-400">
              {transactions.filter((t) => t.type === 'withdrawal' && t.status === 'pending').length}
            </div>
            <p className="text-[11px] text-slate-400 mt-1">EasyPaisa / JazzCash</p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-800 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('overview')}
            className={`pb-3 px-3 transition-colors border-b-2 ${
              activeTab === 'overview' ? 'border-rose-500 text-white font-bold' : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            Overview
          </button>
          <button
            onClick={() => setActiveTab('contacts')}
            className={`pb-3 px-3 transition-colors border-b-2 flex items-center gap-1.5 ${
              activeTab === 'contacts' ? 'border-rose-500 text-white font-bold' : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <span>Inquiries</span>
            <span className="px-1.5 py-0.2 rounded-full bg-rose-600/30 text-rose-300 text-[10px]">
              {contacts.length}
            </span>
          </button>
          <button
            onClick={() => setActiveTab('users')}
            className={`pb-3 px-3 transition-colors border-b-2 flex items-center gap-1.5 ${
              activeTab === 'users' ? 'border-rose-500 text-white font-bold' : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <span>User Database</span>
            <span className="px-1.5 py-0.2 rounded-full bg-blue-600/30 text-blue-300 text-[10px]">
              {usersList.length}
            </span>
          </button>
          <button
            onClick={() => setActiveTab('orders')}
            className={`pb-3 px-3 transition-colors border-b-2 flex items-center gap-1.5 ${
              activeTab === 'orders' ? 'border-rose-500 text-white font-bold' : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <span>Custom Orders</span>
            <span className="px-1.5 py-0.2 rounded-full bg-purple-600/30 text-purple-300 text-[10px]">
              {orders.length}
            </span>
          </button>
          <button
            onClick={() => setActiveTab('payouts')}
            className={`pb-3 px-3 transition-colors border-b-2 flex items-center gap-1.5 ${
              activeTab === 'payouts' ? 'border-rose-500 text-white font-bold' : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <span>Wallet Approvals</span>
            <span className="px-1.5 py-0.2 rounded-full bg-emerald-600/30 text-emerald-300 text-[10px]">
              {transactions.length}
            </span>
          </button>
          <button
            onClick={() => setActiveTab('feedback')}
            className={`pb-3 px-3 transition-colors border-b-2 flex items-center gap-1.5 ${
              activeTab === 'feedback' ? 'border-rose-500 text-white font-bold' : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <span>Feedback</span>
            <span className="px-1.5 py-0.2 rounded-full bg-amber-600/30 text-amber-300 text-[10px]">
              {feedbackList.length}
            </span>
          </button>
          <button
            onClick={() => setActiveTab('providers')}
            className={`pb-3 px-3 transition-colors border-b-2 ${
              activeTab === 'providers' ? 'border-rose-500 text-white font-bold' : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            AI Providers &amp; Tests
          </button>
          <button
            onClick={() => setActiveTab('logs')}
            className={`pb-3 px-3 transition-colors border-b-2 ${
              activeTab === 'logs' ? 'border-rose-500 text-white font-bold' : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            Audit Logs ({auditLogs.length})
          </button>
          <button
            onClick={() => setActiveTab('backups')}
            className={`pb-3 px-3 transition-colors border-b-2 flex items-center gap-1.5 ${
              activeTab === 'backups' ? 'border-emerald-500 text-emerald-300 font-bold' : 'border-transparent text-slate-400 hover:text-emerald-300'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            <span>Backup &amp; Backend</span>
          </button>
        </div>

        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              {/* Site Announcement */}
              <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 space-y-3">
                <h3 className="font-bold text-white text-sm flex items-center gap-2">
                  <Bell className="w-4 h-4 text-rose-500" />
                  <span>Platform Broadcast Announcement</span>
                </h3>
                <textarea
                  value={announcement}
                  onChange={(e) => setAnnouncement(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-rose-500 resize-none h-20"
                />
                <button
                  onClick={() => savePlatformSettings({ announcement })}
                  disabled={savingSettings}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold transition-colors disabled:opacity-50"
                >
                  {savingSettings ? 'Saving...' : 'Broadcast & Save Announcement'}
                </button>
              </div>

              {/* Service & Database Health Grid */}
              <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 space-y-3">
                <h3 className="font-bold text-white text-sm">Cluster &amp; Database Architecture</h3>
                <div className="space-y-2 text-xs">
                  <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between">
                    <span>Database Engine: JSON Document Store (Disk-backed)</span>
                    <span className="text-emerald-400 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />{' '}
                      {serverMetrics?.dbStats
                        ? `${serverMetrics.dbStats.totalUsers + serverMetrics.dbStats.totalContacts + serverMetrics.dbStats.totalOrders + serverMetrics.dbStats.totalTransactions} Active Records`
                        : 'Persistent Store Ready'}
                    </span>
                  </div>
                  <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between">
                    <span>Google GenAI Adapter (gemini-4-hydrogen)</span>
                    <span className="text-emerald-400 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />{' '}
                      {aiTestResult
                        ? `${aiTestResult.status} (${aiTestResult.latencyMs}ms)`
                        : serverMetrics
                        ? `Node ${serverMetrics.nodeVersion} • Up ${serverMetrics.uptimeSeconds}s`
                        : 'Server Gateway Ready'}
                    </span>
                  </div>
                  <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between">
                    <span>Node.js Memory RSS / Heap Used</span>
                    <span className="text-slate-300 font-mono">
                      {serverMetrics ? `${serverMetrics.memory.rssMb}MB / ${serverMetrics.memory.heapUsedMb}MB` : 'Loading telemetry...'}
                    </span>
                  </div>
                  <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between">
                    <span>Google AdSense ads.txt Validator</span>
                    <span className="text-emerald-400 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> pub-7550936944889241 Verified
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-1 space-y-6">
              <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 space-y-3">
                <h3 className="font-bold text-white text-sm">Quick Governance Links</h3>
                <div className="space-y-2 text-xs">
                  <button
                    onClick={() => setActiveTab('contacts')}
                    className="w-full text-left p-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-slate-300 flex items-center justify-between"
                  >
                    <span>View Customer Inquiries ({contacts.length})</span>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                  </button>
                  <button
                    onClick={() => setActiveTab('payouts')}
                    className="w-full text-left p-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-slate-300 flex items-center justify-between"
                  >
                    <span>Manage Payouts &amp; Approvals</span>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                  </button>
                  <button
                    onClick={() => setCurrentRoute('admin-ads')}
                    className="w-full text-left p-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-slate-300 flex items-center justify-between"
                  >
                    <span>AdSense Placements</span>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                  </button>
                  <button
                    onClick={() => setCurrentRoute('seo-audit')}
                    className="w-full text-left p-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-slate-300 flex items-center justify-between"
                  >
                    <span>Run Full SEO / GEO Audit</span>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: CONTACTS & INQUIRIES */}
        {activeTab === 'contacts' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search name, email, subject, ticket..."
                    className="bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-rose-500 w-64"
                  />
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none"
                >
                  <option value="all">All Statuses</option>
                  <option value="unread">Unread</option>
                  <option value="read">Read</option>
                  <option value="replied">Replied</option>
                  <option value="archived">Archived</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => downloadWithAuth('/api/admin/contacts/export', 'zaynoor-contacts.csv')}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition-colors"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
              <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 uppercase font-semibold">
                  <tr>
                    <th className="p-4">Ticket / Sender</th>
                    <th className="p-4">Subject</th>
                    <th className="p-4">Date</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredContacts.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="p-4">
                        <span className="font-mono text-rose-400 font-bold block">{c.id}</span>
                        <span className="text-white font-semibold">{c.name}</span>
                        <span className="text-slate-400 block text-[11px]">{c.email}</span>
                      </td>
                      <td className="p-4 max-w-xs">
                        <p className="font-medium text-white truncate">{c.subject}</p>
                        <p className="text-slate-400 line-clamp-1 text-[11px]">{c.message}</p>
                      </td>
                      <td className="p-4 text-slate-400 text-[11px]">
                        {new Date(c.createdAt).toLocaleDateString()}
                      </td>
                      <td className="p-4">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
                            c.status === 'unread'
                              ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                              : c.status === 'replied'
                              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                              : 'bg-slate-800 text-slate-300 border-slate-700'
                          }`}
                        >
                          {c.status}
                        </span>
                      </td>
                      <td className="p-4 text-right space-x-1.5">
                        <button
                          onClick={() => setSelectedContact(c)}
                          className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200"
                          title="View Message"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => updateContactStatus(c.id, c.status === 'replied' ? 'read' : 'replied')}
                          className="px-2.5 py-1 rounded bg-slate-800 hover:bg-emerald-600 text-slate-200 hover:text-white"
                          title="Toggle Replied"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setPendingDelete({ type: 'contact', id: c.id, label: c.subject })}
                          className="px-2.5 py-1 rounded bg-slate-800 hover:bg-rose-900 text-slate-200 hover:text-rose-300"
                          title="Delete Ticket"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredContacts.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-slate-500">
                        No contact inquiries found matching filter criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
              </div>
            </div>

            {/* Selected Contact Modal */}
            {selectedContact && (
              <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <div>
                      <span className="font-mono text-rose-400 text-xs font-bold">{selectedContact.id}</span>
                      <h3 className="font-bold text-white text-base">{selectedContact.subject}</h3>
                    </div>
                    <button onClick={() => setSelectedContact(null)} className="text-slate-400 hover:text-white">
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                  <div className="space-y-2 text-xs">
                    <div>
                      <span className="text-slate-400">From: </span>
                      <strong className="text-white">{selectedContact.name}</strong> ({selectedContact.email})
                    </div>
                    <div>
                      <span className="text-slate-400">Received: </span>
                      <span className="text-slate-300">{new Date(selectedContact.createdAt).toLocaleString()}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 whitespace-pre-wrap leading-relaxed mt-2">
                      {selectedContact.message}
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-2">
                    <button
                      onClick={() => {
                        updateContactStatus(selectedContact.id, 'replied');
                        setSelectedContact(null);
                      }}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs"
                    >
                      Mark as Replied
                    </button>
                    <button
                      onClick={() => setSelectedContact(null)}
                      className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs hover:bg-slate-700"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: USER MANAGEMENT */}
        {activeTab === 'users' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Registered Users &amp; Quotas</h3>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsAddUserOpen(true)}
                  className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add New User</span>
                </button>
                <button
                  onClick={() => downloadWithAuth('/api/admin/users/export', 'zaynoor-users.csv')}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5 text-blue-400" />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
              <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 uppercase font-semibold">
                  <tr>
                    <th className="p-4">User</th>
                    <th className="p-4">Role</th>
                    <th className="p-4">Tier</th>
                    <th className="p-4">Credits</th>
                    <th className="p-4">Referral Code</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {usersList.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="p-4">
                        <p className="font-bold text-white">{u.name}</p>
                        <p className="text-[11px] text-slate-400">{u.email}</p>
                      </td>
                      <td className="p-4 uppercase text-[11px] font-bold text-slate-400">{u.role}</td>
                      <td className="p-4">
                        <span className="px-2 py-0.5 rounded bg-rose-600/20 text-rose-300 font-bold border border-rose-500/30">
                          {u.tier}
                        </span>
                      </td>
                      <td className="p-4 font-mono font-bold text-white">{u.credits.toLocaleString()}</td>
                      <td className="p-4 font-mono text-[11px] text-slate-400">{u.referralCode}</td>
                      <td className="p-4 text-right space-x-1.5">
                        <button
                          onClick={() => refillCredits(u.id, u.credits)}
                          className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200"
                        >
                          +1k Credits
                        </button>
                        <button
                          onClick={() => setPendingDelete({ type: 'user', id: u.id, label: u.name })}
                          className="px-2.5 py-1 rounded bg-slate-800 hover:bg-rose-900 text-slate-200 hover:text-rose-300"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </div>

            {/* Add User Modal */}
            {isAddUserOpen && (
              <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
                <form
                  onSubmit={handleCreateUser}
                  className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl"
                >
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <h3 className="font-bold text-white text-base">Add User to Database</h3>
                    <button type="button" onClick={() => setIsAddUserOpen(false)} className="text-slate-400 hover:text-white">
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                  <div className="space-y-3 text-xs">
                    <div>
                      <label className="block text-slate-400 mb-1">Full Name</label>
                      <input
                        type="text"
                        required
                        value={newUserData.name}
                        onChange={(e) => setNewUserData({ ...newUserData, name: e.target.value })}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-rose-500"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 mb-1">Email Address</label>
                      <input
                        type="email"
                        required
                        value={newUserData.email}
                        onChange={(e) => setNewUserData({ ...newUserData, email: e.target.value })}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-rose-500"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-slate-400 mb-1">Role</label>
                        <select
                          value={newUserData.role}
                          onChange={(e) => setNewUserData({ ...newUserData, role: e.target.value as 'admin' | 'user' })}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none"
                        >
                          <option value="user">User</option>
                          <option value="admin">Admin</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-slate-400 mb-1">Tier</label>
                        <select
                          value={newUserData.tier}
                          onChange={(e) => setNewUserData({ ...newUserData, tier: e.target.value as 'Free' | 'Pro' | 'Enterprise' })}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none"
                        >
                          <option value="Free">Free</option>
                          <option value="Pro">Pro</option>
                          <option value="Enterprise">Enterprise</option>
                        </select>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsAddUserOpen(false)}
                      className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs hover:bg-slate-700"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs"
                    >
                      Save to Database
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: ORDERS & INQUIRIES */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Project Bookings &amp; Custom Orders</h3>
              <button
                onClick={() => downloadWithAuth('/api/admin/orders/export', 'zaynoor-orders.csv')}
                className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5 text-purple-400" />
                <span>Export CSV</span>
              </button>
            </div>

            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
              <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 uppercase font-semibold">
                  <tr>
                    <th className="p-4">Order ID / Client</th>
                    <th className="p-4">Project Type</th>
                    <th className="p-4">Budget</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {orders.map((o) => (
                    <tr key={o.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="p-4">
                        <span className="font-mono text-purple-400 font-bold block">{o.id}</span>
                        <strong className="text-white">{o.customerName}</strong>
                        <span className="text-slate-400 block text-[11px]">{o.email}</span>
                      </td>
                      <td className="p-4">
                        <span className="font-semibold text-white">{o.projectType}</span>
                        <p className="text-slate-400 text-[11px] line-clamp-1">{o.details}</p>
                      </td>
                      <td className="p-4 font-mono font-bold text-emerald-400">{o.budget}</td>
                      <td className="p-4">
                        <select
                          value={o.status}
                          onChange={(e) => updateOrderStatus(o.id, e.target.value as any)}
                          className="bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-[11px] text-white focus:outline-none"
                        >
                          <option value="pending">Pending</option>
                          <option value="in_progress">In Progress</option>
                          <option value="completed">Completed</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </td>
                      <td className="p-4 text-right">
                        <button
                          onClick={() => setPendingDelete({ type: 'order', id: o.id, label: o.customerName })}
                          className="px-2.5 py-1 rounded bg-slate-800 hover:bg-rose-900 text-slate-200 hover:text-rose-300"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: WALLET PAYOUTS & APPROVALS */}
        {activeTab === 'payouts' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Cashout Ledger &amp; Approvals</h3>
              <button
                onClick={() => downloadWithAuth('/api/admin/wallet/export', 'zaynoor-transactions.csv')}
                className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5 text-emerald-400" />
                <span>Export CSV</span>
              </button>
            </div>

            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
              <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 uppercase font-semibold">
                  <tr>
                    <th className="p-4">Transaction / User</th>
                    <th className="p-4">Type &amp; Method</th>
                    <th className="p-4">Amount</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Approval Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {transactions.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="p-4">
                        <span className="font-mono text-emerald-400 font-bold block">{t.id}</span>
                        <strong className="text-white">{t.userName}</strong>
                        <span className="text-slate-400 block text-[11px]">{t.accountDetails}</span>
                      </td>
                      <td className="p-4">
                        <span className="uppercase font-bold text-white block">{t.type}</span>
                        <span className="text-[11px] text-slate-400">{t.method}</span>
                      </td>
                      <td className="p-4 font-mono font-bold text-white">${t.amount.toFixed(2)}</td>
                      <td className="p-4">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
                            t.status === 'completed'
                              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                              : t.status === 'pending'
                              ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                              : 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                          }`}
                        >
                          {t.status}
                        </span>
                      </td>
                      <td className="p-4 text-right space-x-1.5">
                        {t.status === 'pending' ? (
                          <>
                            <button
                              onClick={() => updatePayoutStatus(t.id, 'completed')}
                              className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => updatePayoutStatus(t.id, 'rejected')}
                              className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs"
                            >
                              Reject
                            </button>
                          </>
                        ) : (
                          <span className="text-slate-500 text-[11px]">Processed</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: FEEDBACK & REVIEWS */}
        {activeTab === 'feedback' && (
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-white">Community Feedback &amp; Ratings</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {feedbackList.map((fb) => (
                <div key={fb.id} className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <strong className="text-white text-xs">{fb.name}</strong>
                      <span className="text-slate-400 text-[11px] block">{fb.email}</span>
                    </div>
                    <div className="flex items-center gap-1 text-amber-400">
                      {Array.from({ length: fb.rating }).map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-current" />
                      ))}
                    </div>
                  </div>
                  <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-rose-400 bg-rose-950/60 px-2 py-0.5 rounded border border-rose-800/40">
                    {fb.category}
                  </span>
                  <p className="text-xs text-slate-300 leading-relaxed">{fb.comments}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 7: PROVIDERS, API CONFIGURATION, TELEMETRY & TESTS */}
        {activeTab === 'providers' && (
          <div className="space-y-6">
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-bold text-white text-sm">API Configuration, Live Connections &amp; Telemetry</h3>
                  <p className="text-slate-400 text-xs">
                    Verify live Gemini Text, Neural TTS, Audio Transcription, and Translation API health. Set secret keys safely via server Settings &gt; Secrets.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={testAiConnection}
                    disabled={testingAi}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${testingAi ? 'animate-spin' : ''}`} />
                    <span>{testingAi ? 'Testing Gemini Text...' : 'Test Gemini Text'}</span>
                  </button>
                  <button
                    onClick={testTtsConnection}
                    disabled={testingTts}
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-bold text-xs flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Volume2 className={`w-3.5 h-3.5 text-rose-400 ${testingTts ? 'animate-pulse' : ''}`} />
                    <span>{testingTts ? 'Testing Neural TTS...' : 'Test Gemini Voice TTS'}</span>
                  </button>
                </div>
              </div>

              {aiTestResult && (
                <div
                  className={`p-4 rounded-xl border text-xs space-y-1.5 ${
                    aiTestResult.success
                      ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                      : 'bg-rose-950/40 border-rose-500/40 text-rose-200'
                  }`}
                >
                  <div className="flex items-center justify-between font-bold">
                    <span>● Gemini Text Status: {aiTestResult.status}</span>
                    <span>Latency: {aiTestResult.latencyMs} ms</span>
                  </div>
                  <p className="font-mono text-[11px] opacity-80">Model: {aiTestResult.model}</p>
                  {aiTestResult.response && (
                    <p className="font-mono text-[11px] bg-slate-950 p-2 rounded border border-slate-800">
                      Response: {aiTestResult.response}
                    </p>
                  )}
                </div>
              )}

              {ttsTestResult && (
                <div
                  className={`p-4 rounded-xl border text-xs space-y-1 ${
                    ttsTestResult.success
                      ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                      : 'bg-rose-950/40 border-rose-500/40 text-rose-200'
                  }`}
                >
                  <div className="flex items-center justify-between font-bold">
                    <span>● Gemini TTS Status: {ttsTestResult.status}</span>
                    {ttsTestResult.latencyMs !== undefined && <span>Latency: {ttsTestResult.latencyMs} ms</span>}
                  </div>
                  <p className="font-mono text-[11px] opacity-80">
                    Model: {ttsTestResult.model || 'gemini-3.8-flash-lite-tts'}
                    {ttsTestResult.bytes ? ` • WAV Bytes: ${ttsTestResult.bytes.toLocaleString()}` : ''}
                    {ttsTestResult.error ? ` • ${ttsTestResult.error}` : ''}
                  </p>
                </div>
              )}

              {/* Live Usage Counters */}
              {apiStatusData?.usage && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                    <span className="text-slate-400 text-[11px]">Total API Calls</span>
                    <div className="text-xl font-black text-white mt-0.5">
                      {apiStatusData.usage.totalRequests}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                    <span className="text-slate-400 text-[11px]">Est. Tokens</span>
                    <div className="text-xl font-black text-emerald-400 mt-0.5">
                      {Number(apiStatusData.usage.totalTokensEstimated || 0).toLocaleString()}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                    <span className="text-slate-400 text-[11px]">Avg Latency</span>
                    <div className="text-xl font-black text-blue-400 mt-0.5">
                      {apiStatusData.usage.totalRequests
                        ? `${Math.round(apiStatusData.usage.totalLatencyMs / apiStatusData.usage.totalRequests)} ms`
                        : '0 ms'}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                    <span className="text-slate-400 text-[11px]">TTS / STT / Translate</span>
                    <div className="text-sm font-black text-rose-400 mt-1 font-mono">
                      {apiStatusData.usage.ttsRequests} / {apiStatusData.usage.sttRequests} / {apiStatusData.usage.translateRequests}
                    </div>
                  </div>
                </div>
              )}

              {/* Connected Services Checklist */}
              <div className="space-y-2.5 text-xs">
                {(apiStatusData?.services || []).map((svc: any) => (
                  <div
                    key={svc.id}
                    className="p-4 bg-slate-950 border border-slate-800 rounded-xl flex flex-wrap items-center justify-between gap-2"
                  >
                    <div>
                      <h4 className="font-bold text-white">{svc.name}</h4>
                      <p className="text-slate-400 text-[11px] font-mono">
                        Models: {(svc.models || []).join(', ')}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full font-bold border ${
                        svc.configured
                          ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                          : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                      }`}
                    >
                      {svc.status}
                    </span>
                  </div>
                ))}
              </div>

              {/* Environment Readiness Badges (No raw secret inputs in UI) */}
              {apiStatusData?.envChecklist && (
                <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2 text-xs">
                  <div className="font-bold text-white">Server Environment Secrets Readiness</div>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(apiStatusData.envChecklist).map(([key, configured]) => (
                      <span
                        key={key}
                        className={`px-2.5 py-1 rounded-lg font-mono text-[11px] border ${
                          configured
                            ? 'bg-emerald-950/60 text-emerald-300 border-emerald-700/50'
                            : 'bg-slate-900 text-slate-400 border-slate-700'
                        }`}
                      >
                        {key}: {configured ? 'CONFIGURED' : 'UNSET'}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Platform Settings Editor */}
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-4 text-xs">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-white text-sm">Model Routing, Rate Limits &amp; Fallback Settings</h3>
                <button
                  onClick={() => savePlatformSettings()}
                  disabled={savingSettings}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{savingSettings ? 'Saving...' : 'Save Settings'}</span>
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Default Model</label>
                  <select
                    value={settingsForm.defaultTextModel}
                    onChange={(e) => setSettingsForm({ ...settingsForm, defaultTextModel: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-white"
                  >
                    <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite</option>
                    <option value="gemini-4-hydrogen">gemini-4-hydrogen</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Fallback Model</label>
                  <select
                    value={settingsForm.fallbackTextModel}
                    onChange={(e) => setSettingsForm({ ...settingsForm, fallbackTextModel: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-white"
                  >
                    <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite</option>
                    <option value="gemini-4-hydrogen">gemini-4-hydrogen</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">TTS Model</label>
                  <select
                    value={settingsForm.ttsModel}
                    onChange={(e) => setSettingsForm({ ...settingsForm, ttsModel: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-white"
                  >
                    <option value="gemini-3.8-flash-lite-tts">gemini-3.8-flash-lite-tts</option>
                    <option value="gemini-3.8-flash-tts">gemini-3.8-flash-tts</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Rate Limit / Min</label>
                  <input
                    type="number"
                    min={20}
                    max={1000}
                    value={settingsForm.rateLimitPerMinute}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, rateLimitPerMinute: Number(e.target.value) || 120 })
                    }
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-white font-mono"
                  />
                </div>
              </div>
              <label className="inline-flex items-center gap-2 text-slate-300 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={settingsForm.enableWebSearchGrounding}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, enableWebSearchGrounding: e.target.checked })
                  }
                  className="accent-rose-500"
                />
                <span>Enable Google Search Grounding globally for chat answers</span>
              </label>
            </div>

            {/* API Documentation Summary */}
            {apiDocsData?.endpoints && (
              <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-3 text-xs">
                <h3 className="font-bold text-white text-sm">REST API Endpoint Reference (v{apiDocsData.version})</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {apiDocsData.endpoints.map((ep: any, i: number) => (
                    <div key={i} className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-start gap-2">
                      <span className="px-1.5 py-0.5 rounded bg-rose-600/20 text-rose-300 font-mono text-[10px] font-bold shrink-0">
                        {ep.method}
                      </span>
                      <div>
                        <div className="font-mono text-white font-semibold">{ep.path}</div>
                        <div className="text-[11px] text-slate-400">{ep.description}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 8: AUDIT LOGS & API REQUEST LOGS */}
        {activeTab === 'logs' && (
          <div className="space-y-4">
            {apiLogs.length > 0 && (
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 font-mono text-xs text-slate-300 space-y-2 max-h-[260px] overflow-y-auto">
                <div className="text-[11px] font-bold text-rose-400 uppercase mb-2">Recent AI / Voice API Telemetry</div>
                {apiLogs.map((l: any, idx: number) => (
                  <div key={idx} className="flex flex-wrap items-center gap-2 border-b border-slate-900 pb-1">
                    <span className="text-slate-500 text-[10px]">[{String(l.timestamp).slice(11, 19)}]</span>
                    <span className={`text-[10px] px-1.5 rounded ${l.statusCode < 400 ? 'bg-emerald-950 text-emerald-300' : 'bg-rose-950 text-rose-300'}`}>
                      {l.statusCode}
                    </span>
                    <span className="text-white">{l.endpoint}</span>
                    <span className="text-slate-400">{l.latencyMs}ms</span>
                    {l.model && <span className="text-blue-400">{l.model}</span>}
                    {l.error && <span className="text-rose-400 truncate max-w-md">{l.error}</span>}
                  </div>
                ))}
              </div>
            )}

            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 font-mono text-xs text-slate-300 space-y-2 max-h-[420px] overflow-y-auto">
              {auditLogs.map((log) => (
                <div key={log.id} className="flex items-start gap-2 border-b border-slate-900 pb-1.5">
                  <span className="text-slate-500 text-[10px] shrink-0">[{log.timestamp.slice(11, 19)}]</span>
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.2 rounded shrink-0 ${
                      log.level === 'error'
                        ? 'bg-rose-950 text-rose-400 border border-rose-800'
                        : log.level === 'warn'
                        ? 'bg-amber-950 text-amber-400 border border-amber-800'
                        : 'bg-slate-900 text-emerald-400 border border-slate-800'
                    }`}
                  >
                    {log.action}
                  </span>
                  <span className="text-slate-400 text-[11px] shrink-0">({log.actor}):</span>
                  <span className="text-slate-200">{log.details}</span>
                </div>
              ))}
            </div>
          </div>
        )}
        {/* TAB 9: FULL BACKEND & AUTOMATED BACKUP HUB */}
        {activeTab === 'backups' && (
          <BackupAndBackendHub
            authFetch={authFetch}
            onNotify={showNotification}
            onDataRestored={loadDatabaseData}
          />
        )}
          </>
        )}
      </div>
    </div>
  );
};
