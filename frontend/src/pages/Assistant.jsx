import { useEffect, useRef, useState } from 'react';
import { Loader2, Mic, MicOff, Send, Sparkles, User } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import GlassCard from '../components/GlassCard.jsx';
import { api } from '../lib/api.js';
import { useI18n } from '../context/I18nContext.jsx';

function RichText({ text }) {
  return (
    <div className="space-y-1.5">
      {String(text).split('\n').map((raw, index) => {
        const bullet = /^[-•]\s+/.test(raw);
        const line = bullet ? raw.replace(/^[-•]\s+/, '') : raw;
        if (!line.trim()) return <div key={index} className="h-1" />;

        const parts = line.split(/(\*\*[^*]+\*\*)/g);
        return (
          <p key={index} className={bullet ? 'relative pl-3.5' : ''}>
            {bullet && <span className="absolute left-0 top-[7px] h-1 w-1 rounded-full bg-indigo-300" />}
            {parts.map((part, partIndex) =>
              part.startsWith('**') && part.endsWith('**') ? (
                <strong key={partIndex} className="font-semibold">{part.slice(2, -2)}</strong>
              ) : (
                <span key={partIndex}>{part}</span>
              ),
            )}
          </p>
        );
      })}
    </div>
  );
}

export default function Assistant() {
  const { t, lang } = useI18n();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [notice, setNotice] = useState('');
  const bottomRef = useRef(null);
  const recognitionRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, busy]);

  useEffect(() => () => recognitionRef.current?.stop?.(), []);

  const sendMessage = async (override) => {
    const text = String(override ?? input).trim();
    if (!text || busy) return;

    setInput('');
    setMessages((current) => [...current, { role: 'user', text }]);
    setBusy(true);

    try {
      const data = await api.post('/ai/chat', { message: text });
      setMessages((current) => [...current, { role: 'assistant', text: data.answer, source: data.source }]);
    } catch (err) {
      setMessages((current) => [
        ...current,
        { role: 'assistant', text: err.message, source: 'rules', error: true },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const startVoice = () => {
    if (listening) {
      recognitionRef.current?.stop?.();
      setListening(false);
      return;
    }
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setNotice(t('chat.voiceUnsupported'));
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = lang === 'bn' ? 'bn-BD' : 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setInput(transcript);
      sendMessage(transcript);
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
  };

  const quickPrompts = [t('chat.quick1'), t('chat.quick2'), t('chat.quick3'), t('chat.quick4')];

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('chat.title')}
        subtitle={t('chat.subtitle')}
        actions={<span className="badge badge-info"><Sparkles size={11} /> Veltory AI</span>}
      />

      <GlassCard className="flex h-[calc(100vh-210px)] min-h-[520px] flex-col overflow-hidden">
        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          {messages.length === 0 && (
            <div className="mx-auto max-w-lg py-8 text-center">
              <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl border border-indigo-400/25 bg-gradient-to-br from-indigo-500/20 to-cyan-400/10 text-indigo-300 shadow-glow">
                <Sparkles size={26} />
              </div>
              <h2 className="mt-4 font-display text-xl font-bold">{t('chat.welcome')}</h2>
              <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed muted">{t('chat.welcomeSub')}</p>

              <div className="mt-5 grid gap-2 sm:grid-cols-2">
                {quickPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendMessage(prompt)}
                    className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-left text-[11px] leading-relaxed text-slate-300 transition hover:border-indigo-400/35 hover:bg-indigo-500/5"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((message, index) => (
            <div key={index} className={`flex gap-2.5 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {message.role === 'assistant' && (
                <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-indigo-400/25 bg-indigo-500/15 text-indigo-300">
                  <Sparkles size={14} />
                </span>
              )}

              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs leading-relaxed sm:max-w-[75%] ${
                  message.role === 'user'
                    ? 'bg-gradient-to-br from-indigo-500 to-violet-500 text-white'
                    : message.error
                      ? 'border border-rose-400/25 bg-rose-500/10 text-rose-200'
                      : 'border border-white/10 bg-white/[0.04] text-slate-200'
                }`}
              >
                {message.role === 'assistant' ? <RichText text={message.text} /> : message.text}

                {message.role === 'assistant' && !message.error && (
                  <div className="mt-2.5 flex items-center gap-1.5 border-t border-white/10 pt-2 text-[9px] uppercase tracking-wider muted">
                    <Sparkles size={9} />
                    {message.source === 'openai' ? t('chat.sourceOpenai') : t('chat.sourceRules')}
                  </div>
                )}
              </div>

              {message.role === 'user' && (
                <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/[0.06] text-slate-300">
                  <User size={14} />
                </span>
              )}
            </div>
          ))}

          {busy && (
            <div className="flex items-center gap-2.5">
              <span className="grid h-8 w-8 place-items-center rounded-lg border border-indigo-400/25 bg-indigo-500/15 text-indigo-300">
                <Sparkles size={14} />
              </span>
              <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-xs muted">
                <Loader2 size={13} className="animate-spin" /> {t('chat.thinking')}
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {messages.length > 0 && (
          <div className="no-scrollbar flex gap-2 overflow-x-auto border-t border-white/10 px-4 py-2.5">
            {quickPrompts.map((prompt) => (
              <button key={prompt} type="button" onClick={() => sendMessage(prompt)} className="chip whitespace-nowrap">
                {prompt}
              </button>
            ))}
          </div>
        )}

        <form
          className="border-t border-white/10 p-3 sm:p-4"
          onSubmit={(event) => {
            event.preventDefault();
            sendMessage();
          }}
        >
          {notice && (
            <p className="mb-2 rounded-lg border border-amber-400/25 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">{notice}</p>
          )}

          <div className="flex items-end gap-2">
            <div className="relative flex-1">
              <textarea
                rows={1}
                className="input max-h-32 min-h-[46px] resize-none py-3 pr-3"
                placeholder={t('chat.placeholder')}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    sendMessage();
                  }
                }}
              />
            </div>

            <button
              type="button"
              onClick={startVoice}
              className={`grid h-[46px] w-[46px] shrink-0 place-items-center rounded-xl border transition ${
                listening
                  ? 'border-rose-400/40 bg-rose-500/15 text-rose-300'
                  : 'border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10'
              }`}
              title={listening ? t('chat.listening') : t('chat.voice')}
            >
              {listening ? <MicOff size={17} /> : <Mic size={17} />}
            </button>

            <button type="submit" className="btn btn-primary h-[46px] px-4" disabled={!input.trim() || busy}>
              <Send size={16} />
              <span className="hidden sm:inline">{t('chat.send')}</span>
            </button>
          </div>

          <p className="mt-2 text-center text-[10px] muted">{t('chat.disclaimer')}</p>
        </form>
      </GlassCard>
    </div>
  );
}
