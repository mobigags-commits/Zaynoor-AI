import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { SEOHead } from '../components/common/SEOHead';
import {
  ShieldCheck,
  Globe,
  Link2,
  Copy,
  Check,
  ExternalLink,
  Search,
  Play,
  RefreshCw,
  Code2,
  FileJson,
  Lock,
  Server,
  Sparkles,
  Terminal,
  Compass,
} from 'lucide-react';

interface HttpsStatusData {
  isHttpsActive: boolean;
  transportMode: string;
  redirectEnforcement: string;
  hstsEnabled: boolean;
  hstsPolicy: string;
  canonicalHttpsBase: string;
  apiV1BaseUrl: string;
  apiLegacyBaseUrl: string;
  openApiUrl: string;
  docsUrl: string;
  linksUrl: string;
  apiCatalogUrl: string;
  securityTxtUrl: string;
  securityHeaders: Record<string, boolean | string>;
  checkedAt: string;
}

interface DiscoveryItem {
  id: string;
  label: string;
  url: string;
  type: string;
}

interface PageLinkItem {
  id: string;
  path: string;
  titleEn: string;
  titleUr: string;
  category: string;
  url: string;
}

interface ApiEndpointItem {
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  path: string;
  v1Path: string;
  category: string;
  auth: 'Public' | 'User / Bearer' | 'Admin Bearer';
  description: string;
  testableGet?: boolean;
  url: string;
  v1Url: string;
}

interface LinksResponseData {
  canonicalHttpsBase: string;
  discovery: DiscoveryItem[];
  seoAndPwa: DiscoveryItem[];
  pages: PageLinkItem[];
  apis: ApiEndpointItem[];
}

const METHOD_STYLES: Record<string, string> = {
  GET: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  POST: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  PATCH: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  DELETE: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
};

const safeExternalHref = (url: string): string => {
  try {
    const parsed = new URL(url, window.location.origin);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.toString();
    return '#';
  } catch {
    return '#';
  }
};

