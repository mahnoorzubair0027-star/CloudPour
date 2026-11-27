import React, { useState } from 'react';
import { HeartHandshake, ShieldAlert, ShoppingBag, Trash2 } from 'lucide-react';
import {
  DEFAULT_CUSTOMIZATION,
  calculateCustomizedNutrition,
  calculateCustomizedPrice,
  formatPkr,
} from '../data/seedData.ts';
import type { CartItem, CustomerProfile, DrinkItem, NutritionInfo } from '../types.ts';

interface CloudCareRecommendation {
  drinkId: string;
  drinkName: string;
  recommendedModifications: string[];
  rationale: string;
  estimatedPricePkr: number;
  estimatedNutrition: NutritionInfo;
}

interface CloudCareResult {
  summaryNote: string;
  medicalDisclaimer: string;
  recommendations: CloudCareRecommendation[];
}

interface CloudCarePanelProps {
  menu: DrinkItem[];
  customer: CustomerProfile | null;
  onUpdateCustomerHealth: (
    consentGranted: boolean,
    concerns: string[],
    allergies: string[],
    notes: string
  ) => Promise<void>;
  onDeleteHealthData: () => Promise<void>;
  onAddToCart: (item: CartItem) => void;
}

const CONCERN_OPTIONS = [
  'Diabetes / blood sugar awareness',
  'Lactose intolerance',
  'Caffeine sensitivity',
  'High blood pressure',
  'PCOS-friendly low-glycemic preference',
  'Weight-management goals',
  'Evening / sleep-friendly (low caffeine)',
];

const ALLERGY_OPTIONS = ['Dairy', 'Tree nuts (Almond)', 'Soy', 'Cocoa'];

