import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BarChart3,
  Bot,
  HeartHandshake,
  MapPin,
  Phone,
  Search,
  ShoppingBag,
  Sliders,
  Smartphone,
  Truck,
  User,
} from 'lucide-react';
import {
  DEFAULT_CUSTOMIZATION,
  IMG_HERO,
  calculateCustomizedNutrition,
  calculateCustomizedPrice,
  formatPkr,
} from '../data/seedData.ts';
import type { Branch, CartItem, CustomerProfile, DrinkItem, MenuCategory } from '../types.ts';
import { CloudPourLogo, DrinkImage } from './BrandArtwork.tsx';
import type { CustomerPageId } from './Navbar.tsx';

const CATEGORIES: ('All' | MenuCategory)[] = [
  'All',
  'Signature CloudPour',
  'Coffee & Espresso',
  'Customised Lattes',
  'Hot Chocolate',
  'Milkshakes',
  'Iced Beverages',
  'Seasonal Specials',
];

export function WorkspaceSubBar({
  activePage,
  customer,
  onNavigatePage,
  onOpenManagement,
  onOpenAccount,
}: {
  activePage: CustomerPageId;
  customer: CustomerProfile | null;
  onNavigatePage: (page: CustomerPageId) => void;
  onOpenManagement: () => void;
  onOpenAccount: () => void;
}) {
  const pageLinks: Array<{ id: CustomerPageId; label: string }> = [
    { id: 'home', label: 'Home' },
    { id: 'story', label: 'Our Story & Loyalty' },
    { id: 'contact', label: 'Contact & Branches' },
    { id: 'mobile', label: 'Mobile App View' },
  ];

  return (
    <div className="bg-[#FDF2F7] border-b border-[#F3D1E2]">
      <div className="max-w-[1280px] mx-auto px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {pageLinks.map((lnk) => (
            <button
              key={lnk.id}
              type="button"
              onClick={() => onNavigatePage(lnk.id)}
              className={`px-3 py-1 rounded-md text-xs transition-colors cursor-pointer whitespace-nowrap ${
                activePage === lnk.id
                  ? 'bg-white text-[#2A1824] font-semibold border border-[#E7C2D4]'
                  : 'text-[#5C3A4E] hover:bg-white/70 font-medium'
              }`}
            >
              {lnk.id === 'mobile' && <Smartphone className="w-3.5 h-3.5 inline mr-1.5 -mt-0.5" />}
              {lnk.label}
            </button>
          ))}
          <button
            type="button"
            onClick={onOpenManagement}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold text-[#2A1824] bg-white/80 border border-[#E7C2D4] hover:border-[#E11D74] transition-colors cursor-pointer whitespace-nowrap"
          >
            <BarChart3 className="w-3.5 h-3.5 text-[#E11D74]" />
            <span>Management &amp; BI Portal</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenAccount}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E11D74] hover:underline cursor-pointer whitespace-nowrap"
        >
          <User className="w-3.5 h-3.5" />
          <span>
            {customer
              ? `${customer.fullName} · ${customer.loyaltyPoints} pts`
              : 'Register / Sign In'}
          </span>
        </button>
      </div>
    </div>
  );
}

