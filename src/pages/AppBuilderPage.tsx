import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { SEOHead } from '../components/common/SEOHead';
import { PWAInstallButton } from '../components/common/PWAInstallButton';
import {
  Smartphone,
  Sparkles,
  Download,
  Copy,
  Check,
  Globe,
  Mic,
  ShieldCheck,
  FileCode,
  FolderTree,
  RefreshCw,
} from 'lucide-react';
import { PlanTierBanner } from '../components/common/PlanTierBanner';

type AndroidBuilderMode = 'compose' | 'webview';

export const AppBuilderPage: React.FC = () => {
  const { language, useCredits, pendingPrompt, setPendingPrompt, isPro, openUpgradeModal } = useApp();
  const [builderMode, setBuilderMode] = useState<AndroidBuilderMode>('webview');
  const [appName, setAppName] = useState('ZaynoorAI');
  const [packageName, setPackageName] = useState('ai.zaynoor.app');
  const [websiteUrl, setWebsiteUrl] = useState(
    typeof window !== 'undefined' ? window.location.origin : 'https://zaynoor.ai'
  );
  const [description, setDescription] = useState(
    'Official Zaynoor AI Mobile WebView App with Voice Microphone, Offline Cache & RTL Urdu Support'
  );
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedFile, setSelectedFile] = useState<string>('app/src/main/java/MainActivity.kt');
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastGeneratedMode, setLastGeneratedMode] = useState<AndroidBuilderMode>('compose');

  useEffect(() => {
    if (pendingPrompt && pendingPrompt.trim()) {
      setDescription(pendingPrompt.trim());
      setBuilderMode('compose');
      setPendingPrompt('');
    }
  }, [pendingPrompt, setPendingPrompt]);

  const [files, setFiles] = useState<Record<string, string>>({
    'app/src/main/java/MainActivity.kt': `package ai.zaynoor.flow

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            MaterialTheme {
                Surface(
                    modifier = Modifier.fillMaxSize(),
                    color = Color(0xFF0F172A)
                ) {
                    MainScreen()
                }
            }
        }
    }
}

@Composable
fun MainScreen() {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.SpaceBetween
    ) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Box(
                modifier = Modifier
                    .size(80.dp)
                    .background(
                        Brush.linearGradient(
                            listOf(Color(0xFFE11D48), Color(0xFF990011))
                        ),
                        shape = RoundedCornerShape(24.dp)
                    ),
                contentAlignment = Alignment.Center
            ) {
                Text("Z", fontSize = 42.sp, fontWeight = FontWeight.Bold, color = Color.White)
            }
            Spacer(modifier = Modifier.height(20.dp))
            Text(
                text = "ZaynoorFlow",
                fontSize = 28.sp,
                fontWeight = FontWeight.ExtraBold,
                color = Color.White
            )
            Spacer(modifier = Modifier.height(8.dp))
            Text(
                text = "Jetpack Compose 1.7 • Material 3",
                fontSize = 14.sp,
                color = Color(0xFF94A3B8)
            )
        }

        Card(
            modifier = Modifier.fillMaxWidth(),
            colors = CardDefaults.cardColors(containerColor = Color(0xFF1E293B)),
            shape = RoundedCornerShape(20.dp)
        ) {
            Column(modifier = Modifier.padding(20.dp)) {
                Text(
                    text = "App Architecture",
                    fontSize = 16.sp,
                    fontWeight = FontWeight.Bold,
                    color = Color.White
                )
                Spacer(modifier = Modifier.height(10.dp))
                Text(
                    text = "• Modern Single-Activity Architecture\\n• StateFlow & Coroutines Ready\\n• Natively Styled with Crimson Theme\\n• Full RTL & Urdu Nastaliq Typography",
                    fontSize = 13.sp,
                    color = Color(0xFFCBD5E1),
                    lineHeight = 22.sp
                )
            }
        }

        Button(
            onClick = { /* Handle action */ },
            modifier = Modifier
                .fillMaxWidth()
                .height(54.dp),
            colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFE11D48)),
            shape = RoundedCornerShape(16.dp)
        ) {
            Text("Launch Android App", fontSize = 16.sp, fontWeight = FontWeight.Bold)
        }
    }
}`,
    'app/build.gradle.kts': `plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.kotlin.compose)
}

android {
    namespace = "ai.zaynoor.flow"
    compileSdk = 35

    defaultConfig {
        applicationId = "ai.zaynoor.flow"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }

    buildFeatures {
        compose = true
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

dependencies {
    implementation(platform(libs.androidx.compose.bom))
    implementation(libs.androidx.ui)
    implementation(libs.androidx.material3)
    implementation(libs.androidx.activity.compose)
}`,
    'app/src/main/AndroidManifest.xml': `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <uses-permission android:name="android.permission.INTERNET" />
    <application
        android:allowBackup="true"
        android:icon="@mipmap/ic_launcher"
        android:label="ZaynoorFlow"
        android:roundIcon="@mipmap/ic_launcher_round"
        android:supportsRtl="true"
        android:theme="@style/Theme.ZaynoorFlow">
        <activity
            android:name=".MainActivity"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>`,
  });

  const runGenerate = async (opts: {
    mode: AndroidBuilderMode;
    name: string;
    pkg: string;
    url: string;
    desc: string;
  }) => {
    if (!opts.name.trim() || !/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/.test(opts.pkg.trim())) {
      setErrorMsg('Please enter a valid App Name and reverse-domain Package Name (e.g. ai.zaynoor.app).');
      return;
    }
    if (opts.mode === 'webview' && !/^https?:\/\/[a-zA-Z0-9.-]+(:\d+)?(\/.*)?$/.test(opts.url.trim())) {
      setErrorMsg('Please enter a valid https:// or http:// Website URL for the Android WebView APK.');
      return;
    }

    setErrorMsg(null);
    setIsGenerating(true);
    useCredits(opts.mode === 'webview' ? 15 : 40);
    try {
      const res = await fetch('/api/android-builder/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: opts.mode,
          appName: opts.name.trim(),
          packageName: opts.pkg.trim(),
          websiteUrl: opts.url.trim(),
          description: opts.desc,
        }),
      });
      const data = await res.json();
      if (data.files) {
        setFiles(data.files);
        setLastGeneratedMode(opts.mode);
        const firstFile = Object.keys(data.files)[0];
        if (firstFile) setSelectedFile(firstFile);
      } else {
        setErrorMsg(data.error || 'Failed to generate Android project files.');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Network error communicating with Android compiler service.');
    } finally {
      setIsGenerating(false);
    }
  };

  useEffect(() => {
    const initialOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://zaynoor.ai';
    runGenerate({
      mode: 'webview',
      name: 'ZaynoorAI',
      pkg: 'ai.zaynoor.app',
      url: initialOrigin,
      desc: 'Official Zaynoor AI Mobile WebView App with Voice Microphone, Offline Cache & RTL Urdu Support',
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleGenerate = () => {
    runGenerate({
      mode: builderMode,
      name: appName,
      pkg: packageName,
      url: websiteUrl,
      desc: description,
    });
  };

  const handleWrapZaynoorPreset = () => {
    const currentOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://zaynoor.ai';
    const nextDesc = 'Official Zaynoor AI Mobile WebView App with Voice Microphone, Offline Cache & RTL Urdu Support';
    setBuilderMode('webview');
    setAppName('ZaynoorAI');
    setPackageName('ai.zaynoor.app');
    setWebsiteUrl(currentOrigin);
    setDescription(nextDesc);
    runGenerate({
      mode: 'webview',
      name: 'ZaynoorAI',
      pkg: 'ai.zaynoor.app',
      url: currentOrigin,
      desc: nextDesc,
    });
  };

  const handleCopyCurrentFile = () => {
    navigator.clipboard.writeText(files[selectedFile] || '');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadBundle = () => {
    if (builderMode === 'compose' && !isPro) {
      openUpgradeModal('Custom Jetpack Compose Gradle Bundle Export');
      return;
    }
    const bundleText = Object.entries(files)
      .map(([fname, content]) => `// ===================== ${fname} =====================\n${content}\n\n`)
      .join('\n');
    const blob = new Blob([bundleText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const suffix = builderMode === 'webview' ? 'android-webview-project.txt' : 'android-compose-project.txt';
    a.download = `${appName.replace(/[^a-zA-Z0-9_-]/g, '') || 'ZaynoorAI'}-${suffix}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="flex-1 flex flex-col min-h-[calc(100vh-4rem)] bg-slate-950 text-slate-100">
      <SEOHead
        title={language === 'ur' ? 'اینڈرائیڈ ایپ و ویب ویو اسٹوڈیو — زینور اے آئی' : 'Android App & WebView APK Builder — Zaynoor AI'}
        description="Install Zaynoor AI directly on Android/iOS/Desktop or generate a ready-to-compile Kotlin Android Studio WebView & Jetpack Compose APK project."
      />

      <div className="px-6 pt-4">
        <PlanTierBanner
          freeSummaryEn="Instant PWA Mobile/Desktop Install + Website-to-Android WebView APK Source & Bundle Download"
          freeSummaryUr="فوری موبائل/ڈیسک ٹاپ ایپ انسٹال اور ویب سائٹ سے اینڈرائیڈ WebView APK سورس ڈاؤنلوڈ مکمل مفت"
          proSummaryEn="Custom Jetpack Compose Gradle Bundle Export & Production Play Store Packaging"
          proSummaryUr="کسٹم جیٹ پیک کمپوز گریڈل بنڈل ایکسپورٹ اور پلے اسٹور پیکجنگ"
          featureLabel="Custom Jetpack Compose Gradle Bundle Export"
        />
      </div>

      {/* Top Banner */}
      <div className="px-6 py-4 border-b border-slate-800 bg-slate-900/60 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white shadow-lg shadow-emerald-600/30">
            <Smartphone className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-bold text-white flex flex-wrap items-center gap-2">
              <span>{language === 'ur' ? 'موبائل ایپ اور اینڈرائیڈ اسٹوڈیو' : 'Android App & WebView APK Studio'}</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-semibold">
                {builderMode === 'webview' ? 'WebView APK + Mic' : 'Kotlin & Compose'}
              </span>
            </h1>
            <p className="text-xs text-slate-400">
              {language === 'ur'
                ? 'اس ویب سائٹ کو فوری موبائل ایپ کے طور پر انسٹال کریں یا اینڈرائیڈ اسٹوڈیو APK سورس کوڈ تیار کریں'
                : 'Install this website immediately on your phone/PC or export an Android Studio WebView / Compose APK project'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <PWAInstallButton compact />
          <button
            onClick={handleWrapZaynoorPreset}
            className="px-3 py-1.5 rounded-lg bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/40 text-rose-200 text-xs font-bold flex items-center gap-1.5 transition-colors"
          >
            <Globe className="w-3.5 h-3.5 text-rose-400" />
            <span>{language === 'ur' ? 'زینور ایپ پری سیٹ' : 'Wrap This Website into App'}</span>
          </button>
          <button
            onClick={handleCopyCurrentFile}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium flex items-center gap-1.5 transition-colors"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied!' : 'Copy File'}</span>
          </button>
          <button
            onClick={handleDownloadBundle}
            className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-emerald-600/30 transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            <span>
              {builderMode === 'webview'
                ? (language === 'ur' ? 'WebView APK سورس ڈاؤنلوڈ' : 'Download WebView APK Source')
                : 'Download Compose Bundle'}
            </span>
          </button>
        </div>
      </div>

      {/* Mode Selector + Inputs Configuration */}
      <div className="p-4 border-b border-slate-800 bg-slate-900/30 space-y-3">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex p-1 rounded-xl bg-slate-950 border border-slate-800">
            <button
              type="button"
              onClick={() => setBuilderMode('webview')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                builderMode === 'webview'
                  ? 'bg-emerald-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Website-to-Android App (WebView APK)</span>
            </button>
            <button
              type="button"
              onClick={() => setBuilderMode('compose')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                builderMode === 'compose'
                  ? 'bg-rose-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Native Jetpack Compose</span>
            </button>
          </div>

          <span className="text-[11px] text-slate-400">
            Active Project Mode:{' '}
            <strong className="text-emerald-400">
              {lastGeneratedMode === 'webview' ? 'Android WebView APK Shell' : 'Jetpack Compose 1.7'}
            </strong>
          </span>
        </div>

        {errorMsg && (
          <div className="max-w-7xl mx-auto p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs">
            {errorMsg}
          </div>
        )}

        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">App Name</label>
            <input
              type="text"
              value={appName}
              onChange={(e) => setAppName(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">Package Name</label>
            <input
              type="text"
              value={packageName}
              onChange={(e) => setPackageName(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">
              {builderMode === 'webview' ? 'Target Website URL (Live App Shell)' : 'Features & Requirements'}
            </label>
            <div className="flex gap-2">
              {builderMode === 'webview' ? (
                <input
                  type="url"
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  placeholder="https://your-site-url"
                  className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              ) : (
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              )}
              <button
                onClick={handleGenerate}
                disabled={isGenerating}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-md shadow-emerald-600/30 shrink-0"
              >
                {isGenerating ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                <span>Generate</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Editor, File Tree & Mobile Preview */}
      <div className="flex-1 flex flex-col lg:flex-row p-4 gap-4">
        {/* Project File Tree */}
        <div className="w-full lg:w-64 bg-slate-900/60 border border-slate-800 rounded-2xl p-4 shrink-0">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
            <FolderTree className="w-3.5 h-3.5 text-emerald-400" />
            <span>Android Project Files</span>
          </h3>

          <div className="space-y-1 text-xs">
            {Object.keys(files).map((fileName) => {
              const isSelected = selectedFile === fileName;
              return (
                <button
                  key={fileName}
                  onClick={() => setSelectedFile(fileName)}
                  className={`w-full text-left px-3 py-2 rounded-xl transition-all flex items-center gap-2 ${
                    isSelected
                      ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/40 font-semibold'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                  }`}
                >
                  <FileCode className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{fileName.split('/').pop()}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-6 pt-4 border-t border-slate-800/80 text-[11px] text-slate-400 space-y-2">
            <p className="font-semibold text-slate-300">Android Studio Build Steps:</p>
            <ol className="list-decimal list-inside space-y-1 text-slate-400">
              <li>Create Empty Views / Compose Activity</li>
              <li>Set package `{packageName}`</li>
              <li>Paste these 3 generated files</li>
              <li>Build &gt; Build APK(s) or Run</li>
            </ol>
          </div>
        </div>

        {/* Code Viewer */}
        <div className="flex-1 bg-slate-900/50 border border-slate-800 rounded-2xl overflow-hidden flex flex-col shadow-inner min-h-[380px]">
          <div className="px-4 py-2.5 border-b border-slate-800 bg-slate-950/80 flex items-center justify-between text-xs text-slate-400 font-mono">
            <span>{selectedFile}</span>
            <span className="text-emerald-400 font-semibold">
              {lastGeneratedMode === 'webview' ? 'Kotlin WebView + Audio' : 'Kotlin 2.0 / Compose'}
            </span>
          </div>

          <div className="flex-1 p-4 font-mono text-xs overflow-auto bg-slate-950 text-slate-200 max-h-[540px]">
            <pre className="whitespace-pre">{files[selectedFile] || ''}</pre>
          </div>
        </div>

        {/* Mobile Device Shell Preview */}
        <div className="w-full lg:w-72 bg-slate-900/60 border border-slate-800 rounded-2xl p-4 shrink-0 flex flex-col justify-between gap-4">
          <div>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
              Mobile App Frame Preview
            </h3>
            <div className="mx-auto w-56 rounded-[2rem] border-4 border-slate-700 bg-[#090d16] p-3 shadow-2xl">
              <div className="w-16 h-1.5 bg-slate-700 rounded-full mx-auto mb-3" />
              <div className="rounded-2xl bg-gradient-to-b from-rose-950/70 to-slate-950 border border-rose-500/30 p-3.5 space-y-3 text-center">
                <div className="w-12 h-12 mx-auto rounded-2xl bg-gradient-to-br from-rose-600 to-red-800 flex items-center justify-center text-white font-black text-xl shadow-lg">
                  {appName.charAt(0).toUpperCase() || 'Z'}
                </div>
                <div>
                  <p className="text-sm font-extrabold text-white truncate">{appName || 'ZaynoorAI'}</p>
                  <p className="text-[10px] text-slate-400 font-mono truncate">{packageName}</p>
                </div>
                <div className="space-y-1.5 text-left text-[10px] text-slate-300 bg-slate-950/80 rounded-xl p-2.5 border border-slate-800">
                  <div className="flex items-center gap-1.5">
                    <Globe className="w-3 h-3 text-emerald-400 shrink-0" />
                    <span className="truncate">
                      {lastGeneratedMode === 'webview' ? websiteUrl : 'Native Material 3 UI'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Mic className="w-3 h-3 text-rose-400 shrink-0" />
                    <span>Voice &amp; Speech Enabled</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <ShieldCheck className="w-3 h-3 text-amber-400 shrink-0" />
                    <span>HTTPS + Storage Ready</span>
                  </div>
                </div>
              </div>
              <div className="w-12 h-1 bg-slate-700 rounded-full mx-auto mt-3" />
            </div>
          </div>

          <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3 space-y-2">
            <p className="text-[11px] font-bold text-white">
              {language === 'ur' ? 'فوری ایپ انسٹال (بغیر APK بلڈ)' : 'Want the App on Your Phone Now?'}
            </p>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              {language === 'ur'
                ? 'آپ نیچے بٹن سے اسی وقت PWA موبائل ایپ انسٹال کر سکتے ہیں:'
                : 'Install Zaynoor AI directly onto Android, iPhone, or Desktop right now without compiling:'}
            </p>
            <PWAInstallButton />
          </div>
        </div>
      </div>
    </div>
  );
};
