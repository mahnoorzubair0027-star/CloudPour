import React, { useState } from 'react';
import { Award, Heart, ShoppingBag, Trash2, UserCheck, X } from 'lucide-react';
import {
  DEFAULT_CUSTOMIZATION,
  calculateCustomizedNutrition,
  calculateCustomizedPrice,
  formatPkr,
} from '../data/seedData.ts';
import type { CartItem, CustomerProfile, DrinkItem, Order } from '../types.ts';

interface CustomerAccountModalProps {
  open: boolean;
  onClose: () => void;
  customer: CustomerProfile | null;
  menu: DrinkItem[];
  orders: Order[];
  onRegister: (payload: {
    fullName: string;
    ageRange: string;
    email: string;
    phone: string;
    location: string;
    preferredBeverages: string[];
    dietaryPreferences: string[];
    healthProfile?: {
      consentGranted: boolean;
      concerns: string[];
      allergies: string[];
      notes: string;
    };
  }) => Promise<void>;
  onUpdateProfile: (updates: Partial<CustomerProfile>) => Promise<void>;
  onDeleteHealth: () => Promise<void>;
  onAddToCart: (item: CartItem) => void;
}

export function CustomerAccountModal({
  open,
  onClose,
  customer,
  menu,
  orders,
  onRegister,
  onUpdateProfile,
  onDeleteHealth,
  onAddToCart,
}: CustomerAccountModalProps) {
  const [mode, setMode] = useState<'dashboard' | 'register'>(
    customer ? 'dashboard' : 'register'
  );
  const [fullName, setFullName] = useState(customer?.fullName || '');
  const [ageRange, setAgeRange] = useState(customer?.ageRange || '22–28');
  const [email, setEmail] = useState(customer?.email || '');
  const [phone, setPhone] = useState(customer?.phone || '');
  const [location, setLocation] = useState(customer?.location || 'Gulberg III, Lahore');
  const [dietaryPrefs, setDietaryPrefs] = useState<string[]>(
    customer?.dietaryPreferences || ['Low Sugar']
  );
  const [consentHealth, setConsentHealth] = useState(false);
  const [healthNotes, setHealthNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!open) return null;

  const customerOrders = orders.filter((o) => o.customerId === customer?.id);
  const favoriteDrinks = menu.filter((m) => customer?.favoriteDrinkIds.includes(m.id));
  const recommendedDrinks = menu.slice(0, 3);

  const toggleDiet = (d: string) => {
    setDietaryPrefs((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]));
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    try {
      await onRegister({
        fullName,
        ageRange,
        email,
        phone,
        location,
        preferredBeverages: ['Unicorn Velvet Latte'],
        dietaryPreferences: dietaryPrefs,
        healthProfile: consentHealth
          ? { consentGranted: true, concerns: dietaryPrefs, allergies: [], notes: healthNotes }
          : undefined,
      });
      setMode('dashboard');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setSaving(false);
    }
  };

  const quickOrderDrink = (drink: DrinkItem) => {
    const custom = { ...DEFAULT_CUSTOMIZATION, temperature: drink.defaultTemp };
    onAddToCart({
      cartId: `fav-${Date.now()}`,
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A1824]/45 backdrop-blur-xs p-4">
      <div className="bg-[#FFF9FC] border border-[#F3D1E2] rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        <div className="px-6 py-4 bg-white border-b border-[#F3D1E2] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <UserCheck className="w-5 h-5 text-[#E11D74]" />
            <h2 className="font-editorial text-xl font-semibold text-[#2A1824]">
              {customer && mode === 'dashboard'
                ? `${customer.fullName} · CloudPour Profile`
                : 'Join CloudPour Rewards'}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {customer && (
              <button
                type="button"
                onClick={() => setMode(mode === 'dashboard' ? 'register' : 'dashboard')}
                className="text-xs font-medium text-[#E11D74] hover:underline px-2 cursor-pointer"
              >
                {mode === 'dashboard' ? 'New Registration' : 'Back to Dashboard'}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="p-1.5 rounded-lg text-[#5C3A4E] hover:bg-[#FDF2F7] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {mode === 'register' || !customer ? (
            <form onSubmit={handleRegisterSubmit} className="space-y-4">
              <p className="text-xs text-[#6B4A5D]">
                Create your CloudPour profile to earn loyalty points on every PKR spent, save favourite drinks, and optionally set dietary preferences.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Full Name</label>
                  <input
                    required
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Hira Zainab"
                    className="w-full px-3 py-2 rounded-lg border border-[#F3D1E2] bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Age Range</label>
                  <select
                    value={ageRange}
                    onChange={(e) => setAgeRange(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#F3D1E2] bg-white text-sm"
                  >
                    <option>18–21</option>
                    <option>22–28</option>
                    <option>29–35</option>
                    <option>36–45</option>
                    <option>46+</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Email</label>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.pk"
                    className="w-full px-3 py-2 rounded-lg border border-[#F3D1E2] bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Phone Number</label>
                  <input
                    required
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+92 300 1234567"
                    className="w-full px-3 py-2 rounded-lg border border-[#F3D1E2] bg-white text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">City / Neighbourhood</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#F3D1E2] bg-white text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">Dietary Preferences</label>
                <div className="flex flex-wrap gap-2">
                  {['Low Sugar', 'Sugar-Free', 'Oat Milk', 'Almond Milk', 'Decaf'].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => toggleDiet(d)}
                      className={`text-xs px-3 py-1.5 rounded-lg border cursor-pointer ${
                        dietaryPrefs.includes(d)
                          ? 'bg-[#E11D74] text-white border-[#E11D74]'
                          : 'bg-white text-[#5C3A4E] border-[#F3D1E2]'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-white border border-[#F3D1E2] space-y-2">
                <label className="flex items-start gap-2 text-xs font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentHealth}
                    onChange={(e) => setConsentHealth(e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-[#E11D74]"
                  />
                  <span>
                    Optional: I consent to storing my voluntary wellness preferences (skip this box if you prefer not to share).
                  </span>
                </label>
                {consentHealth && (
                  <input
                    type="text"
                    value={healthNotes}
                    onChange={(e) => setHealthNotes(e.target.value)}
                    placeholder="Optional notes (e.g., lactose sensitive, prefer low caffeine)"
                    className="w-full px-3 py-2 rounded-lg border border-[#F3D1E2] text-xs"
                  />
                )}
              </div>

              {errorMsg && (
                <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={saving}
                className="w-full py-3 rounded-xl bg-[#E11D74] hover:bg-[#BE185D] text-white text-sm font-semibold cursor-pointer"
              >
                {saving ? 'Creating Profile...' : 'Save Profile & Claim 150 Welcome Points'}
              </button>
            </form>
          ) : (
            <div className="space-y-6">
              {/* Loyalty Overview */}
              <div className="bg-white border border-[#F3D1E2] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-xl bg-[#FDF2F7] border border-[#F3D1E2] flex items-center justify-center">
                    <Award className="w-6 h-6 text-[#E11D74]" />
                  </div>
                  <div>
                    <div className="text-xs text-[#6B4A5D]">
                      {customer.tier} Member · {customer.location}
                    </div>
                    <div className="font-mono tabular-nums text-2xl font-semibold text-[#2A1824]">
                      {customer.loyaltyPoints} Points
                    </div>
                  </div>
                </div>
                <div className="text-xs text-[#5C3A4E]">
                  <div>Dietary: {customer.dietaryPreferences.join(', ') || 'Standard'}</div>
                  <div className="mt-0.5">
                    {customer.healthProfile?.consentGranted
                      ? 'Optional Health Profile Active'
                      : 'No Health Info Stored'}
                  </div>
                </div>
              </div>

              {/* Privacy Control for Optional Health Data */}
              {customer.healthProfile?.consentGranted && (
                <div className="bg-[#FDF2F7] border border-[#F3D1E2] rounded-xl p-4 flex items-center justify-between gap-4">
                  <div className="text-xs text-[#2A1824]">
                    <span className="font-semibold">Private Health Preferences: </span>
                    {customer.healthProfile.concerns.join(', ') || customer.healthProfile.notes || 'Saved'}
                  </div>
                  <button
                    type="button"
                    onClick={onDeleteHealth}
                    className="inline-flex items-center gap-1 text-xs font-medium text-red-700 hover:underline shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Health Data</span>
                  </button>
                </div>
              )}

              {/* Favourites & Recommendations */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="bg-white border border-[#F3D1E2] rounded-xl p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#2A1824] mb-3">
                    <Heart className="w-4 h-4 text-[#E11D74]" />
                    <span>Saved Favourite Drinks</span>
                  </div>
                  <div className="space-y-2.5">
                    {favoriteDrinks.map((d) => (
                      <div
                        key={d.id}
                        className="flex items-center justify-between text-xs py-1.5 border-b border-[#F3D1E2]/60 last:border-0"
                      >
                        <div>
                          <div className="font-medium text-[#2A1824]">{d.name}</div>
                          <div className="font-mono tabular-nums text-[#6B4A5D]">
                            {formatPkr(d.basePricePkr)}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => quickOrderDrink(d)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FDF2F7] text-[#E11D74] font-medium cursor-pointer"
                        >
                          <ShoppingBag className="w-3 h-3" />
                          <span>Order</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white border border-[#F3D1E2] rounded-xl p-4">
                  <div className="text-xs font-semibold text-[#2A1824] mb-3">
                    Recommended For Your Taste
                  </div>
                  <div className="space-y-2.5">
                    {recommendedDrinks.map((d) => (
                      <div
                        key={d.id}
                        className="flex items-center justify-between text-xs py-1.5 border-b border-[#F3D1E2]/60 last:border-0"
                      >
                        <div>
                          <div className="font-medium text-[#2A1824]">{d.name}</div>
                          <div className="text-[#6B4A5D]">{d.category}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateProfile({
                              favoriteDrinkIds: Array.from(
                                new Set([...customer.favoriteDrinkIds, d.id])
                              ),
                            });
                          }}
                          className="text-[#E11D74] hover:underline font-medium cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Order History */}
              <div className="bg-white border border-[#F3D1E2] rounded-xl p-4">
                <h3 className="text-xs font-semibold text-[#2A1824] mb-3">
                  Your Recent Orders ({customerOrders.length})
                </h3>
                {customerOrders.length === 0 ? (
                  <p className="text-xs text-[#6B4A5D]">No orders placed yet under this profile.</p>
                ) : (
                  <div className="space-y-2">
                    {customerOrders.map((ord) => (
                      <div
                        key={ord.id}
                        className="flex items-center justify-between text-xs py-2 border-b border-[#F3D1E2]/60 last:border-0"
                      >
                        <div>
                          <span className="font-mono font-semibold">{ord.id}</span> ·{' '}
                          <span>{ord.items.map((i) => i.name).join(', ')}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-[#6B4A5D]">{ord.status}</span>
                          <span className="font-mono tabular-nums font-semibold">
                            {formatPkr(ord.totalPkr)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
