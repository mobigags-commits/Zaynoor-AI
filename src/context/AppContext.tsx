import React, { createContext, useContext, useState, useEffect } from 'react';
import { Language, Theme, User, AdSettings, WalletData, Transaction } from '../types';
import { ALL_ROUTES } from '../data/routesData';

interface AppContextType {
  currentRoute: string;
  setCurrentRoute: (route: string) => void;
  language: Language;
  setLanguage: (lang: Language) => void;
  theme: Theme;
  toggleTheme: () => void;
  user: User;
  isPro: boolean;
  useCredits: (amount: number) => boolean;
  activatePlan: (tier: 'Free' | 'Pro' | 'Enterprise', bonusCredits: number) => void;
  upgradeWithWallet: (
    tier: 'Pro' | 'Enterprise',
    priceUSD: number,
    bonusCredits: number
  ) => { success: boolean; message: string };
  adSettings: AdSettings;
  updateAdSettings: (newSettings: Partial<AdSettings>) => void;
  cookieConsent: boolean | null;
  setCookieConsent: (consent: boolean) => void;
  isCommandPaletteOpen: boolean;
  setIsCommandPaletteOpen: (open: boolean) => void;
  activeProjectCode: string;
  setActiveProjectCode: (code: string) => void;
  pendingPrompt: string;
  setPendingPrompt: (prompt: string) => void;
  // Modals
  isOrderModalOpen: boolean;
  setIsOrderModalOpen: (open: boolean) => void;
  isFeedbackModalOpen: boolean;
  setIsFeedbackModalOpen: (open: boolean) => void;
  isUpgradeModalOpen: boolean;
  setIsUpgradeModalOpen: (open: boolean) => void;
  upgradeFeatureLabel: string;
  openUpgradeModal: (featureLabel?: string) => void;
  // Wallet & Earnings
  wallet: WalletData;
  transactions: Transaction[];
  addDeposit: (amount: number, method: string, reference: string) => void;
  requestWithdrawal: (amount: number, method: string, accountDetails: string) => { success: boolean; message: string };
  claimDailyBonus: () => { success: boolean; amount: number; message: string };
  currency: 'USD' | 'PKR';
  setCurrency: (c: 'USD' | 'PKR') => void;
  approveTransaction: (id: string) => void;
  rejectTransaction: (id: string) => void;
  syncWalletFromServer: () => Promise<void>;
  // Auth & RBAC (Token kept strictly in JS memory, never localStorage)
  authToken: string | null;
  isAuthenticated: boolean;
  isAdminSession: boolean;
  isAuthModalOpen: boolean;
  setIsAuthModalOpen: (open: boolean) => void;
  setAuthSession: (nextUser: Partial<User>, token: string) => void;
  updateCurrentUser: (patch: Partial<User>) => void;
  logout: () => Promise<void>;
  authFetch: (url: string, options?: RequestInit) => Promise<Response>;
}

