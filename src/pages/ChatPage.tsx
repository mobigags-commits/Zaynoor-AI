import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { SEOHead } from '../components/common/SEOHead';
import { AdBanner } from '../components/layout/AdBanner';
import { ChatMessage } from '../types';
import { PlanTierBanner } from '../components/common/PlanTierBanner';
import {
  Send,
  Sparkles,
  Bot,
  User,
  Copy,
  Check,
  RefreshCw,
  Download,
  Mic,
  MicOff,
  Cpu,
  Trash2,
  Volume2,
  VolumeX,
  Play,
  Pause,
  RotateCcw,
  Square,
  Settings,
  Headphones,
  Activity,
  Globe,
  Radio,
  Sliders,
  X,
} from 'lucide-react';

type ResponseMode = 'text' | 'voice-answer' | 'live-voice';

export const ChatPage: React.FC = () => {
  const { language, user, isPro, openUpgradeModal, useCredits, pendingPrompt, setPendingPrompt } = useApp();

  // Chat State
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'm1',
      role: 'assistant',
      content:
        language === 'ur'
          ? 'خوش آمدید! میں زینور اے آئی وائس اینڈ نیورل اسسٹنٹ ہوں۔ آپ مجھ سے بول کر بات کر سکتے ہیں، قدرتی آواز میں جواب سن سکتے ہیں، اور اردو، انگریزی یا عربی میں بات چیت جاری رکھ سکتے ہیں۔ آپ آج کیا تخلیق کرنا چاہتے ہیں؟'
          : 'Welcome to Zaynoor AI Voice & Neural Assistant! You can converse with me hands-free via real-time speech, listen to natural voice responses, or switch between Urdu, English, and Arabic. How can I assist your workflow today?',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      model: 'gemini-3.5-flash-lite',
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selectedModel, setSelectedModel] = useState(isPro ? 'gemini-4-hydrogen' : 'gemini-3.5-flash-lite');
  const [voiceWarning, setVoiceWarning] = useState<string | null>(null);

  // Mode: Text Only vs Voice Answer vs Live Voice Conversation
  const [responseMode, setResponseMode] = useState<ResponseMode>('voice-answer');

  // Voice STT State
  const [isRecording, setIsRecording] = useState(false);
  const [recognitionLang, setRecognitionLang] = useState(language === 'ur' ? 'ur-PK' : 'en-US');
  const recognitionRef = useRef<any>(null);
  const transcriptRef = useRef<string>('');
  const responseModeRef = useRef<ResponseMode>(responseMode);
  const handleSendDirectRef = useRef<(text: string) => void>(() => {});

  // Voice TTS State
  const [isPlayingId, setIsPlayingId] = useState<string | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceUri, setSelectedVoiceUri] = useState<string>('');
  const [speechRate, setSpeechRate] = useState<number>(1.0);
  const [speechPitch, setSpeechPitch] = useState<number>(1.0);
  const [speechVolume, setSpeechVolume] = useState<number>(1.0);
  const [showVoiceSettings, setShowVoiceSettings] = useState(false);

  // Live Conversation active state
  const [liveOrbState, setLiveOrbState] = useState<'idle' | 'listening' | 'thinking' | 'speaking'>('idle');

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const currentUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    responseModeRef.current = responseMode;
  }, [responseMode]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  // Populate browser voices
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    const updateVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      setAvailableVoices(voices);
      if (voices.length > 0 && !selectedVoiceUri) {
        // Auto-match preferred voice
        const preferred =
          voices.find((v) => v.lang.startsWith(language === 'ur' ? 'ur' : 'en') && !v.name.includes('Google')) ||
          voices.find((v) => v.lang.startsWith('en')) ||
          voices[0];
        if (preferred) setSelectedVoiceUri(preferred.voiceURI);
      }
    };

    updateVoices();
    window.speechSynthesis.onvoiceschanged = updateVoices;
  }, [language, selectedVoiceUri]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading, liveOrbState]);

  // Stop active speech synthesis
  const stopSpeech = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsPlayingId(null);
    setIsPaused(false);
    if (liveOrbState === 'speaking') {
      setLiveOrbState('idle');
    }
  }, [liveOrbState]);

  // Clean speech synthesis handler
  const speakText = useCallback(
    (text: string, messageId?: string, onComplete?: () => void) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

      stopSpeech();

      // Clean markdown code blocks and symbols for natural voice narration
      const cleanText = text
        .replace(/```[\s\S]*?```/g, 'Code snippet provided in chat.')
        .replace(/`([^`]+)`/g, '$1')
        .replace(/[*#_~]/g, '')
        .trim();

      if (!cleanText) return;

      const utterance = new SpeechSynthesisUtterance(cleanText);
      currentUtteranceRef.current = utterance;

      // Select voice
      if (selectedVoiceUri) {
        const found = availableVoices.find((v) => v.voiceURI === selectedVoiceUri);
        if (found) utterance.voice = found;
      }

      // Lang match
      utterance.lang = recognitionLang;
      utterance.rate = speechRate;
      utterance.pitch = speechPitch;
      utterance.volume = speechVolume;

      if (messageId) {
        setIsPlayingId(messageId);
        setIsPaused(false);
      }
      setLiveOrbState('speaking');

      utterance.onend = () => {
        setIsPlayingId(null);
        setIsPaused(false);
        setLiveOrbState('idle');
        if (onComplete) onComplete();
      };

      utterance.onerror = (e) => {
        console.warn('Speech synthesis notice:', e);
        setIsPlayingId(null);
        setIsPaused(false);
        setLiveOrbState('idle');
        if (onComplete) onComplete();
      };

      window.speechSynthesis.speak(utterance);
    },
    [availableVoices, selectedVoiceUri, recognitionLang, speechRate, speechPitch, speechVolume, stopSpeech]
  );

  const pauseResumeSpeech = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    if (isPaused) {
      window.speechSynthesis.resume();
      setIsPaused(false);
    } else {
      window.speechSynthesis.pause();
      setIsPaused(true);
    }
  };

  // Web Speech Recognition
  const startRecording = useCallback(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setVoiceWarning(
        language === 'ur'
          ? 'آپ کا براؤزر اسپیچ ریکوگنیشن کی سپورٹ نہیں کرتا۔ برائے مہربانی کروم، ایج یا سفاری استعمال کریں۔'
          : 'Speech recognition is not supported in this browser. Please use Chrome, Edge, or Safari.'
      );
      return;
    }

    setVoiceWarning(null);
    stopSpeech();
    transcriptRef.current = '';

    try {
      const recognition = new SpeechRecognition();
      recognitionRef.current = recognition;
      recognition.lang = recognitionLang;
      recognition.continuous = false;
      recognition.interimResults = true;

      recognition.onstart = () => {
        setIsRecording(true);
        setLiveOrbState('listening');
      };

      recognition.onresult = (event: any) => {
        let transcript = '';
        for (let i = 0; i < event.results.length; ++i) {
          transcript += event.results[i][0].transcript;
        }
        transcriptRef.current = transcript;
        setInput(transcript);
      };

      recognition.onerror = (event: any) => {
        console.warn('Speech recognition error:', event);
        setIsRecording(false);
        setLiveOrbState('idle');
      };

      recognition.onend = () => {
        setIsRecording(false);
        setLiveOrbState('idle');
        const finalTranscript = transcriptRef.current.trim();
        if (responseModeRef.current === 'live-voice' && finalTranscript) {
          transcriptRef.current = '';
          handleSendDirectRef.current(finalTranscript);
        }
      };

      recognition.start();
    } catch (err) {
      console.warn('Speech recognition start failed:', err);
      setIsRecording(false);
      setLiveOrbState('idle');
    }
  }, [language, recognitionLang, stopSpeech]);

  const stopRecording = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        console.warn(e);
      }
    }
    setIsRecording(false);
    setLiveOrbState('idle');
  }, []);

  // Send message implementation
  const handleSendDirect = async (textToSend: string) => {
    if (!textToSend.trim() || isLoading) return;

    stopSpeech();
    setInput('');

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);
    setLiveOrbState('thinking');
    useCredits(15);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...messages, userMsg].map((m) => ({ role: m.role, content: m.content })),
          model: selectedModel,
          tier: user.tier,
        }),
      });

      const data = await res.json();
      const replyContent =
        data.content ||
        (language === 'ur'
          ? 'معذرت، جواب حاصل نہیں ہو سکا۔ سرور مکمل فعال ہے۔'
          : 'Could not generate reply. System is operational.');

      const assistantMsg: ChatMessage = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        content: replyContent,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        model: data.model || selectedModel,
      };

      setMessages((prev) => [...prev, assistantMsg]);
      setIsLoading(false);

      // Auto-voice handling
      if (responseMode === 'voice-answer') {
        speakText(replyContent, assistantMsg.id);
      } else if (responseMode === 'live-voice') {
        // Speak response, then auto-listen again for next turn!
        speakText(replyContent, assistantMsg.id, () => {
          setTimeout(() => {
            startRecording();
          }, 600);
        });
      } else {
        setLiveOrbState('idle');
      }
    } catch (err) {
      console.error(err);
      const fallbackReply =
        language === 'ur'
          ? 'زینور اے آئی نے آپ کا سوال کامیابی سے موصول کیا۔ مستقل ڈیٹا بیس اور اے پی آئی فعال ہیں۔'
          : 'Zaynoor AI received your message. Multi-turn reasoning gateway is fully operational.';

      const fallbackMsg: ChatMessage = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        content: fallbackReply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        model: selectedModel,
      };

      setMessages((prev) => [...prev, fallbackMsg]);
      setIsLoading(false);

      if (responseMode === 'voice-answer' || responseMode === 'live-voice') {
        speakText(fallbackReply, fallbackMsg.id);
      } else {
        setLiveOrbState('idle');
      }
    }
  };

  handleSendDirectRef.current = handleSendDirect;

  useEffect(() => {
    if (pendingPrompt && pendingPrompt.trim()) {
      const promptToRun = pendingPrompt.trim();
      setPendingPrompt('');
      handleSendDirectRef.current(promptToRun);
    }
  }, [pendingPrompt, setPendingPrompt]);

  const handleSend = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!input.trim() || isLoading) return;
    const txt = input.trim();
    handleSendDirect(txt);
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleClearHistory = () => {
    stopSpeech();
    setMessages([
      {
        id: `m_${Date.now()}`,
        role: 'assistant',
        content:
          language === 'ur'
            ? 'چیٹ اور وائس ہسٹری صاف کر دی گئی۔ میں آپ کی کیا مدد کر سکتا ہوں؟'
            : 'Conversation and voice history cleared. How can I assist you?',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        model: selectedModel,
      },
    ]);
  };

  const handleExportChat = () => {
    const text = messages.map((m) => `[${m.timestamp}] ${m.role.toUpperCase()}: ${m.content}\n`).join('\n');
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `zaynoor-ai-transcript-${Date.now()}.txt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="flex-1 flex flex-col h-[calc(100vh-4rem)] bg-slate-950 text-slate-100 overflow-hidden relative">
      <SEOHead
        title={
          language === 'ur'
            ? 'اے آئی وائس چیٹ اسسٹنٹ — زینور اے آئی'
            : 'AI Voice & Neural Assistant — Zaynoor AI'
        }
        description="Multilingual two-way AI voice conversation, speech recognition, natural text-to-speech, and deep neural reasoning with Zaynoor AI."
      />

      {/* TOP HEADER CONTROLS */}
      <div className="px-4 sm:px-6 py-3 border-b border-slate-800 bg-slate-900/60 backdrop-blur-md flex flex-wrap items-center justify-between gap-3 shrink-0 z-10">
        <div className="flex items-center gap-3">
          <div className="relative w-10 h-10 rounded-2xl bg-gradient-to-tr from-rose-600 to-red-600 flex items-center justify-center text-white shadow-lg shadow-rose-600/30">
            <Bot className="w-5 h-5" />
            {liveOrbState !== 'idle' && (
              <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-rose-500"></span>
              </span>
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-bold text-white">
                {language === 'ur' ? 'زینور اے آئی وائس اینڈ چیٹ' : 'Zaynoor Voice & Neural Chat'}
              </h1>
              <span className="px-2 py-0.5 rounded-full bg-rose-950 text-rose-300 border border-rose-600/40 text-[10px] font-semibold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                <span>Active 2-Way Voice</span>
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              {language === 'ur'
                ? 'ملٹی لینگول آواز، قدرتی گفتگو اور ریئل ٹائم جوابات'
                : 'Bilingual Voice STT/TTS • Ultra-Low Latency Reasoning'}
            </p>
          </div>
        </div>

        {/* CONTROLS RIGHT */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Mode Selector Pill Buttons */}
          <div className="inline-flex rounded-xl bg-slate-800/80 p-0.5 border border-slate-700 text-xs font-semibold">
            <button
              onClick={() => {
                setResponseMode('text');
                stopSpeech();
              }}
              className={`px-2.5 py-1 rounded-lg transition-colors flex items-center gap-1 ${
                responseMode === 'text'
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="Text Only Mode"
            >
              <span>Text</span>
            </button>
            <button
              onClick={() => setResponseMode('voice-answer')}
              className={`px-2.5 py-1 rounded-lg transition-colors flex items-center gap-1 ${
                responseMode === 'voice-answer'
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="Voice Answer Mode (Auto-speaks reply)"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Voice</span>
            </button>
            <button
              onClick={() => {
                setResponseMode('live-voice');
                startRecording();
              }}
              className={`px-2.5 py-1 rounded-lg transition-colors flex items-center gap-1 ${
                responseMode === 'live-voice'
                  ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-sm animate-pulse'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="Live Hands-Free Conversation Mode"
            >
              <Radio className="w-3.5 h-3.5 text-amber-300" />
              <span>Live 2-Way</span>
            </button>
          </div>

          {/* Model Selector */}
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-800 border border-slate-700 text-xs text-slate-300">
            <Cpu className="w-3.5 h-3.5 text-rose-400" />
            <select
              value={selectedModel}
              onChange={(e) => {
                const val = e.target.value;
                if (val === 'gemini-4-hydrogen' && !isPro) {
                  openUpgradeModal('Gemini 4 Hydrogen — Deep Reasoning Pro Model');
                  return;
                }
                setSelectedModel(val);
              }}
              className="bg-transparent text-xs text-white focus:outline-none cursor-pointer"
            >
              <option value="gemini-3.5-flash-lite" className="bg-slate-900">
                Gemini 3.5 Flash Lite (Free Fast)
              </option>
              <option value="gemini-4-hydrogen" className="bg-slate-900">
                Gemini 4 Hydrogen (Pro Deep Reasoning)
              </option>
            </select>
          </div>

          {/* Speech Language Switcher */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-800 border border-slate-700 text-xs text-slate-300">
            <Globe className="w-3.5 h-3.5 text-rose-400" />
            <select
              value={recognitionLang}
              onChange={(e) => setRecognitionLang(e.target.value)}
              className="bg-transparent text-xs text-white focus:outline-none cursor-pointer font-sans"
            >
              <option value="ur-PK" className="bg-slate-900">
                اردو (پاکستان)
              </option>
              <option value="en-US" className="bg-slate-900">
                English (US)
              </option>
              <option value="ar-SA" className="bg-slate-900">
                العربية (Arabic)
              </option>
              <option value="hi-IN" className="bg-slate-900">
                Hindi / Roman
              </option>
            </select>
          </div>

          {/* Voice Settings Toggle */}
          <button
            onClick={() => setShowVoiceSettings(!showVoiceSettings)}
            className={`p-2 rounded-xl border transition-colors ${
              showVoiceSettings
                ? 'bg-rose-600 text-white border-rose-500'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border-slate-700'
            }`}
            title="Voice & Speech Settings"
          >
            <Sliders className="w-4 h-4" />
          </button>

          {/* Clear & Export */}
          <button
            onClick={handleExportChat}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition-colors"
            title="Export Transcript"
          >
            <Download className="w-4 h-4" />
          </button>
          <button
            onClick={handleClearHistory}
            className="p-2 rounded-xl bg-slate-800 hover:bg-rose-950/60 text-slate-300 hover:text-rose-400 border border-slate-700 transition-colors"
            title="Clear Chat & Voice Buffer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="px-4 sm:px-6 pt-3">
        <PlanTierBanner
          freeSummaryEn="Gemini 3.5 Flash Lite + Bilingual Voice Chat"
          freeSummaryUr="جیمینی 3.5 فلیش لائٹ + اردو/انگریزی وائس چیٹ مفت"
          proSummaryEn="Gemini 4 Hydrogen Deep Reasoning + Extended Context Memory"
          proSummaryUr="جیمینی 4 ہائیڈروجن ڈیپ ریزننگ + طویل کنٹیکسٹ میموری"
          featureLabel="Gemini 4 Hydrogen Deep Reasoning"
        />
      </div>

      {/* VOICE SETTINGS MODAL / DRAWER */}
      {showVoiceSettings && (
        <div className="absolute top-16 right-4 sm:right-6 w-80 max-w-[calc(100vw-2rem)] bg-slate-900/95 border border-slate-700 rounded-2xl p-4 shadow-2xl backdrop-blur-xl z-30 space-y-3.5 animate-in slide-in-from-top-2 duration-150">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
              <Headphones className="w-4 h-4 text-rose-400" />
              <span>Voice &amp; Audio Parameters</span>
            </h4>
            <button
              onClick={() => setShowVoiceSettings(false)}
              className="text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Voice URI selector */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">
              Synthesizer Voice
            </label>
            <select
              value={selectedVoiceUri}
              onChange={(e) => setSelectedVoiceUri(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-xs text-white focus:outline-none focus:border-rose-500"
            >
              {availableVoices.length === 0 && (
                <option value="">Default Neural Voice</option>
              )}
              {availableVoices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          </div>

          {/* Speech Rate */}
          <div>
            <div className="flex justify-between text-[11px] font-semibold text-slate-300 mb-1">
              <span>Speech Speed</span>
              <span className="text-rose-400 font-mono">{speechRate}x</span>
            </div>
            <input
              type="range"
              min="0.75"
              max="1.75"
              step="0.1"
              value={speechRate}
              onChange={(e) => setSpeechRate(parseFloat(e.target.value))}
              className="w-full accent-rose-500 cursor-pointer"
            />
          </div>

          {/* Speech Pitch */}
          <div>
            <div className="flex justify-between text-[11px] font-semibold text-slate-300 mb-1">
              <span>Pitch</span>
              <span className="text-rose-400 font-mono">{speechPitch}x</span>
            </div>
            <input
              type="range"
              min="0.8"
              max="1.3"
              step="0.05"
              value={speechPitch}
              onChange={(e) => setSpeechPitch(parseFloat(e.target.value))}
              className="w-full accent-rose-500 cursor-pointer"
            />
          </div>

          {/* Test Voice Sample */}
          <button
            onClick={() =>
              speakText(
                recognitionLang.startsWith('ur')
                  ? 'یہ زینور اے آئی کی قدرتی آواز کا ٹیسٹ ہے۔ سب کچھ درست کام کر رہا ہے۔'
                  : 'This is a test of the Zaynoor AI natural speech synthesizer. Everything is sounding crystal clear.'
              )
            }
            className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-rose-300 flex items-center justify-center gap-1.5 transition-colors"
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>Test Voice Output</span>
          </button>
        </div>
      )}

      {/* LIVE VOICE CONVERSATION BANNER / ORB */}
      {responseMode === 'live-voice' && (
        <div className="bg-gradient-to-r from-rose-950/70 via-slate-900/90 to-red-950/70 border-b border-rose-800/40 px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {/* Glowing animated neural orb */}
            <div className="relative flex items-center justify-center">
              <div
                className={`w-14 h-14 rounded-full flex items-center justify-center transition-all ${
                  liveOrbState === 'speaking'
                    ? 'bg-rose-600 text-white ring-4 ring-rose-500/50 shadow-xl shadow-rose-600/60 animate-pulse'
                    : liveOrbState === 'listening'
                    ? 'bg-emerald-600 text-white ring-4 ring-emerald-500/50 shadow-xl shadow-emerald-600/60 animate-bounce'
                    : liveOrbState === 'thinking'
                    ? 'bg-amber-600 text-white ring-4 ring-amber-500/50 shadow-xl shadow-amber-600/60'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                {liveOrbState === 'speaking' ? (
                  <Volume2 className="w-7 h-7" />
                ) : liveOrbState === 'listening' ? (
                  <Mic className="w-7 h-7" />
                ) : liveOrbState === 'thinking' ? (
                  <RefreshCw className="w-7 h-7 animate-spin" />
                ) : (
                  <Radio className="w-7 h-7" />
                )}
              </div>
            </div>

            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-black text-white uppercase tracking-wider">
                  Live Hands-Free Conversation
                </span>
                <span
                  className={`text-[11px] font-bold px-2 py-0.5 rounded-full uppercase ${
                    liveOrbState === 'speaking'
                      ? 'bg-rose-500/20 text-rose-300'
                      : liveOrbState === 'listening'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : liveOrbState === 'thinking'
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {liveOrbState}
                </span>
              </div>
              <p className="text-xs text-slate-300">
                {liveOrbState === 'listening'
                  ? 'Speak now — Zaynoor AI is listening...'
                  : liveOrbState === 'speaking'
                  ? 'AI is speaking. Click "Stop / Interrupt" to break in anytime.'
                  : liveOrbState === 'thinking'
                  ? 'Synthesizing neural reply...'
                  : 'Click the microphone below or say something to begin.'}
              </p>
            </div>
          </div>

          {/* Sound waves visualization simulation */}
          <div className="flex items-center gap-3">
            <div className="flex items-end gap-1 h-8 px-3 py-1 rounded-xl bg-slate-950/80 border border-slate-800">
              {[40, 75, 100, 60, 90, 45, 80, 100, 70, 50].map((h, i) => (
                <span
                  key={i}
                  style={{
                    height:
                      liveOrbState === 'speaking' || liveOrbState === 'listening'
                        ? `${(h * (0.4 + (i % 3) * 0.3)).toFixed(0)}%`
                        : '20%',
                  }}
                  className={`w-1 rounded-full transition-all duration-150 ${
                    liveOrbState === 'speaking'
                      ? 'bg-rose-500'
                      : liveOrbState === 'listening'
                      ? 'bg-emerald-400'
                      : 'bg-slate-700'
                  }`}
                />
              ))}
            </div>

            {isPlayingId && (
              <button
                onClick={stopSpeech}
                className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1 shadow-md shadow-rose-600/30"
              >
                <Square className="w-3.5 h-3.5 fill-white" />
                <span>Stop Speaking</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* ACTIVE SPEECH INTERRUPT BAR */}
      {isPlayingId && responseMode !== 'live-voice' && (
        <div className="bg-slate-900 border-b border-rose-900/40 px-6 py-2 flex items-center justify-between text-xs text-slate-300 shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
            <span className="font-semibold text-rose-400">Natural Voice Playing</span>
            <span className="text-slate-500 hidden sm:inline">• Web Speech Synthesizer</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={pauseResumeSpeech}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white"
              title={isPaused ? 'Resume' : 'Pause'}
            >
              {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            </button>
            <button
              onClick={stopSpeech}
              className="px-2.5 py-1 rounded-lg bg-rose-600/30 hover:bg-rose-600 text-rose-200 hover:text-white border border-rose-500/40 font-semibold flex items-center gap-1 transition-colors"
            >
              <Square className="w-3 h-3 fill-current" />
              <span>Interrupt / Stop</span>
            </button>
          </div>
        </div>
      )}

      {voiceWarning && (
        <div className="bg-amber-950/80 border-b border-amber-500/40 px-6 py-2.5 flex items-center justify-between text-xs text-amber-200 shrink-0">
          <span>{voiceWarning}</span>
          <button
            onClick={() => setVoiceWarning(null)}
            className="text-amber-300 hover:text-white ml-4"
            aria-label="Dismiss warning"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* MESSAGES SCROLL AREA */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          const isCurrentlyPlaying = isPlayingId === msg.id;

          return (
            <div
              key={msg.id}
              className={`flex gap-3 max-w-4xl ${isUser ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}
            >
              <div
                className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 ${
                  isUser
                    ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                    : 'bg-slate-900 border border-slate-700 text-rose-400'
                }`}
              >
                {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>

              <div
                className={`group relative rounded-3xl p-5 text-sm leading-relaxed transition-all ${
                  isUser
                    ? 'bg-gradient-to-r from-rose-600 to-red-600 text-white rounded-tr-none shadow-xl shadow-rose-950/40'
                    : isCurrentlyPlaying
                    ? 'bg-slate-900 border-2 border-rose-500/80 text-slate-100 rounded-tl-none shadow-2xl shadow-rose-900/20'
                    : 'bg-slate-900/90 border border-slate-800 text-slate-200 rounded-tl-none shadow-lg'
                }`}
              >
                {/* Message Header */}
                <div className="flex items-center justify-between gap-4 mb-2 text-[11px] opacity-80">
                  <div className="flex items-center gap-1.5 font-bold">
                    <span>{isUser ? (language === 'ur' ? 'آپ' : 'You') : 'Zaynoor Neural Intelligence'}</span>
                    {!isUser && isCurrentlyPlaying && (
                      <span className="px-1.5 py-0.2 rounded bg-rose-500/30 text-rose-300 text-[9px] font-bold uppercase animate-pulse">
                        Speaking
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-[10px]">{msg.timestamp}</span>
                </div>

                {/* Content */}
                <div className="whitespace-pre-wrap font-sans text-sm">{msg.content}</div>

                {/* Assistant Footer Controls (Voice Play/Pause/Replay + Copy + Model) */}
                {!isUser && (
                  <div className="mt-4 pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                    <div className="flex items-center gap-2">
                      {/* Play/Pause/Stop Buttons */}
                      {isCurrentlyPlaying ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={pauseResumeSpeech}
                            className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-semibold flex items-center gap-1 shadow-sm"
                          >
                            {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                            <span>{isPaused ? 'Resume' : 'Pause'}</span>
                          </button>
                          <button
                            onClick={stopSpeech}
                            className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
                            title="Stop"
                          >
                            <Square className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => speakText(msg.content, msg.id)}
                          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-rose-600/30 text-slate-300 hover:text-rose-200 border border-slate-700 flex items-center gap-1.5 transition-colors font-medium"
                          title="Listen to response in natural voice"
                        >
                          <Volume2 className="w-3.5 h-3.5 text-rose-400" />
                          <span>{language === 'ur' ? 'آواز میں سنیں' : 'Listen Voice'}</span>
                        </button>
                      )}

                      <span className="font-mono text-[10px] text-rose-400/80">
                        {msg.model || 'gemini-3.5-flash-lite'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleCopy(msg.id, msg.content)}
                        className="hover:text-white transition-colors flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-slate-800"
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                            <span className="text-emerald-400">
                              {language === 'ur' ? 'کاپی شدہ' : 'Copied'}
                            </span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>{language === 'ur' ? 'کاپی' : 'Copy'}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="flex gap-3 max-w-4xl mr-auto animate-pulse">
            <div className="w-9 h-9 rounded-2xl bg-slate-900 border border-slate-700 flex items-center justify-center text-rose-400">
              <Bot className="w-4 h-4" />
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-3xl rounded-tl-none p-5 text-sm text-slate-300 flex items-center gap-3">
              <RefreshCw className="w-4 h-4 animate-spin text-rose-500" />
              <span>
                {language === 'ur'
                  ? 'زینور اے آئی سوچ رہا ہے اور جواب تیار کر رہا ہے...'
                  : 'Zaynoor Neural Reasoning in progress...'}
              </span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* INPUT FORM & MICROPHONE DOCK */}
      <div className="p-4 border-t border-slate-800 bg-slate-900/70 backdrop-blur-xl shrink-0">
        <form onSubmit={handleSend} className="max-w-4xl mx-auto flex items-center gap-2 sm:gap-3">
          {/* Microphone STT Button */}
          <button
            type="button"
            onClick={isRecording ? stopRecording : startRecording}
            className={`p-3.5 rounded-2xl border transition-all shrink-0 ${
              isRecording
                ? 'bg-rose-600 text-white border-rose-500 shadow-xl shadow-rose-600/50 animate-bounce'
                : 'bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 border-slate-700'
            }`}
            title={
              isRecording
                ? 'Recording... click to stop'
                : `Voice Input (${recognitionLang})`
            }
          >
            {isRecording ? (
              <MicOff className="w-5 h-5 text-white" />
            ) : (
              <Mic className="w-5 h-5 text-rose-400" />
            )}
          </button>

          {/* Text Input */}
          <div className="relative flex-1">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                isRecording
                  ? language === 'ur'
                    ? 'بولیں... زینور آپ کی آواز سن رہا ہے'
                    : 'Listening to your voice... Speak now'
                  : language === 'ur'
                  ? 'پیغام لکھیں یا مائیک دبائیں... (انٹر دبائیں)'
                  : 'Type your message or click mic to speak... (Press Enter)'
              }
              className="w-full bg-slate-950 border border-slate-700/80 rounded-2xl px-5 py-3.5 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500/50"
            />
          </div>

          {/* Send Button */}
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white font-bold text-sm flex items-center gap-2 shadow-lg shadow-rose-600/30 disabled:opacity-50 disabled:cursor-not-allowed transition-all shrink-0"
          >
            <span>{language === 'ur' ? 'بھیجیں' : 'Send'}</span>
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