export function HomePage({
  menu,
  onAddToCart,
  onNavigatePage,
  onCustomiseDrink,
  onOpenManagement,
}: {
  menu: DrinkItem[];
  onAddToCart: (item: CartItem) => void;
  onNavigatePage: (page: CustomerPageId) => void;
  onCustomiseDrink: (drink: DrinkItem) => void;
  onOpenManagement: () => void;
}) {
  const quickAdd = (drink: DrinkItem) => {
    const custom = { ...DEFAULT_CUSTOMIZATION, temperature: drink.defaultTemp };
    onAddToCart({
      cartId: `hm-${Date.now()}-${Math.floor(Math.random() * 100)}`,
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
    <main className="bg-[#FFF9FC]">
      {/* Editorial Split Hero */}
      <section className="max-w-[1280px] mx-auto px-6 py-12 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-medium text-[#E11D74] mb-3">
              Lahore · Karachi · Islamabad — Mid-Range Artisan Drinks in PKR
            </p>
            <h1 className="font-editorial text-4xl sm:text-5xl lg:text-[3.5rem] leading-[1.08] font-semibold text-[#2A1824] mb-5 text-balance">
              Dreamy pastel pours crafted by espresso artistry and AI.
            </h1>
            <p className="text-base text-[#5C3A4E] leading-relaxed max-w-xl mb-8">
              Explore CloudPour’s signature beverages in Pakistani Rupees, build your own cup in our Beverage Studio, chat with PourBot, or track live delivery across Pakistan.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigatePage('menu')}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#E11D74] hover:bg-[#BE185D] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <span>Explore Menu Page</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigatePage('studio')}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white border border-[#E7C2D4] hover:border-[#E11D74] text-sm font-semibold text-[#2A1824] transition-colors cursor-pointer"
              >
                <Sliders className="w-4 h-4 text-[#E11D74]" />
                <span>Customise Your Drink</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-80 sm:h-96 lg:h-full min-h-[360px] rounded-2xl overflow-hidden border border-[#F3D1E2]">
              <DrinkImage
                src={IMG_HERO}
                alt="CloudPour Signature Beverages"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 p-5 bg-gradient-to-t from-[#2A1824]/80 via-[#2A1824]/35 to-transparent text-white">
                <p className="text-xs font-medium text-[#F8C8DC]">Signature Trio · From PKR 760</p>
                <p className="font-editorial text-lg font-medium">
                  Unicorn Velvet Latte, Strawberry Cloud Shake &amp; Pink Moon Cocoa
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Signature Trio */}
      <section className="py-14 border-t border-[#F3D1E2] bg-white">
        <div className="max-w-[1280px] mx-auto px-6">
          <div className="flex items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-medium text-[#E11D74] mb-1.5">Featured Collection</p>
              <h2 className="font-editorial text-3xl font-semibold text-[#2A1824]">
                Most Loved Signatures
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigatePage('menu')}
              className="text-xs font-semibold text-[#E11D74] hover:underline cursor-pointer"
            >
              View All {menu.length} Drinks →
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {menu.slice(0, 3).map((drink) => (
              <article
                key={drink.id}
                className="bg-[#FFF9FC] border border-[#F3D1E2] rounded-2xl overflow-hidden flex flex-col"
              >
                <div className="aspect-[4/3] bg-[#FDF2F7] overflow-hidden">
                  <DrinkImage src={drink.image} alt={drink.name} />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="text-xs text-[#6B4A5D] mb-1">
                      {drink.category} · {drink.nutrition.calories} kcal
                    </div>
                    <div className="flex items-baseline justify-between gap-2 mb-2">
                      <h3 className="font-editorial text-xl font-semibold text-[#2A1824]">
                        {drink.name}
                      </h3>
                      <span className="font-mono tabular-nums text-sm font-semibold">
                        {formatPkr(drink.basePricePkr)}
                      </span>
                    </div>
                    <p className="text-xs text-[#5C3A4E] leading-relaxed mb-4">
                      {drink.description}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 pt-3 border-t border-[#F3D1E2]/70">
                    <button
                      type="button"
                      onClick={() => quickAdd(drink)}
                      className="flex-1 py-2.5 px-3 rounded-xl bg-[#E11D74] hover:bg-[#BE185D] text-white text-xs font-semibold cursor-pointer"
                    >
                      Add to Bag
                    </button>
                    <button
                      type="button"
                      onClick={() => onCustomiseDrink(drink)}
                      className="py-2.5 px-3.5 rounded-xl bg-white border border-[#E7C2D4] text-xs font-semibold cursor-pointer"
                    >
                      Customise
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Dedicated Pages Directory */}
      <section className="py-14 border-t border-[#F3D1E2] bg-[#FDF2F7]/50">
        <div className="max-w-[1280px] mx-auto px-6">
          <h2 className="font-editorial text-2xl font-semibold text-[#2A1824] mb-6">
            Explore CloudPour Experiences
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                title: 'Live Delivery Tracking',
                desc: 'Track order prep, rider dispatch & ratings step by step.',
                icon: Truck,
                action: () => onNavigatePage('track-delivery'),
              },
              {
                title: 'PourBot Robot Barista',
                desc: 'Order conversationally or via voice with live PKR pricing.',
                icon: Bot,
                action: () => onNavigatePage('barista'),
              },
              {
                title: 'CloudCare Nutrition AI',
                desc: 'Get ingredient-verified sugar-free & alt-milk tweaks.',
                icon: HeartHandshake,
                action: () => onNavigatePage('cloudcare'),
              },
              {
                title: 'Business & BI Portal',
                desc: 'Team progress, KPIs, forecasts, consumer behaviour & finance.',
                icon: BarChart3,
                action: onOpenManagement,
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.title}
                  type="button"
                  onClick={card.action}
                  className="text-left bg-white border border-[#F3D1E2] hover:border-[#E11D74] rounded-2xl p-5 transition-colors cursor-pointer"
                >
                  <Icon className="w-5 h-5 text-[#E11D74] mb-3" />
                  <h3 className="text-sm font-semibold text-[#2A1824]">{card.title}</h3>
                  <p className="text-xs text-[#5C3A4E] mt-1 leading-relaxed">{card.desc}</p>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </main>
  );
}

export function MenuPage({
  menu,
  onAddToCart,
  onCustomiseDrink,
}: {
  menu: DrinkItem[];
  onAddToCart: (item: CartItem) => void;
  onCustomiseDrink: (drink: DrinkItem) => void;
}) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | MenuCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredMenu = useMemo(() => {
    return menu.filter((item) => {
      const catMatch = selectedCategory === 'All' || item.category === selectedCategory;
      const searchMatch =
        !searchQuery.trim() ||
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description.toLowerCase().includes(searchQuery.toLowerCase());
      return catMatch && searchMatch;
    });
  }, [menu, selectedCategory, searchQuery]);

  const quickAdd = (drink: DrinkItem) => {
    const custom = { ...DEFAULT_CUSTOMIZATION, temperature: drink.defaultTemp };
    onAddToCart({
      cartId: `mn-${Date.now()}-${Math.floor(Math.random() * 100)}`,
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
    <section className="py-12 bg-white min-h-[calc(100vh-10rem)]">
      <div className="max-w-[1280px] mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-medium text-[#E11D74] mb-2">Explore Our Menu</p>
            <h1 className="font-editorial text-3xl md:text-4xl font-semibold text-[#2A1824]">
              Handcrafted beverages in PKR
            </h1>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-[#8B6378] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search lattes, cocoa, shakes..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#F3D1E2] bg-[#FFF9FC] text-sm text-[#2A1824] focus:outline-none focus:border-[#E11D74]"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-8">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-[#E11D74] text-white'
                  : 'bg-[#FDF2F7] text-[#5C3A4E] hover:text-[#2A1824]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {filteredMenu.map((drink) => (
            <article
              key={drink.id}
              className="bg-[#FFF9FC] border border-[#F3D1E2] rounded-2xl overflow-hidden flex flex-col"
            >
              <div className="aspect-[4/3] bg-[#FDF2F7] overflow-hidden">
                <DrinkImage src={drink.image} alt={drink.name} />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="text-xs text-[#6B4A5D] mb-1">
                    {drink.category} · {drink.nutrition.calories} kcal
                    {drink.tag && (
                      <>
                        {' · '}
                        <span className="text-[#E11D74] font-medium">{drink.tag}</span>
                      </>
                    )}
                  </div>
                  <div className="flex items-baseline justify-between gap-2 mb-2">
                    <h2 className="font-editorial text-xl font-semibold text-[#2A1824]">
                      {drink.name}
                    </h2>
                    <span className="font-mono tabular-nums text-sm font-semibold">
                      {formatPkr(drink.basePricePkr)}
                    </span>
                  </div>
                  <p className="text-xs text-[#5C3A4E] leading-relaxed mb-4">
                    {drink.description}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-[#F3D1E2]/70">
                  <button
                    type="button"
                    onClick={() => quickAdd(drink)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#E11D74] hover:bg-[#BE185D] text-white text-xs font-semibold cursor-pointer"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Add to Bag</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onCustomiseDrink(drink)}
                    className="py-2.5 px-3.5 rounded-xl bg-white border border-[#E7C2D4] hover:border-[#E11D74] text-xs font-semibold cursor-pointer"
                  >
                    Customise
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function StoryLoyaltyPage({
  customer,
  onOpenAccount,
}: {
  customer: CustomerProfile | null;
  onOpenAccount: () => void;
}) {
  return (
    <section className="py-14 bg-[#FFF9FC] min-h-[calc(100vh-10rem)]">
      <div className="max-w-[1280px] mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-6 space-y-5">
          <p className="text-xs font-medium text-[#E11D74]">Our Story</p>
          <h1 className="font-editorial text-4xl font-semibold text-[#2A1824]">
            Crafted for Pakistan’s modern café culture
          </h1>
          <p className="text-sm text-[#5C3A4E] leading-relaxed">
            Born across Lahore, Karachi, and Islamabad, CloudPour blends specialty single-origin Arabica beans, Swat-valley strawberries, and Belgian ruby cocoa with intelligent personalisation. Every cup is freshly brewed to order at accessible mid-range PKR prices—with transparent nutrition estimates and zero-waste recipe tracking behind the bar.
          </p>
          <div className="grid grid-cols-2 gap-4 pt-2">
            <div className="p-4 rounded-xl bg-white border border-[#F3D1E2]">
              <div className="font-mono text-lg font-semibold text-[#2A1824]">3 Cities</div>
              <div className="text-xs text-[#6B4A5D] mt-0.5">Lahore, Karachi &amp; Islamabad</div>
            </div>
            <div className="p-4 rounded-xl bg-white border border-[#F3D1E2]">
              <div className="font-mono text-lg font-semibold text-[#2A1824]">100% Traceable</div>
              <div className="text-xs text-[#6B4A5D] mt-0.5">Recipe-linked ethical sourcing</div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-[#F3D1E2] rounded-2xl p-6 space-y-5">
          <div className="flex items-center gap-3">
            <Award className="w-6 h-6 text-[#E11D74]" />
            <h2 className="font-editorial text-2xl font-semibold text-[#2A1824]">
              CloudPour Loyalty Programme
            </h2>
          </div>
          <p className="text-xs text-[#5C3A4E] leading-relaxed">
            Earn 1 Cloud Point for every PKR 25 ordered. Unlock complimentary Oat Milk upgrades at Rose Velvet (500 pts) and 20% VIP treats with Unicorn Gold (1,500 pts).
          </p>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3 rounded-xl bg-[#FFF9FC] border border-[#F3D1E2]">
              <div className="text-xs font-semibold text-[#2A1824]">Cloud Pearl</div>
              <div className="font-mono text-[11px] text-[#6B4A5D] mt-0.5">0 – 499 pts</div>
            </div>
            <div className="p-3 rounded-xl bg-[#FDF2F7] border border-[#F3D1E2]">
              <div className="text-xs font-semibold text-[#E11D74]">Rose Velvet</div>
              <div className="font-mono text-[11px] text-[#6B4A5D] mt-0.5">500+ pts</div>
            </div>
            <div className="p-3 rounded-xl bg-[#FFF4E5] border border-[#F2D3A4]">
              <div className="text-xs font-semibold text-[#9A5B13]">Unicorn Gold</div>
              <div className="font-mono text-[11px] text-[#6E3E09] mt-0.5">1,500+ pts</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenAccount}
            className="w-full py-3 rounded-xl bg-[#E11D74] hover:bg-[#BE185D] text-white text-xs font-semibold cursor-pointer"
          >
            {customer
              ? `Open Profile (${customer.loyaltyPoints} pts)`
              : 'Join Loyalty Programme Free'}
          </button>
        </div>
      </div>
    </section>
  );
}

export function ContactBranchesPage({ branches }: { branches: Branch[] }) {
  const [contactSent, setContactSent] = useState(false);

  return (
    <section className="py-14 bg-white min-h-[calc(100vh-10rem)]">
      <div className="max-w-[1280px] mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 space-y-4">
          <p className="text-xs font-medium text-[#E11D74]">Visit &amp; Contact Us</p>
          <h1 className="font-editorial text-3xl md:text-4xl font-semibold text-[#2A1824]">
            Our Boutiques Across Pakistan
          </h1>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            {branches.map((b) => (
              <div
                key={b.id}
                className="p-4 rounded-xl bg-[#FFF9FC] border border-[#F3D1E2] space-y-2"
              >
                <div className="text-sm font-semibold text-[#2A1824]">{b.city}</div>
                <div className="text-xs font-medium text-[#E11D74]">{b.name}</div>
                <p className="text-xs text-[#5C3A4E] flex items-start gap-1.5">
                  <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{b.address}</span>
                </p>
                <p className="text-xs text-[#5C3A4E] flex items-center gap-1.5 font-mono">
                  <Phone className="w-3.5 h-3.5 shrink-0" />
                  <span>{b.phone}</span>
                </p>
                <p className="text-[11px] text-[#6B4A5D]">{b.hours}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#FFF9FC] border border-[#F3D1E2] rounded-2xl p-6">
          <h2 className="font-editorial text-xl font-semibold text-[#2A1824] mb-3">
            Send a Note or Event Enquiry
          </h2>
          {contactSent ? (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
              Thank you for writing to CloudPour! Our branch hospitality team will reply shortly.
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setContactSent(true);
              }}
              className="space-y-3"
            >
              <input
                required
                type="text"
                placeholder="Your Name"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#F3D1E2] bg-white text-xs"
              />
              <input
                required
                type="email"
                placeholder="Email Address"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#F3D1E2] bg-white text-xs"
              />
              <textarea
                required
                rows={4}
                placeholder="Catering, feedback, or branch inquiry..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#F3D1E2] bg-white text-xs"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#2A1824] hover:bg-[#3F2636] text-white text-xs font-semibold cursor-pointer"
              >
                Send Message
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

export function SiteFooter({
  onNavigatePage,
  onOpenManagement,
}: {
  onNavigatePage: (page: CustomerPageId) => void;
  onOpenManagement: () => void;
}) {
  return (
    <footer className="border-t border-[#F3D1E2] bg-[#FFF9FC] py-8">
      <div className="max-w-[1280px] mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-[#6B4A5D]">
        <div className="flex items-center gap-2">
          <CloudPourLogo className="w-5 h-5" />
          <span className="font-semibold text-[#2A1824]">CloudPour</span>
          <span>· Lahore · Karachi · Islamabad</span>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-5">
          <button type="button" onClick={() => onNavigatePage('home')} className="hover:text-[#E11D74] cursor-pointer">
            Home
          </button>
          <button type="button" onClick={() => onNavigatePage('menu')} className="hover:text-[#E11D74] cursor-pointer">
            Menu
          </button>
          <button type="button" onClick={() => onNavigatePage('track-delivery')} className="hover:text-[#E11D74] cursor-pointer">
            Delivery Tracking
          </button>
          <button type="button" onClick={() => onNavigatePage('story')} className="hover:text-[#E11D74] cursor-pointer">
            Our Story &amp; Loyalty
          </button>
          <button type="button" onClick={() => onNavigatePage('contact')} className="hover:text-[#E11D74] cursor-pointer">
            Contact
          </button>
          <button type="button" onClick={onOpenManagement} className="font-semibold text-[#E11D74] hover:underline cursor-pointer">
            Management BI Portal
          </button>
        </div>
      </div>
    </footer>
  );
}