const resolveRouteFromLocation = (): string => {
  if (typeof window === 'undefined') return 'home';

  const rawHash = window.location.hash.replace(/^#\/?/, '').trim();
  if (rawHash) {
    const byId = ALL_ROUTES.find((r) => r.id === rawHash);
    if (byId) return byId.id;
    const byPath = ALL_ROUTES.find((r) => r.path === `/${rawHash}`);
    if (byPath) return byPath.id;
    return '404';
  }

  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  if (pathname === '/') return 'home';

  const matchedByPath = ALL_ROUTES.find((r) => r.path === pathname);
  if (matchedByPath) return matchedByPath.id;

  const trimmed = pathname.replace(/^\//, '');
  const matchedById = ALL_ROUTES.find((r) => r.id === trimmed);
  if (matchedById) return matchedById.id;

  return '404';
};

const defaultUser: User = {
  id: 'guest',
  name: 'Zaynoor Guest',
  email: 'guest@zaynoor.ai',
  role: 'user',
  tier: 'Free',
  credits: 1000,
  maxCredits: 1000,
  avatar: '/icon-192.svg',
  referralCode: 'ZAYNOOR-9982',
  emailVerified: false,
};

const defaultAdSettings: AdSettings = {
  enabled: true,
  publisherId: 'ca-pub-7550936944889241',
  headerAd: true,
  sidebarAd: false,
  inContentAd: true,
  footerAd: true,
  testMode: true,
};

const defaultWallet: WalletData = {
  availableBalance: 84.50,
  pendingBalance: 15.00,
  totalEarned: 284.50,
  currency: 'USD',
  adEarnings: 142.50,
  referralEarnings: 82.00,
  taskEarnings: 60.00,
};

const defaultTransactions: Transaction[] = [
  {
    id: 'TXN-9081',
    type: 'ad_revenue',
    amount: 14.80,
    status: 'completed',
    method: 'Google AdSense (pub-7550936944889241)',
    date: '2026-10-25 18:30',
    reference: 'ADS-REV-DAILY',
  },
  {
    id: 'TXN-9082',
    type: 'referral',
    amount: 25.00,
    status: 'completed',
    method: 'Affiliate Tier 1 Commission (@tariq_dev)',
    date: '2026-10-24 14:15',
    reference: 'REF-COMMISSION',
  },
  {
    id: 'TXN-9083',
    type: 'task_reward',
    amount: 5.00,
    status: 'completed',
    method: 'Daily AI Testing & Prompt Review',
    date: '2026-10-23 09:40',
    reference: 'DAILY-TASK-BONUS',
  },
  {
    id: 'TXN-9084',
    type: 'withdrawal',
    amount: 50.00,
    status: 'completed',
    method: 'EasyPaisa',
    accountDetails: '0300-1234567 (Title: Zaynoor Admin)',
    date: '2026-10-22 16:10',
    reference: 'WD-EP-8921',
  },
  {
    id: 'TXN-9085',
    type: 'deposit',
    amount: 20.00,
    status: 'completed',
    method: 'JazzCash',
    accountDetails: 'TID: 9812739182',
    date: '2026-10-21 11:05',
    reference: 'DEP-JC-1102',
  },
];

const safeParse = <T,>(key: string, fallback: T): T => {
  try {
    const saved = localStorage.getItem(key);
    return saved ? (JSON.parse(saved) as T) : fallback;
  } catch {
    return fallback;
  }
};

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentRoute, setCurrentRouteState] = useState<string>(resolveRouteFromLocation);

  const [language, setLanguageState] = useState<Language>(() => {
    return (localStorage.getItem('zaynoor_lang') as Language) || 'en';
  });

  const [theme, setThemeState] = useState<Theme>(() => {
    return (localStorage.getItem('zaynoor_theme') as Theme) || 'dark';
  });

  const [user, setUser] = useState<User>(() => {
    const saved = safeParse('zaynoor_user', defaultUser);
    // Security: never trust persisted role='admin' without an active in-memory Bearer token
    return {
      ...defaultUser,
      ...saved,
      role: 'user',
      avatar: saved?.avatar?.startsWith('http') ? '/icon-192.svg' : (saved?.avatar || '/icon-192.svg'),
    };
  });
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  const [adSettings, setAdSettings] = useState<AdSettings>(() => safeParse('zaynoor_ads', defaultAdSettings));
  const [cookieConsent, setCookieConsentState] = useState<boolean | null>(() =>
    safeParse('zaynoor_cookie_consent', null)
  );

  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [activeProjectCode, setActiveProjectCode] = useState<string>('');
  const [pendingPrompt, setPendingPrompt] = useState<string>('');
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);
  const [upgradeFeatureLabel, setUpgradeFeatureLabel] = useState('');

  const openUpgradeModal = (featureLabel = '') => {
    setUpgradeFeatureLabel(featureLabel);
    setIsUpgradeModalOpen(true);
  };

  const authFetch = async (url: string, options: RequestInit = {}): Promise<Response> => {
    const headers = new Headers(options.headers || {});
    if (authToken) {
      headers.set('Authorization', `Bearer ${authToken}`);
    }
    return fetch(url, { ...options, headers });
  };

  const setAuthSession = (nextUser: Partial<User>, token: string) => {
    setAuthToken(token);
    setUser((prev) => ({
      ...prev,
      ...nextUser,
      maxCredits:
        nextUser.tier === 'Enterprise'
          ? 100000
          : nextUser.tier === 'Pro'
          ? 25000
          : prev.maxCredits || 1000,
      avatar: nextUser.avatar || prev.avatar || '/icon-192.svg',
    }));
  };

  const updateCurrentUser = (patch: Partial<User>) => {
    setUser((prev) => ({ ...prev, ...patch }));
  };

  const logout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore network issue during logout
    }
    setAuthToken(null);
    setUser(defaultUser);
  };

  const [currency, setCurrencyState] = useState<'USD' | 'PKR'>(() => {
    return (localStorage.getItem('zaynoor_currency') as 'USD' | 'PKR') || 'USD';
  });

  const [wallet, setWallet] = useState<WalletData>(() => safeParse('zaynoor_wallet', defaultWallet));
  const [transactions, setTransactions] = useState<Transaction[]>(() =>
    safeParse('zaynoor_transactions', defaultTransactions)
  );

  const [lastBonusClaimDate, setLastBonusClaimDate] = useState<string>(() => {
    return localStorage.getItem('zaynoor_last_bonus') || '';
  });

  // Sync route with History API pathname (clean SEO URLs) + popstate/hashchange fallback
  const setCurrentRoute = (route: string) => {
    setCurrentRouteState(route);
    const routeObj = ALL_ROUTES.find((r) => r.id === route);
    const targetPath = route === 'home' ? '/' : routeObj?.path || `/${route}`;

    try {
      if (window.location.pathname !== targetPath || window.location.hash) {
        window.history.pushState({ route }, '', targetPath);
      }
    } catch {
      window.location.hash = route === 'home' ? '' : `#${route}`;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const handleRouteSync = () => {
      setCurrentRouteState(resolveRouteFromLocation());
    };
    window.addEventListener('popstate', handleRouteSync);
    window.addEventListener('hashchange', handleRouteSync);
    return () => {
      window.removeEventListener('popstate', handleRouteSync);
      window.removeEventListener('hashchange', handleRouteSync);
    };
  }, []);

  // Global Cmd+K / Ctrl+K shortcut for CommandPalette
  useEffect(() => {
    const handleGlobalKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ur' ? 'rtl' : 'ltr';
    localStorage.setItem('zaynoor_lang', language);
  }, [language]);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    } else {
      document.documentElement.classList.add('light');
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('zaynoor_theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('zaynoor_wallet', JSON.stringify(wallet));
  }, [wallet]);

  useEffect(() => {
    localStorage.setItem('zaynoor_transactions', JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem('zaynoor_user', JSON.stringify(user));
  }, [user]);

  const syncWalletFromServer = async () => {
    try {
      const endpoint =
        authToken && user.role === 'admin'
          ? '/api/admin/wallet/transactions'
          : '/api/wallet/transactions';
      const res = await authFetch(endpoint);
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.transactions)) {
        const serverTxns: Transaction[] = data.transactions.map((t: any) => ({
          id: t.id,
          type: t.type,
          amount: Number(t.amount) || 0,
          status: t.status,
          method: t.method,
          date: t.date || (t.createdAt ? t.createdAt.slice(0, 16).replace('T', ' ') : ''),
          reference: t.reference || t.id,
          accountDetails: t.accountDetails,
          fee: t.fee,
        }));
        setTransactions((prev) => {
          const serverIds = new Set(serverTxns.map((s) => s.id));
          const localOnly = prev.filter((p) => !serverIds.has(p.id));
          return [...serverTxns, ...localOnly];
        });
      }
    } catch {
      // Offline / static fallback silently ignored
    }
  };

  const syncUiPrefs = (patch: { uiLanguage?: Language; uiTheme?: Theme; uiCurrency?: 'USD' | 'PKR' }) => {
    authFetch('/api/user/preferences', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: user.id || 'guest', ...patch }),
    }).catch(() => {});
  };

  useEffect(() => {
    syncWalletFromServer();
    fetch('/api/ads/settings')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.settings) {
          setAdSettings((prev) => ({ ...prev, ...d.settings }));
        }
      })
      .catch(() => {});
    authFetch(`/api/user/preferences?userId=${encodeURIComponent(user.id || 'guest')}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const p = d?.preferences;
        if (!p) return;
        if (p.uiLanguage === 'en' || p.uiLanguage === 'ur') setLanguageState(p.uiLanguage);
        if (p.uiTheme === 'dark' || p.uiTheme === 'light') setThemeState(p.uiTheme);
        if (p.uiCurrency === 'USD' || p.uiCurrency === 'PKR') setCurrencyState(p.uiCurrency);
      })
      .catch(() => {});
  }, []);

  const setCurrency = (c: 'USD' | 'PKR') => {
    setCurrencyState(c);
    localStorage.setItem('zaynoor_currency', c);
    syncUiPrefs({ uiCurrency: c });
  };

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    syncUiPrefs({ uiLanguage: lang });
  };

  const toggleTheme = () => {
    setThemeState((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      syncUiPrefs({ uiTheme: next });
      return next;
    });
  };

  const useCredits = (amount: number): boolean => {
    if (user.credits < amount) return false;
    setUser((prev) => ({ ...prev, credits: Math.max(0, prev.credits - amount) }));
    return true;
  };

  const isPro = user.tier === 'Pro' || user.tier === 'Enterprise';

  const activatePlan = (tier: 'Free' | 'Pro' | 'Enterprise', bonusCredits: number) => {
    setUser((prev) => ({
      ...prev,
      tier,
      credits: tier === 'Free' ? Math.max(prev.credits, 1000) : prev.credits + bonusCredits,
      maxCredits: tier === 'Enterprise' ? 100000 : tier === 'Pro' ? 25000 : 1000,
    }));
  };

  const upgradeWithWallet = (
    tier: 'Pro' | 'Enterprise',
    priceUSD: number,
    bonusCredits: number
  ): { success: boolean; message: string } => {
    if (wallet.availableBalance < priceUSD) {
      return {
        success: false,
        message:
          language === 'ur'
            ? `والٹ میں کم بیلنس ہے ($${priceUSD} درکار، دستیاب $${wallet.availableBalance.toFixed(2)})۔ پہلے ڈپازٹ کریں یا مفت بونس حاصل کریں۔`
            : `Insufficient wallet balance ($${priceUSD} required, $${wallet.availableBalance.toFixed(2)} available). Deposit funds or earn free rewards first.`,
      };
    }

    const newTxn: Transaction = {
      id: `TXN-${Math.floor(1000 + Math.random() * 9000)}`,
      type: 'plan_upgrade',
      amount: priceUSD,
      status: 'completed',
      method: `Zaynoor ${tier} Plan (Wallet Pay)`,
      accountDetails: `Activated ${tier} Paid Tier (+${bonusCredits.toLocaleString()} credits)`,
      date: new Date().toISOString().replace('T', ' ').substring(0, 16),
      reference: `UPG-${Date.now().toString().slice(-4)}`,
    };

    setWallet((prev) => ({
      ...prev,
      availableBalance: Number((prev.availableBalance - priceUSD).toFixed(2)),
    }));
    setTransactions((prev) => [newTxn, ...prev]);
    activatePlan(tier, bonusCredits);

    fetch('/api/wallet/upgrade', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tier,
        amountUSD: priceUSD,
        userName: user.name,
        userEmail: user.email,
      }),
    }).catch(() => {});

    return {
      success: true,
      message:
        language === 'ur'
          ? `مبارک ہو! ${tier} پلان والٹ بیلنس سے فعال ہو گیا اور ${bonusCredits.toLocaleString()} کریڈٹس شامل ہو گئے۔`
          : `Congratulations! ${tier} Paid Plan activated via Wallet and ${bonusCredits.toLocaleString()} credits added!`,
    };
  };

  const updateAdSettings = (newSettings: Partial<AdSettings>) => {
    const updated = { ...adSettings, ...newSettings };
    setAdSettings(updated);
    localStorage.setItem('zaynoor_ads', JSON.stringify(updated));
    if (authToken && user.role === 'admin') {
      authFetch('/api/admin/ads/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated),
      }).catch(() => {});
    }
  };

  const setCookieConsent = (consent: boolean) => {
    setCookieConsentState(consent);
    localStorage.setItem('zaynoor_cookie_consent', JSON.stringify(consent));
    fetch('/api/privacy/consent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accepted: consent }),
    }).catch(() => {});
  };

  const addDeposit = (amount: number, method: string, reference: string) => {
    const newTxn: Transaction = {
      id: `TXN-${Math.floor(1000 + Math.random() * 9000)}`,
      type: 'deposit',
      amount,
      status: 'completed',
      method,
      accountDetails: reference,
      date: new Date().toISOString().replace('T', ' ').substring(0, 16),
      reference: `DEP-${Date.now().toString().slice(-4)}`,
    };

    setTransactions((prev) => [newTxn, ...prev]);
    setWallet((prev) => ({
      ...prev,
      availableBalance: prev.availableBalance + amount,
    }));

    const bonusCredits = Math.round(amount * 100);
    setUser((prev) => ({
      ...prev,
      credits: prev.credits + bonusCredits,
    }));
  };

  const requestWithdrawal = (
    amount: number,
    method: string,
    accountDetails: string
  ): { success: boolean; message: string } => {
    const minWithdrawal = currency === 'PKR' ? 1500 : 10;
    const amountInUSD = currency === 'PKR' ? amount / 280 : amount;

    if (amount < minWithdrawal) {
      return {
        success: false,
        message:
          language === 'ur'
            ? `کم از کم رقم ${currency === 'PKR' ? '1,500 روپے' : '$10'} ہے۔`
            : `Minimum withdrawal is ${currency === 'PKR' ? 'PKR 1,500' : '$10'}.`,
      };
    }

    if (wallet.availableBalance < amountInUSD) {
      return {
        success: false,
        message:
          language === 'ur'
            ? 'ناکافی بیلنس! مطلوبہ رقم آپ کے والٹ بیلنس سے زیادہ ہے۔'
            : 'Insufficient balance! Requested amount exceeds available funds.',
      };
    }

    const newTxn: Transaction = {
      id: `TXN-${Math.floor(1000 + Math.random() * 9000)}`,
      type: 'withdrawal',
      amount: amountInUSD,
      status: 'pending',
      method,
      accountDetails,
      date: new Date().toISOString().replace('T', ' ').substring(0, 16),
      reference: `WD-${Date.now().toString().slice(-4)}`,
    };

    setTransactions((prev) => [newTxn, ...prev]);
    setWallet((prev) => ({
      ...prev,
      availableBalance: prev.availableBalance - amountInUSD,
      pendingBalance: prev.pendingBalance + amountInUSD,
    }));

    return {
      success: true,
      message:
        language === 'ur'
          ? 'آپ کی رقم نکلوانے کی درخواست موصول ہو گئی ہے۔ 2 سے 24 گھنٹوں میں پروسیس ہو جائے گی۔'
          : 'Withdrawal request submitted successfully! Processing in 2 to 24 hours.',
    };
  };

  const claimDailyBonus = (): { success: boolean; amount: number; message: string } => {
    const today = new Date().toISOString().split('T')[0];
    if (lastBonusClaimDate === today) {
      return {
        success: false,
        amount: 0,
        message:
          language === 'ur'
            ? 'آپ نے آج کا مفت بونس پہلے ہی کلیم کر لیا ہے۔ کل دوبارہ آئیں!'
            : "You already claimed today's bonus. Come back tomorrow!",
      };
    }

    const bonusAmount = 2.50;
    const newTxn: Transaction = {
      id: `TXN-${Math.floor(1000 + Math.random() * 9000)}`,
      type: 'task_reward',
      amount: bonusAmount,
      status: 'completed',
      method: 'Daily Zero-Investment Attendance Reward',
      date: new Date().toISOString().replace('T', ' ').substring(0, 16),
      reference: 'DAILY-BONUS',
    };

    setTransactions((prev) => [newTxn, ...prev]);
    setWallet((prev) => ({
      ...prev,
      availableBalance: prev.availableBalance + bonusAmount,
      totalEarned: prev.totalEarned + bonusAmount,
      taskEarnings: prev.taskEarnings + bonusAmount,
    }));

    setUser((prev) => ({
      ...prev,
      credits: prev.credits + 200,
    }));

    setLastBonusClaimDate(today);
    localStorage.setItem('zaynoor_last_bonus', today);

    authFetch('/api/wallet/daily-bonus', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userName: user.name, userEmail: user.email }),
    }).catch(() => {});

    return {
      success: true,
      amount: bonusAmount,
      message:
        language === 'ur'
          ? 'مبارک ہو! آپ کے والٹ میں مفت $2.50 اور 200 کریڈٹس جمع ہو گئے ہیں۔'
          : 'Congratulations! $2.50 and 200 free credits added to your wallet.',
    };
  };

  const approveTransaction = (id: string) => {
    const target = transactions.find((t) => t.id === id && t.status === 'pending');
    if (target && target.type === 'withdrawal') {
      setWallet((w) => ({
        ...w,
        pendingBalance: Math.max(0, w.pendingBalance - target.amount),
      }));
    }
    setTransactions((prev) =>
      prev.map((t) => (t.id === id && t.status === 'pending' ? { ...t, status: 'completed' } : t))
    );
    authFetch(`/api/admin/wallet/transactions/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'completed' }),
    }).catch(() => {});
  };

  const rejectTransaction = (id: string) => {
    const target = transactions.find((t) => t.id === id && t.status === 'pending');
    if (target && target.type === 'withdrawal') {
      setWallet((w) => ({
        ...w,
        availableBalance: w.availableBalance + target.amount,
        pendingBalance: Math.max(0, w.pendingBalance - target.amount),
      }));
    }
    setTransactions((prev) =>
      prev.map((t) => (t.id === id && t.status === 'pending' ? { ...t, status: 'rejected' } : t))
    );
    authFetch(`/api/admin/wallet/transactions/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'rejected' }),
    }).catch(() => {});
  };

  return (
    <AppContext.Provider
      value={{
        currentRoute,
        setCurrentRoute,
        language,
        setLanguage,
        theme,
        toggleTheme,
        user,
        isPro,
        useCredits,
        activatePlan,
        upgradeWithWallet,
        adSettings,
        updateAdSettings,
        cookieConsent,
        setCookieConsent,
        isCommandPaletteOpen,
        setIsCommandPaletteOpen,
        activeProjectCode,
        setActiveProjectCode,
        pendingPrompt,
        setPendingPrompt,
        isOrderModalOpen,
        setIsOrderModalOpen,
        isFeedbackModalOpen,
        setIsFeedbackModalOpen,
        isUpgradeModalOpen,
        setIsUpgradeModalOpen,
        upgradeFeatureLabel,
        openUpgradeModal,
        wallet,
        transactions,
        addDeposit,
        requestWithdrawal,
        claimDailyBonus,
        currency,
        setCurrency,
        approveTransaction,
        rejectTransaction,
        syncWalletFromServer,
        authToken,
        isAuthenticated: Boolean(authToken),
        isAdminSession: Boolean(authToken && user.role === 'admin'),
        isAuthModalOpen,
        setIsAuthModalOpen,
        setAuthSession,
        updateCurrentUser,
        logout,
        authFetch,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
