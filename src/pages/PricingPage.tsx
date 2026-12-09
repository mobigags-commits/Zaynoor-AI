import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { SEOHead } from '../components/common/SEOHead';
import { AdBanner } from '../components/layout/AdBanner';
import {
  Check,
  Zap,
  ArrowRight,
  Wallet,
  Crown,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';

export const PricingPage: React.FC = () => {
  const {
    language,
    setCurrentRoute,
    user,
    activatePlan,
    upgradeWithWallet,
    wallet,
    currency,
  } = useApp();
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('annual');
  const [planNotice, setPlanNotice] = useState<{ success: boolean; text: string } | null>(null);
  const isUr = language === 'ur';

  const formatMoney = (usd: number) =>
    currency === 'PKR' ? `Rs ${(usd * 280).toLocaleString()}` : `$${usd}`;

  const plans = [
    {
      id: 'free',
      nameEn: 'Starter Free',
      nameUr: 'اسٹارٹر مفت',
      priceMonthly: 0,
      priceAnnual: 0,
      descEn: 'Use all 70+ AI tools, Pix creation, web/app starters & zero-investment earning free.',
      descUr: 'تمام 70+ اے آئی ٹولز، ایچ ڈی تصاویر اور بغیر سرمایہ کمائی بالکل مفت استعمال کریں۔',
      credits: '1,000 credits/mo',
      bonusCredits: 1000,
      featuresEn: [
        'AI Chat (Gemini 3.5 Flash Lite) + Voice TTS/STT',
        'AI Pix Studio (HD 1024px, Filters, Logo, Poster, BG Cutout)',
        'Single-Page Website & Android Compose Starter',
        '1 to 3-Minute Video Storyboard Generation',
        'Zero-Investment Earning ($2.50 Daily + 15% Ref)',
      ],
      featuresUr: [
        'اے آئی چیٹ و صوتی گفتگو (مفت)',
        'پکس اسٹوڈیو (HD 1024px، لوگو، تھمب نیل، فوٹو ایڈیٹر)',
        'ویب سائٹ بلڈر اور اینڈرائیڈ اسٹارٹر کوڈ',
        '1 سے 3 منٹ تک ویڈیو اسٹوری بورڈ',
        'مفت کمائی ($2.50 روزانہ + 15% ریفرل)',
      ],
      ctaEn: 'Activate Free Plan',
      ctaUr: 'مفت پلان فعال کریں',
      popular: false,
    },
    {
      id: 'pro',
      nameEn: 'Creator Pro (Paid)',
      nameUr: 'کریئیٹر پرو (پیڈ)',
      priceMonthly: 29,
      priceAnnual: 22,
      descEn: 'Unlock 4K watermark-free Pix, 20-min video pipelines, full exports & boosted earnings.',
      descUr: '4K تصاویر بغیر واٹر مارک، 20 منٹ ویڈیوز، مکمل کوڈ ڈاؤن لوڈ اور 30% کمیشن حاصل کریں۔',
      credits: '25,000 credits/mo',
      bonusCredits: 25000,
      featuresEn: [
        'Gemini 4 Hydrogen Deep Reasoning across 70+ Tools',
        '4K Ultra HD Pix, Zero Watermark & Transparent PNG Logos',
        'Full Multi-File Android Compose + Website Vercel Deploy',
        '5, 10, 15 & 20-Minute Cinematic Long Videos + Bilingual Voice',
        'Full SEO, GEO & AEO Compliance Reports',
        '30% Lifetime Affiliate Commission + 0% Cashout Fee',
      ],
      featuresUr: [
        'تمام 70+ ٹولز میں پرو ڈیپ ریزننگ (Gemini 4 Hydrogen)',
        '4K الٹرا ایچ ڈی پکس، بغیر واٹر مارک اور ٹرانسپیرنٹ لوگو',
        'مکمل اینڈرائیڈ پروجیکٹ و 1 کلک ورسل ہوسٹنگ',
        '5 سے 20 منٹ کی سنیماٹک ویڈیوز اردو/انگریزی وائس کے ساتھ',
        'مکمل ایس ای او، GEO اور AEO رپورٹس',
        '30% لائف ٹائم ریفرل کمیشن اور 0% کیش آؤٹ فیس',
      ],
      ctaEn: 'Pay via Wallet',
      ctaUr: 'والٹ سے خریدیں',
      popular: true,
    },
    {
      id: 'enterprise',
      nameEn: 'Enterprise Elite (Paid)',
      nameUr: 'انٹرپرائز ایلیٹ (پیڈ)',
      priceMonthly: 99,
      priceAnnual: 79,
      descEn: 'Full agency autonomy, 100k credits, custom domains & 40% partner revenue share.',
      descUr: 'بڑی ٹیموں اور ایجنسیوں کے لیے 100,000 کریڈٹس، کسٹم ڈومین اور 40% پارٹنر شیئر۔',
      credits: '100,000 credits/mo',
      bonusCredits: 100000,
      featuresEn: [
        '100,000 Priority Monthly Credits & Unlimited Projects',
        'Unlimited Custom Vercel Domains & White-Label Exports',
        'Priority Long-Form Video & Batch Pix Rendering',
        '40% Elite Affiliate Tier + AdSense Yield Priority',
        'Dedicated Owner Governance & Team RBAC Suite',
      ],
      featuresUr: [
        '100,000 ترجیحی ماہانہ کریڈٹس اور لامحدود پروجیکٹس',
        'کسٹم ورسل ڈومینز اور وائٹ لیبل ایکسپورٹ',
        'ترجیحی 20 منٹ ویڈیو اور 4K پکس رینڈرنگ',
        '40% ایلیٹ ریفرل کمیشن + ایڈسینس ترجیح',
        'مکمل ایڈمن و ٹیم مینجمنٹ کنٹرولز',
      ],
      ctaEn: 'Pay via Wallet',
      ctaUr: 'والٹ سے خریدیں',
      popular: false,
    },
  ];

  const comparisonRows = [
    {
      featureEn: 'AI Pix & Design Studio (Images, Logos, Posters, BG)',
      featureUr: 'پکس اور امیج اسٹوڈیو (تصویر، لوگو، پوسٹر، بیک گراؤنڈ)',
      freeEn: 'HD 1024px • Standard Ratios • Zaynoor Free Badge',
      freeUr: 'HD 1024px • بنیادی سائز • فری بیج',
      proEn: '4K Ultra HD • No Watermark • 21:9 • Transparent PNG',
      proUr: '4K الٹرا HD • بغیر واٹر مارک • ٹرانسپیرنٹ PNG',
    },
    {
      featureEn: 'AI Chat & 70+ Neural Tools',
      featureUr: 'اے آئی چیٹ اور تمام 70+ ٹولز',
      freeEn: 'Fast Mode (1,000 credits/mo) + Voice TTS/STT',
      freeUr: 'فاسٹ موڈ (1,000 کریڈٹس) + صوتی سہولت',
      proEn: 'Gemini 4 Hydrogen Deep Reasoning (25k–100k credits)',
      proUr: 'پرو ڈیپ ریزننگ (25,000 تا 100,000 کریڈٹس)',
    },
    {
      featureEn: 'Website & Android Jetpack Compose Builder',
      featureUr: 'ویب سائٹ اور اینڈرائیڈ ایپ بلڈر',
      freeEn: 'Single-Page HTML & Starter Compose Preview',
      freeUr: 'بنیادی ویب پیج و اینڈرائیڈ اسٹارٹر',
      proEn: 'Full Multi-File Exports + 1-Click Vercel Production',
      proUr: 'مکمل پروجیکٹ فائلز + ورسل پروڈکشن ڈیپلائے',
    },
    {
      featureEn: 'Long Video Studio',
      featureUr: 'لانگ ویڈیو اسٹوڈیو',
      freeEn: 'Up to 1m & 3m Videos',
      freeUr: '1 اور 3 منٹ تک کی ویڈیوز',
      proEn: '5m, 10m, 15m & 20m Cinematic + Bilingual Audio',
      proUr: '5 تا 20 منٹ سنیماٹک ویڈیو + دوہری آواز',
    },
    {
      featureEn: 'Zero-Investment Earning & Wallet Cashout',
      featureUr: 'بغیر سرمایہ کاری کمائی اور والٹ کیش آؤٹ',
      freeEn: '$2.50 Daily Bonus + 15% Affiliate Commission',
      freeUr: 'روزانہ $2.50 بونس + 15% ریفرل کمیشن',
      proEn: '30%–40% Pro Commission + Zero Fee Priority Payouts',
      proUr: '30% تا 40% کمیشن + فوری 0% فیس کیش آؤٹ',
    },
  ];

  const handlePlanSelect = (plan: (typeof plans)[number], price: number) => {
    if (plan.id === 'free') {
      activatePlan('Free', 1000);
      setPlanNotice({
        success: true,
        text: isUr
          ? 'اسٹارٹر مفت پلان فعال کر دیا گیا (1,000 کریڈٹس)۔'
          : 'Starter Free plan activated with 1,000 monthly credits.',
      });
      return;
    }

    const res = upgradeWithWallet(
      plan.id === 'enterprise' ? 'Enterprise' : 'Pro',
      price,
      plan.bonusCredits
    );
    setPlanNotice({ success: res.success, text: res.message });
  };

  return (
    <div className="flex-1 flex flex-col min-h-[calc(100vh-4rem)] bg-slate-950 text-slate-100 p-4 sm:p-8">
      <SEOHead
        title={isUr ? 'مفت اور پرو پیڈ پلانز — زینور اے آئی' : 'Free & Pro Paid Plans — Zaynoor AI'}
        description="Complete Free and Pro Paid tiers across every Zaynoor AI tool including 4K Pix studio, 20-minute video generator, website & Android builders, and wallet payouts."
      />

      <div className="max-w-7xl mx-auto w-full space-y-12">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-600/20 text-rose-300 border border-rose-500/30 text-xs font-semibold mb-3">
            <Crown className="w-3.5 h-3.5 text-amber-400" />
            <span>{isUr ? 'ہر فیچر مفت (Free) اور پرو پیڈ (Pro Paid) میں دستیاب' : 'Every Platform Capability in Free & Pro Paid'}</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-white mb-4">
            {isUr ? 'مفت شروع کریں یا پرو پیڈ میں اپ گریڈ کریں' : 'Free for Everyone. Pro Paid for Creators.'}
          </h1>
          <p className="text-sm sm:text-base text-slate-400 mb-6">
            {isUr
              ? `موجودہ پلان: ${user.tier} • والٹ بیلنس: ${formatMoney(wallet.availableBalance)} — آپ اپنے والٹ بیلنس یا ایزی پیسہ/جیز کیش سے پرو پلان لے سکتے ہیں۔`
              : `Active Tier: ${user.tier} • Wallet Balance: ${formatMoney(wallet.availableBalance)} — Upgrade directly from your Wallet or deposit via EasyPaisa, JazzCash & USDT.`}
          </p>

          {/* Billing Cycle Toggle */}
          <div className="inline-flex items-center p-1.5 bg-slate-900 border border-slate-800 rounded-2xl text-xs font-semibold">
            <button
              onClick={() => setBillingCycle('monthly')}
              className={`px-5 py-2 rounded-xl transition-all cursor-pointer ${
                billingCycle === 'monthly'
                  ? 'bg-rose-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {isUr ? 'ماہانہ بلنگ' : 'Monthly Billing'}
            </button>
            <button
              onClick={() => setBillingCycle('annual')}
              className={`px-5 py-2 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer ${
                billingCycle === 'annual'
                  ? 'bg-rose-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <span>{isUr ? 'سالانہ بلنگ' : 'Annual Billing'}</span>
              <span className="px-1.5 py-0.2 rounded bg-amber-400 text-slate-950 text-[10px] font-black">
                SAVE 25%
              </span>
            </button>
          </div>
        </div>

        {planNotice && (
          <div
            className={`max-w-3xl mx-auto p-4 rounded-2xl border text-xs sm:text-sm font-semibold flex flex-wrap items-center justify-between gap-3 ${
              planNotice.success
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                : 'bg-rose-500/15 border-rose-500/40 text-rose-200'
            }`}
          >
            <div className="flex items-center gap-2">
              {planNotice.success ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              )}
              <span>{planNotice.text}</span>
            </div>
            <button
              onClick={() => setCurrentRoute('wallet')}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shrink-0 cursor-pointer"
            >
              {isUr ? 'والٹ / ڈپازٹ کھولیں' : 'Open Wallet / Deposit'}
            </button>
          </div>
        )}

        {/* Pricing Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {plans.map((plan) => {
            const price = billingCycle === 'annual' ? plan.priceAnnual : plan.priceMonthly;
            const isActiveTier = user.tier.toLowerCase() === plan.id;
            return (
              <div
                key={plan.id}
                className={`rounded-3xl p-8 flex flex-col justify-between transition-all relative ${
                  plan.popular
                    ? 'bg-gradient-to-b from-slate-900 via-rose-950/40 to-slate-950 border-2 border-rose-500 shadow-2xl shadow-rose-950/50 md:scale-105 z-10'
                    : 'bg-slate-900/60 border border-slate-800'
                }`}
              >
                {plan.popular && (
                  <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-gradient-to-r from-rose-600 to-red-600 text-white text-[10px] font-black uppercase tracking-wider shadow-md">
                    MOST POPULAR PRO
                  </span>
                )}

                <div>
                  <h3 className="text-xl font-bold text-white mb-2">
                    {isUr ? plan.nameUr : plan.nameEn}
                  </h3>
                  <p className="text-xs text-slate-400 mb-6">
                    {isUr ? plan.descUr : plan.descEn}
                  </p>

                  <div className="flex items-baseline gap-1 mb-1">
                    <span className="text-4xl sm:text-5xl font-black text-white">${price}</span>
                    <span className="text-xs text-slate-400">/month</span>
                  </div>
                  <p className="text-xs font-mono text-emerald-400 mb-2">
                    {price > 0 ? `≈ Rs ${(price * 280).toLocaleString()} PKR` : 'Rs 0 Forever'}
                  </p>
                  <p className="text-xs font-semibold text-rose-400 mb-6">{plan.credits}</p>

                  <div className="pt-6 border-t border-slate-800 space-y-3">
                    {(isUr ? plan.featuresUr : plan.featuresEn).map((f, i) => (
                      <div key={i} className="flex items-start gap-2 text-xs text-slate-300">
                        <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-8 space-y-2">
                  <button
                    onClick={() => handlePlanSelect(plan, price)}
                    className={`w-full py-3.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      isActiveTier
                        ? 'bg-emerald-600/30 border border-emerald-500/50 text-emerald-200'
                        : plan.popular
                        ? 'bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white shadow-lg shadow-rose-600/30'
                        : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                    }`}
                  >
                    {plan.id !== 'free' && <Wallet className="w-3.5 h-3.5" />}
                    <span>
                      {isActiveTier
                        ? isUr
                          ? 'موجودہ فعال پلان'
                          : 'Active Plan'
                        : isUr
                        ? plan.ctaUr
                        : plan.id === 'free'
                        ? plan.ctaEn
                        : `${plan.ctaEn} ($${price})`}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  {plan.id !== 'free' && !isActiveTier && (
                    <button
                      type="button"
                      onClick={() => setCurrentRoute('wallet')}
                      className="w-full py-2 rounded-xl bg-slate-950 hover:bg-slate-900 border border-slate-800 text-[11px] font-semibold text-slate-400 hover:text-emerald-300 transition-colors cursor-pointer"
                    >
                      {isUr ? 'ایزی پیسہ / جیز کیش سے ڈپازٹ کریں' : 'Deposit via EasyPaisa / JazzCash / USDT'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Full Feature Matrix: Free vs Pro Paid */}
        <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-white">
                {isUr ? 'مکمل فنکشنز کا موازنہ (Free vs Pro Paid)' : 'Complete Platform Matrix: Free vs Pro Paid'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-400">
                {isUr
                  ? 'ویب سائٹ کے ہر حصے میں مفت اور پرو پیڈ سہولیات کی تفصیل'
                  : 'Transparent comparison across every module in Zaynoor AI'}
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold">
              {isUr ? 'والٹ بیلنس سے فوری اپ گریڈ' : 'Instant Wallet Upgrade'}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 uppercase">
                  <th className="py-3 px-4">{isUr ? 'سسٹم / فیچر' : 'Platform Module'}</th>
                  <th className="py-3 px-4 text-emerald-400">{isUr ? 'مفت (Starter Free)' : 'Starter Free ($0)'}</th>
                  <th className="py-3 px-4 text-rose-400">{isUr ? 'پرو پیڈ (Creator Pro)' : 'Pro / Enterprise Paid'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {comparisonRows.map((row) => (
                  <tr key={row.featureEn} className="hover:bg-slate-950/50">
                    <td className="py-3.5 px-4 font-bold text-white">
                      {isUr ? row.featureUr : row.featureEn}
                    </td>
                    <td className="py-3.5 px-4 text-slate-300">
                      {isUr ? row.freeUr : row.freeEn}
                    </td>
                    <td className="py-3.5 px-4 text-amber-200 font-semibold">
                      {isUr ? row.proUr : row.proEn}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Ad Placement */}
        <AdBanner placement="inContent" />
      </div>
    </div>
  );
};
