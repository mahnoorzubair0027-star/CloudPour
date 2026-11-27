import React, { useState } from 'react';
import { Award, Bot, Coffee, Home, ShoppingBag, Sliders } from 'lucide-react';
import {
  DEFAULT_CUSTOMIZATION,
  calculateCustomizedNutrition,
  calculateCustomizedPrice,
  formatPkr,
} from '../data/seedData.ts';
import type { CartItem, CustomerProfile, DrinkItem, Order } from '../types.ts';
import { CloudPourLogo, DrinkImage, PourBotMascot } from './BrandArtwork.tsx';

interface MobileAppPreviewProps {
  menu: DrinkItem[];
  customer: CustomerProfile | null;
  orders: Order[];
  cartCount: number;
  onAddToCart: (item: CartItem) => void;
  onOpenCart: () => void;
  onOpenAccount: () => void;
  onSwitchToWeb: () => void;
}

export function MobileAppPreview({
  menu,
  customer,
  orders,
  cartCount,
  onAddToCart,
  onOpenCart,
  onOpenAccount,
  onSwitchToWeb,
}: MobileAppPreviewProps) {
  const [activeTab, setActiveTab] = useState<'home' | 'menu' | 'pourbot' | 'orders'>('home');
  const [quickPrompt, setQuickPrompt] = useState('');
  const [botReply, setBotReply] = useState<string>(
    'Tap any mood below or ask me for a sweet, oat-milk, or sugar-free recommendation in PKR!'
  );
  const [botLoading, setBotLoading] = useState(false);

  const askMobileBot = async (msg: string) => {
    if (!msg.trim()) return;
    setBotLoading(true);
    try {
      const res = await fetch('/api/ai/barista', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: msg, history: [], activeOrders: orders }),
      });
      const data = await res.json();
      setBotReply(data.reply || 'Try our Unicorn Velvet Latte at PKR 790!');
    } catch {
      setBotReply('Unable to connect to PourBot right now.');
    } finally {
      setBotLoading(false);
    }
  };

  const quickAdd = (drink: DrinkItem) => {
    const custom = { ...DEFAULT_CUSTOMIZATION, temperature: drink.defaultTemp };
    onAddToCart({
      cartId: `mob-${Date.now()}-${Math.floor(Math.random() * 100)}`,
      drinkId: drink.id,
      name: drink.name,
      image: drink.image,
      customization: custom,
      unitPricePkr: calculateCustomizedPrice(drink, custom),
      quantity: 1,
      nutrition: calculateCustomizedNutrition(drink, custom),
      recipeUsage: drink.recipeUsage,
    });
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#FDF2F7] py-10 px-4 flex flex-col items-center">
      <div className="max-w-xl w-full flex items-center justify-between mb-6">
        <div>
          <p className="text-xs font-medium text-[#E11D74]">CloudPour Customer Mobile App</p>
          <h1 className="font-editorial text-2xl font-semibold text-[#2A1824]">
            Responsive PWA Mobile Experience
          </h1>
        </div>
        <button
          type="button"
          onClick={onSwitchToWeb}
          className="px-3.5 py-2 rounded-lg bg-white border border-[#E7C2D4] text-xs font-semibold text-[#2A1824] hover:border-[#E11D74] cursor-pointer"
        >
          Back to Web Storefront
        </button>
      </div>

      {/* Mobile Viewport Frame */}
      <div className="w-full max-w-[390px] h-[720px] bg-[#FFF9FC] rounded-[36px] border-[6px] border-[#2A1824] shadow-2xl flex flex-col overflow-hidden">
        {/* App Header */}
        <div className="px-5 py-3.5 bg-white border-b border-[#F3D1E2] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CloudPourLogo className="w-6 h-6" />
            <span className="font-editorial text-base font-semibold text-[#2A1824]">CloudPour</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenAccount}
              className="text-xs font-medium text-[#5C3A4E] px-2 py-1 rounded-md bg-[#FDF2F7] cursor-pointer"
            >
              {customer ? `${customer.loyaltyPoints} pts` : 'Sign In'}
            </button>
            <button
              type="button"
              onClick={onOpenCart}
              className="relative p-1.5 rounded-lg bg-[#E11D74] text-white cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#2A1824] text-[10px] flex items-center justify-center font-mono">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Scrollable App Screen */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {activeTab === 'home' && (
            <>
              <div className="rounded-2xl bg-gradient-to-br from-[#F8C8DC]/60 via-[#FFF9FC] to-[#DCCBFA]/50 border border-[#F3D1E2] p-4">
                <p className="text-[11px] font-medium text-[#E11D74]">
                  {customer ? `Welcome back, ${customer.fullName.split(' ')[0]}` : 'Good Morning'}
                </p>
                <h2 className="font-editorial text-xl font-semibold text-[#2A1824] mt-1">
                  Dreamy sips crafted in PKR
                </h2>
                <div className="mt-3 flex items-center justify-between text-xs text-[#5C3A4E]">
                  <span>{customer?.tier || 'Cloud Pearl'} Rewards</span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('pourbot')}
                    className="font-semibold text-[#E11D74] cursor-pointer"
                  >
                    Ask PourBot →
                  </button>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <h3 className="text-xs font-semibold text-[#2A1824]">Popular Signatures</h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('menu')}
                    className="text-[11px] font-medium text-[#E11D74] cursor-pointer"
                  >
                    See All
                  </button>
                </div>
                <div className="space-y-2.5">
                  {menu.slice(0, 4).map((drink) => (
                    <div
                      key={drink.id}
                      className="bg-white border border-[#F3D1E2] rounded-xl p-2.5 flex items-center gap-3"
                    >
                      <div className="w-14 h-14 rounded-lg overflow-hidden shrink-0">
                        <DrinkImage src={drink.image} alt={drink.name} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-semibold text-[#2A1824] truncate">
                          {drink.name}
                        </div>
                        <div className="text-[11px] text-[#6B4A5D] font-mono tabular-nums">
                          {formatPkr(drink.basePricePkr)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => quickAdd(drink)}
                        className="px-3 py-1.5 rounded-lg bg-[#E11D74] text-white text-[11px] font-medium cursor-pointer"
                      >
                        Add
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {activeTab === 'menu' && (
            <div className="space-y-3">
              <h2 className="font-editorial text-lg font-semibold text-[#2A1824]">
                Full CloudPour Menu
              </h2>
              {menu.map((drink) => (
                <div
                  key={drink.id}
                  className="bg-white border border-[#F3D1E2] rounded-xl p-3 flex items-center gap-3"
                >
                  <div className="w-16 h-16 rounded-lg overflow-hidden shrink-0">
                    <DrinkImage src={drink.image} alt={drink.name} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold text-[#2A1824]">{drink.name}</div>
                    <div className="text-[11px] text-[#6B4A5D]">{drink.category}</div>
                    <div className="text-xs font-mono tabular-nums font-semibold text-[#E11D74] mt-0.5">
                      {formatPkr(drink.basePricePkr)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => quickAdd(drink)}
                    className="px-3 py-1.5 rounded-lg bg-[#FDF2F7] text-[#E11D74] border border-[#F3D1E2] text-[11px] font-semibold cursor-pointer"
                  >
                    + Bag
                  </button>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'pourbot' && (
            <div className="space-y-4">
              <div className="bg-white border border-[#F3D1E2] rounded-2xl p-4 text-center">
                <PourBotMascot speaking={botLoading} className="w-20 h-20 mx-auto" />
                <p className="text-xs font-semibold text-[#2A1824] mt-2">PourBot Mobile Barista</p>
                <p className="text-xs text-[#5C3A4E] mt-2 leading-relaxed">
                  {botLoading ? 'Mixing ideas...' : botReply}
                </p>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  askMobileBot(quickPrompt);
                  setQuickPrompt('');
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={quickPrompt}
                  onChange={(e) => setQuickPrompt(e.target.value)}
                  placeholder="Ask for a drink..."
                  className="flex-1 px-3 py-2 rounded-xl border border-[#F3D1E2] bg-white text-xs"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-xl bg-[#E11D74] text-white text-xs font-semibold cursor-pointer"
                >
                  Ask
                </button>
              </form>
            </div>
          )}

          {activeTab === 'orders' && (
            <div className="space-y-3">
              <h2 className="font-editorial text-lg font-semibold text-[#2A1824]">
                Live Orders &amp; Loyalty
              </h2>
              {orders.slice(0, 5).map((o) => (
                <div
                  key={o.id}
                  className="bg-white border border-[#F3D1E2] rounded-xl p-3 space-y-1 text-xs"
                >
                  <div className="flex justify-between font-semibold">
                    <span className="font-mono">{o.id}</span>
                    <span className="text-[#E11D74]">{o.status}</span>
                  </div>
                  <div className="text-[#6B4A5D]">{o.branchName}</div>
                  <div className="font-mono tabular-nums font-semibold">
                    {formatPkr(o.totalPkr)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Bottom Thumb Navigation */}
        <div className="bg-white border-t border-[#F3D1E2] px-3 py-2 grid grid-cols-4 gap-1">
          {[
            { id: 'home', label: 'Home', icon: Home },
            { id: 'menu', label: 'Menu', icon: Coffee },
            { id: 'pourbot', label: 'PourBot', icon: Bot },
            { id: 'orders', label: 'Orders', icon: Award },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[10px] font-medium cursor-pointer ${
                  active ? 'text-[#E11D74] bg-[#FDF2F7]' : 'text-[#6B4A5D]'
                }`}
              >
                <Icon className="w-4 h-4 mb-0.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
