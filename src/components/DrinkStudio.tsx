import React, { useMemo, useState } from 'react';
import { Check, Plus, RotateCcw, ShoppingBag } from 'lucide-react';
import {
  AVAILABLE_SYRUPS,
  AVAILABLE_TOPPINGS,
  CUSTOMIZATION_PRICES,
  DEFAULT_CUSTOMIZATION,
  calculateCustomizedNutrition,
  calculateCustomizedPrice,
  formatPkr,
} from '../data/seedData.ts';
import type {
  CartItem,
  CoffeeStrength,
  DrinkCustomization,
  DrinkItem,
  DrinkSize,
  MilkType,
  SugarLevel,
  TemperatureType,
} from '../types.ts';

interface DrinkStudioProps {
  menu: DrinkItem[];
  selectedDrink: DrinkItem;
  onSelectDrink: (drink: DrinkItem) => void;
  onAddToCart: (item: CartItem) => void;
}

export function DrinkStudio({
  menu,
  selectedDrink,
  onSelectDrink,
  onAddToCart,
}: DrinkStudioProps) {
  const [custom, setCustom] = useState<DrinkCustomization>({
    ...DEFAULT_CUSTOMIZATION,
    temperature: selectedDrink.defaultTemp,
  });
  const [addedToast, setAddedToast] = useState(false);

  const handleDrinkChange = (drinkId: string) => {
    const found = menu.find((d) => d.id === drinkId);
    if (found) {
      onSelectDrink(found);
      setCustom((prev) => ({ ...prev, temperature: found.defaultTemp }));
    }
  };

  const livePrice = useMemo(
    () => calculateCustomizedPrice(selectedDrink, custom),
    [selectedDrink, custom]
  );

  const liveNutrition = useMemo(
    () => calculateCustomizedNutrition(selectedDrink, custom),
    [selectedDrink, custom]
  );

  const toggleTopping = (topping: string) => {
    setCustom((prev) => ({
      ...prev,
      toppings: prev.toppings.includes(topping)
        ? prev.toppings.filter((t) => t !== topping)
        : [...prev.toppings, topping],
    }));
  };

  const handleAdd = () => {
    onAddToCart({
      cartId: `ci-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      drinkId: selectedDrink.id,
      name: selectedDrink.name,
      image: selectedDrink.image,
      customization: { ...custom },
      unitPricePkr: livePrice,
      quantity: 1,
      nutrition: liveNutrition,
      recipeUsage: selectedDrink.recipeUsage,
    });
    setAddedToast(true);
    setTimeout(() => setAddedToast(false), 2000);
  };

  const cupLiquidBg = useMemo(() => {
    if (custom.chocolateIntensity === 'Rich Dark') return '#5E3843';
    if (custom.chocolateIntensity === 'Velvet Milk') return '#9B6B65';
    return selectedDrink.liquidColor;
  }, [custom.chocolateIntensity, selectedDrink.liquidColor]);

  const foamBg =
    custom.foam === 'Lavender Cold Foam'
      ? '#DCCBFA'
      : custom.foam === 'Pink Cloud Foam'
      ? '#F8C8DC'
      : '#FFF9FC';

  return (
    <section id="studio" className="py-16 border-t border-[#F3D1E2] bg-[#FFF9FC]">
      <div className="max-w-[1280px] mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-medium tracking-wide text-[#E11D74] mb-2">
              Customised Beverage Studio
            </p>
            <h2 className="font-editorial text-3xl md:text-4xl font-semibold text-[#2A1824]">
              Craft your signature cup in PKR
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <label htmlFor="studio-base-drink" className="text-xs text-[#6B4A5D]">
              Base Beverage
            </label>
            <select
              id="studio-base-drink"
              value={selectedDrink.id}
              onChange={(e) => handleDrinkChange(e.target.value)}
              className="px-3.5 py-2 rounded-lg border border-[#E7C2D4] bg-white text-sm font-medium text-[#2A1824] focus:outline-none focus:border-[#E11D74]"
            >
              {menu.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({formatPkr(d.basePricePkr)})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Live Visual Cup Preview & Nutrition Summary */}
          <div className="lg:col-span-5 bg-white border border-[#F3D1E2] rounded-2xl p-6 lg:sticky lg:top-24">
            <div className="flex items-baseline justify-between mb-4">
              <div>
                <h3 className="font-editorial text-2xl font-semibold text-[#2A1824]">
                  {selectedDrink.name}
                </h3>
                <p className="text-xs text-[#6B4A5D] mt-1">
                  {custom.size} · {custom.temperature} · {custom.milk}
                </p>
              </div>
              <span className="font-mono tabular-nums text-xl font-semibold text-[#E11D74]">
                {formatPkr(livePrice)}
              </span>
            </div>

            {/* Interactive SVG Layered Drink Preview */}
            <div className="relative h-64 rounded-xl bg-gradient-to-b from-[#FDF2F7] to-[#FFF9FC] border border-[#F3D1E2] flex items-center justify-center overflow-hidden mb-6">
              <div className="relative flex flex-col items-center">
                {/* Whipped cream cloud */}
                {custom.whippedCream && (
                  <div className="w-24 h-7 -mb-2 rounded-t-full bg-white border border-[#F3D1E2] shadow-sm z-10 flex items-center justify-center">
                    <span className="text-[10px] text-[#B07A94]">Whipped Cloud</span>
                  </div>
                )}

                {/* Glass Body */}
                <div
                  className={`relative border-2 border-[#2A1824]/25 bg-white/60 overflow-hidden flex flex-col justify-end transition-all duration-200 ${
                    custom.size === 'Regular'
                      ? 'w-28 h-36 rounded-b-3xl rounded-t-lg'
                      : custom.size === 'Grande'
                      ? 'w-32 h-40 rounded-b-3xl rounded-t-lg'
                      : 'w-36 h-44 rounded-b-3xl rounded-t-lg'
                  }`}
                >
                  {/* Foam Top Layer */}
                  {custom.foam !== 'None' && (
                    <div
                      className="w-full h-7 transition-colors duration-200 border-b border-white/50"
                      style={{ backgroundColor: foamBg }}
                    />
                  )}
                  {/* Beverage Liquid */}
                  <div
                    className="w-full flex-1 transition-colors duration-200 relative"
                    style={{ backgroundColor: cupLiquidBg }}
                  >
                    {custom.temperature === 'Iced' && (
                      <div className="absolute inset-0 flex items-center justify-center gap-2 opacity-40">
                        <div className="w-5 h-5 rounded bg-white/80 rotate-12" />
                        <div className="w-4 h-4 rounded bg-white/80 -rotate-6" />
                        <div className="w-5 h-5 rounded bg-white/80 rotate-45" />
                      </div>
                    )}
                    {custom.extraShots > 0 && (
                      <div className="w-full h-4 bg-[#3D202A]/45 absolute bottom-0 left-0" />
                    )}
                  </div>
                </div>

                {/* Toppings summary line */}
                {custom.toppings.length > 0 && (
                  <p className="text-[11px] text-[#6B4A5D] mt-2 text-center max-w-xs">
                    Topped with {custom.toppings.join(', ')}
                  </p>
                )}
              </div>
            </div>

            {/* Live Nutrition Estimate Grid */}
            <div className="mb-6">
              <p className="text-xs font-medium text-[#6B4A5D] mb-2.5">
                Estimated Nutrition Profile (Per Serving)
              </p>
              <div className="grid grid-cols-3 gap-2.5 text-center">
                {[
                  { label: 'Calories', value: `${liveNutrition.calories} kcal` },
                  { label: 'Sugar', value: `${liveNutrition.sugarG}g` },
                  { label: 'Caffeine', value: `${liveNutrition.caffeineMg}mg` },
                  { label: 'Protein', value: `${liveNutrition.proteinG}g` },
                  { label: 'Carbs', value: `${liveNutrition.carbsG}g` },
                  { label: 'Fat', value: `${liveNutrition.fatG}g` },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="py-2 px-2 rounded-lg bg-[#FDF2F7]/70 border border-[#F3D1E2]/80"
                  >
                    <div className="text-[11px] text-[#6B4A5D]">{stat.label}</div>
                    <div className="font-mono tabular-nums text-xs font-semibold text-[#2A1824] mt-0.5">
                      {stat.value}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleAdd}
                className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-[#E11D74] hover:bg-[#BE185D] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                {addedToast ? <Check className="w-4 h-4" /> : <ShoppingBag className="w-4 h-4" />}
                <span>
                  {addedToast
                    ? 'Added to Order Bag'
                    : `Add Custom Drink · ${formatPkr(livePrice)}`}
                </span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setCustom({ ...DEFAULT_CUSTOMIZATION, temperature: selectedDrink.defaultTemp })
                }
                aria-label="Reset customizations"
                className="p-3 rounded-xl border border-[#E7C2D4] text-[#5C3A4E] hover:bg-[#FDF2F7] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Right Column: All 11 Customization Controls */}
          <div className="lg:col-span-7 bg-white border border-[#F3D1E2] rounded-2xl p-6 space-y-6">
            {/* 1. Size & 2. Temperature */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-semibold text-[#2A1824] mb-2">
                  Cup Size
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['Regular', 'Grande', 'Venti'] as DrinkSize[]).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setCustom((p) => ({ ...p, size: sz }))}
                      className={`py-2 px-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                        custom.size === sz
                          ? 'bg-[#E11D74] text-white border-[#E11D74]'
                          : 'bg-[#FFF9FC] text-[#2A1824] border-[#F3D1E2] hover:border-[#E11D74]/50'
                      }`}
                    >
                      {sz}{' '}
                      {CUSTOMIZATION_PRICES.size[sz] > 0
                        ? `+${CUSTOMIZATION_PRICES.size[sz]}`
                        : ''}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2A1824] mb-2">
                  Temperature
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['Hot', 'Iced', 'Blended'] as TemperatureType[]).map((temp) => (
                    <button
                      key={temp}
                      type="button"
                      onClick={() => setCustom((p) => ({ ...p, temperature: temp }))}
                      className={`py-2 px-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                        custom.temperature === temp
                          ? 'bg-[#E11D74] text-white border-[#E11D74]'
                          : 'bg-[#FFF9FC] text-[#2A1824] border-[#F3D1E2] hover:border-[#E11D74]/50'
                      }`}
                    >
                      {temp}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 3. Milk Type */}
            <div>
              <label className="block text-xs font-semibold text-[#2A1824] mb-2">
                Milk Selection
              </label>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    'Whole Dairy',
                    'Skim Milk',
                    'Lactose-Free',
                    'Almond Milk',
                    'Oat Milk',
                  ] as MilkType[]
                ).map((milk) => (
                  <button
                    key={milk}
                    type="button"
                    onClick={() => setCustom((p) => ({ ...p, milk }))}
                    className={`py-2 px-3 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                      custom.milk === milk
                        ? 'bg-[#E11D74] text-white border-[#E11D74]'
                        : 'bg-[#FFF9FC] text-[#2A1824] border-[#F3D1E2] hover:border-[#E11D74]/50'
                    }`}
                  >
                    {milk}
                    {CUSTOMIZATION_PRICES.milk[milk] > 0
                      ? ` (+PKR ${CUSTOMIZATION_PRICES.milk[milk]})`
                      : ''}
                  </button>
                ))}
              </div>
            </div>

            {/* 4. Sugar Level & 5. Coffee Strength */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-semibold text-[#2A1824] mb-2">
                  Sweetness Level
                </label>
                <select
                  value={custom.sugar}
                  onChange={(e) =>
                    setCustom((p) => ({ ...p, sugar: e.target.value as SugarLevel }))
                  }
                  className="w-full px-3 py-2.5 rounded-lg border border-[#F3D1E2] bg-[#FFF9FC] text-xs font-medium text-[#2A1824]"
                >
                  {(
                    [
                      '0% Sugar-Free',
                      '25% Light',
                      '50% Balanced',
                      '75% Classic',
                      '100% Dreamy',
                    ] as SugarLevel[]
                  ).map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2A1824] mb-2">
                  Coffee Strength
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['Decaf', 'Mild', 'Signature', 'Bold'] as CoffeeStrength[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setCustom((p) => ({ ...p, strength: st }))}
                      className={`py-2 px-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                        custom.strength === st
                          ? 'bg-[#E11D74] text-white border-[#E11D74]'
                          : 'bg-[#FFF9FC] text-[#2A1824] border-[#F3D1E2]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 6. Syrup & 7. Chocolate Intensity */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-semibold text-[#2A1824] mb-2">
                  Syrup Flavour
                </label>
                <select
                  value={custom.syrup}
                  onChange={(e) => setCustom((p) => ({ ...p, syrup: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-lg border border-[#F3D1E2] bg-[#FFF9FC] text-xs font-medium text-[#2A1824]"
                >
                  {AVAILABLE_SYRUPS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2A1824] mb-2">
                  Chocolate Intensity
                </label>
                <select
                  value={custom.chocolateIntensity}
                  onChange={(e) =>
                    setCustom((p) => ({
                      ...p,
                      chocolateIntensity: e.target.value as DrinkCustomization['chocolateIntensity'],
                    }))
                  }
                  className="w-full px-3 py-2.5 rounded-lg border border-[#F3D1E2] bg-[#FFF9FC] text-xs font-medium text-[#2A1824]"
                >
                  {['None', 'Light Cocoa', 'Velvet Milk', 'Rich Dark'].map((ch) => (
                    <option key={ch} value={ch}>
                      {ch}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 8. Cloud Foam, 9. Whipped Cream & 10. Extra Espresso Shots */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-semibold text-[#2A1824] mb-2">
                  Cloud Foam Finish
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      'None',
                      'Microfoam',
                      'Pink Cloud Foam',
                      'Lavender Cold Foam',
                    ] as DrinkCustomization['foam'][]
                  ).map((fm) => (
                    <button
                      key={fm}
                      type="button"
                      onClick={() => setCustom((p) => ({ ...p, foam: fm }))}
                      className={`py-2 px-2.5 rounded-lg text-xs font-medium border text-left transition-colors cursor-pointer truncate ${
                        custom.foam === fm
                          ? 'bg-[#E11D74] text-white border-[#E11D74]'
                          : 'bg-[#FFF9FC] text-[#2A1824] border-[#F3D1E2]'
                      }`}
                    >
                      {fm}
                      {CUSTOMIZATION_PRICES.foam[fm] > 0
                        ? ` (+${CUSTOMIZATION_PRICES.foam[fm]})`
                        : ''}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#2A1824] mb-2">
                    Extra Espresso Shots (+PKR {CUSTOMIZATION_PRICES.extraShot}/shot)
                  </label>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setCustom((p) => ({ ...p, extraShots: Math.max(0, p.extraShots - 1) }))
                      }
                      className="w-9 h-9 rounded-lg border border-[#F3D1E2] bg-[#FFF9FC] text-sm font-semibold cursor-pointer"
                    >
                      -
                    </button>
                    <span className="font-mono tabular-nums text-sm font-semibold w-8 text-center">
                      {custom.extraShots}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setCustom((p) => ({ ...p, extraShots: Math.min(3, p.extraShots + 1) }))
                      }
                      className="w-9 h-9 rounded-lg border border-[#F3D1E2] bg-[#FFF9FC] text-sm font-semibold cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>

                <label className="flex items-center gap-2.5 text-xs font-medium text-[#2A1824] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={custom.whippedCream}
                    onChange={(e) =>
                      setCustom((p) => ({ ...p, whippedCream: e.target.checked }))
                    }
                    className="w-4 h-4 accent-[#E11D74] rounded"
                  />
                  <span>
                    Add Whipped Cream Cloud (+PKR {CUSTOMIZATION_PRICES.whippedCream})
                  </span>
                </label>
              </div>
            </div>

            {/* 11. Toppings */}
            <div>
              <label className="block text-xs font-semibold text-[#2A1824] mb-2">
                Signature Toppings (+PKR {CUSTOMIZATION_PRICES.toppingUnit} each)
              </label>
              <div className="flex flex-wrap gap-2">
                {AVAILABLE_TOPPINGS.map((top) => {
                  const active = custom.toppings.includes(top);
                  return (
                    <button
                      key={top}
                      type="button"
                      onClick={() => toggleTopping(top)}
                      className={`inline-flex items-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#FDF2F7] text-[#E11D74] border-[#E11D74]'
                          : 'bg-[#FFF9FC] text-[#5C3A4E] border-[#F3D1E2]'
                      }`}
                    >
                      {active ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                      <span>{top}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
