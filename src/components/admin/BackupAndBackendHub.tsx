import React, { useState, useEffect, useRef } from 'react';
import {
  Database,
  ShieldCheck,
  Download,
  Upload,
  RotateCcw,
  Trash2,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Plus,
  Save,
  HardDrive,
  FileJson,
} from 'lucide-react';

interface BackupMeta {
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

interface BackupConfig {
  autoBackupEnabled: boolean;
  autoBackupIntervalMinutes: number;
  retentionCount: number;
  lastAutoBackupAt: string | null;
}

interface BackupAndBackendHubProps {
  authFetch: (url: string, options?: RequestInit) => Promise<Response>;
  onNotify: (msg: string) => void;
  onDataRestored: () => void;
}

const formatBytes = (bytes: number): string => {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const COLLECTION_LABELS: Record<string, string> = {
  users: 'Users & Auth',
  contacts: 'Inquiries',
  orders: 'Custom Orders',
  walletTransactions: 'Wallet Ledger',
  feedback: 'Feedback',
  conversations: 'AI Chats',
  projects: 'Saved Projects',
  videoJobs: 'Video Jobs',
  vercelDeployments: 'Deployments',
  blogPosts: 'Blog Posts',
  newsletterSubscribers: 'Subscribers',
  cookieConsents: 'Cookie Logs',
  promptTemplates: 'Prompts',
  customAgents: 'Custom Agents',
  knowledgeDocs: 'Knowledge Base',
  seoAudits: 'SEO Audits',
  toolHistory: 'Tool History',
  userApiKeys: 'API Keys (Hashed)',
  earningEvents: 'Earning Logs',
  auditLogs: 'Audit Logs',
};

export const BackupAndBackendHub: React.FC<BackupAndBackendHubProps> = ({
  authFetch,
  onNotify,
  onDataRestored,
}) => {
  const [backups, setBackups] = useState<BackupMeta[]>([]);
  const [config, setConfig] = useState<BackupConfig>({
    autoBackupEnabled: true,
    autoBackupIntervalMinutes: 30,
    retentionCount: 25,
    lastAutoBackupAt: null,
  });
  const [dbStats, setDbStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);
  const [importing, setImporting] = useState(false);
  const [verifyResults, setVerifyResults] = useState<Record<string, { valid: boolean; sha256Match: boolean }>>({});
  const [pendingRestore, setPendingRestore] = useState<BackupMeta | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadBackups = async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/admin/backups');
      if (res.ok) {
        const data = await res.json();
        setBackups(data.backups || []);
        if (data.config) setConfig(data.config);
        if (data.dbStats) setDbStats(data.dbStats);
      }
    } catch {
      onNotify('Failed to load backup snapshots.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBackups();
  }, []);

  const handleCreateSnapshot = async () => {
    setCreating(true);
    try {
      const res = await authFetch('/api/admin/backups/create', { method: 'POST' });
      const data = await res.json();
      if (res.ok && data.success) {
        setBackups(data.backups || []);
        onNotify(`Snapshot created: ${data.backup.id}`);
        loadBackups();
      } else {
        onNotify(data.error || 'Could not create backup snapshot.');
      }
    } catch {
      onNotify('Network error creating snapshot.');
    } finally {
      setCreating(false);
    }
  };

  const handleSaveConfig = async () => {
    setSavingConfig(true);
    try {
      const res = await authFetch('/api/admin/backups/config', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
      });
      const data = await res.json();
      if (res.ok && data.config) {
        setConfig(data.config);
        onNotify('Automated backup schedule saved.');
      } else {
        onNotify(data.error || 'Failed to save backup schedule.');
      }
    } catch {
      onNotify('Network error saving backup settings.');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleVerify = async (id: string) => {
    setBusyId(id);
    try {
      const res = await authFetch(`/api/admin/backups/${encodeURIComponent(id)}/verify`, { method: 'POST' });
      const data = await res.json();
      setVerifyResults((prev) => ({
        ...prev,
        [id]: { valid: Boolean(data.valid), sha256Match: Boolean(data.sha256Match) },
      }));
      onNotify(data.valid ? `Checksum verified OK for ${id}` : `Integrity check failed for ${id}`);
    } catch {
      onNotify('Verification request failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDownload = async (url: string, filename: string) => {
    try {
      const res = await authFetch(url);
      if (!res.ok) {
        onNotify('Download failed. Please sign in as admin.');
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
      onNotify('Download error.');
    }
  };

  const handleRestoreConfirmed = async () => {
    if (!pendingRestore) return;
    const id = pendingRestore.id;
    setBusyId(id);
    try {
      const res = await authFetch(`/api/admin/backups/${encodeURIComponent(id)}/restore`, { method: 'POST' });
      const data = await res.json();
      if (res.ok && data.success) {
        setBackups(data.backups || []);
        setPendingRestore(null);
        onNotify(`Database restored! Safety snapshot created: ${data.preRestoreBackup?.id || 'saved'}`);
        onDataRestored();
        loadBackups();
      } else {
        onNotify(data.error || 'Restore failed.');
      }
    } catch {
      onNotify('Network error during restore.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    try {
      const res = await authFetch(`/api/admin/backups/${encodeURIComponent(id)}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok && data.success) {
        setBackups(data.backups || []);
        onNotify(`Deleted backup snapshot ${id}`);
      } else {
        onNotify(data.error || 'Could not delete snapshot.');
      }
    } catch {
      onNotify('Network error deleting snapshot.');
    } finally {
      setBusyId(null);
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await authFetch('/api/admin/backups/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setBackups(data.backups || []);
        onNotify(`Backup imported & restored! Safety copy: ${data.preRestoreBackup?.id || 'saved'}`);
        onDataRestored();
        loadBackups();
      } else {
        onNotify(data.error || 'Invalid backup file.');
      }
    } catch {
      onNotify('Could not parse JSON backup file.');
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const counts = dbStats?.counts || {};

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="bg-slate-900/70 border border-emerald-500/30 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-base font-extrabold text-white flex items-center gap-2">
            <HardDrive className="w-5 h-5 text-emerald-400" />
            <span>Full Backend Database &amp; Automated Backup System</span>
          </h2>
          <p className="text-xs text-slate-400">
            Atomic disk-backed JSON store (<code className="font-mono">data/zaynoor-database.json</code>) • DB Size:{' '}
            <strong className="text-white">{formatBytes(dbStats?.dbSizeBytes || 0)}</strong> • Snapshots:{' '}
            <strong className="text-emerald-400">{backups.length}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleCreateSnapshot}
            disabled={creating}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-60"
          >
            {creating ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
            <span>Create Snapshot Now</span>
          </button>

          <button
            onClick={() => handleDownload('/api/admin/backup', `zaynoor-full-backup-${Date.now()}.json`)}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold flex items-center gap-1.5"
          >
            <FileJson className="w-3.5 h-3.5 text-amber-400" />
            <span>Export Full JSON</span>
          </button>

          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={importing}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold flex items-center gap-1.5 disabled:opacity-60"
          >
            <Upload className="w-3.5 h-3.5 text-blue-400" />
            <span>{importing ? 'Importing...' : 'Import & Restore JSON'}</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />

          <button
            onClick={() => handleDownload('/api/openapi.json', 'zaynoor-openapi-3.1.json')}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-300 text-xs font-semibold flex items-center gap-1.5"
          >
            <FileJson className="w-3.5 h-3.5 text-emerald-400" />
            <span>OpenAPI JSON</span>
          </button>

          <button
            onClick={loadBackups}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Inline Restore Confirmation */}
      {pendingRestore && (
        <div className="bg-amber-950/50 border border-amber-500/50 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-amber-100">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Restore database from snapshot?</p>
              <p className="text-amber-200/80">
                Snapshot <code className="font-mono">{pendingRestore.id}</code> will replace active records. A{' '}
                <strong>pre-restore safety snapshot</strong> is saved automatically before overwriting.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPendingRestore(null)}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
            >
              Cancel
            </button>
            <button
              onClick={handleRestoreConfirmed}
              disabled={busyId === pendingRestore.id}
              className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-xs font-bold text-white"
            >
              {busyId === pendingRestore.id ? 'Restoring...' : 'Confirm Safe Restore'}
            </button>
          </div>
        </div>
      )}

      {/* All Persisted Backend Collections Grid */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Database className="w-4 h-4 text-rose-400" />
            <span>Persisted Backend Collections ({Object.keys(COLLECTION_LABELS).length} Modules)</span>
          </h3>
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleDownload('/api/admin/projects/export', 'zaynoor-projects.csv')}
              className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold"
            >
              Export Projects CSV
            </button>
            <button
              onClick={() => handleDownload('/api/admin/newsletter/export', 'zaynoor-subscribers.csv')}
              className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold"
            >
              Export Subscribers CSV
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          {Object.entries(COLLECTION_LABELS).map(([key, label]) => (
            <div key={key} className="p-3 rounded-xl bg-slate-950 border border-slate-800/90 text-center">
              <div className="text-lg font-black text-white">{counts[key] ?? 0}</div>
              <div className="text-[10px] text-slate-400 truncate mt-0.5">{label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Auto-Backup Schedule Settings */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 space-y-4">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Automated Scheduled Backup Configuration</span>
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
          <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-950 border border-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={config.autoBackupEnabled}
              onChange={(e) => setConfig((prev) => ({ ...prev, autoBackupEnabled: e.target.checked }))}
              className="accent-emerald-500 w-4 h-4"
            />
            <span className="text-xs font-semibold text-white">Auto-Backup Enabled</span>
          </label>

          <div>
            <label className="block text-[11px] text-slate-400 font-semibold mb-1">Interval (Minutes)</label>
            <input
              type="number"
              min={5}
              max={1440}
              value={config.autoBackupIntervalMinutes}
              onChange={(e) => setConfig((prev) => ({ ...prev, autoBackupIntervalMinutes: Number(e.target.value) || 30 }))}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
            />
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 font-semibold mb-1">Keep Latest Snapshots</label>
            <input
              type="number"
              min={3}
              max={100}
              value={config.retentionCount}
              onChange={(e) => setConfig((prev) => ({ ...prev, retentionCount: Number(e.target.value) || 25 }))}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
            />
          </div>

          <button
            onClick={handleSaveConfig}
            disabled={savingConfig}
            className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{savingConfig ? 'Saving...' : 'Save Schedule'}</span>
          </button>
        </div>
        {config.lastAutoBackupAt && (
          <p className="text-[11px] text-slate-400">
            Last automatic backup completed: <strong className="text-emerald-400">{new Date(config.lastAutoBackupAt).toLocaleString()}</strong>
          </p>
        )}
      </div>

      {/* Snapshots Archive Table */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-bold text-white">Stored Backup Snapshots ({backups.length})</h3>
          <span className="text-[11px] text-slate-400">SHA-256 Integrity Protected</span>
        </div>

        <div className="divide-y divide-slate-800 max-h-[420px] overflow-y-auto">
          {backups.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              No backup snapshots found yet. Click &ldquo;Create Snapshot Now&rdquo; above.
            </div>
          ) : (
            backups.map((b) => {
              const v = verifyResults[b.id];
              return (
                <div key={b.id} className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 hover:bg-slate-800/30">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-white truncate">{b.id}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-emerald-300 border border-emerald-500/30 font-semibold uppercase">
                        {b.reason}
                      </span>
                      {v && (
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-semibold flex items-center gap-1 ${
                            v.valid
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-rose-500/20 text-rose-300'
                          }`}
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          {v.valid ? 'SHA-256 OK' : 'Corrupted'}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-400 flex flex-wrap gap-3">
                      <span>{new Date(b.createdAt).toLocaleString()}</span>
                      <span>{formatBytes(b.sizeBytes)}</span>
                      <span className="font-mono">sha256: {b.sha256.slice(0, 12)}...</span>
                      <span>by {b.actor}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      onClick={() => handleVerify(b.id)}
                      disabled={busyId === b.id}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-emerald-300 flex items-center gap-1"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Verify</span>
                    </button>
                    <button
                      onClick={() => handleDownload(`/api/admin/backups/${encodeURIComponent(b.id)}/download`, `${b.id}.json`)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-slate-200 flex items-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download</span>
                    </button>
                    <button
                      onClick={() => setPendingRestore(b)}
                      disabled={busyId === b.id}
                      className="px-2.5 py-1.5 rounded-lg bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/40 text-[11px] font-semibold text-amber-200 flex items-center gap-1"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Restore</span>
                    </button>
                    <button
                      onClick={() => handleDelete(b.id)}
                      disabled={busyId === b.id}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-950 text-slate-400 hover:text-rose-400"
                      title="Delete snapshot"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
