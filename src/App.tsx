import React, { useCallback, useEffect, useState } from 'react';
import {
  INITIAL_BRANCHES,
  INITIAL_COUPONS,
  INITIAL_CUSTOMERS,
  INITIAL_MENU,
  INITIAL_ORDERS,
} from './data/seedData.ts';
import type {
  Branch,
  CartItem,
  CouponCode,
  CustomerProfile,
  DashboardModule,
  DrinkItem,
  Order,
  PaymentMethod,
} from './types.ts';
import { Navbar, type CustomerPageId } from './components/Navbar.tsx';
import {
  ContactBranchesPage,
  HomePage,
  MenuPage,
  SiteFooter,
  StoryLoyaltyPage,
  WorkspaceSubBar,
} from './components/CustomerPages.tsx';
import { DrinkStudio } from './components/DrinkStudio.tsx';
import { RobotBaristaPanel } from './components/RobotBaristaPanel.tsx';
import { CloudCarePanel } from './components/CloudCarePanel.tsx';
import { DeliveryTrackingPage } from './components/DeliveryTrackingPage.tsx';
import { CartCheckoutDrawer } from './components/CartCheckoutDrawer.tsx';
import { CustomerAccountModal } from './components/CustomerAccountModal.tsx';
import { MobileAppPreview } from './components/MobileAppPreview.tsx';
import { ManagementDashboard } from './components/ManagementDashboard.tsx';

function parseRoute(pathname: string): {
  workspace: 'customer' | 'management';
  customerPage: CustomerPageId;
  mgmtModule: DashboardModule;
} {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean.startsWith('/management')) {
    const seg = clean.replace('/management', '').replace(/^\//, '') as DashboardModule;
    const validMods: DashboardModule[] = [
      'kpis',
      'team-progress',
      'operations',
      'forecast',
      'consumer-behaviour',
      'accounting-finance',
      'hr',
      'inventory',
      'marketing',
      'admin',
    ];
    return {
      workspace: 'management',
      customerPage: 'home',
      mgmtModule: validMods.includes(seg) ? seg : 'kpis',
    };
  }

  const pageMap: Record<string, CustomerPageId> = {
    '/': 'home',
    '/menu': 'menu',
    '/studio': 'studio',
    '/barista': 'barista',
    '/cloudcare': 'cloudcare',
    '/track-delivery': 'track-delivery',
    '/story': 'story',
    '/contact': 'contact',
    '/mobile-app': 'mobile',
  };

  return {
    workspace: 'customer',
    customerPage: pageMap[clean] || 'home',
    mgmtModule: 'kpis',
  };
}

function pageToPath(page: CustomerPageId): string {
  if (page === 'home') return '/';
  if (page === 'mobile') return '/mobile-app';
  return `/${page}`;
}

