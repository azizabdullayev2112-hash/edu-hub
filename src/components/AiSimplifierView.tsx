import React, { useState } from 'react';
import { Sparkles, Settings2, Send, Copy, Check, AlertCircle, Lightbulb, BookOpen, Cpu } from 'lucide-react';
import { AcademicTerm } from '../types';

export const AiSimplifierView: React.FC = () => {
  const [concept, setConcept] = useState('');
  const [baseUrl, setBaseUrl] = useState(() => localStorage.getItem('openedu_freellm_url') || 'http://localhost:3001/v1');
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('openedu_freellm_key') || '');
  const [model, setModel] = useState(() => localStorage.getItem('openedu_freellm_model') || 'auto');
  const [showSettings, setShowSettings] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AcademicTerm | null>(null);
  const [copied, setCopied] = useState(false);

  const saveSettings = (newUrl: string, newKey: string, newModel: string) => {
    setBaseUrl(newUrl);
    setApiKey(newKey);
    setModel(newModel);
    localStorage.setItem('openedu_freellm_url', newUrl);
    localStorage.setItem('openedu_freellm_key', newKey);
    localStorage.setItem('openedu_freellm_model', newModel);
  };

  const handleSimplify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!concept.trim()) return;

    setLoading(true);
    setError(null);
    setCopied(false);

    const endpoint = `${baseUrl.replace(/\/+$/, '')}/chat/completions`;

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(apiKey.trim() ? { Authorization: `Bearer ${apiKey.trim()}` } : {}),
        },
        body: JSON.stringify({
          model: model || 'auto',
          temperature: 0.4,
          messages: [
            {
              role: 'system',
              content:
                'You are an educational assistant for OpenEdu Hub. Return ONLY valid JSON (no markdown) with keys: id, term, category, difficulty ("Beginner"|"Intermediate"|"Advanced"), formalDefinition, eli5, analogy, keyTakeaway, tags (array of 3 strings).',
            },
            {
              role: 'user',
              content: `Explain this academic concept simply: ${concept.trim()}`,
            },
          ],
        }),
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}: ${await res.text()}`);
      }

      const data = await res.json();
      const raw = data?.choices?.[0]?.message?.content?.trim();
      if (!raw) throw new Error('Empty response from FreeLLMAPI.');

      const cleaned = raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
      const parsed = JSON.parse(cleaned) as AcademicTerm;
      setResult(parsed);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      setError(
        `Could not reach FreeLLMAPI at ${endpoint} (${msg}). Make sure FreeLLMAPI is running locally or update your endpoint in Settings.`
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCopyJson = () => {
    if (!result) return;
    navigator.clipboard.writeText(JSON.stringify(result, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-white flex items-center gap-2">
            <Cpu className="w-7 h-7 text-indigo-400" />
            <span>AI Concept Simplifier</span>
          </h2>
          <p className="text-slate-400 text-sm mt-1">
            Powered by your local <span className="text-indigo-300 font-medium">FreeLLMAPI</span> OpenAI-compatible gateway.
          </p>
        </div>

        <button
          onClick={() => setShowSettings(!showSettings)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-sm font-medium transition self-start"
        >
          <Settings2 className="w-4 h-4 text-indigo-400" />
          <span>Gateway Settings</span>
        </button>
      </div>

      {/* FreeLLMAPI Gateway Configuration */}
      {showSettings && (
        <div className="bg-slate-800/60 border border-slate-700/80 rounded-2xl p-5 mb-6 space-y-4">
          <div className="text-xs text-slate-400">
            Configure any OpenAI-compatible FreeLLMAPI endpoint. Keys stay strictly in your browser&apos;s local storage.
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Base URL</label>
              <input
                type="text"
                value={baseUrl}
                onChange={(e) => saveSettings(e.target.value, apiKey, model)}
                placeholder="http://localhost:3001/v1"
                className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">API Key (optional)</label>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => saveSettings(baseUrl, e.target.value, model)}
                placeholder="freellmapi-local"
                className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Model</label>
              <input
                type="text"
                value={model}
                onChange={(e) => saveSettings(baseUrl, apiKey, e.target.value)}
                placeholder="auto"
                className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>
        </div>
      )}

      {/* Prompt Input Form */}
      <form onSubmit={handleSimplify} className="bg-slate-800/40 border border-slate-700/60 rounded-2xl p-5 mb-8">
        <label className="block text-sm font-medium text-slate-300 mb-2">
          Enter any complex academic term or topic:
        </label>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={concept}
            onChange={(e) => setConcept(e.target.value)}
            placeholder="e.g. Quantum Entanglement, Consistent Hashing, Backpropagation..."
            className="flex-1 px-4 py-3 bg-slate-900/90 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 text-sm"
          />
          <button
            type="submit"
            disabled={loading || !concept.trim()}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-medium text-sm transition shadow-lg shadow-indigo-600/20"
          >
            <Send className="w-4 h-4" />
            <span>{loading ? 'Simplifying...' : 'Explain Simply'}</span>
          </button>
        </div>

        <div className="mt-3 flex flex-wrap gap-2 text-xs">
          <span className="text-slate-500">Try:</span>
          {['Consistent Hashing', 'Fourier Transform', 'OAuth 2.0'].map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => setConcept(sample)}
              className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 hover:text-white border border-slate-700 transition"
            >
              {sample}
            </button>
          ))}
        </div>
      </form>

      {/* Error Banner */}
      {error && (
        <div className="bg-rose-950/30 border border-rose-500/30 rounded-2xl p-4 mb-6 flex items-start gap-3 text-sm text-rose-200">
          <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-rose-300">Gateway Connection Issue</p>
            <p className="mt-1 text-rose-200/90">{error}</p>
          </div>
        </div>
      )}

      {/* Generated Card Result */}
      {result && (
        <div className="bg-slate-800/40 border border-slate-700/60 rounded-2xl p-6 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <span className="text-xs px-2.5 py-0.5 rounded-md bg-slate-700 text-indigo-300 font-medium">
                  {result.category}
                </span>
                <span className="text-xs px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 font-medium">
                  {result.difficulty}
                </span>
              </div>
              <h3 className="text-2xl font-bold text-white">{result.term}</h3>
            </div>

            <button
              onClick={handleCopyJson}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-700/60 hover:bg-slate-700 text-slate-200 text-xs font-medium transition"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied JSON!' : 'Copy JSON for PR'}</span>
            </button>
          </div>

          <div className="bg-indigo-950/30 border border-indigo-500/20 rounded-xl p-4 text-sm text-indigo-100">
            <span className="font-semibold text-indigo-300 flex items-center gap-1.5 mb-1 text-xs uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" /> ELI5 (Simple Breakdown)
            </span>
            {result.eli5}
          </div>

          <div className="bg-amber-950/20 border border-amber-500/20 rounded-xl p-4 text-sm text-amber-100">
            <span className="font-semibold text-amber-300 flex items-center gap-1.5 mb-1 text-xs uppercase tracking-wider">
              <Lightbulb className="w-3.5 h-3.5" /> Real-World Analogy
            </span>
            {result.analogy}
          </div>

          <div className="bg-slate-900/60 border border-slate-700/60 rounded-xl p-4 text-sm text-slate-300 font-serif italic">
            <span className="font-sans font-semibold text-slate-400 flex items-center gap-1.5 mb-1 text-xs uppercase tracking-wider not-italic">
              <BookOpen className="w-3.5 h-3.5" /> Formal Definition
            </span>
            &ldquo;{result.formalDefinition}&rdquo;
          </div>

          <div className="text-xs text-slate-400 bg-slate-900/40 p-3 rounded-xl border border-slate-800">
            <span className="text-indigo-400 font-medium">Why it matters: </span>
            {result.keyTakeaway}
          </div>
        </div>
      )}
    </div>
  );
};
