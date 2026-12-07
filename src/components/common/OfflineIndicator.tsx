import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { useApp } from '../../context/AppContext';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const { language } = useApp();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:max-w-md z-50 flex items-center gap-3 px-4 py-3 rounded-2xl bg-amber-950/95 border border-amber-500/40 text-amber-100 shadow-2xl backdrop-blur-md"
    >
      <div className="p-2 rounded-xl bg-amber-500/20 text-amber-300 shrink-0">
        <WifiOff className="w-4 h-4" />
      </div>
      <div className="text-xs leading-relaxed">
        <p className="font-bold text-amber-200">
          {language === 'ur' ? 'آپ اس وقت آف لائن ہیں' : "You're currently offline"}
        </p>
        <p className="text-amber-100/80">
          {language === 'ur'
            ? 'کیش شدہ صفحات دستیاب ہیں۔ انٹرنیٹ آتے ہی اے آئی اور والٹ سنک ہو جائیں گے۔'
            : 'Cached pages stay available. AI tools & wallet sync automatically once reconnected.'}
        </p>
      </div>
    </div>
  );
};
