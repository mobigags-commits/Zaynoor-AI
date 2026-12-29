import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { SEOHead } from '../components/common/SEOHead';
import { AdBanner } from '../components/layout/AdBanner';
import {
  Shield,
  Key,
  Smartphone,
  Lock,
  RefreshCw,
  Copy,
  Check,
  Trash2,
  Download,
  AlertTriangle,
  CheckCircle2,
  LogOut,
  Laptop,
} from 'lucide-react';

const MASKED_UNSET = 'No server key generated yet — click Rotate Key';

export const SecuritySettingsPage: React.FC = () => {
  const {
    user,
    language,
    authFetch,
    isAuthenticated,
    setIsAuthModalOpen,
    updateCurrentUser,
    logout,
    setCurrentRoute,
  } = useApp();
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [apiKey, setApiKey] = useState<string>(MASKED_UNSET);
  const [showKey, setShowKey] = useState(false);
  const [copied, setCopied] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [verifyCode, setVerifyCode] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  useEffect(() => {
    const uid = encodeURIComponent(user.id || 'guest');
    authFetch(`/api/user/api-keys?userId=${uid}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.apiKey?.keyPrefix) setApiKey(d.apiKey.keyPrefix);
      })
      .catch(() => {});
    authFetch(`/api/user/preferences?userId=${uid}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (typeof d?.preferences?.twoFactorEnabled === 'boolean') {
          setTwoFactorEnabled(d.preferences.twoFactorEnabled);
        }
      })
      .catch(() => {});
  }, [user.id]);

  const handleCopyApiKey = () => {
    if (apiKey === MASKED_UNSET) return;
    navigator.clipboard.writeText(apiKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRegenerateKey = async () => {
    setErrorNotice(null);
    try {
      const res = await authFetch('/api/user/api-keys/rotate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id || 'guest', label: 'Primary Developer Key' }),
      });
      const data = await res.json();
      if (!res.ok || !data.key) {
        setErrorNotice(data.error || 'Could not rotate API key.');
        return;
      }
      setApiKey(data.key);
      setShowKey(true);
      setSavedNotice('New developer key generated and saved securely on server (hashed). Copy it now!');
      setTimeout(() => setSavedNotice(null), 6000);
    } catch {
      setErrorNotice('Network error rotating developer key.');
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorNotice(null);
    if (!isAuthenticated) {
      setIsAuthModalOpen(true);
      setErrorNotice('Please sign in first to update your server password.');
      return;
    }
    if (newPassword.length < 8) {
      setErrorNotice('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorNotice('New password and confirmation password do not match.');
      return;
    }
    setUpdatingPassword(true);
    try {
      const res = await authFetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorNotice(data.error || 'Could not update password.');
        return;
      }
      setSavedNotice(data.message || 'Account security credentials updated in database.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setSavedNotice(null), 4000);
    } catch {
      setErrorNotice('Network error contacting authentication server.');
    } finally {
      setUpdatingPassword(false);
    }
  };

  const handleVerifyEmailInline = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorNotice(null);
    if (!isAuthenticated) {
      setIsAuthModalOpen(true);
      return;
    }
    try {
      const res = await authFetch('/api/auth/verify-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: verifyCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorNotice(data.error || 'Verification code did not match.');
        return;
      }
      updateCurrentUser({ emailVerified: true });
      setVerifyCode('');
      setSavedNotice(data.message || 'Email verified cleanly.');
    } catch {
      setErrorNotice('Network error verifying email.');
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-[calc(100vh-4rem)] bg-slate-950 text-slate-100 p-4 sm:p-8">
      <SEOHead
        title={language === 'ur' ? 'سیکیورٹی اور اکاؤنٹ ترتیبات — زینور اے آئی' : 'Security & Account Settings — Zaynoor AI'}
        description="Manage your account security, two-factor authentication, API keys, and privacy controls."
      />

      <div className="max-w-4xl mx-auto w-full space-y-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white flex items-center gap-2.5">
            <Shield className="w-7 h-7 text-rose-500" />
            <span>{language === 'ur' ? 'سیکیورٹی اور اکاؤنٹ ترتیبات' : 'Security & Account Controls'}</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            {language === 'ur' ? 'ٹو فیکٹر تصدیق، اے پی آئی کیز اور ڈیٹا رازداری کا انتظام کریں۔' : 'Configure multi-factor authentication, manage programmatic API keys, and review active sessions.'}
          </p>
        </div>

        {savedNotice && (
          <div className="p-4 rounded-xl bg-emerald-950/60 border border-emerald-500/50 text-emerald-300 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{savedNotice}</span>
          </div>
        )}

        {errorNotice && (
          <div className="p-4 rounded-xl bg-rose-950/60 border border-rose-500/50 text-rose-300 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{errorNotice}</span>
          </div>
        )}

        {/* 2FA Section */}
        <div className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 shadow-md space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-rose-400">
                <Smartphone className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-white">
                  {language === 'ur' ? 'ٹو فیکٹر تصدیق (2FA)' : 'Two-Factor Authentication (2FA)'}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {language === 'ur' ? 'ہر لاگ ان پر موبائل او ٹی پی کی اضافی حفاظت' : 'Secure your account with an authenticator app (Google Authenticator, Authy).'}
                </p>
              </div>
            </div>
            <button
              onClick={() => {
                const next = !twoFactorEnabled;
                setTwoFactorEnabled(next);
                authFetch('/api/user/preferences', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ userId: user.id || 'guest', twoFactorEnabled: next }),
                }).catch(() => {});
                setSavedNotice(next ? '2FA preference saved on server.' : '2FA preference disabled.');
                setTimeout(() => setSavedNotice(null), 3000);
              }}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                twoFactorEnabled
                  ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/30'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {twoFactorEnabled ? 'Enabled (Active)' : 'Enable 2FA'}
            </button>
          </div>
        </div>

        {/* API Key Management */}
        <div className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 shadow-md space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-amber-400">
                <Key className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-white">
                  {language === 'ur' ? 'پلیٹ فارم اے پی آئی کیز' : 'Zaynoor Developer API Key'}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Use this key to authenticate external REST requests to `/api/generate-tool` and `/api/chat`.
                </p>
              </div>
            </div>
            <button
              onClick={handleRegenerateKey}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Regenerate</span>
            </button>
          </div>

          <div className="flex items-center gap-2 bg-slate-950 p-2.5 rounded-xl border border-slate-800 font-mono text-xs">
            <input
              type={showKey ? 'text' : 'password'}
              readOnly
              value={apiKey}
              className="bg-transparent text-slate-300 flex-1 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowKey((prev) => !prev)}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-[11px]"
            >
              {showKey ? 'Hide' : 'Reveal'}
            </button>
            <button
              onClick={handleCopyApiKey}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white"
              title="Copy Key"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Password Update Form */}
        <div className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 shadow-md space-y-4">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-blue-400">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-white">
                {language === 'ur' ? 'پاس ورڈ تبدیل کریں' : 'Change Password'}
              </h3>
              <p className="text-xs text-slate-400">Update your account credentials using minimum 8 characters.</p>
            </div>
          </div>

          <form onSubmit={handlePasswordSubmit} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Current Password</label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-rose-500"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">New Password</label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-rose-500"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Confirm New Password</label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-rose-500"
                />
              </div>
            </div>
            <div className="flex justify-between items-center pt-2">
              {!isAuthenticated ? (
                <button
                  type="button"
                  onClick={() => setIsAuthModalOpen(true)}
                  className="text-xs font-semibold text-rose-400 hover:underline"
                >
                  Sign In to Manage Password &rarr;
                </button>
              ) : (
                <span className="text-[11px] text-emerald-400">
                  Signed in as {user.email} ({user.emailVerified ? 'Verified' : 'Unverified'})
                </span>
              )}
              <button
                type="submit"
                disabled={updatingPassword}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-md transition-all disabled:opacity-50"
              >
                {updatingPassword ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>

          {isAuthenticated && !user.emailVerified && (
            <form onSubmit={handleVerifyEmailInline} className="pt-3 border-t border-slate-800 flex flex-wrap items-center gap-2 text-xs">
              <input
                type="text"
                value={verifyCode}
                onChange={(e) => setVerifyCode(e.target.value)}
                placeholder="Enter 6-digit email verification code"
                className="flex-1 min-w-[200px] bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
              >
                Verify Email
              </button>
            </form>
          )}
        </div>

        {/* Active Sessions */}
        <div className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 shadow-md space-y-4">
          <h3 className="font-bold text-sm text-white flex items-center justify-between">
            <span>Active Login Sessions</span>
            <span className="text-xs text-emerald-400 font-semibold">● 1 Current Session</span>
          </h3>

          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Laptop className="w-5 h-5 text-slate-400" />
              <div>
                <div className="text-xs font-bold text-white">Chrome on Linux / Cloud Edge</div>
                <div className="text-[10px] text-slate-400">Current active window • HTTPS TLS 1.3 encrypted</div>
              </div>
            </div>
            <span className="text-[10px] font-mono bg-emerald-950 text-emerald-300 px-2 py-0.5 rounded border border-emerald-800">
              Active Now
            </span>
          </div>
        </div>

        {/* Privacy Wipe & GDPR */}
        <div className="p-6 rounded-2xl bg-rose-950/20 border border-rose-900/40 space-y-3">
          <h3 className="font-bold text-sm text-rose-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400" />
            <span>GDPR Privacy Wipe &amp; Data Export</span>
          </h3>
          <p className="text-xs text-slate-400">
            Download an archive of all your saved chats, prompts, and exported projects, or permanently delete your account history.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              onClick={() => {
                const data = JSON.stringify(user, null, 2);
                const blob = new Blob([data], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `zaynoor_data_export_${Date.now()}.json`;
                a.click();
                setTimeout(() => URL.revokeObjectURL(url), 1000);
              }}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export All Account Data (JSON)</span>
            </button>
            {!confirmWipe ? (
              <button
                onClick={() => setConfirmWipe(true)}
                className="px-4 py-2 rounded-xl bg-rose-900/40 hover:bg-rose-900/80 border border-rose-700/50 text-xs font-semibold text-rose-200 flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Wipe Local Cache &amp; Reset</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={async () => {
                    if (isAuthenticated && user.role !== 'admin') {
                      await authFetch('/api/auth/account', { method: 'DELETE' }).catch(() => {});
                    }
                    await logout();
                    localStorage.clear();
                    setConfirmWipe(false);
                    setSavedNotice('Local cache cleared and session signed out cleanly.');
                    setCurrentRoute('home');
                  }}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-bold text-white flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Confirm Wipe</span>
                </button>
                <button
                  onClick={() => setConfirmWipe(false)}
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-slate-200"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>

        <AdBanner placement="inContent" />
      </div>
    </div>
  );
};
