import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  X,
  Crown,
  Check,
  Wallet,
  Sparkles,
  Zap,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';

export const PlanUpgradeModal: React.FC = () => {
  const {
    isUpgradeModalOpen,
    setIsUpgradeModalOpen,
    upgradeFeatureLabel,
    user,
    wallet,
    currency,
    language,
    activatePlan,
    upgradeWithWallet,
    setCurrentRoute,
  } = useApp();

  const [feedback, setFeedback] = useState<{ success: boolean; message: string } | null>(null);
  const isUr = language === 'ur';

  if (!isUpgradeModalOpen) return null;

  const formatPrice = (usd: number) =>
    currency === 'PKR' ? `Rs ${(usd * 280).toLocaleString()}` : `$${usd}`;

  const handleWalletUpgrade = (tier: 'Pro' | 'Enterprise', priceUSD: number, credits: number) => {
    const res = upgradeWithWallet(tier, priceUSD, credits);
    setFeedback(res);
    if (res.success) {
      setTimeout(() => {
        setFeedback(null);
        setIsUpgradeModalOpen(false);
      }, 1500);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-3xl rounded-3xl bg-slate-900 border border-rose-500/40 p-6 sm:p-8 text-slate-100 shadow-2xl space-y-6 my-8">
        <button
          type="button"
          onClick={() => {
            setFeedback(null);
            setIsUpgradeModalOpen(false);
          }}
          className="absolute top-4 right-4 p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-bold">
            <Crown className="w-3.5 h-3.5" />
            <span>{isUr ? 'مفت اور پرو پیڈ پلانز' : 'Free & Pro Paid Access'}</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-white">
            {upgradeFeatureLabel
              ? isUr
                ? `"${upgradeFeatureLabel}" کے لیے پرو پلان منتخب کریں`
                : `Unlock "${upgradeFeatureLabel}" with Pro Paid`
              : isUr
              ? 'اپنا پلان منتخب کریں (Free یا Pro Paid)'
              : 'Choose Your Zaynoor Plan (Free & Pro Paid)'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-400">
            {isUr
              ? `موجودہ پلان: ${user.tier} • والٹ بیلنس: ${formatPrice(wallet.availableBalance)}`
              : `Active Tier: ${user.tier} • Available Wallet Balance: ${formatPrice(wallet.availableBalance)}`}
          </p>
        </div>

        {feedback && (
          <div
            className={`p-3.5 rounded-2xl border text-xs font-semibold flex items-center gap-2 ${
              feedback.success
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                : 'bg-rose-500/15 border-rose-500/40 text-rose-200'
            }`}
          >
            {feedback.success ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Free Tier */}
          <div className="rounded-2xl bg-slate-950 border border-slate-800 p-5 flex flex-col justify-between space-y-4">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                FREE
              </span>
              <h3 className="text-lg font-extrabold text-white mt-2">
                {isUr ? 'اسٹارٹر فری' : 'Starter Free'}
              </h3>
              <p className="text-2xl font-black text-white mt-1">{formatPrice(0)}</p>
              <ul className="mt-4 space-y-2 text-xs text-slate-300">
                <li className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>{isUr ? 'HD پکس جنریشن و ایڈیٹنگ' : 'HD Pix Creation & Editor'}</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>{isUr ? 'تمام 70+ ٹولز تک بنیادی رسائی' : '70+ Tools Standard Access'}</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>{isUr ? '1-3 منٹ ویڈیو + مفت کمائی' : '1-3m Video + Free Earning'}</span>
                </li>
              </ul>
            </div>
            <button
              type="button"
              onClick={() => {
                activatePlan('Free', 1000);
                setIsUpgradeModalOpen(false);
              }}
              className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 transition-colors cursor-pointer"
            >
              {user.tier === 'Free'
                ? isUr
                  ? 'موجودہ فعال'
                  : 'Currently Active'
                : isUr
                ? 'فری موڈ پر جائیں'
                : 'Switch to Free'}
            </button>
          </div>

          {/* Pro Paid */}
          <div className="rounded-2xl bg-gradient-to-b from-rose-950/60 to-slate-950 border-2 border-rose-500 p-5 flex flex-col justify-between space-y-4 shadow-xl shadow-rose-950/40">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-rose-600 text-white">
                PRO PAID
              </span>
              <h3 className="text-lg font-extrabold text-white mt-2">
                {isUr ? 'کریئیٹر پرو' : 'Creator Pro'}
              </h3>
              <p className="text-2xl font-black text-white mt-1">
                {formatPrice(29)}
                <span className="text-xs font-normal text-slate-400">/mo</span>
              </p>
              <ul className="mt-4 space-y-2 text-xs text-slate-200">
                <li className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>{isUr ? '4K پکس بغیر واٹر مارک' : '4K Pix + No Watermark'}</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>{isUr ? '20 منٹ تک ویڈیوز + اینڈرائیڈ پروجیکٹ' : '20m Videos + Full Android/Web'}</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>{isUr ? '25,000 کریڈٹس + 30% کمیشن' : '25,000 Credits + 30% Ref Boost'}</span>
                </li>
              </ul>
            </div>
            <button
              type="button"
              onClick={() => handleWalletUpgrade('Pro', 29, 25000)}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-xs font-bold text-white flex items-center justify-center gap-1.5 shadow-lg cursor-pointer"
            >
              <Wallet className="w-3.5 h-3.5" />
              <span>{isUr ? 'والٹ سے ادائیگی ($29)' : 'Pay via Wallet ($29)'}</span>
            </button>
          </div>

          {/* Enterprise Paid */}
          <div className="rounded-2xl bg-slate-950 border border-amber-500/40 p-5 flex flex-col justify-between space-y-4">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                ENTERPRISE
              </span>
              <h3 className="text-lg font-extrabold text-white mt-2">
                {isUr ? 'انٹرپرائز ایلیٹ' : 'Enterprise Elite'}
              </h3>
              <p className="text-2xl font-black text-white mt-1">
                {formatPrice(99)}
                <span className="text-xs font-normal text-slate-400">/mo</span>
              </p>
              <ul className="mt-4 space-y-2 text-xs text-slate-300">
                <li className="flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>{isUr ? '100,000 ترجیحی کریڈٹس' : '100,000 Priority Credits'}</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>{isUr ? 'کسٹم ڈومینز و ایڈسینس پرو' : 'Custom Domains & Pro SEO/GEO'}</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>{isUr ? '40% ایلیٹ ریفرل کمیشن' : '40% Elite Referral Commission'}</span>
                </li>
              </ul>
            </div>
            <button
              type="button"
              onClick={() => handleWalletUpgrade('Enterprise', 99, 100000)}
              className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-xs font-bold text-white flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Wallet className="w-3.5 h-3.5" />
              <span>{isUr ? 'والٹ سے ادائیگی ($99)' : 'Pay via Wallet ($99)'}</span>
            </button>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          <button
            type="button"
            onClick={() => {
              setIsUpgradeModalOpen(false);
              setCurrentRoute('wallet');
            }}
            className="text-emerald-400 hover:underline font-bold flex items-center gap-1 cursor-pointer"
          >
            <Wallet className="w-3.5 h-3.5" />
            <span>
              {isUr
                ? 'والٹ میں رقم جمع کروائیں (EasyPaisa / JazzCash / USDT)'
                : 'Deposit to Wallet (EasyPaisa / JazzCash / USDT)'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsUpgradeModalOpen(false);
              setCurrentRoute('pricing');
            }}
            className="text-rose-400 hover:underline font-bold flex items-center gap-1 cursor-pointer"
          >
            <span>{isUr ? 'مکمل موازنہ دیکھیں' : 'Compare Full Free vs Pro Matrix'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
