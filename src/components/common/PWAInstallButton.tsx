import React, { useState } from 'react';
import { Download, Smartphone, Share, PlusSquare, X, Check, Copy, Chrome } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { useApp } from '../../context/AppContext';

interface PWAInstallButtonProps {
  compact?: boolean;
  fullWidth?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
  fullWidth = false,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const { language } = useApp();
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  // Never show install prompts once running inside an installed standalone app
  if (isInstalled) return null;

  const isUrdu = language === 'ur';

  const handleAction = async () => {
    if (isInstallable) {
      const outcome = await install();
      if (outcome === 'unavailable') {
        setShowGuideModal(true);
      }
      return;
    }
    setShowGuideModal(true);
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2500);
    } catch {
      setCopiedUrl(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleAction}
        className={`flex items-center justify-center gap-1.5 rounded-xl font-bold text-xs transition-all cursor-pointer ${
          fullWidth ? 'w-full px-3 py-2.5' : compact ? 'px-2.5 py-1.5' : 'px-3 py-1.5'
        } bg-gradient-to-r from-rose-600/90 to-red-700/90 hover:from-rose-500 hover:to-red-600 text-white border border-rose-400/30 shadow-md shadow-rose-900/30`}
        title={isUrdu ? 'زے نور اے آئی ایپ انسٹال کریں' : 'Install Zaynoor AI App'}
      >
        {isIOS ? (
          <Smartphone className="w-3.5 h-3.5 shrink-0" />
        ) : (
          <Download className="w-3.5 h-3.5 shrink-0" />
        )}
        <span className={compact ? 'hidden md:inline' : ''}>
          {isUrdu ? 'ایپ انسٹال' : 'Install App'}
        </span>
      </button>

      {showGuideModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={isUrdu ? 'ایپ انسٹالیشن گائیڈ' : 'Install Zaynoor AI App'}
        >
          <div className="relative w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700/80 p-6 text-slate-100 shadow-2xl space-y-5">
            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white transition-colors"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3">
              <img
                src="/pwa-192x192.png"
                alt="Zaynoor AI App Icon"
                className="w-12 h-12 rounded-xl border border-rose-500/40 shadow-md shrink-0"
              />
              <div>
                <h3 className="text-base font-extrabold text-white">
                  {isUrdu ? 'زے نور اے آئی موبائل و ڈیسک ٹاپ ایپ' : 'Install Zaynoor AI App'}
                </h3>
                <p className="text-xs text-slate-400">
                  {isUrdu
                    ? 'بغیر براؤزر بار کے تیز رفتار فل اسکرین ایپ حاصل کریں'
                    : 'Fast, full-screen standalone app for Android, iOS & Desktop'}
                </p>
              </div>
            </div>

            {isIOS ? (
              <div className="space-y-3 rounded-xl bg-slate-950/80 border border-slate-800 p-4 text-xs">
                <p className="font-bold text-rose-400">
                  {isUrdu ? 'آئی فون / آئی پیڈ (Safari) پر انسٹال طریقہ:' : 'Install on iPhone / iPad (Safari):'}
                </p>
                <div className="flex items-start gap-2.5 text-slate-300">
                  <Share className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                  <span>
                    {isUrdu
                      ? '1. سفاری کے نیچے یا اوپر "Share" بٹن پر ٹیپ کریں۔'
                      : '1. Tap the Share button in Safari.'}
                  </span>
                </div>
                <div className="flex items-start gap-2.5 text-slate-300">
                  <PlusSquare className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    {isUrdu
                      ? '2. فہرست میں "Add to Home Screen" منتخب کریں اور Add دبائیں۔'
                      : '2. Scroll down and tap "Add to Home Screen", then tap Add.'}
                  </span>
                </div>
              </div>
            ) : (
              <div className="space-y-3 rounded-xl bg-slate-950/80 border border-slate-800 p-4 text-xs">
                <p className="font-bold text-rose-400">
                  {isUrdu ? 'اینڈرائیڈ، کروم اور ڈیسک ٹاپ پر انسٹال طریقہ:' : 'Install on Android, Chrome & Edge:'}
                </p>
                <div className="flex items-start gap-2.5 text-slate-300">
                  <Chrome className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    {isUrdu
                      ? '1. اگر آپ پری ویو ونڈو میں ہیں تو ایپ لنک کاپی کر کے براہ راست Chrome/Edge ٹیب میں کھولیں۔'
                      : '1. If viewing inside an embedded preview, open the app URL directly in Chrome, Edge, or Safari.'}
                  </span>
                </div>
                <div className="flex items-start gap-2.5 text-slate-300">
                  <Download className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>
                    {isUrdu
                      ? '2. ایڈریس بار کے انسٹال آئیکن یا مینیو (⋮) میں "Install Zaynoor AI" پر کلک کریں۔'
                      : '2. Click the Install icon in the address bar or open browser menu (⋮) -> "Install app".'}
                  </span>
                </div>
              </div>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyUrl}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-white transition-colors cursor-pointer"
              >
                {copiedUrl ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span>{isUrdu ? 'لنک کاپی ہو گیا' : 'App Link Copied'}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-rose-400" />
                    <span>{isUrdu ? 'ایپ لنک کاپی کریں' : 'Copy App Link'}</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-bold text-white transition-colors cursor-pointer"
              >
                {isUrdu ? 'بند کریں' : 'Done'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