export default function App() {
  const initialRoute = parseRoute(typeof window !== 'undefined' ? window.location.pathname : '/');
  const [workspace, setWorkspace] = useState<'customer' | 'management'>(initialRoute.workspace);
  const [customerPage, setCustomerPage] = useState<CustomerPageId>(initialRoute.customerPage);
  const [mgmtModule, setMgmtModule] = useState<DashboardModule>(initialRoute.mgmtModule);

  const [menu, setMenu] = useState<DrinkItem[]>(INITIAL_MENU);
  const [branches, setBranches] = useState<Branch[]>(INITIAL_BRANCHES);
  const [coupons, setCoupons] = useState<CouponCode[]>(INITIAL_COUPONS);
  const [customer, setCustomer] = useState<CustomerProfile | null>(INITIAL_CUSTOMERS[0]);
  const [orders, setOrders] = useState<Order[]>(INITIAL_ORDERS);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [studioDrink, setStudioDrink] = useState<DrinkItem>(INITIAL_MENU[0]);

  const [cartOpen, setCartOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  useEffect(() => {
    const onPopState = () => {
      const parsed = parseRoute(window.location.pathname);
      setWorkspace(parsed.workspace);
      setCustomerPage(parsed.customerPage);
      setMgmtModule(parsed.mgmtModule);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateCustomerPage = useCallback((page: CustomerPageId) => {
    setWorkspace('customer');
    setCustomerPage(page);
    const targetPath = pageToPath(page);
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const navigateManagementModule = useCallback((mod: DashboardModule) => {
    setWorkspace('management');
    setMgmtModule(mod);
    const targetPath = `/management/${mod}`;
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const loadBootstrap = useCallback(async () => {
    try {
      const res = await fetch('/api/bootstrap');
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.menu)) {
        setMenu(data.menu);
        setStudioDrink((prev) => data.menu.find((d: DrinkItem) => d.id === prev.id) || data.menu[0]);
      }
      if (Array.isArray(data.branches)) setBranches(data.branches);
      if (Array.isArray(data.coupons)) setCoupons(data.coupons);
      if (Array.isArray(data.customers) && data.customers.length > 0) {
        setCustomer(data.customers[0]);
      }
      if (Array.isArray(data.orders)) setOrders(data.orders);
    } catch (err) {
      console.error('Bootstrap fetch error:', err);
    }
  }, []);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  const handleAddToCart = (item: CartItem) => {
    setCart((prev) => [...prev, item]);
    setCartOpen(true);
  };

  const handleUpdateQty = (cartId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.cartId === cartId ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0)
    );
  };

  const handleRemoveItem = (cartId: string) => {
    setCart((prev) => prev.filter((c) => c.cartId !== cartId));
  };

  const handlePlaceOrder = async (payload: {
    customerName: string;
    customerPhone: string;
    branchId: string;
    fulfillmentType: 'Delivery' | 'Pickup';
    deliveryAddress: string;
    paymentMethod: PaymentMethod;
    couponCode?: string;
  }): Promise<Order> => {
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerId: customer?.id || 'cust-01',
        ...payload,
        items: cart,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Could not place order.');
    }
    setCart([]);
    await loadBootstrap();
    return data.order as Order;
  };

  const handleCancelOrder = async (orderId: string, reason: string) => {
    const res = await fetch(`/api/orders/${orderId}/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason }),
    });
    if (res.ok) await loadBootstrap();
  };

  const handleRateOrder = async (orderId: string, rating: number, comment: string) => {
    const res = await fetch(`/api/orders/${orderId}/rate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rating, comment }),
    });
    if (res.ok) await loadBootstrap();
  };

  const handleRegisterCustomer = async (payload: {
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
  }) => {
    const res = await fetch('/api/customers/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Registration failed.');
    setCustomer(data.customer);
  };

  const handleUpdateProfile = async (updates: Partial<CustomerProfile>) => {
    if (!customer) return;
    const res = await fetch(`/api/customers/${customer.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    const data = await res.json();
    if (res.ok) setCustomer(data.customer);
  };

  const handleUpdateCustomerHealth = async (
    consentGranted: boolean,
    concerns: string[],
    allergies: string[],
    notes: string
  ) => {
    if (!customer) return;
    await handleUpdateProfile({
      healthProfile: { consentGranted, concerns, allergies, notes },
    });
  };

  const handleDeleteHealth = async () => {
    if (!customer) return;
    const res = await fetch(`/api/customers/${customer.id}/health`, {
      method: 'DELETE',
    });
    const data = await res.json();
    if (res.ok) setCustomer(data.customer);
  };

  const handleCustomiseDrink = (drink: DrinkItem) => {
    setStudioDrink(drink);
    navigateCustomerPage('studio');
  };

  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);

  return (
    <div className="min-h-screen bg-[#FFF9FC] text-[#2A1824] flex flex-col">
      {workspace === 'management' ? (
        <ManagementDashboard
          activeModule={mgmtModule}
          onSelectModule={navigateManagementModule}
          onBackToCustomer={() => navigateCustomerPage('home')}
          onOrdersChanged={loadBootstrap}
        />
      ) : (
        <>
          <Navbar
            activePage={customerPage}
            cartCount={cartCount}
            onOpenCart={() => setCartOpen(true)}
            onNavigatePage={navigateCustomerPage}
          />

          <WorkspaceSubBar
            activePage={customerPage}
            customer={customer}
            onNavigatePage={navigateCustomerPage}
            onOpenManagement={() => navigateManagementModule('kpis')}
            onOpenAccount={() => setAccountOpen(true)}
          />

          <div className="flex-1">
            {customerPage === 'home' && (
              <HomePage
                menu={menu}
                onAddToCart={handleAddToCart}
                onNavigatePage={navigateCustomerPage}
                onCustomiseDrink={handleCustomiseDrink}
                onOpenManagement={() => navigateManagementModule('kpis')}
              />
            )}

            {customerPage === 'menu' && (
              <MenuPage
                menu={menu}
                onAddToCart={handleAddToCart}
                onCustomiseDrink={handleCustomiseDrink}
              />
            )}

            {customerPage === 'studio' && (
              <DrinkStudio
                menu={menu}
                selectedDrink={studioDrink}
                onSelectDrink={setStudioDrink}
                onAddToCart={handleAddToCart}
              />
            )}

            {customerPage === 'barista' && (
              <RobotBaristaPanel
                menu={menu}
                activeOrders={orders}
                onAddToCart={handleAddToCart}
              />
            )}

            {customerPage === 'cloudcare' && (
              <CloudCarePanel
                menu={menu}
                customer={customer}
                onUpdateCustomerHealth={handleUpdateCustomerHealth}
                onDeleteHealthData={handleDeleteHealth}
                onAddToCart={handleAddToCart}
              />
            )}

            {customerPage === 'track-delivery' && (
              <DeliveryTrackingPage
                orders={orders}
                branches={branches}
                onRefresh={loadBootstrap}
                onCancelOrder={handleCancelOrder}
                onRateOrder={handleRateOrder}
                onGoToMenu={() => navigateCustomerPage('menu')}
              />
            )}

            {customerPage === 'story' && (
              <StoryLoyaltyPage
                customer={customer}
                onOpenAccount={() => setAccountOpen(true)}
              />
            )}

            {customerPage === 'contact' && <ContactBranchesPage branches={branches} />}

            {customerPage === 'mobile' && (
              <MobileAppPreview
                menu={menu}
                customer={customer}
                orders={orders}
                cartCount={cartCount}
                onAddToCart={handleAddToCart}
                onOpenCart={() => setCartOpen(true)}
                onOpenAccount={() => setAccountOpen(true)}
                onSwitchToWeb={() => navigateCustomerPage('home')}
              />
            )}
          </div>

          <SiteFooter
            onNavigatePage={navigateCustomerPage}
            onOpenManagement={() => navigateManagementModule('kpis')}
          />
        </>
      )}

      <CartCheckoutDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        branches={branches}
        coupons={coupons}
        customer={customer}
        orders={orders}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onPlaceOrder={handlePlaceOrder}
        onCancelOrder={handleCancelOrder}
        onRateOrder={handleRateOrder}
      />

      <CustomerAccountModal
        open={accountOpen}
        onClose={() => setAccountOpen(false)}
        customer={customer}
        menu={menu}
        orders={orders}
        onRegister={handleRegisterCustomer}
        onUpdateProfile={handleUpdateProfile}
        onDeleteHealth={handleDeleteHealth}
        onAddToCart={handleAddToCart}
      />
    </div>
  );
}
