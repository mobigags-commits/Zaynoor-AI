import React from 'react';
import { useApp } from '../../context/AppContext';
import { Crown, CheckCircle2, Sparkles, ArrowUpRight } from 'lucide-react';

interface PlanTierBannerProps {
  freeSummaryEn: string;
  freeSummaryUr: string;
  proSummaryEn: string;
  proSummaryUr: string;
  featureLabel?: string;
}

export const PlanTierBanner: React.FC<PlanTierBannerProps> = ({
  freeSummaryEn,
  freeSummaryUr,
  proSummaryEn,
  proSummaryUr,
  featureLabel,
}) => {
  const { user, isPro, language, openUpgradeModal } = useApp();
  const isUr = language === 'ur';

  return (
    <div className="rounded-2xl bg-slate-900/75 border border-slate-800 p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
        <div
          className={`rounded-xl px-3.5 py-2.5 border text-xs ${
            !isPro
              ? 'bg-emerald-950/35 border-emerald-500/40 text-emerald-100'
              : 'bg-slate-950/60 border-slate-800 text-slate-300'
          }`}
        >
          <div className="flex items-center gap-1.5 font-bold mb-0.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>{isUr ? 'مفت فیچرز (Free Mode)' : 'Free Mode Included'}</span>
            {!isPro && (
              <span className="ml-auto px-1.5 py-0.5 rounded text-[9px] bg-emerald-500/20 text-emerald-300 font-black">
                ACTIVE
              </span>
            )}
          </div>
          <p className="text-[11px] opacity-85">{isUr ? freeSummaryUr : freeSummaryEn}</p>
        </div>

        <div
          className={`rounded-xl px-3.5 py-2.5 border text-xs ${
            isPro
              ? 'bg-rose-950/45 border-rose-500/50 text-rose-100'
              : 'bg-slate-950/60 border-slate-800 text-slate-300'
          }`}
        >
          <div className="flex items-center gap-1.5 font-bold mb-0.5">
            <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>{isUr ? 'پرو پیڈ فیچرز (Pro Paid)' : 'Pro Paid Superpowers'}</span>
            {isPro && (
              <span className="ml-auto px-1.5 py-0.5 rounded text-[9px] bg-rose-500/30 text-rose-200 font-black">
                {user.tier.toUpperCase()}
              </span>
            )}
          </div>
          <p className="text-[11px] opacity-85">{isUr ? proSummaryUr : proSummaryEn}</p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => openUpgradeModal(featureLabel)}
        className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shrink-0 transition-all cursor-pointer ${
          isPro
            ? 'bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200'
            : 'bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white shadow-lg shadow-rose-900/30'
        }`}
      >
        <Sparkles className="w-3.5 h-3.5" />
        <span>
          {isPro
            ? isUr
              ? 'پلان تبدیل کریں'
              : 'Manage Plan'
            : isUr
            ? 'پرو پیڈ اپ گریڈ'
            : 'Unlock Pro Paid'}
        </span>
        <ArrowUpRight className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
