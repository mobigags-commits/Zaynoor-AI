import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { SEOHead } from '../components/common/SEOHead';
import { ChatMessage } from '../types';
import { PlanTierBanner } from '../components/common/PlanTierBanner';
import {
  SUPPORTED_LANGUAGES,
  VOICE_PERSONAS,
  VOICE_STYLES,
  isRtlText,
} from '../data/languages';
import {
  Send,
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
  Volume1,
  Play,
  Pause,
  RotateCcw,
  Square,
  Headphones,
  Globe,
  Radio,
  Sliders,
  X,
  Paperclip,
  Languages,
  History,
  Save,
  Search,
  Sparkles,
} from 'lucide-react';

type ResponseMode = 'text' | 'voice-answer' | 'live-voice';
type SpeechEngine = 'gemini-tts' | 'browser';

interface SavedConversation {
  id: string;
  title: string;
  language: string;
  model: string;
  messages: ChatMessage[];
  updatedAt: string;
}

interface PendingAttachment {
  name: string;
  mimeType: string;
  data?: string;
  textContent?: string;
}

export const ChatPage: React.FC = () => {
  const {
    language,
    user,
    isPro,
    openUpgradeModal,
    useCredits,
    pendingPrompt,
    setPendingPrompt,
    authFetch,
    currentRoute,
  } = useApp();

  // Chat State
  const [conversationId, setConversationId] = useState<string>(() => `conv_${Date.now()}`);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'm1',
      role: 'assistant',
      content:
        language === 'ur'
          ? 'خوش آمدید! میں زینور اے آئی وائس اینڈ نیورل اسسٹنٹ ہوں۔ آپ مجھ سے بول کر بات کر سکتے ہیں، قدرتی انسانی آواز میں جواب سن سکتے ہیں، اور اردو، رومن اردو، انگریزی، عربی یا دنیا کی 24+ زبانوں میں گفتگو کر سکتے ہیں۔ آپ آج کیا تخلیق کرنا چاہتے ہیں؟'
          : 'Welcome to Zaynoor AI Voice & Multilingual Assistant! Ask questions by voice or text, hear natural Gemini voice answers, translate responses across 24+ languages including Urdu and Roman Urdu, or attach files/images for Q&A. How can I assist you today?',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      model: 'gemini-3.5-flash-lite',
    },
  ]);

  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSynthesizingVoice, setIsSynthesizingVoice] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [translatingId, setTranslatingId] = useState<string | null>(null);
  const [selectedModel, setSelectedModel] = useState(isPro ? 'gemini-4-hydrogen' : 'gemini-3.5-flash-lite');
  const [voiceWarning, setVoiceWarning] = useState<string | null>(null);
  const [useWebSearch, setUseWebSearch] = useState(false);

  // Language & Mode State
  const [selectedLang, setSelectedLang] = useState<string>('auto');
  const [responseMode, setResponseMode] = useState<ResponseMode>(() =>
    currentRoute === 'voice-assistant' || currentRoute === 'tts' ? 'voice-answer' : 'voice-answer'
  );
  const [autoPlayVoice, setAutoPlayVoice] = useState<boolean>(true);
  const [speechEngine, setSpeechEngine] = useState<SpeechEngine>('gemini-tts');

  // Voice Settings State
  const [voicePersona, setVoicePersona] = useState<string>('Kore');
  const [voiceStyle, setVoiceStyle] = useState<string>('natural');
  const [speechRate, setSpeechRate] = useState<number>(1.0);
  const [speechPitch, setSpeechPitch] = useState<number>(1.0);
  const [speechVolume, setSpeechVolume] = useState<number>(1.0);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceUri, setSelectedVoiceUri] = useState<string>('');
  const [showVoiceSettings, setShowVoiceSettings] = useState(false);

  // Conversations History Drawer
  const [showHistoryDrawer, setShowHistoryDrawer] = useState(false);
  const [savedConversations, setSavedConversations] = useState<SavedConversation[]>([]);
  const [savingConv, setSavingConv] = useState(false);

  // Multimodal Attachment
  const [pendingAttachment, setPendingAttachment] = useState<PendingAttachment | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // STT Recording State (Browser SpeechRecognition + Cloud MediaRecorder STT)
  const [isRecording, setIsRecording] = useState(false);
  const [useCloudMic, setUseCloudMic] = useState(false);
  const [isTranscribingAudio, setIsTranscribingAudio] = useState(false);
  const recognitionRef = useRef<any>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const transcriptRef = useRef<string>('');

  // Active Audio Playback State
  const [isPlayingId, setIsPlayingId] = useState<string | null>(null);
  const [activeAudioEngineLabel, setActiveAudioEngineLabel] = useState<string>('Gemini Neural TTS');
  const [isPaused, setIsPaused] = useState(false);
  const [liveOrbState, setLiveOrbState] = useState<'idle' | 'listening' | 'thinking' | 'speaking'>('idle');

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const audioElementRef = useRef<HTMLAudioElement | null>(null);
  const audioOnCompleteRef = useRef<(() => void) | undefined>(undefined);

  // Refs to avoid stale closures in async callbacks
  const responseModeRef = useRef<ResponseMode>(responseMode);
  const autoPlayRef = useRef<boolean>(autoPlayVoice);
  const handleSendDirectRef = useRef<(text: string) => void>(() => {});
  const startRecordingRef = useRef<() => void>(() => {});

  useEffect(() => {
    responseModeRef.current = responseMode;
  }, [responseMode]);

  useEffect(() => {
    autoPlayRef.current = autoPlayVoice;
  }, [autoPlayVoice]);

  const currentLangMeta =
    SUPPORTED_LANGUAGES.find((l) => l.code === selectedLang) || SUPPORTED_LANGUAGES[0];

  // Load saved preferences and conversations on mount
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        const [prefRes, convRes] = await Promise.all([
          authFetch(`/api/user/preferences?userId=${encodeURIComponent(user.id || 'guest')}`),
          authFetch(`/api/conversations?userId=${encodeURIComponent(user.id || 'guest')}`),
        ]);
        if (prefRes.ok) {
          const { preferences } = await prefRes.json();
          if (preferences) {
            if (preferences.preferredLanguage) setSelectedLang(preferences.preferredLanguage);
            if (preferences.voiceName) setVoicePersona(preferences.voiceName);
            if (preferences.voiceStyle) setVoiceStyle(preferences.voiceStyle);
            if (typeof preferences.speechRate === 'number') setSpeechRate(preferences.speechRate);
            if (typeof preferences.speechPitch === 'number') setSpeechPitch(preferences.speechPitch);
            if (typeof preferences.speechVolume === 'number') setSpeechVolume(preferences.speechVolume);
            if (typeof preferences.autoPlayVoice === 'boolean') setAutoPlayVoice(preferences.autoPlayVoice);
            if (preferences.responseMode) setResponseMode(preferences.responseMode);
          }
        }
        if (convRes.ok) {
          const { conversations } = await convRes.json();
          if (Array.isArray(conversations)) setSavedConversations(conversations);
        }
      } catch {
        // Silent offline fallback
      }
    };
    loadInitialData();
  }, [user.id]);

  // Persist voice preferences when updated
  const persistPreferences = useCallback(
    (patch: Record<string, any>) => {
      authFetch('/api/user/preferences', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id || 'guest', ...patch }),
      }).catch(() => {});
    },
    [authFetch, user.id]
  );

  // Live adjust active audio volume & speed
  useEffect(() => {
    if (audioElementRef.current) {
      audioElementRef.current.volume = speechVolume;
      audioElementRef.current.playbackRate = speechRate;
    }
  }, [speechVolume, speechRate]);

  // Populate browser voices for instant fallback
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const updateVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      setAvailableVoices(voices);
      if (voices.length > 0 && !selectedVoiceUri) {
        const langPrefix = currentLangMeta.speechCode.slice(0, 2);
        const preferred =
          voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix)) ||
          voices.find((v) => v.lang.startsWith('en')) ||
          voices[0];
        if (preferred) setSelectedVoiceUri(preferred.voiceURI);
      }
    };
    updateVoices();
    window.speechSynthesis.onvoiceschanged = updateVoices;
  }, [currentLangMeta.speechCode, selectedVoiceUri]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading, liveOrbState]);

  // Clean up audio & mic on unmount
  useEffect(() => {
    return () => {
      if (audioElementRef.current) {
        audioElementRef.current.pause();
        audioElementRef.current = null;
      }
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
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  // Stop & interrupt ALL active speech playback cleanly
  const stopSpeech = useCallback(() => {
    if (audioElementRef.current) {
      audioElementRef.current.onended = null;
      audioElementRef.current.onerror = null;
      audioElementRef.current.pause();
      audioElementRef.current.currentTime = 0;
      audioElementRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    audioOnCompleteRef.current = undefined;
    setIsSynthesizingVoice(false);
    setIsPlayingId(null);
    setIsPaused(false);
    setLiveOrbState((prev) => (prev === 'speaking' ? 'idle' : prev));
  }, []);

  // Browser Web Speech fallback
  const speakWithBrowserFallback = useCallback(
    (cleanText: string, messageId?: string, langHint?: string, onComplete?: () => void) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setVoiceWarning('Audio playback is unavailable in this browser environment.');
        if (onComplete) onComplete();
        return;
      }

      const utterance = new SpeechSynthesisUtterance(cleanText);
      if (selectedVoiceUri) {
        const found = availableVoices.find((v) => v.voiceURI === selectedVoiceUri);
        if (found) utterance.voice = found;
      }
      utterance.lang = langHint || currentLangMeta.speechCode || 'en-US';
      utterance.rate = speechRate;
      utterance.pitch = speechPitch;
      utterance.volume = speechVolume;

      if (messageId) setIsPlayingId(messageId);
      setActiveAudioEngineLabel('Browser Speech Synthesizer');
      setIsPaused(false);
      setLiveOrbState('speaking');

      utterance.onend = () => {
        setIsPlayingId(null);
        setIsPaused(false);
        setLiveOrbState('idle');
        if (onComplete) onComplete();
      };

      utterance.onerror = () => {
        setIsPlayingId(null);
        setIsPaused(false);
        setLiveOrbState('idle');
        if (onComplete) onComplete();
      };

      window.speechSynthesis.speak(utterance);
    },
    [availableVoices, selectedVoiceUri, currentLangMeta.speechCode, speechRate, speechPitch, speechVolume]
  );

  // Unified TTS: Gemini Neural TTS first -> Web Speech API fallback when requested/unavailable
  const speakText = useCallback(
    async (text: string, messageId?: string, langCodeOverride?: string, onComplete?: () => void) => {
      stopSpeech();

      const cleanText = text
        .replace(/```[\s\S]*?```/g, 'Code block provided in chat.')
        .replace(/`([^`]+)`/g, '$1')
        .replace(/[*#_~]/g, '')
        .trim();

      if (!cleanText) {
        if (onComplete) onComplete();
        return;
      }

      const personaObj = VOICE_PERSONAS.find((p) => p.id === voicePersona) || VOICE_PERSONAS[0];
      const langToUse = langCodeOverride || (selectedLang === 'auto' ? (isRtlText(cleanText) ? 'ur' : 'en') : selectedLang);
      const speechBcp =
        SUPPORTED_LANGUAGES.find((l) => l.code === langToUse)?.speechCode ||
        (isRtlText(cleanText) ? 'ur-PK' : 'en-US');

      if (speechEngine === 'browser') {
        speakWithBrowserFallback(cleanText, messageId, speechBcp, onComplete);
        return;
      }

      setIsSynthesizingVoice(true);
      setLiveOrbState('speaking');

      try {
        const res = await authFetch('/api/voice/synthesize', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: cleanText,
            language: langToUse,
            voiceGender: personaObj.gender,
            voiceName: personaObj.id,
            voiceStyle,
            speed: speechRate,
          }),
        });

        const data = await res.json();

        if (res.ok && data.success && data.audioBase64) {
          const audio = new Audio(`data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`);
          audio.volume = speechVolume;
          audio.playbackRate = speechRate;
          audioElementRef.current = audio;
          audioOnCompleteRef.current = onComplete;

          setIsSynthesizingVoice(false);
          if (messageId) setIsPlayingId(messageId);
          setActiveAudioEngineLabel(`Gemini Neural (${personaObj.id})`);
          setIsPaused(false);
          setLiveOrbState('speaking');

          audio.onended = () => {
            audioElementRef.current = null;
            setIsPlayingId(null);
            setIsPaused(false);
            setLiveOrbState('idle');
            if (onComplete) onComplete();
          };

          audio.onerror = () => {
            audioElementRef.current = null;
            setIsSynthesizingVoice(false);
            speakWithBrowserFallback(cleanText, messageId, speechBcp, onComplete);
          };

          await audio.play();
          return;
        }

        // Graceful fallback to browser speech synthesis if server TTS key is unconfigured
        setIsSynthesizingVoice(false);
        speakWithBrowserFallback(cleanText, messageId, speechBcp, onComplete);
      } catch {
        setIsSynthesizingVoice(false);
        speakWithBrowserFallback(cleanText, messageId, speechBcp, onComplete);
      }
    },
    [
      stopSpeech,
      voicePersona,
      voiceStyle,
      selectedLang,
      speechEngine,
      speechRate,
      speechVolume,
      authFetch,
      speakWithBrowserFallback,
    ]
  );

  const pauseResumeSpeech = () => {
    if (audioElementRef.current) {
      if (isPaused) {
        audioElementRef.current.play().catch(() => {});
        setIsPaused(false);
      } else {
        audioElementRef.current.pause();
        setIsPaused(true);
      }
      return;
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      if (isPaused) {
        window.speechSynthesis.resume();
        setIsPaused(false);
      } else {
        window.speechSynthesis.pause();
        setIsPaused(true);
      }
    }
  };

  // Cloud MediaRecorder STT (supports all modern browsers + mobile Android/iOS + Urdu/Roman Urdu)
  const startCloudAudioRecording = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setVoiceWarning('Microphone access is unavailable in this browser context. Ensure HTTPS is active.');
      return;
    }
    setVoiceWarning(null);
    stopSpeech();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4';
      const recorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        setIsRecording(false);
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        if (blob.size < 400) {
          setLiveOrbState('idle');
          return;
        }
        setIsTranscribingAudio(true);
        setLiveOrbState('thinking');
        try {
          const reader = new FileReader();
          const base64: string = await new Promise((resolve, reject) => {
            reader.onloadend = () => resolve(String(reader.result || ''));
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          });

          const res = await authFetch('/api/voice/transcribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              audioBase64: base64,
              mimeType,
              languageHint: selectedLang,
            }),
          });
          const data = await res.json();
          if (res.ok && data.transcript) {
            const text = String(data.transcript).trim();
            setInput(text);
            if (responseModeRef.current === 'live-voice' && text) {
              handleSendDirectRef.current(text);
            } else {
              setLiveOrbState('idle');
            }
          } else {
            setVoiceWarning(data.error || 'Cloud audio transcription requires GEMINI_API_KEY.');
            setLiveOrbState('idle');
          }
        } catch {
          setVoiceWarning('Could not transcribe audio clip.');
          setLiveOrbState('idle');
        } finally {
          setIsTranscribingAudio(false);
        }
      };

      recorder.start();
      setIsRecording(true);
      setLiveOrbState('listening');
    } catch {
      setVoiceWarning('Microphone permission denied or unavailable.');
      setIsRecording(false);
      setLiveOrbState('idle');
    }
  }, [authFetch, selectedLang, stopSpeech]);

  // Unified Voice Input Start (Browser SpeechRecognition OR Cloud Gemini STT)
  const startRecording = useCallback(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (useCloudMic || !SpeechRecognition) {
      startCloudAudioRecording();
      return;
    }

    setVoiceWarning(null);
    stopSpeech();
    transcriptRef.current = '';

    try {
      const recognition = new SpeechRecognition();
      recognitionRef.current = recognition;
      recognition.lang = currentLangMeta.speechCode || 'en-US';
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
        setIsRecording(false);
        setLiveOrbState('idle');
        if (event?.error === 'not-allowed') {
          setVoiceWarning('Microphone access blocked. Allow microphone permission in browser settings.');
        } else if (event?.error === 'no-speech') {
          setVoiceWarning('No speech detected. Try speaking closer to the mic or switch to Cloud Mic.');
        }
      };

      recognition.onend = () => {
        setIsRecording(false);
        const finalTranscript = transcriptRef.current.trim();
        if (responseModeRef.current === 'live-voice' && finalTranscript) {
          transcriptRef.current = '';
          handleSendDirectRef.current(finalTranscript);
        } else {
          setLiveOrbState('idle');
        }
      };

      recognition.start();
    } catch {
      startCloudAudioRecording();
    }
  }, [useCloudMic, currentLangMeta.speechCode, stopSpeech, startCloudAudioRecording]);

  startRecordingRef.current = startRecording;

  const stopRecording = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    setIsRecording(false);
    setLiveOrbState('idle');
  }, []);

  // Save conversation to database
  const saveConversationToDb = useCallback(
    async (msgs: ChatMessage[]) => {
      if (msgs.length <= 1) return;
      setSavingConv(true);
      try {
        const firstUser = msgs.find((m) => m.role === 'user');
        const title = firstUser ? firstUser.content.slice(0, 48) : 'Voice Conversation';
        const res = await authFetch('/api/conversations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: conversationId,
            title,
            language: selectedLang,
            model: selectedModel,
            messages: msgs,
            userId: user.id || 'guest',
          }),
        });
        if (res.ok) {
          const { conversation } = await res.json();
          if (conversation) {
            setSavedConversations((prev) => {
              const rest = prev.filter((c) => c.id !== conversation.id);
              return [conversation, ...rest];
            });
          }
        }
      } catch {
        // ignore network save failure
      } finally {
        setSavingConv(false);
      }
    },
    [authFetch, conversationId, selectedLang, selectedModel, user.id]
  );

  // Send Message -> /api/chat -> Auto Voice Synthesis
  const handleSendDirect = async (textToSend: string) => {
    if ((!textToSend.trim() && !pendingAttachment) || isLoading) return;

    stopSpeech();
    setVoiceWarning(null);
    setInput('');

    const cleanPrompt = textToSend.trim() || `Analyze attached file: ${pendingAttachment?.name}`;
    const attachmentToSend = pendingAttachment;
    setPendingAttachment(null);

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: attachmentToSend ? `${cleanPrompt}\n[Attached: ${attachmentToSend.name}]` : cleanPrompt,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setIsLoading(true);
    setLiveOrbState('thinking');
    useCredits(15);

    try {
      const res = await authFetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextMessages.map((m) => ({ role: m.role, content: m.content })),
          model: selectedModel,
          tier: user.tier,
          language: selectedLang,
          useWebSearch,
          attachment: attachmentToSend || undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        const errMsg: ChatMessage = {
          id: `a_${Date.now()}`,
          role: 'assistant',
          content:
            data.error ||
            'Unable to reach AI service. Ensure GEMINI_API_KEY is configured in server environment.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          model: selectedModel,
        };
        setMessages((prev) => [...prev, errMsg]);
        setVoiceWarning(data.error || 'AI service returned an error.');
        setIsLoading(false);
        setLiveOrbState('idle');
        return;
      }

      const replyContent = data.content || 'No response text generated.';
      const detectedLangCode = data.targetLanguage || data.detectedLanguage?.code || selectedLang;

      const assistantMsg: ChatMessage = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        content: replyContent,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        model: data.model || selectedModel,
        detectedLanguage: data.detectedLanguage,
      };

      const updatedThread = [...nextMessages, assistantMsg];
      setMessages(updatedThread);
      setIsLoading(false);
      saveConversationToDb(updatedThread);

      // Voice playback logic
      if (responseModeRef.current === 'live-voice') {
        speakText(replyContent, assistantMsg.id, detectedLangCode, () => {
          setTimeout(() => {
            if (responseModeRef.current === 'live-voice') {
              startRecordingRef.current();
            }
          }, 500);
        });
      } else if (responseModeRef.current === 'voice-answer' && autoPlayRef.current) {
        speakText(replyContent, assistantMsg.id, detectedLangCode);
      } else {
        setLiveOrbState('idle');
      }
    } catch {
      const errorReply: ChatMessage = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        content:
          language === 'ur'
            ? 'نیٹ ورک کنکشن کا مسئلہ پیش آیا۔ برائے مہربانی دوبارہ کوشش کریں۔'
            : 'Network interruption while reaching /api/chat. Please check your connection and try again.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        model: selectedModel,
      };
      setMessages((prev) => [...prev, errorReply]);
      setIsLoading(false);
      setLiveOrbState('idle');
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
    if ((!input.trim() && !pendingAttachment) || isLoading) return;
    handleSendDirect(input.trim());
  };

  // Inline Message Translation
  const handleTranslateMessage = async (msgId: string, text: string, targetLangCode: string) => {
    if (!targetLangCode || translatingId) return;
    setTranslatingId(msgId);
    try {
      const res = await authFetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, targetLanguage: targetLangCode }),
      });
      const data = await res.json();
      if (res.ok && data.translatedText) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === msgId
              ? { ...m, translatedContent: data.translatedText, translatedLang: targetLangCode }
              : m
          )
        );
      } else {
        setVoiceWarning(data.error || 'Translation unavailable.');
      }
    } catch {
      setVoiceWarning('Translation network error.');
    } finally {
      setTranslatingId(null);
    }
  };

  const handleFileAttach = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isImage = file.type.startsWith('image/');
    const reader = new FileReader();

    if (isImage) {
      reader.onload = () => {
        const result = String(reader.result || '');
        const cleanBase64 = result.includes(',') ? result.split(',')[1] : result;
        setPendingAttachment({ name: file.name, mimeType: file.type, data: cleanBase64 });
      };
      reader.readAsDataURL(file);
    } else {
      reader.onload = () => {
        setPendingAttachment({
          name: file.name,
          mimeType: file.type || 'text/plain',
          data: 'text',
          textContent: String(reader.result || '').slice(0, 15000),
        });
      };
      reader.readAsText(file);
    }
    e.target.value = '';
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleNewChat = () => {
    stopSpeech();
    setConversationId(`conv_${Date.now()}`);
    setMessages([
      {
        id: `m_${Date.now()}`,
        role: 'assistant',
        content:
          selectedLang === 'ur'
            ? 'نئی گفتگو شروع ہو گئی۔ آپ بول کر یا لکھ کر سوال پوچھ سکتے ہیں۔'
            : 'Started a fresh multilingual voice conversation. Speak or type whenever ready!',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        model: selectedModel,
      },
    ]);
  };

  const handleLoadConversation = (conv: SavedConversation) => {
    stopSpeech();
    setConversationId(conv.id);
    if (conv.language) setSelectedLang(conv.language);
    if (conv.messages.length > 0) setMessages(conv.messages);
    setShowHistoryDrawer(false);
  };

  const handleDeleteConversation = async (id: string) => {
    await authFetch(`/api/conversations/${encodeURIComponent(id)}`, { method: 'DELETE' }).catch(() => {});
    setSavedConversations((prev) => prev.filter((c) => c.id !== id));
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
            : 'AI Voice & Multilingual Assistant — Zaynoor AI'
        }
        description="Multilingual two-way AI voice conversation, Gemini neural speech synthesis, audio transcription, and instant translation across 24+ languages."
      />

      {/* TOP HEADER CONTROLS */}
      <div className="px-4 sm:px-6 py-3 border-b border-slate-800 bg-slate-900/70 backdrop-blur-md flex flex-wrap items-center justify-between gap-3 shrink-0 z-20">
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
                {language === 'ur' ? 'زینور اے آئی وائس اینڈ چیٹ' : 'Zaynoor Voice & Multilingual AI'}
              </h1>
              <span className="px-2 py-0.5 rounded-full bg-rose-950 text-rose-300 border border-rose-600/40 text-[10px] font-semibold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                <span>24+ Languages</span>
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              {speechEngine === 'gemini-tts' ? `Gemini Neural Voice (${voicePersona})` : 'Browser Speech Engine'} •{' '}
              {autoPlayVoice && responseMode !== 'text' ? 'Auto-Speak ON' : 'Auto-Speak OFF'}
            </p>
          </div>
        </div>

        {/* CONTROLS RIGHT */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Response Mode Selector */}
          <div className="inline-flex rounded-xl bg-slate-800/80 p-0.5 border border-slate-700 text-xs font-semibold">
            <button
              onClick={() => {
                setResponseMode('text');
                stopSpeech();
                persistPreferences({ responseMode: 'text' });
              }}
              className={`px-2.5 py-1 rounded-lg transition-colors ${
                responseMode === 'text' ? 'bg-rose-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
              title="Text Only Mode"
            >
              Text
            </button>
            <button
              onClick={() => {
                setResponseMode('voice-answer');
                persistPreferences({ responseMode: 'voice-answer' });
              }}
              className={`px-2.5 py-1 rounded-lg transition-colors flex items-center gap-1 ${
                responseMode === 'voice-answer' ? 'bg-rose-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
              title="Voice Answer Mode (Auto-speaks replies)"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Voice</span>
            </button>
            <button
              onClick={() => {
                setResponseMode('live-voice');
                persistPreferences({ responseMode: 'live-voice' });
                startRecording();
              }}
              className={`px-2.5 py-1 rounded-lg transition-colors flex items-center gap-1 ${
                responseMode === 'live-voice'
                  ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-sm animate-pulse'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="Live 2-Way Hands-Free Voice Conversation"
            >
              <Radio className="w-3.5 h-3.5 text-amber-300" />
              <span>Live 2-Way</span>
            </button>
          </div>

          {/* Model Selector */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-800 border border-slate-700 text-xs text-slate-300">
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
                Gemini 3.5 Flash Lite (Free)
              </option>
              <option value="gemini-4-hydrogen" className="bg-slate-900">
                Gemini 4 Hydrogen (Pro)
              </option>
            </select>
          </div>

          {/* 24+ Language Selector */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-800 border border-slate-700 text-xs text-slate-300">
            <Languages className="w-3.5 h-3.5 text-rose-400" />
            <select
              value={selectedLang}
              onChange={(e) => {
                setSelectedLang(e.target.value);
                persistPreferences({ preferredLanguage: e.target.value });
              }}
              className="bg-transparent text-xs text-white focus:outline-none cursor-pointer max-w-[140px]"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code} className="bg-slate-900">
                  {lang.nativeName}
                </option>
              ))}
            </select>
          </div>

          {/* Web Search Grounding Toggle */}
          <button
            onClick={() => setUseWebSearch(!useWebSearch)}
            className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1 transition-colors ${
              useWebSearch
                ? 'bg-emerald-600/20 border-emerald-500/50 text-emerald-300'
                : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
            }`}
            title="Toggle Google Search Grounding for Current Information"
          >
            <Search className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Web Search</span>
          </button>

          {/* Voice Settings Button */}
          <button
            onClick={() => setShowVoiceSettings(!showVoiceSettings)}
            className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1 transition-colors ${
              showVoiceSettings
                ? 'bg-rose-600 text-white border-rose-500'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border-slate-700'
            }`}
            title="Voice Settings Panel"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Voice Settings</span>
          </button>

          {/* History Drawer Toggle */}
          <button
            onClick={() => setShowHistoryDrawer(!showHistoryDrawer)}
            className={`p-2 rounded-xl border transition-colors ${
              showHistoryDrawer
                ? 'bg-rose-600 text-white border-rose-500'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border-slate-700'
            }`}
            title="Saved Conversations"
          >
            <History className="w-4 h-4" />
          </button>

          <button
            onClick={handleExportChat}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition-colors"
            title="Export Transcript"
          >
            <Download className="w-4 h-4" />
          </button>
          <button
            onClick={handleNewChat}
            className="p-2 rounded-xl bg-slate-800 hover:bg-rose-950/60 text-slate-300 hover:text-rose-400 border border-slate-700 transition-colors"
            title="Start Fresh Conversation"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="px-4 sm:px-6 pt-3">
        <PlanTierBanner
          freeSummaryEn="Gemini 3.5 Flash Lite + Neural Voice TTS/STT + 24 Languages"
          freeSummaryUr="جیمینی 3.5 فلیش لائٹ + قدرتی وائس چیٹ اور 24+ زبانیں مفت"
          proSummaryEn="Gemini 4 Hydrogen Deep Reasoning + Web Search Grounding"
          proSummaryUr="جیمینی 4 ہائیڈروجن ڈیپ ریزننگ + ویب سرچ گراؤنڈنگ"
          featureLabel="Gemini 4 Hydrogen Deep Reasoning"
        />
      </div>

      {/* SAVED CONVERSATIONS DRAWER */}
      {showHistoryDrawer && (
        <div className="absolute top-16 left-4 sm:left-6 w-80 max-w-[calc(100vw-2rem)] bg-slate-900/95 border border-slate-700 rounded-2xl p-4 shadow-2xl backdrop-blur-xl z-30 space-y-3 max-h-[70vh] overflow-y-auto">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
              <History className="w-4 h-4 text-rose-400" />
              <span>Saved Conversations ({savedConversations.length})</span>
            </h4>
            <div className="flex items-center gap-2">
              <button
                onClick={() => saveConversationToDb(messages)}
                disabled={savingConv}
                className="text-[11px] px-2 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white font-semibold flex items-center gap-1"
              >
                <Save className="w-3 h-3" />
                <span>Save</span>
              </button>
              <button onClick={() => setShowHistoryDrawer(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          {savedConversations.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">
              Your conversations are automatically archived here after your first reply.
            </p>
          ) : (
            <div className="space-y-2">
              {savedConversations.map((c) => (
                <div
                  key={c.id}
                  className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-rose-500/50 flex items-center justify-between gap-2 text-xs"
                >
                  <button
                    onClick={() => handleLoadConversation(c)}
                    className="text-left flex-1 min-w-0"
                  >
                    <p className="font-semibold text-white truncate">{c.title}</p>
                    <p className="text-[10px] text-slate-400">
                      {c.messages.length} msgs • {c.language.toUpperCase()}
                    </p>
                  </button>
                  <button
                    onClick={() => handleDeleteConversation(c.id)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800"
                    title="Delete Conversation"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* PREMIUM VOICE SETTINGS PANEL */}
      {showVoiceSettings && (
        <div className="absolute top-16 right-4 sm:right-6 w-80 sm:w-96 max-w-[calc(100vw-2rem)] bg-slate-900/95 border border-slate-700 rounded-2xl p-4 shadow-2xl backdrop-blur-xl z-30 space-y-3.5 max-h-[75vh] overflow-y-auto">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
              <Headphones className="w-4 h-4 text-rose-400" />
              <span>AI Voice &amp; Speech Controls</span>
            </h4>
            <button onClick={() => setShowVoiceSettings(false)} className="text-slate-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Auto-play Voice Toggle */}
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs">
            <div>
              <span className="font-bold text-white block">Auto-Play Voice Answers</span>
              <span className="text-[10px] text-slate-400">Automatically speak every AI reply</span>
            </div>
            <button
              onClick={() => {
                const next = !autoPlayVoice;
                setAutoPlayVoice(next);
                persistPreferences({ autoPlayVoice: next });
              }}
              className={`px-3 py-1 rounded-lg font-bold text-[11px] transition-colors ${
                autoPlayVoice ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-400'
              }`}
            >
              {autoPlayVoice ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* Speech Engine Choice */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">Voice Engine</label>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => setSpeechEngine('gemini-tts')}
                className={`py-2 px-2.5 rounded-xl border font-semibold ${
                  speechEngine === 'gemini-tts'
                    ? 'bg-rose-600/20 border-rose-500 text-rose-300'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                Gemini Neural TTS
              </button>
              <button
                type="button"
                onClick={() => setSpeechEngine('browser')}
                className={`py-2 px-2.5 rounded-xl border font-semibold ${
                  speechEngine === 'browser'
                    ? 'bg-rose-600/20 border-rose-500 text-rose-300'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                Browser Fast Voice
              </button>
            </div>
          </div>

          {/* Male & Female Voice Persona */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">
              Voice Choice (Male / Female)
            </label>
            <select
              value={voicePersona}
              onChange={(e) => {
                setVoicePersona(e.target.value);
                persistPreferences({ voiceName: e.target.value });
              }}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-xs text-white focus:outline-none focus:border-rose-500"
            >
              {VOICE_PERSONAS.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>

          {/* Voice Style */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">Voice Style</label>
            <select
              value={voiceStyle}
              onChange={(e) => {
                setVoiceStyle(e.target.value);
                persistPreferences({ voiceStyle: e.target.value });
              }}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-xs text-white focus:outline-none focus:border-rose-500"
            >
              {VOICE_STYLES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          {/* Mic Engine Choice */}
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs">
            <div>
              <span className="font-bold text-white block">Gemini Cloud Mic (STT)</span>
              <span className="text-[10px] text-slate-400">Record clip for Roman Urdu / all browsers</span>
            </div>
            <button
              onClick={() => setUseCloudMic((v) => !v)}
              className={`px-3 py-1 rounded-lg font-bold text-[11px] transition-colors ${
                useCloudMic ? 'bg-rose-600 text-white' : 'bg-slate-800 text-slate-400'
              }`}
            >
              {useCloudMic ? 'Cloud' : 'Live'}
            </button>
          </div>

          {/* Speed Slider */}
          <div>
            <div className="flex justify-between text-[11px] font-semibold text-slate-300 mb-1">
              <span>Speaking Speed</span>
              <span className="text-rose-400 font-mono">{speechRate}x</span>
            </div>
            <input
              type="range"
              min="0.75"
              max="1.75"
              step="0.05"
              value={speechRate}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                setSpeechRate(v);
                persistPreferences({ speechRate: v });
              }}
              className="w-full accent-rose-500 cursor-pointer"
            />
          </div>

          {/* Volume Slider */}
          <div>
            <div className="flex justify-between text-[11px] font-semibold text-slate-300 mb-1">
              <span>Voice Volume</span>
              <span className="text-rose-400 font-mono">{Math.round(speechVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={speechVolume}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                setSpeechVolume(v);
                persistPreferences({ speechVolume: v });
              }}
              className="w-full accent-rose-500 cursor-pointer"
            />
          </div>

          {/* Pitch (for Browser fallback) */}
          {speechEngine === 'browser' && (
            <>
              <div>
                <div className="flex justify-between text-[11px] font-semibold text-slate-300 mb-1">
                  <span>Browser Voice Pitch</span>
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
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">System Voice</label>
                <select
                  value={selectedVoiceUri}
                  onChange={(e) => setSelectedVoiceUri(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-xs text-white focus:outline-none"
                >
                  {availableVoices.length === 0 && <option value="">Default System Voice</option>}
                  {availableVoices.map((v) => (
                    <option key={v.voiceURI} value={v.voiceURI}>
                      {v.name} ({v.lang})
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          {/* Sample Voice Test */}
          <button
            onClick={() =>
              speakText(
                selectedLang === 'ur'
                  ? 'یہ زینور اے آئی کی قدرتی آواز کا ٹیسٹ ہے۔ میں اردو اور تمام زبانوں میں بات کر سکتا ہوں۔'
                  : selectedLang === 'roman-ur'
                  ? 'Assalam o Alaikum! Yeh Zaynoor AI ki natural awaaz ka sample hai.'
                  : 'Hello! This is Zaynoor AI speaking in crystal-clear natural human voice.'
              )
            }
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-xs font-bold text-white flex items-center justify-center gap-1.5 transition-colors shadow-md"
          >
            <Volume2 className="w-4 h-4" />
            <span>Test Voice Sample</span>
          </button>
        </div>
      )}

      {/* LIVE 2-WAY VOICE CONVERSATION BANNER / ORB */}
      {responseMode === 'live-voice' && (
        <div className="bg-gradient-to-r from-rose-950/75 via-slate-900/95 to-red-950/75 border-b border-rose-800/40 px-6 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-4">
            <div
              className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${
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
                <Volume2 className="w-6 h-6" />
              ) : liveOrbState === 'listening' ? (
                <Mic className="w-6 h-6" />
              ) : liveOrbState === 'thinking' ? (
                <RefreshCw className="w-6 h-6 animate-spin" />
              ) : (
                <Radio className="w-6 h-6" />
              )}
            </div>

            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs sm:text-sm font-black text-white uppercase tracking-wider">
                  Live 2-Way Voice Mode
                </span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                    liveOrbState === 'speaking'
                      ? 'bg-rose-500/20 text-rose-300'
                      : liveOrbState === 'listening'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : liveOrbState === 'thinking'
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {isSynthesizingVoice ? 'synthesizing voice' : liveOrbState}
                </span>
              </div>
              <p className="text-xs text-slate-300">
                {liveOrbState === 'listening'
                  ? 'Listening... Speak naturally in Urdu, English, Roman Urdu, or any language.'
                  : liveOrbState === 'speaking'
                  ? 'AI speaking — tap Mic or Stop anytime to interrupt.'
                  : liveOrbState === 'thinking'
                  ? 'Thinking & preparing neural voice reply...'
                  : 'Tap the microphone below to begin speaking.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Animated Sound Waves */}
            <div className="flex items-end gap-1 h-8 px-3 py-1 rounded-xl bg-slate-950/80 border border-slate-800">
              {[35, 75, 100, 55, 90, 45, 85, 100, 65, 40].map((h, i) => (
                <span
                  key={i}
                  style={{
                    height:
                      liveOrbState === 'speaking' || liveOrbState === 'listening'
                        ? `${Math.min(100, Math.round(h * (0.45 + (i % 3) * 0.28)))}%`
                        : '20%',
                  }}
                  className={`w-1 rounded-full transition-all duration-150 ${
                    liveOrbState === 'speaking'
                      ? 'bg-rose-500 animate-pulse'
                      : liveOrbState === 'listening'
                      ? 'bg-emerald-400 animate-pulse'
                      : 'bg-slate-700'
                  }`}
                />
              ))}
            </div>

            {(isPlayingId || isSynthesizingVoice) && (
              <button
                onClick={stopSpeech}
                className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1 shadow-md"
              >
                <Square className="w-3.5 h-3.5 fill-white" />
                <span>Interrupt AI</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* ACTIVE SPEECH INTERRUPT & VOLUME BAR */}
      {(isPlayingId || isSynthesizingVoice) && responseMode !== 'live-voice' && (
        <div className="bg-slate-900 border-b border-rose-900/40 px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300 shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
            <span className="font-semibold text-rose-400">
              {isSynthesizingVoice ? 'Generating Human Voice...' : 'Voice Answer Playing'}
            </span>
            <span className="text-slate-500 hidden sm:inline">• {activeAudioEngineLabel}</span>
            <div className="hidden md:flex items-end gap-0.5 h-4 ml-2">
              {[40, 80, 100, 60, 90, 50].map((v, idx) => (
                <span
                  key={idx}
                  style={{ height: isPaused ? '25%' : `${v}%` }}
                  className="w-1 bg-rose-500/80 rounded-full animate-pulse"
                />
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="hidden sm:flex items-center gap-1.5 text-[11px]">
              <Volume1 className="w-3.5 h-3.5 text-slate-400" />
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={speechVolume}
                onChange={(e) => setSpeechVolume(parseFloat(e.target.value))}
                className="w-20 accent-rose-500 cursor-pointer"
                title="Voice Volume"
              />
            </div>

            {!isSynthesizingVoice && (
              <button
                onClick={pauseResumeSpeech}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold flex items-center gap-1"
              >
                {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                <span>{isPaused ? 'Resume' : 'Pause'}</span>
              </button>
            )}
            <button
              onClick={stopSpeech}
              className="px-2.5 py-1 rounded-lg bg-rose-600/30 hover:bg-rose-600 text-rose-200 hover:text-white border border-rose-500/40 font-semibold flex items-center gap-1 transition-colors"
            >
              <Square className="w-3 h-3 fill-current" />
              <span>Stop / Interrupt</span>
            </button>
          </div>
        </div>
      )}

      {voiceWarning && (
        <div className="bg-amber-950/80 border-b border-amber-500/40 px-6 py-2 flex items-center justify-between text-xs text-amber-200 shrink-0">
          <span>{voiceWarning}</span>
          <button onClick={() => setVoiceWarning(null)} className="text-amber-300 hover:text-white ml-4">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* MESSAGES SCROLL AREA */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          const isCurrentlyPlaying = isPlayingId === msg.id;
          const rtlContent = isRtlText(msg.content);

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
                className={`group relative rounded-3xl p-4 sm:p-5 text-sm leading-relaxed transition-all max-w-[calc(100%-3rem)] ${
                  isUser
                    ? 'bg-gradient-to-r from-rose-600 to-red-600 text-white rounded-tr-none shadow-xl shadow-rose-950/40'
                    : isCurrentlyPlaying
                    ? 'bg-slate-900 border-2 border-rose-500/80 text-slate-100 rounded-tl-none shadow-2xl shadow-rose-900/20'
                    : 'bg-slate-900/90 border border-slate-800 text-slate-200 rounded-tl-none shadow-lg'
                }`}
              >
                <div className="flex items-center justify-between gap-4 mb-2 text-[11px] opacity-80">
                  <div className="flex items-center gap-1.5 font-bold">
                    <span>{isUser ? (language === 'ur' ? 'آپ' : 'You') : 'Zaynoor Voice AI'}</span>
                    {msg.detectedLanguage?.name && !isUser && (
                      <span className="px-1.5 py-0.2 rounded bg-slate-800 text-slate-300 text-[9px] font-semibold border border-slate-700">
                        {msg.detectedLanguage.name}
                      </span>
                    )}
                    {!isUser && isCurrentlyPlaying && (
                      <span className="px-1.5 py-0.2 rounded bg-rose-500/30 text-rose-300 text-[9px] font-bold uppercase animate-pulse">
                        Speaking
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-[10px]">{msg.timestamp}</span>
                </div>

                {/* Content with automatic RTL support for Urdu/Arabic/Pashto/Persian */}
                <div
                  dir={rtlContent ? 'rtl' : 'ltr'}
                  className={`whitespace-pre-wrap font-sans text-sm ${rtlContent ? 'text-right leading-loose' : ''}`}
                >
                  {msg.content}
                </div>

                {/* Translated Sub-block */}
                {msg.translatedContent && (
                  <div
                    dir={isRtlText(msg.translatedContent) ? 'rtl' : 'ltr'}
                    className="mt-3 p-3 rounded-2xl bg-slate-950/90 border border-slate-800 text-xs text-emerald-200 whitespace-pre-wrap"
                  >
                    <div className="flex items-center justify-between text-[10px] font-bold text-emerald-400 uppercase mb-1">
                      <span>Translated ({msg.translatedLang})</span>
                      <button
                        onClick={() => speakText(msg.translatedContent!, `${msg.id}_tr`, msg.translatedLang)}
                        className="flex items-center gap-1 text-rose-300 hover:text-white"
                      >
                        <Volume2 className="w-3 h-3" />
                        <span>Speak</span>
                      </button>
                    </div>
                    {msg.translatedContent}
                  </div>
                )}

                {/* Assistant Footer Controls: Speaker / Replay / Pause / Stop / Translate / Copy */}
                {!isUser && (
                  <div className="mt-4 pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                    <div className="flex flex-wrap items-center gap-2">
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
                            onClick={() => speakText(msg.content, msg.id, msg.detectedLanguage?.code)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                            title="Replay from start"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={stopSpeech}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-700 text-slate-200"
                            title="Stop"
                          >
                            <Square className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => speakText(msg.content, msg.id, msg.detectedLanguage?.code)}
                          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-rose-600/30 text-slate-200 hover:text-rose-200 border border-slate-700 flex items-center gap-1.5 transition-colors font-semibold"
                          title="Speak AI response aloud"
                        >
                          <Volume2 className="w-3.5 h-3.5 text-rose-400" />
                          <span>{language === 'ur' ? 'آواز میں سنیں' : 'Speak Answer'}</span>
                        </button>
                      )}

                      {/* Quick Multilingual Translate Selector */}
                      <select
                        value=""
                        disabled={translatingId === msg.id}
                        onChange={(e) => {
                          if (e.target.value) handleTranslateMessage(msg.id, msg.content, e.target.value);
                        }}
                        className="bg-slate-800 border border-slate-700 rounded-lg px-2 py-1 text-[11px] text-slate-200 cursor-pointer focus:outline-none"
                      >
                        <option value="">
                          {translatingId === msg.id ? 'Translating...' : 'Translate to...'}
                        </option>
                        <option value="ur">Urdu (اردو)</option>
                        <option value="roman-ur">Roman Urdu</option>
                        <option value="en">English</option>
                        <option value="ar">Arabic (العربية)</option>
                        <option value="hi">Hindi (हिन्दी)</option>
                        <option value="tr">Turkish (Türkçe)</option>
                        <option value="fr">French</option>
                        <option value="es">Spanish</option>
                        <option value="zh">Chinese</option>
                      </select>

                      <span className="font-mono text-[10px] text-rose-400/80 hidden sm:inline">
                        {msg.model || 'gemini-3.5-flash-lite'}
                      </span>
                    </div>

                    <button
                      onClick={() => handleCopy(msg.id, msg.content)}
                      className="hover:text-white transition-colors flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-slate-800"
                    >
                      {copiedId === msg.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span className="text-emerald-400">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {(isLoading || isTranscribingAudio) && (
          <div className="flex gap-3 max-w-4xl mr-auto animate-pulse">
            <div className="w-9 h-9 rounded-2xl bg-slate-900 border border-slate-700 flex items-center justify-center text-rose-400">
              <Bot className="w-4 h-4" />
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-3xl rounded-tl-none p-5 text-sm text-slate-300 flex items-center gap-3">
              <RefreshCw className="w-4 h-4 animate-spin text-rose-500" />
              <span>
                {isTranscribingAudio
                  ? 'Transcribing spoken voice via Gemini Audio STT...'
                  : language === 'ur'
                  ? 'زینور اے آئی جواب تیار کر رہا ہے...'
                  : 'Zaynoor Neural Reasoning in progress...'}
              </span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* INPUT FORM, ATTACHMENT & MICROPHONE DOCK */}
      <div className="p-3 sm:p-4 border-t border-slate-800 bg-slate-900/80 backdrop-blur-xl shrink-0">
        {pendingAttachment && (
          <div className="max-w-4xl mx-auto mb-2 px-3 py-1.5 rounded-xl bg-slate-950 border border-rose-500/40 text-xs flex items-center justify-between text-slate-200">
            <span className="flex items-center gap-2 truncate">
              <Paperclip className="w-3.5 h-3.5 text-rose-400 shrink-0" />
              <span className="truncate">Attached: <strong>{pendingAttachment.name}</strong></span>
            </span>
            <button onClick={() => setPendingAttachment(null)} className="text-slate-400 hover:text-white ml-2">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <form onSubmit={handleSend} className="max-w-4xl mx-auto flex items-center gap-2 sm:gap-3">
          {/* File / Image Attachment */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,.txt,.md,.csv,.json,.ts,.tsx,.js,.py"
            onChange={handleFileAttach}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="p-3 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white transition-colors shrink-0"
            title="Attach Image or Document for Q&A"
          >
            <Paperclip className="w-4 h-4 text-rose-400" />
          </button>

          {/* Animated Microphone STT Button */}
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
                ? 'Listening... Click to stop'
                : `Voice Input (${currentLangMeta.nativeName})`
            }
          >
            {isRecording ? <MicOff className="w-5 h-5 text-white" /> : <Mic className="w-5 h-5 text-rose-400" />}
          </button>

          {/* Text Input */}
          <div className="relative flex-1">
            <input
              type="text"
              dir={isRtlText(input) || currentLangMeta.rtl ? 'rtl' : 'ltr'}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                isRecording
                  ? 'Listening... Speak naturally (tap mic again to stop)'
                  : language === 'ur'
                  ? 'اردو، رومن اردو یا انگریزی میں لکھیں یا مائیک دبائیں...'
                  : 'Ask anything in Urdu, Roman Urdu, English, or 24+ languages...'
              }
              className="w-full bg-slate-950 border border-slate-700/80 rounded-2xl px-4 sm:px-5 py-3.5 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500/50"
            />
          </div>

          {/* Send Button */}
          <button
            type="submit"
            disabled={(!input.trim() && !pendingAttachment) || isLoading}
            className="px-4 sm:px-6 py-3.5 rounded-2xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white font-bold text-sm flex items-center gap-2 shadow-lg shadow-rose-600/30 disabled:opacity-50 disabled:cursor-not-allowed transition-all shrink-0"
          >
            <span className="hidden sm:inline">{language === 'ur' ? 'بھیجیں' : 'Send'}</span>
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
