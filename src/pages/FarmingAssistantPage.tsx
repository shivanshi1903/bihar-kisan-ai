import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bot, Loader2, Mic, MicOff, Send, Volume2 } from 'lucide-react';
import { motion } from 'motion/react';
import { useAgriData } from '../context/AgriDataContext';
import { aggregateByCrop, computeOverviewStats } from '../utils/analyticsEngine';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
}

const SUGGESTED_QUESTIONS = [
  'Which crops perform best in my district based on recent Bihar statistics?',
  'How should I manage irrigation for Rabi wheat during crown root initiation?',
  'What safe storage moisture level prevents grain damage in Bihar humidity?',
  'What documents are required to register on Bihar DBT Agriculture portal?',
];

export const FarmingAssistantPage: React.FC = () => {
  const { selectedDistrict, districtInfo, dataset, addToast } = useAgriData();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: `Hello! I am your Bihar KisanSathi AI Assistant, currently configured for ${selectedDistrict} (${districtInfo.zone}). Ask me about crop planning, irrigation scheduling, soil practices, or Bihar agricultural schemes in English.`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const overview = useMemo(() => computeOverviewStats(dataset), [dataset]);
  const districtCrops = useMemo(
    () => aggregateByCrop(dataset, { district: selectedDistrict, year: overview.latestYear }),
    [dataset, selectedDistrict, overview.latestYear]
  );

  const districtContextSummary = useMemo(() => {
    const topStr = districtCrops
      .slice(0, 4)
      .map((c) => `${c.crop}: ${c.totalProductionTonnes}t (${c.weightedYieldKgPerHa} kg/ha)`)
      .join(', ');
    return `${selectedDistrict} (${overview.latestYear}): ${topStr}`;
  }, [districtCrops, selectedDistrict, overview.latestYear]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, loading]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const historyPayload = messages
      .filter((m) => m.id !== 'welcome')
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: historyPayload,
          district: selectedDistrict,
          districtContextSummary,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Assistant failed to respond.');
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `m-${Date.now()}`,
            role: 'model',
            text: data.reply,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
      }
    } catch {
      setError('Network error while contacting AI Farming Assistant.');
    } finally {
      setLoading(false);
    }
  };

  const toggleVoiceInput = () => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRec) {
      addToast({
        title: 'Voice Input Unsupported',
        detail: 'Your browser does not support Web Speech recognition. Please type your question.',
        tone: 'info',
      });
      return;
    }

    const recognition = new SpeechRec() as {
      lang: string;
      interimResults: boolean;
      onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      onerror: () => void;
      onend: () => void;
      start: () => void;
    };
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    setListening(true);

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  const speakText = (text: string) => {
    if (!('speechSynthesis' in window)) {
      addToast({
        title: 'Voice Output Unavailable',
        detail: 'Speech synthesis is not available in this browser.',
        tone: 'info',
      });
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'en-IN';
    window.speechSynthesis.speak(utter);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1C3025]">
            AI Farming Assistant · {selectedDistrict}
          </h1>
          <p className="text-sm text-[#546B5C] mt-0.5">
            Grounded in {selectedDistrict} ({districtInfo.zone}) records. Responses remain strictly in English with explicit uncertainty when data is unavailable.
          </p>
        </div>
      </div>

      {/* Suggested Questions */}
      <div className="flex flex-wrap gap-2">
        {SUGGESTED_QUESTIONS.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => sendMessage(q)}
            disabled={loading}
            className="text-left text-xs px-3 py-2 rounded-lg bg-white border border-[#DFE6D5] hover:border-[#278A4D] text-[#1C3025] transition-colors"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Chat Window */}
      <div className="bg-white border border-[#DFE6D5] rounded-2xl flex flex-col h-[540px]">
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-[#174D32] text-white'
                    : 'bg-[#F8FAF2] border border-[#E2E8DC] text-[#1C3025]'
                }`}
              >
                <div className="flex items-center justify-between gap-4 mb-1 text-[11px] opacity-75">
                  <span className="font-semibold flex items-center gap-1">
                    {msg.role === 'model' && <Bot className="w-3.5 h-3.5 text-[#278A4D]" />}
                    {msg.role === 'user' ? 'Farmer' : 'Bihar KisanSathi AI'}
                  </span>
                  <div className="flex items-center gap-2">
                    <span>{msg.timestamp}</span>
                    {msg.role === 'model' && (
                      <button
                        type="button"
                        onClick={() => speakText(msg.text)}
                        className="hover:text-[#174D32]"
                        aria-label="Read message aloud"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                <div className="whitespace-pre-wrap">{msg.text}</div>
              </div>
            </motion.div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="bg-[#F8FAF2] border border-[#E2E8DC] rounded-2xl px-4 py-3 text-sm text-[#546B5C] flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#278A4D]" />
                <span>Consulting {selectedDistrict} agricultural context...</span>
              </div>
            </div>
          )}
        </div>

        {error && (
          <div className="mx-5 mb-3 px-4 py-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-900">
            {error}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="p-4 border-t border-[#EBF0E4] flex items-center gap-2"
        >
          <button
            type="button"
            onClick={toggleVoiceInput}
            className={`p-2.5 rounded-lg border transition-colors shrink-0 ${
              listening
                ? 'bg-[#F5C542] border-[#E8AC23] text-[#103B27]'
                : 'bg-white border-[#D4DEC8] text-[#174D32] hover:bg-[#EFF4E8]'
            }`}
            aria-label="Voice input"
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Ask about ${selectedDistrict} crops, irrigation, soil, or schemes...`}
            className="flex-1 rounded-lg border border-[#D4DEC8] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#278A4D]"
          />

          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#174D32] text-white text-sm font-medium hover:bg-[#103B27] disabled:opacity-50 shrink-0"
          >
            <Send className="w-4 h-4 text-[#F5C542]" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </div>
    </div>
  );
};
