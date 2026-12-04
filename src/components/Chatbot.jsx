import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AirVent,
  ArrowUpRight,
  Bot,
  Check,
  GitCompareArrows,
  Loader2,
  MapPin,
  MessageCircle,
  Send,
  Shirt,
  Trash2,
  Utensils,
  Wifi,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatINR } from '../lib/formatters';
import { getSuggestedQuestions, processUserMessage } from '../lib/chatbotEngine';

const STORAGE_KEY = 'staywise-chat-history-v1';
const MAX_COMPARE = 3;
const BOT_DELAY_MS = 550;

function loadHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function uid() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function PropertyResultCard({ property, onToggleCompare, isComparing, compareFull }) {
  const amenityIcons = [
    { enabled: property.facilities?.food, label: 'Meals', Icon: Utensils },
    { enabled: property.facilities?.wifi, label: 'Wi-Fi', Icon: Wifi },
    { enabled: property.facilities?.ac, label: 'AC', Icon: AirVent },
  ].filter((a) => a.enabled);

  return (
    <div className="rounded-2xl border border-[#E8DFCE] bg-[#FAF7F0] overflow-hidden">
      <div className="p-3 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#2D6A4F] inline-flex items-center gap-1">
              <MapPin className="w-3 h-3" />
              {property.locality}, Bengaluru
            </p>
            <Link
              to={`/property/${property.id}`}
              className="block font-display text-sm font-semibold text-[#15221B] hover:text-[#2D6A4F] leading-snug mt-0.5"
            >
              {property.title}
            </Link>
          </div>
          <span className="shrink-0 rounded-full border border-[#E8DFCE] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#3C4F44]">
            {property.genderPreference}
          </span>
          {property.verificationStatus === 'unverified' && (
            <span className="shrink-0 rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-amber-800">
              Unverified
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#55675D]">
          <span className="font-bold text-[#143628] tabular-nums">
            {property.monthlyRent ? formatINR(property.monthlyRent) : 'Rent on request'}
            {property.monthlyRent && <span className="font-normal text-[#627369]">/mo</span>}
          </span>
          <span>{property.securityDeposit ? `Deposit ${formatINR(property.securityDeposit)}` : 'Deposit on request'}</span>
          <span className="inline-flex items-center gap-1 text-[#3C4F44]">
            <Shirt className="w-3 h-3 text-[#2D6A4F]" />
            {(property.occupancies || []).join(', ') || 'Rooms'}
          </span>
        </div>

        {amenityIcons.length > 0 && (
          <div className="flex flex-wrap gap-2 text-[11px] text-[#3C4F44]">
            {amenityIcons.map(({ label, Icon }) => (
              <span key={label} className="inline-flex items-center gap-1">
                <Icon className="w-3 h-3 text-[#2D6A4F]" />
                {label}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 border-t border-[#E8DFCE] px-3 py-2">
        <Link
          to={`/property/${property.id}`}
          className="inline-flex items-center gap-1 rounded-full bg-[#143628] px-3 py-1.5 text-[11px] font-semibold text-[#FAF7F0] hover:bg-[#1E4D38] transition-colors"
        >
          View Details
          <ArrowUpRight className="w-3 h-3" />
        </Link>
        <button
          type="button"
          onClick={() => onToggleCompare(property.id)}
          disabled={!isComparing && compareFull}
          className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors ${
            isComparing
              ? 'border-[#143628] bg-[#143628] text-[#FAF7F0]'
              : compareFull
                ? 'border-[#E8DFCE] text-[#9AA79E] cursor-not-allowed'
                : 'border-[#143628]/30 text-[#143628] hover:bg-[#143628]/5'
          }`}
        >
          {isComparing ? <Check className="w-3 h-3" /> : <GitCompareArrows className="w-3 h-3" />}
          {isComparing ? 'Comparing' : 'Compare'}
        </button>
      </div>
    </div>
  );
}

function CompareTable({ selected, properties, onRemove, onClear }) {
  const rows = selected.map((id) => properties.find((p) => p.id === id)).filter(Boolean);
  if (!rows.length) return null;

  const facilityRow = (key, label) =>
    rows.map((p) => (
      <td key={p.id} className="px-2 py-2 text-center text-xs">
        {p.facilities?.[key] ? (
          <Check className="w-4 h-4 text-[#2D6A4F] mx-auto" />
        ) : (
          <X className="w-4 h-4 text-[#B3ADA0] mx-auto" />
        )}
      </td>
    ));

  return (
    <div className="rounded-2xl border border-[#143628]/20 bg-white overflow-hidden">
      <div className="flex items-center justify-between px-3 py-2 border-b border-[#E8DFCE] bg-[#F2F7F4]">
        <p className="text-xs font-bold text-[#143628] inline-flex items-center gap-1.5">
          <GitCompareArrows className="w-3.5 h-3.5" />
          Comparing {rows.length} PG{rows.length === 1 ? '' : 's'}
        </p>
        <button
          type="button"
          onClick={onClear}
          className="text-[11px] font-semibold text-[#627369] hover:text-[#143628]"
        >
          Clear
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[280px]">
          <thead>
            <tr className="border-b border-[#E8DFCE]">
              <th className="text-left text-[10px] uppercase tracking-wider text-[#627369] px-2 py-2 font-semibold">PG</th>
              {rows.map((p) => (
                <th key={p.id} className="px-2 py-2 text-left align-top">
                  <button
                    type="button"
                    onClick={() => onRemove(p.id)}
                    className="text-left group"
                    title="Remove from comparison"
                  >
                    <span className="block text-xs font-semibold text-[#15221B] group-hover:text-[#2D6A4F] line-clamp-2 max-w-[90px]">
                      {p.title.replace(/\s*\(Demo\)\s*/i, '')}
                    </span>
                    <span className="block text-[10px] text-[#627369]">{p.locality}</span>
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F3EDE0]">
            <tr>
              <td className="px-2 py-2 text-[11px] font-medium text-[#627369]">Rent/mo</td>
              {rows.map((p) => (
                <td key={p.id} className="px-2 py-2 text-xs font-bold text-[#143628] tabular-nums">
                  {p.monthlyRent ? formatINR(p.monthlyRent) : 'On request'}
                </td>
              ))}
            </tr>
            <tr>
              <td className="px-2 py-2 text-[11px] font-medium text-[#627369]">Deposit</td>
              {rows.map((p) => (
                <td key={p.id} className="px-2 py-2 text-xs text-[#3C4F44] tabular-nums">
                  {p.securityDeposit ? formatINR(p.securityDeposit) : 'On request'}
                </td>
              ))}
            </tr>
            <tr>
              <td className="px-2 py-2 text-[11px] font-medium text-[#627369]">Gender</td>
              {rows.map((p) => (
                <td key={p.id} className="px-2 py-2 text-xs text-[#3C4F44]">{p.genderPreference}</td>
              ))}
            </tr>
            <tr>
              <td className="px-2 py-2 text-[11px] font-medium text-[#627369]">Rooms</td>
              {rows.map((p) => (
                <td key={p.id} className="px-2 py-2 text-xs text-[#3C4F44]">
                  {(p.occupancies || []).join(', ')}
                </td>
              ))}
            </tr>
            <tr>
              <td className="px-2 py-2 text-[11px] font-medium text-[#627369]">Meals</td>
              {facilityRow('food', 'Meals')}
            </tr>
            <tr>
              <td className="px-2 py-2 text-[11px] font-medium text-[#627369]">Wi-Fi</td>
              {facilityRow('wifi', 'Wi-Fi')}
            </tr>
            <tr>
              <td className="px-2 py-2 text-[11px] font-medium text-[#627369]">AC</td>
              {facilityRow('ac', 'AC')}
            </tr>
            <tr>
              <td className="px-2 py-2 text-[11px] font-medium text-[#627369]">Links</td>
              {rows.map((p) => (
                <td key={p.id} className="px-2 py-2">
                  <Link
                    to={`/property/${p.id}`}
                    className="text-[11px] font-semibold text-[#2D6A4F] hover:underline inline-flex items-center gap-0.5"
                  >
                    Open <ArrowUpRight className="w-3 h-3" />
                  </Link>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

function MessageBubble({ message, properties, compareIds, onToggleCompare }) {
  const isBot = message.role === 'bot';
  return (
    <div className={`flex gap-2 ${isBot ? 'justify-start' : 'justify-end'}`}>
      {isBot && (
        <div className="w-7 h-7 rounded-full bg-[#143628] flex items-center justify-center shrink-0 mt-0.5">
          <Bot className="w-4 h-4 text-[#FAF7F0]" />
        </div>
      )}
      <div className={`max-w-[85%] space-y-2 ${isBot ? '' : 'items-end'}`}>
        <div
          className={`rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
            isBot
              ? 'bg-white border border-[#E8DFCE] text-[#15221B] rounded-tl-sm'
              : 'bg-[#143628] text-[#FAF7F0] rounded-tr-sm'
          }`}
        >
          {message.text}
        </div>

        {message.results?.length > 0 && (
          <div className="space-y-2">
            {message.results.map((p) => (
              <PropertyResultCard
                key={p.id}
                property={p}
                isComparing={compareIds.includes(p.id)}
                compareFull={compareIds.length >= MAX_COMPARE && !compareIds.includes(p.id)}
                onToggleCompare={onToggleCompare}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function Chatbot() {
  const { properties, propertiesLoading } = useApp();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState(() => loadHistory());
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [compareIds, setCompareIds] = useState([]);
  const [showCompare, setShowCompare] = useState(false);
  const scrollRef = useRef(null);
  const inputRef = useRef(null);

  const suggested = useMemo(() => getSuggestedQuestions(properties), [properties]);
  const compareProps = useMemo(
    () => compareIds.map((id) => properties.find((p) => p.id === id)).filter(Boolean),
    [compareIds, properties]
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-60)));
    } catch {
      // storage full or unavailable — ignore
    }
  }, [messages]);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 80);
    }
  }, [open]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, typing, open]);

  const pushBotReply = (reply, userText) => {
    setMessages((prev) => [
      ...prev,
      { id: uid(), role: 'user', text: userText },
      {
        id: uid(),
        role: 'bot',
        text: reply.text,
        results: reply.results || [],
        followups: reply.followups || [],
      },
    ]);
  };

  const sendMessage = (rawText) => {
    const text = (rawText || '').trim();
    if (!text || typing) return;
    setInput('');

    if (propertiesLoading) {
      setTyping(true);
      setTimeout(() => {
        setTyping(false);
        setMessages((prev) => [
          ...prev,
          { id: uid(), role: 'user', text },
          {
            id: uid(),
            role: 'bot',
            text: 'Listings are still loading — please give me a moment and try again.',
            results: [],
            followups: [],
          },
        ]);
      }, BOT_DELAY_MS);
      return;
    }

    const reply = processUserMessage(text, properties);
    if (!reply) return;

    setTyping(true);
    setTimeout(() => {
      setTyping(false);
      pushBotReply(reply, text);
    }, BOT_DELAY_MS);
  };

  const toggleCompare = (id) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= MAX_COMPARE) return prev;
      return [...prev, id];
    });
  };

  const clearHistory = () => {
    setMessages([]);
    setCompareIds([]);
    setShowCompare(false);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  return (
    <>
      {/* Floating trigger */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Close chat assistant' : 'Open chat assistant'}
        className="fixed bottom-5 right-5 z-50 w-14 h-14 rounded-full bg-[#143628] text-[#FAF7F0] shadow-xl shadow-[#143628]/30 flex items-center justify-center hover:bg-[#1E4D38] transition-all hover:scale-105 active:scale-95"
      >
        {open ? <X className="w-6 h-6" /> : <MessageCircle className="w-6 h-6" />}
        {!open && (
          <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[#2D6A4F] border-2 border-[#FAF7F0]" />
        )}
      </button>

      {/* Chat panel */}
      {open && (
        <div className="fixed bottom-24 right-3 sm:right-5 z-50 w-[calc(100vw-1.5rem)] max-w-[400px] h-[min(620px,calc(100vh-8rem))] flex flex-col rounded-3xl border border-[#E8DFCE] bg-[#FAF7F0] shadow-2xl shadow-[#143628]/25 overflow-hidden animate-fade-up">
          {/* Header */}
          <div className="flex items-center gap-3 bg-[#143628] text-[#FAF7F0] px-4 py-3">
            <div className="w-9 h-9 rounded-full bg-[#FAF7F0]/15 flex items-center justify-center shrink-0">
              <Bot className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-display text-sm font-semibold leading-tight">StayWise Assistant</p>
              <p className="text-[11px] text-[#FAF7F0]/70 leading-tight">
                {propertiesLoading ? 'Loading listings…' : `${properties.length} PGs online · Instant answers`}
              </p>
            </div>
            <button
              type="button"
              onClick={clearHistory}
              title="Clear chat history"
              className="p-1.5 rounded-full hover:bg-[#FAF7F0]/15 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>

          {/* Compare bar */}
          {compareIds.length > 0 && (
            <div className="flex items-center gap-2 px-3 py-2 bg-[#F2F7F4] border-b border-[#E4EFE9]">
              <button
                type="button"
                onClick={() => setShowCompare((v) => !v)}
                className="flex-1 text-left text-[11px] font-semibold text-[#143628] truncate"
              >
                {compareIds.length} PG{compareIds.length === 1 ? '' : 's'} selected for comparison
              </button>
              <button
                type="button"
                onClick={() => setCompareIds([])}
                className="text-[11px] font-semibold text-[#627369] hover:text-[#143628]"
              >
                Clear
              </button>
            </div>
          )}

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 py-3 space-y-3">
            {messages.length === 0 && (
              <div className="space-y-3 animate-fade-in">
                <div className="flex gap-2">
                  <div className="w-7 h-7 rounded-full bg-[#143628] flex items-center justify-center shrink-0">
                    <Bot className="w-4 h-4 text-[#FAF7F0]" />
                  </div>
                  <div className="rounded-2xl rounded-tl-sm bg-white border border-[#E8DFCE] px-3.5 py-2.5 text-sm text-[#15221B] max-w-[85%] leading-relaxed">
                    Hi! I can search Bengaluru PGs by locality, budget, gender and amenities — plus answer questions about deposits, food, safety and booking. Try one of these:
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 pl-9">
                  {suggested.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => sendMessage(q)}
                      className="rounded-full border border-[#C5DDD0] bg-[#F2F7F4] px-3 py-1.5 text-[11px] font-medium text-[#143628] hover:bg-[#E4EFE9] transition-colors"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m) => (
              <MessageBubble
                key={m.id}
                message={m}
                properties={properties}
                compareIds={compareIds}
                onToggleCompare={toggleCompare}
              />
            ))}

            {showCompare && compareProps.length > 0 && (
              <CompareTable
                selected={compareIds}
                properties={properties}
                onRemove={(id) => setCompareIds((prev) => prev.filter((x) => x !== id))}
                onClear={() => setCompareIds([])}
              />
            )}

            {typing && (
              <div className="flex gap-2 items-center">
                <div className="w-7 h-7 rounded-full bg-[#143628] flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4 text-[#FAF7F0]" />
                </div>
                <div className="rounded-2xl rounded-tl-sm bg-white border border-[#E8DFCE] px-4 py-3 flex gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#2D6A4F] animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#2D6A4F] animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#2D6A4F] animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            )}
          </div>

          {/* Suggested follow-ups on latest bot message */}
          {!typing && messages.length > 0 && messages[messages.length - 1]?.followups?.length > 0 && (
            <div className="px-3 pb-1 flex flex-wrap gap-1.5">
              {messages[messages.length - 1].followups.slice(0, 3).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendMessage(q)}
                  className="rounded-full border border-[#C5DDD0] bg-[#F2F7F4] px-2.5 py-1 text-[10px] font-medium text-[#143628] hover:bg-[#E4EFE9] transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="flex items-center gap-2 border-t border-[#E8DFCE] bg-white px-3 py-2.5"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder='Try "PG in Koramangala under 15000"'
              className="flex-1 min-w-0 rounded-full border border-[#E8DFCE] bg-[#FAF7F0] px-4 py-2 text-sm text-[#15221B] placeholder:text-[#9AA79E] focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]/40"
            />
            <button
              type="submit"
              disabled={!input.trim() || typing}
              aria-label="Send message"
              className="w-9 h-9 rounded-full bg-[#143628] text-[#FAF7F0] flex items-center justify-center hover:bg-[#1E4D38] disabled:opacity-40 disabled:cursor-not-allowed transition-colors shrink-0"
            >
              {typing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </button>
          </form>
        </div>
      )}
    </>
  );
}
