import React, { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { CloudPourLogo } from './BrandArtwork.tsx';

export type CustomerPageId =
  | 'home'
  | 'menu'
  | 'studio'
  | 'barista'
  | 'cloudcare'
  | 'track-delivery'
  | 'story'
  | 'contact'
  | 'mobile';

interface NavbarProps {
  activePage: CustomerPageId;
  cartCount: number;
  onOpenCart: () => void;
  onNavigatePage: (page: CustomerPageId) => void;
}

export function Navbar({ activePage, cartCount, onOpenCart, onNavigatePage }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: Array<{ id: CustomerPageId; label: string }> = [
    { id: 'menu', label: 'Menu' },
    { id: 'studio', label: 'Drink Studio' },
    { id: 'track-delivery', label: 'Delivery Track' },
    { id: 'barista', label: 'PourBot AI' },
    { id: 'cloudcare', label: 'CloudCare' },
  ];

  const handleLink = (id: CustomerPageId) => {
    setMobileMenuOpen(false);
    onNavigatePage(id);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FFF9FC]/95 backdrop-blur-md border-b border-[#F3D1E2]">
      <div className="max-w-[1280px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleLink('home');
          }}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#E11D74] rounded-md"
        >
          <CloudPourLogo className="w-7 h-7" />
          <span className="font-editorial text-xl font-semibold tracking-tight text-[#2A1824]">
            CloudPour
          </span>
        </a>

        {/* Zone 2: 5 concise single-line text links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5C3A4E]">
          {navItems.map((item) => {
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleLink(item.id)}
                className={`whitespace-nowrap shrink-0 transition-colors py-1 cursor-pointer ${
                  isActive
                    ? 'text-[#E11D74] underline underline-offset-4 font-semibold'
                    : 'hover:text-[#E11D74] hover:underline underline-offset-4'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#E11D74] hover:bg-[#BE185D] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Order Bag</span>
            <span className="font-mono tabular-nums text-xs bg-white/20 px-1.5 py-0.5 rounded">
              {cartCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="md:hidden p-2 rounded-lg border border-[#F3D1E2] text-[#2A1824]"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#F3D1E2] bg-[#FFF9FC] px-6 py-4 flex flex-col gap-3">
          <button
            type="button"
            onClick={() => handleLink('home')}
            className="text-left py-1.5 text-sm font-medium text-[#2A1824] hover:text-[#E11D74]"
          >
            Home
          </button>
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleLink(item.id)}
              className="text-left py-1.5 text-sm font-medium text-[#2A1824] hover:text-[#E11D74]"
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </header>
  );
}