export function CloudCarePanel({
  menu,
  customer,
  onUpdateCustomerHealth,
  onDeleteHealthData,
  onAddToCart,
}: CloudCarePanelProps) {
  const [consentGranted, setConsentGranted] = useState<boolean>(
    customer?.healthProfile?.consentGranted ?? false
  );
  const [concerns, setConcerns] = useState<string[]>(
    customer?.healthProfile?.concerns ?? []
  );
  const [allergies, setAllergies] = useState<string[]>(
    customer?.healthProfile?.allergies ?? []
  );
  const [goalNotes, setGoalNotes] = useState<string>(
    customer?.healthProfile?.notes ?? ''
  );
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<CloudCareResult | null>(null);

  const toggleItem = (list: string[], setList: (v: string[]) => void, item: string) => {
    setList(list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  };

  const handleGetRecommendations = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      if (customer && consentGranted) {
        await onUpdateCustomerHealth(true, concerns, allergies, goalNotes);
      }

      const res = await fetch('/api/ai/cloudcare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ concerns, allergies, goalNotes }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not generate CloudCare suggestions.');
      }
      setResult(data);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'CloudCare request failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleClearHealth = async () => {
    setConsentGranted(false);
    setConcerns([]);
    setAllergies([]);
    setGoalNotes('');
    setResult(null);
    if (customer) {
      await onDeleteHealthData();
    }
  };

  const addRecommendedDrink = (rec: CloudCareRecommendation) => {
    const base =
      menu.find((m) => m.id === rec.drinkId) ||
      menu.find((m) => m.name.toLowerCase().includes(rec.drinkName.toLowerCase())) ||
      menu[0];

    const modsLower = rec.recommendedModifications.join(' ').toLowerCase();
    const custom = {
      ...DEFAULT_CUSTOMIZATION,
      milk: (modsLower.includes('almond')
        ? 'Almond Milk'
        : modsLower.includes('oat')
        ? 'Oat Milk'
        : modsLower.includes('lactose')
        ? 'Lactose-Free'
        : 'Whole Dairy') as typeof DEFAULT_CUSTOMIZATION.milk,
      sugar: (modsLower.includes('sugar-free')
        ? '0% Sugar-Free'
        : modsLower.includes('25%') || modsLower.includes('light') || modsLower.includes('reduced')
        ? '25% Light'
        : '50% Balanced') as typeof DEFAULT_CUSTOMIZATION.sugar,
      strength: (modsLower.includes('decaf') ? 'Decaf' : 'Signature') as typeof DEFAULT_CUSTOMIZATION.strength,
      foam: 'Microfoam' as const,
      temperature: base.defaultTemp,
    };

    onAddToCart({
      cartId: `cc-${Date.now()}-${Math.floor(Math.random() * 100)}`,
      drinkId: base.id,
      name: base.name,
      image: base.image,
      customization: custom,
      unitPricePkr: calculateCustomizedPrice(base, custom),
      quantity: 1,
      nutrition: calculateCustomizedNutrition(base, custom),
      recipeUsage: base.recipeUsage,
    });
  };

  return (
    <section id="cloudcare" className="py-16 border-t border-[#F3D1E2] bg-[#FFF9FC]">
      <div className="max-w-[1280px] mx-auto px-6">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-medium text-[#E11D74] mb-2">
            CloudCare AI Nutrition &amp; Ingredient Guide
          </p>
          <h2 className="font-editorial text-3xl md:text-4xl font-semibold text-[#2A1824] mb-3">
            Thoughtful drink adjustments tailored to your preferences
          </h2>
          <p className="text-sm text-[#5C3A4E] leading-relaxed">
            Voluntarily share dietary or wellness preferences to explore lighter sugar, decaf, and dairy-free modifications with transparent nutrition estimates. Sharing health details is completely optional and can be cleared anytime.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Form: Voluntary Preferences + Explicit Consent */}
          <div className="lg:col-span-5 bg-white border border-[#F3D1E2] rounded-2xl p-6 space-y-5">
            <div className="flex items-start gap-3 p-3.5 rounded-xl bg-[#FDF2F7] border border-[#F3D1E2]">
              <HeartHandshake className="w-5 h-5 text-[#E11D74] shrink-0 mt-0.5" />
              <div className="text-xs text-[#2A1824] leading-relaxed">
                <label className="flex items-start gap-2 cursor-pointer font-medium">
                  <input
                    type="checkbox"
                    checked={consentGranted}
                    onChange={(e) => setConsentGranted(e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-[#E11D74]"
                  />
                  <span>
                    I voluntarily consent to CloudPour saving these optional dietary preferences to my private profile. (Leave unchecked to skip saving.)
                  </span>
                </label>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-[#2A1824] mb-2">
                Optional Dietary &amp; Wellness Goals
              </p>
              <div className="flex flex-wrap gap-2">
                {CONCERN_OPTIONS.map((c) => {
                  const active = concerns.includes(c);
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => toggleItem(concerns, setConcerns, c)}
                      className={`text-xs px-3 py-1.5 rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#E11D74] text-white border-[#E11D74]'
                          : 'bg-[#FFF9FC] text-[#5C3A4E] border-[#F3D1E2]'
                      }`}
                    >
                      {c}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-[#2A1824] mb-2">
                Allergies &amp; Ingredient Sensitivities
              </p>
              <div className="flex flex-wrap gap-2">
                {ALLERGY_OPTIONS.map((a) => {
                  const active = allergies.includes(a);
                  return (
                    <button
                      key={a}
                      type="button"
                      onClick={() => toggleItem(allergies, setAllergies, a)}
                      className={`text-xs px-3 py-1.5 rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#2A1824] text-white border-[#2A1824]'
                          : 'bg-[#FFF9FC] text-[#5C3A4E] border-[#F3D1E2]'
                      }`}
                    >
                      {a}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label htmlFor="cloudcare-notes" className="block text-xs font-semibold text-[#2A1824] mb-1.5">
                Additional Flavour or Nutrition Note (Optional)
              </label>
              <input
                id="cloudcare-notes"
                type="text"
                value={goalNotes}
                onChange={(e) => setGoalNotes(e.target.value)}
                placeholder="e.g., Prefer iced drinks under 150 calories"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#F3D1E2] bg-[#FFF9FC] text-sm text-[#2A1824] focus:outline-none focus:border-[#E11D74]"
              />
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleGetRecommendations}
                disabled={loading}
                className="flex-1 py-3 px-4 rounded-xl bg-[#E11D74] hover:bg-[#BE185D] disabled:opacity-50 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                {loading ? 'Analyzing Menu Nutrition...' : 'Ask CloudCare AI'}
              </button>
              <button
                type="button"
                onClick={handleClearHealth}
                title="Delete optional health information"
                className="inline-flex items-center gap-1.5 py-3 px-3.5 rounded-xl border border-[#F3D1E2] text-xs font-medium text-[#5C3A4E] hover:bg-[#FDF2F7] cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Clear Data</span>
              </button>
            </div>
          </div>

          {/* Right Results: Verified Nutrition Recommendations + Mandatory Medical Disclaimer */}
          <div className="lg:col-span-7 space-y-5">
            {errorMsg && (
              <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
                {errorMsg}
              </div>
            )}

            {!result && !loading && (
              <div className="bg-white border border-[#F3D1E2] rounded-2xl p-8 text-center">
                <p className="font-editorial text-xl text-[#2A1824] mb-2">
                  Personalized, ingredient-verified suggestions
                </p>
                <p className="text-sm text-[#6B4A5D] max-w-md mx-auto">
                  Select any optional preferences on the left and click Ask CloudCare AI to see customized drink adjustments, calories, sugar, and caffeine estimates in PKR.
                </p>
              </div>
            )}

            {result && (
              <>
                <div className="bg-[#FFF4E5] border border-[#F2D3A4] rounded-xl p-4 flex items-start gap-3">
                  <ShieldAlert className="w-5 h-5 text-[#9A5B13] shrink-0 mt-0.5" />
                  <div className="text-xs text-[#6E3E09] leading-relaxed">
                    <span className="font-semibold block mb-0.5">Important Guidance</span>
                    {result.medicalDisclaimer}
                  </div>
                </div>

                <p className="text-sm text-[#2A1824] font-medium">{result.summaryNote}</p>

                <div className="space-y-4">
                  {result.recommendations.map((rec, idx) => (
                    <div
                      key={`${rec.drinkName}-${idx}`}
                      className="bg-white border border-[#F3D1E2] rounded-2xl p-5"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-3">
                        <div>
                          <h3 className="font-editorial text-xl font-semibold text-[#2A1824]">
                            {rec.drinkName}
                          </h3>
                          <p className="text-xs text-[#6B4A5D] mt-1">{rec.rationale}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => addRecommendedDrink(rec)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#E11D74] hover:bg-[#BE185D] text-white text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>Order · {formatPkr(rec.estimatedPricePkr)}</span>
                        </button>
                      </div>

                      <div className="text-xs text-[#2A1824] mb-3">
                        <span className="font-semibold">Suggested adjustments: </span>
                        <span>{rec.recommendedModifications.join(' · ')}</span>
                      </div>

                      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center pt-3 border-t border-[#F3D1E2]/70">
                        <div>
                          <div className="text-[11px] text-[#6B4A5D]">Calories</div>
                          <div className="font-mono tabular-nums text-xs font-semibold">
                            {rec.estimatedNutrition.calories} kcal
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-[#6B4A5D]">Sugar</div>
                          <div className="font-mono tabular-nums text-xs font-semibold">
                            {rec.estimatedNutrition.sugarG}g
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-[#6B4A5D]">Caffeine</div>
                          <div className="font-mono tabular-nums text-xs font-semibold">
                            {rec.estimatedNutrition.caffeineMg}mg
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-[#6B4A5D]">Protein</div>
                          <div className="font-mono tabular-nums text-xs font-semibold">
                            {rec.estimatedNutrition.proteinG}g
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-[#6B4A5D]">Carbs</div>
                          <div className="font-mono tabular-nums text-xs font-semibold">
                            {rec.estimatedNutrition.carbsG}g
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-[#6B4A5D]">Fat</div>
                          <div className="font-mono tabular-nums text-xs font-semibold">
                            {rec.estimatedNutrition.fatG}g
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
