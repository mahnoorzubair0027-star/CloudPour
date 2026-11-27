import React, { useState } from 'react';
import { Mic, MicOff, Send, ShoppingBag, Volume2, VolumeX } from 'lucide-react';
import { PourBotMascot } from './BrandArtwork.tsx';
import {
  DEFAULT_CUSTOMIZATION,
  calculateCustomizedNutrition,
  calculateCustomizedPrice,
  formatPkr,
} from '../data/seedData.ts';
import type { CartItem, DrinkItem, Order } from '../types.ts';

interface BaristaSuggestion {
  drinkId?: string;
  drinkName: string;
  size?: string;
  milk?: string;
  sugar?: string;
  strength?: string;
  temperature?: string;
  foam?: string;
  calculatedPricePkr: number;
}

interface ChatMessage {
  id: string;
  role: 'customer' | 'pourbot';
  text: string;
  suggestedDrink?: BaristaSuggestion | null;
}

interface RobotBaristaPanelProps {
  menu: DrinkItem[];
  activeOrders: Order[];
  onAddToCart: (item: CartItem) => void;
}

export function RobotBaristaPanel({
  menu,
  activeOrders,
  onAddToCart,
}: RobotBaristaPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-1',
      role: 'pourbot',
      text: 'Hello, lovely! I am PourBot, your CloudPour robot barista. Tell me what flavours you are craving — sweet, chocolatey, iced, or sugar-free — and I will craft your cup with live PKR pricing.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [voiceOutput, setVoiceOutput] = useState(false);
  const [listening, setListening] = useState(false);

  const speakText = (text: string) => {
    if (!voiceOutput || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.pitch = 1.15;
    utterance.rate = 1.02;
    window.speechSynthesis.speak(utterance);
  };

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'customer',
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/ai/barista', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: messages.map((m) => ({ role: m.role, text: m.text })),
          activeOrders,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to reach PourBot right now.');
      }

      const botMsg: ChatMessage = {
        id: `b-${Date.now()}`,
        role: 'pourbot',
        text: data.reply || 'Here is a custom recommendation from our bar!',
        suggestedDrink: data.suggestedDrink || null,
      };
      setMessages((prev) => [...prev, botMsg]);
      speakText(botMsg.text);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'PourBot encountered an error.');
    } finally {
      setLoading(false);
    }
  };

  const handleVoiceInput = () => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => any; webkitSpeechRecognition?: new () => any })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => any }).webkitSpeechRecognition;

    if (!SpeechRec) {
      setErrorMsg('Voice input is not supported in this browser; please type your order below.');
      return;
    }

    const recognition = new SpeechRec();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    setListening(true);

    recognition.onresult = (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => {
      const spoken = event.results[0]?.[0]?.transcript;
      setListening(false);
      if (spoken) sendMessage(spoken);
    };
    recognition.onerror = () => {
      setListening(false);
    };
    recognition.onend = () => {
      setListening(false);
    };
    recognition.start();
  };

  const addSuggestedToCart = (suggestion: BaristaSuggestion) => {
    const base =
      menu.find((m) => m.id === suggestion.drinkId) ||
      menu.find((m) => m.name.toLowerCase().includes(suggestion.drinkName.toLowerCase())) ||
      menu[0];

    const custom = {
      ...DEFAULT_CUSTOMIZATION,
      size: (['Regular', 'Grande', 'Venti'].includes(suggestion.size || '')
        ? suggestion.size
        : 'Regular') as typeof DEFAULT_CUSTOMIZATION.size,
      milk: (['Whole Dairy', 'Skim Milk', 'Lactose-Free', 'Almond Milk', 'Oat Milk'].includes(
        suggestion.milk || ''
      )
        ? suggestion.milk
        : 'Whole Dairy') as typeof DEFAULT_CUSTOMIZATION.milk,
      sugar: (['0% Sugar-Free', '25% Light', '50% Balanced', '75% Classic', '100% Dreamy'].includes(
        suggestion.sugar || ''
      )
        ? suggestion.sugar
        : '50% Balanced') as typeof DEFAULT_CUSTOMIZATION.sugar,
      strength: (['Decaf', 'Mild', 'Signature', 'Bold'].includes(suggestion.strength || '')
        ? suggestion.strength
        : 'Signature') as typeof DEFAULT_CUSTOMIZATION.strength,
      temperature: (['Hot', 'Iced', 'Blended'].includes(suggestion.temperature || '')
        ? suggestion.temperature
        : base.defaultTemp) as typeof DEFAULT_CUSTOMIZATION.temperature,
      foam: (['None', 'Microfoam', 'Pink Cloud Foam', 'Lavender Cold Foam'].includes(
        suggestion.foam || ''
      )
        ? suggestion.foam
        : 'Pink Cloud Foam') as typeof DEFAULT_CUSTOMIZATION.foam,
    };

    const unitPrice = calculateCustomizedPrice(base, custom);
    onAddToCart({
      cartId: `pb-${Date.now()}`,
      drinkId: base.id,
      name: base.name,
      image: base.image,
      customization: custom,
      unitPricePkr: unitPrice,
      quantity: 1,
      nutrition: calculateCustomizedNutrition(base, custom),
      recipeUsage: base.recipeUsage,
    });
  };

  const quickPrompts = [
    'I want something chocolatey but not too sweet',
    'Recommend an iced oat milk drink under PKR 950',
    'What is the status of my latest order?',
  ];

  return (
    <section id="barista" className="py-16 border-t border-[#F3D1E2] bg-[#FDF2F7]/50">
      <div className="max-w-[1280px] mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Mascot & Capabilities Panel */}
          <div className="lg:col-span-4 bg-white border border-[#F3D1E2] rounded-2xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <p className="text-xs font-medium text-[#E11D74]">Virtual Café Concierge</p>
                <button
                  type="button"
                  onClick={() => setVoiceOutput((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C3A4E] hover:text-[#E11D74] cursor-pointer"
                >
                  {voiceOutput ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                  <span>{voiceOutput ? 'Voice On' : 'Voice Off'}</span>
                </button>
              </div>

              <div className="py-6 flex flex-col items-center text-center bg-[#FFF9FC] rounded-xl border border-[#F3D1E2]/70 mb-5">
                <PourBotMascot speaking={loading} className="w-28 h-28" />
                <h2 className="font-editorial text-2xl font-semibold text-[#2A1824] mt-3">
                  Meet PourBot
                </h2>
                <p className="text-xs text-[#6B4A5D] mt-1 max-w-[240px]">
                  Interactive AI Robot Barista for drink customisation, PKR pricing &amp; live order updates.
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-[#6B4A5D]">Try asking PourBot:</p>
                {quickPrompts.map((qp) => (
                  <button
                    key={qp}
                    type="button"
                    onClick={() => sendMessage(qp)}
                    className="w-full text-left text-xs px-3 py-2 rounded-lg bg-[#FFF9FC] border border-[#F3D1E2] text-[#2A1824] hover:border-[#E11D74] transition-colors cursor-pointer"
                  >
                    {qp}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Conversational Chat Window */}
          <div className="lg:col-span-8 bg-white border border-[#F3D1E2] rounded-2xl flex flex-col h-[520px]">
            <div className="px-6 py-4 border-b border-[#F3D1E2] flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-[#2A1824]">PourBot Live Order Bar</h3>
                <p className="text-xs text-[#6B4A5D]">Powered by CloudPour AI</p>
              </div>
              {activeOrders.length > 0 && (
                <span className="text-xs text-[#5C3A4E] font-mono tabular-nums">
                  Latest: {activeOrders[0].id} · {activeOrders[0].status}
                </span>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${m.role === 'customer' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      m.role === 'customer'
                        ? 'bg-[#E11D74] text-white'
                        : 'bg-[#FFF9FC] border border-[#F3D1E2] text-[#2A1824]'
                    }`}
                  >
                    {m.text}
                  </div>

                  {m.suggestedDrink && (
                    <div className="mt-2.5 max-w-[82%] bg-white border border-[#E7C2D4] rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="text-xs font-semibold text-[#2A1824]">
                          {m.suggestedDrink.drinkName}
                        </div>
                        <div className="text-xs text-[#6B4A5D] mt-0.5">
                          {[
                            m.suggestedDrink.size,
                            m.suggestedDrink.milk,
                            m.suggestedDrink.sugar,
                            m.suggestedDrink.foam,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => addSuggestedToCart(m.suggestedDrink!)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#E11D74] hover:bg-[#BE185D] text-white text-xs font-medium whitespace-nowrap cursor-pointer"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>Add · {formatPkr(m.suggestedDrink.calculatedPricePkr || 760)}</span>
                      </button>
                    </div>
                  )}
                </div>
              ))}

              {loading && (
                <div className="text-xs text-[#6B4A5D] italic">
                  PourBot is whipping up a recipe for you...
                </div>
              )}

              {errorMsg && (
                <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {errorMsg}
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(input);
              }}
              className="p-4 border-t border-[#F3D1E2] flex items-center gap-2.5"
            >
              <button
                type="button"
                onClick={handleVoiceInput}
                aria-label="Voice order input"
                className={`p-2.5 rounded-xl border transition-colors cursor-pointer ${
                  listening
                    ? 'bg-[#E11D74] text-white border-[#E11D74]'
                    : 'bg-[#FFF9FC] text-[#5C3A4E] border-[#F3D1E2] hover:border-[#E11D74]'
                }`}
              >
                {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Tell PourBot what you feel like drinking today..."
                className="flex-1 px-4 py-2.5 rounded-xl border border-[#F3D1E2] bg-[#FFF9FC] text-sm text-[#2A1824] focus:outline-none focus:border-[#E11D74]"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#E11D74] hover:bg-[#BE185D] disabled:opacity-50 text-white text-sm font-medium cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>Send</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
