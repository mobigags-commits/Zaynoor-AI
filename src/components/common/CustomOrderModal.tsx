import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { X, Send, CheckCircle2, Briefcase, DollarSign, Calendar, Sparkles } from 'lucide-react';

interface CustomOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CustomOrderModal: React.FC<CustomOrderModalProps> = ({ isOpen, onClose }) => {
  const { language } = useApp();
  const [customerName, setCustomerName] = useState('');
  const [email, setEmail] = useState('');
  const [projectType, setProjectType] = useState('AI Website');
  const [budget, setBudget] = useState('$500 - $1,500');
  const [timeline, setTimeline] = useState('1 - 2 Weeks');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedOrder, setSubmittedOrder] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName || !email || !details) {
      setError(language === 'ur' ? 'تمام ضروری خانے پر کریں' : 'Please complete all required fields.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          email,
          projectType,
          budget,
          timeline,
          details: `Timeline: ${timeline} • Details: ${details}`,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to submit order');

      setSubmittedOrder(data.order);
    } catch (err: any) {
      setError(err.message || 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setSubmittedOrder(null);
    setCustomerName('');
    setEmail('');
    setDetails('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto">
        {/* Background glow */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-rose-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-rose-600 to-red-600 flex items-center justify-center text-white shadow-lg shadow-rose-600/30">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">
                {language === 'ur' ? 'پروجیکٹ آرڈر / کسٹم حل بک کریں' : 'Book Custom Project & AI Solution'}
              </h3>
              <p className="text-xs text-slate-400">
                {language === 'ur' ? 'ہمارے سینئر انجینئرز 2 گھنٹوں میں جائزہ لیں گے' : 'Direct dispatch to Zaynoor AI engineering team with SLA guarantee'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {submittedOrder ? (
          <div className="py-10 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto border border-emerald-500/30">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <h4 className="text-xl font-extrabold text-white">
              {language === 'ur' ? 'آرڈر کامیابی سے ڈیٹا بیس میں محفوظ ہوگیا' : 'Order Recorded in Production Database!'}
            </h4>
            <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 text-left max-w-md mx-auto space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Order ID:</span>
                <span className="font-mono text-rose-400 font-bold">{submittedOrder.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Customer:</span>
                <span className="text-white font-medium">{submittedOrder.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Project Type:</span>
                <span className="text-white font-medium">{submittedOrder.projectType}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Budget:</span>
                <span className="text-emerald-400 font-bold">{submittedOrder.budget}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Status:</span>
                <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-semibold uppercase text-[10px]">
                  {submittedOrder.status}
                </span>
              </div>
            </div>
            <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
              {language === 'ur'
                ? 'ایک پروجیکٹ لیڈ آپ کے فراہم کردہ ای میل پر جلد رابطہ کرے گا۔ ایڈمن پینل میں یہ ریکارڈ لائیو ہے۔'
                : 'Your requirement specifications have been synced to the database. A senior engineer will email you within 2 business hours.'}
            </p>
            <button
              onClick={handleReset}
              className="mt-4 px-6 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 text-white font-semibold text-xs shadow-lg shadow-rose-600/30 hover:opacity-95"
            >
              Done & Close
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && (
              <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-xs text-rose-300">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  {language === 'ur' ? 'آپ کا نام' : 'Your Name *'}
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Tariq Khan"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-rose-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  {language === 'ur' ? 'ای میل ایڈریس' : 'Work Email *'}
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tariq@enterprise.com"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-rose-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  {language === 'ur' ? 'پروجیکٹ کی قسم' : 'Project Category'}
                </label>
                <select
                  value={projectType}
                  onChange={(e) => setProjectType(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-rose-500 cursor-pointer"
                >
                  <option value="AI Website">AI Full-Stack Website</option>
                  <option value="Android App">Native Android App (Compose)</option>
                  <option value="Long-Form Video">20-Min Video Studio Pipeline</option>
                  <option value="Enterprise AI Agent">Autonomous AI Agent</option>
                  <option value="SEO & GEO Growth">SEO / GEO / AEO Audit</option>
                  <option value="Custom Software">Custom Enterprise Software</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  {language === 'ur' ? 'بجٹ' : 'Budget Estimate'}
                </label>
                <select
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-rose-500 cursor-pointer"
                >
                  <option value="$250 - $500">$250 - $500 (Starter)</option>
                  <option value="$500 - $1,500">$500 - $1,500 (Professional)</option>
                  <option value="$1,500 - $5,000">$1,500 - $5,000 (Scale Enterprise)</option>
                  <option value="$5,000+">$5,000+ (Custom Architecture)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  {language === 'ur' ? 'مدت' : 'Target Timeline'}
                </label>
                <select
                  value={timeline}
                  onChange={(e) => setTimeline(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-rose-500 cursor-pointer"
                >
                  <option value="3 - 5 Days">3 - 5 Days (Sprint)</option>
                  <option value="1 - 2 Weeks">1 - 2 Weeks (Standard)</option>
                  <option value="3 - 4 Weeks">3 - 4 Weeks (Comprehensive)</option>
                  <option value="Ongoing Partnership">Ongoing Retainer</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                {language === 'ur' ? 'پروجیکٹ کی ضروریات اور تفصیلات' : 'Project Requirements & Specifications *'}
              </label>
              <textarea
                required
                rows={4}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Describe your target audience, integrations (e.g. Payment, Auth, AI Models), branding, or special features..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-rose-500 resize-none"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl bg-slate-800 text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-700 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-rose-600/30 transition-all disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                <span>{submitting ? 'Submitting to Database...' : 'Submit Order & Request Quote'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