export const ApiLinksHubPage: React.FC = () => {
  const { language, setCurrentRoute } = useApp();
  const isUr = language === 'ur';

  const [activeTab, setActiveTab] = useState<'apis' | 'pages' | 'discovery'>('apis');
  const [httpsStatus, setHttpsStatus] = useState<HttpsStatusData | null>(null);
  const [linksData, setLinksData] = useState<LinksResponseData | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<
    Record<string, { status: number; ok: boolean; latencyMs: number; preview: string; loading?: boolean }>
  >({});

  const loadData = async () => {
    setLoading(true);
    try {
      const [statusRes, linksRes] = await Promise.all([
        fetch('/api/v1/https/status').then((r) => (r.ok ? r.json() : null)),
        fetch('/api/v1/links').then((r) => (r.ok ? r.json() : null)),
      ]);
      if (statusRes) setHttpsStatus(statusRes);
      if (linksRes) setLinksData(linksRes);
    } catch {
      // Errors handled via fallback empty UI
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const copyText = (text: string, key: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 1800);
  };

  const handleTestGet = async (ep: ApiEndpointItem) => {
    setTestResults((prev) => ({
      ...prev,
      [ep.v1Path]: { status: 0, ok: false, latencyMs: 0, preview: '', loading: true },
    }));
    const start = performance.now();
    try {
      const res = await fetch(ep.v1Path);
      const latencyMs = Math.round(performance.now() - start);
      const text = await res.text();
      let formatted = text;
      try {
        formatted = JSON.stringify(JSON.parse(text), null, 2);
      } catch {
        // leave as plain text
      }
      setTestResults((prev) => ({
        ...prev,
        [ep.v1Path]: {
          status: res.status,
          ok: res.ok,
          latencyMs,
          preview: formatted.length > 900 ? `${formatted.slice(0, 900)}\n...` : formatted,
          loading: false,
        },
      }));
    } catch (err: any) {
      setTestResults((prev) => ({
        ...prev,
        [ep.v1Path]: {
          status: 0,
          ok: false,
          latencyMs: Math.round(performance.now() - start),
          preview: err?.message || 'Request failed',
          loading: false,
        },
      }));
    }
  };

  const apiCategories = useMemo(() => {
    const set = new Set((linksData?.apis || []).map((a) => a.category));
    return ['All', ...Array.from(set)];
  }, [linksData]);

  const pageCategories = useMemo(() => {
    const set = new Set((linksData?.pages || []).map((p) => p.category));
    return ['All', ...Array.from(set)];
  }, [linksData]);

  const filteredApis = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (linksData?.apis || []).filter((ep) => {
      if (selectedCategory !== 'All' && ep.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        ep.path.toLowerCase().includes(q) ||
        ep.v1Path.toLowerCase().includes(q) ||
        ep.description.toLowerCase().includes(q) ||
        ep.category.toLowerCase().includes(q)
      );
    });
  }, [linksData, searchQuery, selectedCategory]);

  const filteredPages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (linksData?.pages || []).filter((p) => {
      if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        p.titleEn.toLowerCase().includes(q) ||
        p.titleUr.toLowerCase().includes(q) ||
        p.path.toLowerCase().includes(q) ||
        p.url.toLowerCase().includes(q)
      );
    });
  }, [linksData, searchQuery, selectedCategory]);

  const canonicalBase =
    httpsStatus?.canonicalHttpsBase ||
    linksData?.canonicalHttpsBase ||
    (typeof window !== 'undefined' ? window.location.origin : 'https://zaynoor.ai');

  const handleTabSwitch = (tab: 'apis' | 'pages' | 'discovery') => {
    setActiveTab(tab);
    setSelectedCategory('All');
    setSearchQuery('');
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 py-8 px-4 sm:px-6 lg:px-8">
      <SEOHead
        title="HTTPS APIs & Live Links Directory | Zaynoor AI"
        description="Complete versioned HTTPS REST APIs (/api/v1/*), OpenAPI 3.1 spec, live endpoint tester, RFC well-known discovery files, and categorized HTTPS links for Zaynoor AI."
      />

      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header Hero */}
        <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/40 border border-slate-800 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
              <Lock className="w-3.5 h-3.5" />
              <span>
                {httpsStatus?.isHttpsActive
                  ? isUr
                    ? 'HTTPS / TLS لائیو فعال ہے'
                    : 'HTTPS / TLS Active & Verified'
                  : httpsStatus?.transportMode || 'HTTPS Ready (TLS via Production Proxy)'}
              </span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white">
              {isUr ? 'HTTPS APIs اور مکمل لنکس حب' : 'HTTPS APIs & Live Links Hub'}
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              {isUr
                ? 'اس پلیٹ فارم کے تمام محفوظ ورژن شدہ /api/v1/* HTTPS APIs، OpenAPI 3.1 سپیک، SEO ڈسکوری لنکس اور تمام ویب سائٹ پیجز کے لائیو HTTPS لنکس یہاں دستیاب ہیں۔'
                : 'Access every versioned /api/v1/* HTTPS endpoint, OpenAPI 3.1 specification, live GET endpoint tester, RFC discovery links, and every website page URL in one place.'}
            </p>
          </div>

          <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 space-y-3 min-w-0 lg:min-w-[340px]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] uppercase tracking-wider font-bold text-slate-400">
                {isUr ? 'مرکزی HTTPS بیس لنک' : 'Canonical HTTPS Base'}
              </span>
              <button
                onClick={loadData}
                className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300"
                title="Refresh"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
            <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-xl px-3 py-2">
              <Globe className="w-4 h-4 text-emerald-400 shrink-0" />
              <code className="text-xs font-mono text-emerald-300 truncate flex-1">{canonicalBase}</code>
              <button
                onClick={() => copyText(canonicalBase, 'base')}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 shrink-0"
                title="Copy Base URL"
              >
                {copiedKey === 'base' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>

            <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-xl px-3 py-2">
              <Terminal className="w-4 h-4 text-rose-400 shrink-0" />
              <code className="text-xs font-mono text-slate-200 truncate flex-1">{canonicalBase}/api/v1</code>
              <button
                onClick={() => copyText(`${canonicalBase}/api/v1`, 'v1base')}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 shrink-0"
                title="Copy API v1 Base URL"
              >
                {copiedKey === 'v1base' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <a
                href={safeExternalHref('/api/openapi.json')}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 px-3 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <FileJson className="w-3.5 h-3.5" />
                <span>OpenAPI 3.1</span>
              </a>
              <a
                href={safeExternalHref('/sitemap.xml')}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Compass className="w-3.5 h-3.5 text-amber-400" />
                <span>Sitemap XML</span>
              </a>
            </div>
          </div>
        </div>

        {/* Summary Stats Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-4">
            <div className="text-2xl font-black text-white">{linksData?.apis.length ?? 0}</div>
            <div className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5">
              <Server className="w-3.5 h-3.5 text-emerald-400" />
              <span>{isUr ? 'ورژن شدہ HTTPS APIs' : 'Versioned HTTPS APIs'}</span>
            </div>
          </div>
          <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-4">
            <div className="text-2xl font-black text-white">{linksData?.pages.length ?? 0}</div>
            <div className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5">
              <Link2 className="w-3.5 h-3.5 text-rose-400" />
              <span>{isUr ? 'لائیو ویب پیج لنکس' : 'Live Website Links'}</span>
            </div>
          </div>
          <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-4">
            <div className="text-2xl font-black text-white">
              {(linksData?.discovery.length ?? 0) + (linksData?.seoAndPwa.length ?? 0)}
            </div>
            <div className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5">
              <Code2 className="w-3.5 h-3.5 text-blue-400" />
              <span>{isUr ? 'ڈسکوری و SEO لنکس' : 'Discovery & SEO Links'}</span>
            </div>
          </div>
          <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-4">
            <div className="text-sm font-black text-emerald-300 leading-7">
              {httpsStatus?.hstsEnabled ? 'HSTS ON' : 'HSTS Ready'}
            </div>
            <div className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>{isUr ? 'سیکیور ہیڈرز فعال' : 'CSP, CORS & Rate Limit'}</span>
            </div>
          </div>
        </div>

        {/* Tab Bar + Search */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => handleTabSwitch('apis')}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors ${
                activeTab === 'apis'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-900 border border-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              <Server className="w-3.5 h-3.5" />
              <span>{isUr ? 'HTTPS APIs (/api/v1)' : 'HTTPS APIs (/api/v1)'}</span>
            </button>
            <button
              onClick={() => handleTabSwitch('pages')}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors ${
                activeTab === 'pages'
                  ? 'bg-rose-600 text-white'
                  : 'bg-slate-900 border border-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              <Link2 className="w-3.5 h-3.5" />
              <span>{isUr ? 'تمام ویب سائٹ لنکس' : 'All Website Links'}</span>
            </button>
            <button
              onClick={() => handleTabSwitch('discovery')}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors ${
                activeTab === 'discovery'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-900 border border-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isUr ? 'OpenAPI، SEO اور PWA لنکس' : 'Discovery, SEO & PWA'}</span>
            </button>
          </div>

          {activeTab !== 'discovery' && (
            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isUr ? 'تلاش کریں...' : 'Search endpoints or links...'}
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </div>
          )}
        </div>

        {/* Category Filter Pills */}
        {activeTab !== 'discovery' && (
          <div className="flex flex-wrap gap-2">
            {(activeTab === 'apis' ? apiCategories : pageCategories).map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                  selectedCategory === cat
                    ? 'bg-slate-100 text-slate-950 border-slate-100'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        {/* TAB 1: HTTPS APIs */}
        {activeTab === 'apis' && (
          <div className="space-y-3">
            {loading && !linksData ? (
              <div className="p-10 text-center text-sm text-slate-400">Loading HTTPS API registry...</div>
            ) : filteredApis.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-400 rounded-2xl bg-slate-900/50 border border-slate-800">
                No matching API endpoints found.
              </div>
            ) : (
              filteredApis.map((ep) => {
                const tr = testResults[ep.v1Path];
                const curlSnippet =
                  ep.method === 'GET'
                    ? `curl -X GET "${ep.v1Url}"`
                    : `curl -X ${ep.method} "${ep.v1Url}" -H "Content-Type: application/json"${
                        ep.auth !== 'Public' ? ' -H "Authorization: Bearer <TOKEN>"' : ''
                      } -d '{}'`;
                return (
                  <div
                    key={`${ep.method}-${ep.path}`}
                    className="rounded-2xl bg-slate-900/70 border border-slate-800 p-4 space-y-3"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md border ${
                              METHOD_STYLES[ep.method] || 'bg-slate-800 text-slate-200 border-slate-700'
                            }`}
                          >
                            {ep.method}
                          </span>
                          <code className="text-xs sm:text-sm font-mono font-bold text-white break-all">{ep.v1Path}</code>
                          <span className="text-[10px] px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 border border-slate-700">
                            {ep.category}
                          </span>
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-md font-semibold ${
                              ep.auth === 'Public'
                                ? 'bg-slate-800 text-slate-300'
                                : ep.auth === 'Admin Bearer'
                                ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                                : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                            }`}
                          >
                            {ep.auth}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400">{ep.description}</p>
                        <p className="text-[11px] font-mono text-emerald-400/90 break-all">{ep.v1Url}</p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {ep.testableGet && ep.method === 'GET' && (
                          <button
                            onClick={() => handleTestGet(ep)}
                            disabled={Boolean(tr?.loading)}
                            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-60"
                          >
                            {tr?.loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                            <span>{isUr ? 'ٹیسٹ کریں' : 'Test Live'}</span>
                          </button>
                        )}
                        <button
                          onClick={() => copyText(ep.v1Url, `url-${ep.method}-${ep.path}`)}
                          className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5"
                        >
                          {copiedKey === `url-${ep.method}-${ep.path}` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          <span>HTTPS URL</span>
                        </button>
                        <button
                          onClick={() => copyText(curlSnippet, `curl-${ep.method}-${ep.path}`)}
                          className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5"
                        >
                          {copiedKey === `curl-${ep.method}-${ep.path}` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Terminal className="w-3.5 h-3.5 text-blue-400" />
                          )}
                          <span>cURL</span>
                        </button>
                      </div>
                    </div>

                    {tr && !tr.loading && (
                      <div className="rounded-xl bg-slate-950 border border-slate-800 p-3 space-y-2">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className={`font-bold ${tr.ok ? 'text-emerald-400' : 'text-rose-400'}`}>
                            HTTP {tr.status || 'ERR'} {tr.ok ? 'OK' : 'FAILED'}
                          </span>
                          <span className="text-slate-400 font-mono">{tr.latencyMs} ms</span>
                        </div>
                        <pre className="text-[11px] font-mono text-slate-300 overflow-x-auto max-h-56 whitespace-pre-wrap break-words">
                          {tr.preview}
                        </pre>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 2: ALL WEBSITE HTTPS LINKS */}
        {activeTab === 'pages' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredPages.map((p) => (
              <div
                key={p.id}
                className="rounded-2xl bg-slate-900/70 border border-slate-800 p-4 flex flex-col justify-between gap-3 hover:border-rose-500/40 transition-colors"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-white truncate">
                      {isUr ? p.titleUr : p.titleEn}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 shrink-0">
                      {p.category}
                    </span>
                  </div>
                  <p className="text-[11px] font-mono text-emerald-400/90 break-all">{p.url}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCurrentRoute(p.id)}
                    className="flex-1 px-3 py-1.5 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/40 text-rose-200 text-xs font-semibold flex items-center justify-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>{isUr ? 'صفحہ کھولیں' : 'Open Page'}</span>
                  </button>
                  <button
                    onClick={() => copyText(p.url, `page-${p.id}`)}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1"
                  >
                    {copiedKey === `page-${p.id}` ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{isUr ? 'کاپی' : 'Copy'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 3: DISCOVERY, SEO & PWA */}
        {activeTab === 'discovery' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-5 space-y-3">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Code2 className="w-4 h-4 text-emerald-400" />
                <span>{isUr ? 'API ڈسکوری اور سیکیورٹی فائلیں' : 'API Discovery & Well-Known Files'}</span>
              </h2>
              <div className="space-y-2.5">
                {(linksData?.discovery || []).map((item) => (
                  <div key={item.id} className="rounded-xl bg-slate-950 border border-slate-800 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white">{item.label}</div>
                      <div className="text-[11px] font-mono text-emerald-400 break-all">{item.url}</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <a
                        href={safeExternalHref(item.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-white flex items-center gap-1"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>Open</span>
                      </a>
                      <button
                        onClick={() => copyText(item.url, `disc-${item.id}`)}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-slate-200"
                      >
                        {copiedKey === `disc-${item.id}` ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-5 space-y-3">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Globe className="w-4 h-4 text-amber-400" />
                <span>{isUr ? 'SEO، Sitemap، AdSense اور PWA لنکس' : 'SEO, Sitemap, AdSense & PWA Links'}</span>
              </h2>
              <div className="space-y-2.5">
                {(linksData?.seoAndPwa || []).map((item) => (
                  <div key={item.id} className="rounded-xl bg-slate-950 border border-slate-800 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white">{item.label}</div>
                      <div className="text-[11px] font-mono text-amber-300 break-all">{item.url}</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <a
                        href={safeExternalHref(item.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-white flex items-center gap-1"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>Open</span>
                      </a>
                      <button
                        onClick={() => copyText(item.url, `seo-${item.id}`)}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-slate-200"
                      >
                        {copiedKey === `seo-${item.id}` ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {httpsStatus && (
              <div className="lg:col-span-2 rounded-2xl bg-slate-900/70 border border-slate-800 p-5 space-y-3">
                <h2 className="text-sm font-bold text-white flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>{isUr ? 'لائیو HTTPS اور سیکیورٹی ہیڈرز کی صورتحال' : 'Live HTTPS & Security Transport Report'}</span>
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <div className="text-slate-400 mb-1">Transport Mode</div>
                    <div className="font-bold text-emerald-300">{httpsStatus.transportMode}</div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <div className="text-slate-400 mb-1">HTTP → HTTPS Redirect</div>
                    <div className="font-bold text-white">{httpsStatus.redirectEnforcement}</div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <div className="text-slate-400 mb-1">HSTS Policy</div>
                    <div className="font-mono font-bold text-slate-200">{httpsStatus.hstsPolicy}</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
