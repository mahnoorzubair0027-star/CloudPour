import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';
import {
  DELIVERY_FEE_PKR,
  FREE_DELIVERY_THRESHOLD_PKR,
  INITIAL_AUDIT_LOGS,
  INITIAL_BRANCHES,
  INITIAL_CAMPAIGNS,
  INITIAL_COUPONS,
  INITIAL_CUSTOMERS,
  INITIAL_EMPLOYEES,
  INITIAL_EXPENSES,
  INITIAL_FEEDBACK,
  INITIAL_INVENTORY,
  INITIAL_LEAVE_REQUESTS,
  INITIAL_MENU,
  INITIAL_ORDERS,
  INITIAL_ROLE_PERMISSIONS,
  calculateCustomizedPrice,
} from './src/data/seedData.ts';
import type {
  AuditLogEntry,
  Branch,
  Campaign,
  CartItem,
  CouponCode,
  CustomerFeedback,
  CustomerProfile,
  DashboardModule,
  DrinkItem,
  Employee,
  ExpenseRecord,
  InventoryItem,
  LeaveRequest,
  Order,
  OrderStatus,
  RolePermissionMap,
  StaffRole,
} from './src/types.ts';

dotenv.config();

interface StoreState {
  branches: Branch[];
  menu: DrinkItem[];
  customers: CustomerProfile[];
  orders: Order[];
  employees: Employee[];
  leaveRequests: LeaveRequest[];
  inventory: InventoryItem[];
  expenses: ExpenseRecord[];
  campaigns: Campaign[];
  coupons: CouponCode[];
  feedback: CustomerFeedback[];
  auditLogs: AuditLogEntry[];
  rolePermissions: RolePermissionMap;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'cloudpour-store.json');

function createInitialStore(): StoreState {
  return {
    branches: structuredClone(INITIAL_BRANCHES),
    menu: structuredClone(INITIAL_MENU),
    customers: structuredClone(INITIAL_CUSTOMERS),
    orders: structuredClone(INITIAL_ORDERS),
    employees: structuredClone(INITIAL_EMPLOYEES),
    leaveRequests: structuredClone(INITIAL_LEAVE_REQUESTS),
    inventory: structuredClone(INITIAL_INVENTORY),
    expenses: structuredClone(INITIAL_EXPENSES),
    campaigns: structuredClone(INITIAL_CAMPAIGNS),
    coupons: structuredClone(INITIAL_COUPONS),
    feedback: structuredClone(INITIAL_FEEDBACK),
    auditLogs: structuredClone(INITIAL_AUDIT_LOGS),
    rolePermissions: structuredClone(INITIAL_ROLE_PERMISSIONS),
  };
}

function loadStore(): StoreState {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as StoreState;
      if (parsed && Array.isArray(parsed.menu) && Array.isArray(parsed.orders)) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Could not load persisted CloudPour store, initializing fresh seed data:', err);
  }
  const fresh = createInitialStore();
  saveStore(fresh);
  return fresh;
}

function saveStore(state: StoreState): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpPath = `${STORE_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(state, null, 2), 'utf-8');
    fs.renameSync(tmpPath, STORE_PATH);
  } catch (err) {
    console.error('Failed to persist store:', err);
  }
}

const store: StoreState = loadStore();

function addAudit(actorRole: string, action: string, module: string, detail: string) {
  const entry: AuditLogEntry = {
    id: `aud-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    actorRole,
    action,
    module,
    detail,
    timestamp: new Date().toISOString(),
  };
  store.auditLogs.unshift(entry);
  if (store.auditLogs.length > 80) {
    store.auditLogs = store.auditLogs.slice(0, 80);
  }
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getRequestRole(req: Request): StaffRole {
  const raw = String(req.headers['x-staff-role'] || 'Business Owner');
  const validRoles: StaffRole[] = [
    'Business Owner',
    'General Manager',
    'Branch Manager',
    'Supervisor',
    'HR Manager',
    'Finance Manager',
    'Marketing Manager',
    'Operations Manager',
    'Employee',
  ];
  return validRoles.includes(raw as StaffRole) ? (raw as StaffRole) : 'Employee';
}

function requireModulePermission(module: DashboardModule) {
  return (req: Request, res: Response, next: NextFunction) => {
    const role = getRequestRole(req);
    const allowed = store.rolePermissions[role] || [];
    if (!allowed.includes(module)) {
      return res.status(403).json({
        error: `Access denied: ${role} does not have permission for the ${module} module.`,
      });
    }
    next();
  };
}

function deductInventoryForOrder(order: Order) {
  for (const item of order.items) {
    for (const usage of item.recipeUsage) {
      const inv = store.inventory.find((i) => i.id === usage.inventoryId);
      if (inv) {
        let multiplier = item.quantity;
        if (item.customization.size === 'Grande') multiplier *= 1.25;
        if (item.customization.size === 'Venti') multiplier *= 1.5;
        inv.currentStock = Math.max(0, Number((inv.currentStock - usage.units * multiplier).toFixed(2)));
      }
    }
    if (item.customization.milk === 'Almond Milk' || item.customization.milk === 'Oat Milk') {
      const altMilk = store.inventory.find((i) => i.id === 'inv-alt-milk');
      if (altMilk) {
        altMilk.currentStock = Math.max(0, Number((altMilk.currentStock - 0.22 * item.quantity).toFixed(2)));
      }
    }
    if (item.customization.extraShots > 0) {
      const beans = store.inventory.find((i) => i.id === 'inv-beans');
      if (beans) {
        beans.currentStock = Math.max(
          0,
          Number((beans.currentStock - 0.015 * item.customization.extraShots * item.quantity).toFixed(2))
        );
      }
    }
  }
}

function computeEmployeeScorecards(includeSalary: boolean) {
  return store.employees.map((emp) => {
    const assignedOrders = store.orders.filter((o) => o.assignedEmployeeId === emp.id);
    const liveHandled = assignedOrders.length;
    const liveCompleted = assignedOrders.filter((o) => o.status === 'Completed').length;
    const liveCancelled = assignedOrders.filter((o) => o.status === 'Cancelled').length;
    const livePending = assignedOrders.filter((o) =>
      ['Received', 'Confirmed', 'Preparing', 'Ready', 'Out for delivery', 'Pending'].includes(o.status)
    ).length;
    const liveDelayed = assignedOrders.filter((o) => o.isDelayed).length;

    const totalHandled = emp.baseOrdersHandled + liveHandled;
    const completed = emp.baseCompleted + liveCompleted;
    const cancelled = emp.baseCancelled + liveCancelled;
    const pending = emp.basePending + livePending;
    const delayed = emp.baseDelayed + liveDelayed;

    const ratedOrders = assignedOrders.filter((o) => typeof o.rating === 'number');
    const avgRating =
      ratedOrders.length > 0
        ? Number(
            (
              (emp.rating * 10 + ratedOrders.reduce((s, o) => s + (o.rating || 0), 0)) /
              (10 + ratedOrders.length)
            ).toFixed(2)
          )
        : emp.rating;

    return {
      ...emp,
      salaryPkr: includeSalary ? emp.salaryPkr : null,
      ordersHandled: totalHandled,
      completed,
      cancelled,
      pending,
      delayed,
      rating: avgRating,
      completionRatePct: totalHandled > 0 ? Number(((completed / totalHandled) * 100).toFixed(1)) : 100,
    };
  });
}

function buildManagementSnapshot(role: StaffRole) {
  const allowedModules = store.rolePermissions[role] || [];
  const canSeeSalaries = role === 'Business Owner' || role === 'HR Manager' || role === 'Finance Manager';

  const completedOrders = store.orders.filter((o) => o.status === 'Completed');
  const activeOrders = store.orders.filter((o) =>
    ['Received', 'Confirmed', 'Preparing', 'Ready', 'Out for delivery', 'Pending'].includes(o.status)
  );
  const cancelledOrders = store.orders.filter((o) => o.status === 'Cancelled');
  const delayedOrders = store.orders.filter((o) => o.isDelayed);

  // Baseline historical monthly revenue + live order revenue
  const liveOrderRevenuePkr = store.orders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((sum, o) => sum + o.totalPkr, 0);
  const historicalBaselineRevenuePkr = 3240000;
  const monthlyRevenuePkr = historicalBaselineRevenuePkr + liveOrderRevenuePkr;

  const totalApprovedExpensesPkr = store.expenses
    .filter((e) => e.status === 'Approved')
    .reduce((sum, e) => sum + e.amountPkr, 0);
  const rawMaterialCogsPkr = store.expenses
    .filter((e) => e.category === 'Raw Materials' || e.category === 'Packaging')
    .reduce((sum, e) => sum + e.amountPkr, 0);

  const grossProfitPkr = monthlyRevenuePkr - rawMaterialCogsPkr;
  const netProfitBeforeTaxPkr = monthlyRevenuePkr - totalApprovedExpensesPkr;
  const estimatedTaxPkr = Math.max(0, Math.round(netProfitBeforeTaxPkr * 0.16));
  const netProfitAfterTaxPkr = netProfitBeforeTaxPkr - estimatedTaxPkr;

  const inventoryValuationPkr = store.inventory.reduce(
    (sum, item) => sum + item.currentStock * item.unitCostPkr,
    0
  );

  const avgOrderValuePkr =
    store.orders.length > 0
      ? Math.round(
          store.orders.reduce((s, o) => s + o.totalPkr, 0) / Math.max(1, store.orders.length)
        )
      : 920;

  const avgPrepTimeMinutes =
    store.orders.length > 0
      ? Number(
          (
            store.orders.reduce((s, o) => s + (o.prepTimeMinutes || 7), 0) / store.orders.length
          ).toFixed(1)
        )
      : 6.8;

  // Drink popularity aggregation
  const drinkCounts: Record<string, { name: string; count: number; revenuePkr: number }> = {};
  for (const item of store.menu) {
    drinkCounts[item.id] = { name: item.name, count: 12, revenuePkr: item.basePricePkr * 12 };
  }
  for (const order of store.orders) {
    if (order.status === 'Cancelled') continue;
    for (const item of order.items) {
      if (!drinkCounts[item.drinkId]) {
        drinkCounts[item.drinkId] = { name: item.name, count: 0, revenuePkr: 0 };
      }
      drinkCounts[item.drinkId].count += item.quantity;
      drinkCounts[item.drinkId].revenuePkr += item.unitPricePkr * item.quantity;
    }
  }
  const popularityRanking = Object.values(drinkCounts).sort((a, b) => b.count - a.count);

  const lowStockAlerts = store.inventory
    .filter((item) => item.currentStock <= item.reorderPoint * 1.15)
    .map((item) => ({
      id: item.id,
      name: item.name,
      currentStock: item.currentStock,
      reorderPoint: item.reorderPoint,
      unit: item.unit,
      daysRemaining: Number((item.currentStock / Math.max(0.1, item.dailyBurnRate)).toFixed(1)),
      suggestedReorderUnits: Math.ceil(item.dailyBurnRate * 7),
    }));

  const alerts: Array<{ id: string; severity: 'critical' | 'warning' | 'info'; title: string; detail: string }> = [];
  if (lowStockAlerts.length > 0) {
    alerts.push({
      id: 'al-stock',
      severity: 'warning',
      title: `${lowStockAlerts.length} inventory item(s) nearing reorder point`,
      detail: lowStockAlerts.map((a) => `${a.name} (${a.currentStock}${a.unit} left)`).join(', '),
    });
  }
  if (delayedOrders.length > 0) {
    alerts.push({
      id: 'al-delay',
      severity: 'critical',
      title: `${delayedOrders.length} delayed order(s) require supervisor review`,
      detail: delayedOrders.map((o) => `${o.id} at ${o.branchName}`).join(', '),
    });
  }
  const pendingExpenses = store.expenses.filter((e) => e.status === 'Pending Approval');
  if (pendingExpenses.length > 0) {
    alerts.push({
      id: 'al-exp',
      severity: 'info',
      title: `${pendingExpenses.length} expense voucher(s) awaiting owner approval`,
      detail: `Total PKR ${pendingExpenses.reduce((s, e) => s + e.amountPkr, 0).toLocaleString('en-PK')}`,
    });
  }

  return {
    role,
    allowedModules,
    sampleDataNotice:
      'Prototype notice: Initial historical figures are clearly labeled sample baseline data; new customer orders, inventory deductions, and expense approvals update metrics live.',
    kpis: {
      monthlyRevenuePkr,
      liveOrderRevenuePkr,
      grossProfitPkr,
      grossMarginPct: Number(((grossProfitPkr / monthlyRevenuePkr) * 100).toFixed(1)),
      netProfitAfterTaxPkr,
      netMarginPct: Number(((netProfitAfterTaxPkr / monthlyRevenuePkr) * 100).toFixed(1)),
      totalExpensesPkr: totalApprovedExpensesPkr,
      estimatedTaxPkr,
      avgOrderValuePkr,
      totalOrders: 482 + store.orders.length,
      liveOrdersCount: store.orders.length,
      activeOrdersCount: activeOrders.length,
      completedOrdersCount: completedOrders.length,
      cancelledOrdersCount: cancelledOrders.length,
      delayedOrdersCount: delayedOrders.length,
      avgPrepTimeMinutes,
      inventoryValuationPkr,
      customerRetentionPct: 68.4,
      customerSatisfactionScore: 4.72,
    },
    branches: store.branches,
    orders:
      allowedModules.includes('operations') ||
      allowedModules.includes('team-progress') ||
      allowedModules.includes('kpis')
        ? store.orders
        : [],
    employees:
      allowedModules.includes('hr') ||
      allowedModules.includes('operations') ||
      allowedModules.includes('team-progress') ||
      allowedModules.includes('admin')
        ? computeEmployeeScorecards(canSeeSalaries)
        : [],
    leaveRequests: allowedModules.includes('hr') ? store.leaveRequests : [],
    inventory:
      allowedModules.includes('inventory') ||
      allowedModules.includes('kpis') ||
      allowedModules.includes('forecast') ||
      allowedModules.includes('accounting-finance')
        ? store.inventory
        : [],
    lowStockAlerts,
    expenses:
      allowedModules.includes('accounting-finance') || allowedModules.includes('admin')
        ? store.expenses
        : [],
    campaigns:
      allowedModules.includes('marketing') || allowedModules.includes('kpis')
        ? store.campaigns
        : [],
    coupons: store.coupons,
    feedback: store.feedback,
    popularityRanking,
    branchRevenue: store.branches.map((b) => {
      const branchOrders = store.orders.filter(
        (o) => o.branchId === b.id && o.status !== 'Cancelled'
      );
      const liveRev = branchOrders.reduce((s, o) => s + o.totalPkr, 0);
      const baseline = b.id === 'br-lhr' ? 1280000 : b.id === 'br-khi' ? 1140000 : 820000;
      return {
        branchId: b.id,
        branchName: b.name,
        city: b.city,
        ordersCount: 160 + branchOrders.length,
        revenuePkr: baseline + liveRev,
      };
    }),
    paymentBreakdown: (['Cash on Delivery', 'Online Card', 'JazzCash / EasyPaisa'] as const).map(
      (method) => {
        const matching = store.orders.filter(
          (o) => o.paymentMethod === method && o.status !== 'Cancelled'
        );
        return {
          method,
          count: matching.length,
          totalPkr: matching.reduce((s, o) => s + o.totalPkr, 0),
        };
      }
    ),
    consumerMetrics: {
      repeatCustomersPct: 68.4,
      newCustomersPct: 31.6,
      avgMonthlySpendPkr: 3420,
      customerLifetimeValuePkr: 24800,
      preferredSizes: [
        { label: 'Regular', pct: 46 },
        { label: 'Grande', pct: 39 },
        { label: 'Venti', pct: 15 },
      ],
      preferredMilks: [
        { label: 'Whole Dairy', pct: 48 },
        { label: 'Oat Milk', pct: 26 },
        { label: 'Almond Milk', pct: 14 },
        { label: 'Lactose-Free', pct: 12 },
      ],
    },
    auditLogs: allowedModules.includes('admin') ? store.auditLogs : [],
    rolePermissions: store.rolePermissions,
    alerts,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Public bootstrap endpoint
  app.get('/api/bootstrap', (_req, res) => {
    res.json({
      branches: store.branches,
      menu: store.menu,
      coupons: store.coupons.filter((c) => c.active),
      customers: store.customers,
      orders: store.orders,
      feedback: store.feedback,
      sampleDataNotice:
        'Demo data is pre-loaded for evaluation. New orders, profile updates, and AI sessions persist live.',
    });
  });

  // Customer registration & profile management
  app.post('/api/customers/register', (req, res) => {
    const {
      fullName,
      ageRange,
      email,
      phone,
      location,
      preferredBeverages,
      dietaryPreferences,
      healthProfile,
    } = req.body || {};

    if (!fullName || !email || !phone) {
      return res.status(400).json({ error: 'Full name, email, and phone number are required.' });
    }

    const existing = store.customers.find((c) => c.email.toLowerCase() === String(email).toLowerCase());
    if (existing) {
      return res.json({ customer: existing });
    }

    const newCustomer: CustomerProfile = {
      id: `cust-${Date.now()}`,
      fullName: String(fullName).trim(),
      ageRange: String(ageRange || '22–28'),
      email: String(email).trim(),
      phone: String(phone).trim(),
      location: String(location || 'Lahore'),
      preferredBeverages: Array.isArray(preferredBeverages) ? preferredBeverages : [],
      dietaryPreferences: Array.isArray(dietaryPreferences) ? dietaryPreferences : [],
      loyaltyPoints: 150,
      tier: 'Cloud Pearl',
      favoriteDrinkIds: ['drk-unicorn-velvet'],
      healthProfile: healthProfile?.consentGranted
        ? {
            consentGranted: true,
            updatedAt: new Date().toISOString(),
            concerns: Array.isArray(healthProfile.concerns) ? healthProfile.concerns : [],
            allergies: Array.isArray(healthProfile.allergies) ? healthProfile.allergies : [],
            notes: String(healthProfile.notes || ''),
          }
        : undefined,
      createdAt: new Date().toISOString(),
    };

    store.customers.unshift(newCustomer);
    saveStore(store);
    res.status(201).json({ customer: newCustomer });
  });

  app.put('/api/customers/:id', (req, res) => {
    const customer = store.customers.find((c) => c.id === req.params.id);
    if (!customer) {
      return res.status(404).json({ error: 'Customer profile not found.' });
    }
    const {
      fullName,
      ageRange,
      phone,
      location,
      preferredBeverages,
      dietaryPreferences,
      favoriteDrinkIds,
      healthProfile,
    } = req.body || {};

    if (typeof fullName === 'string' && fullName.trim()) customer.fullName = fullName.trim();
    if (typeof ageRange === 'string') customer.ageRange = ageRange;
    if (typeof phone === 'string' && phone.trim()) customer.phone = phone.trim();
    if (typeof location === 'string') customer.location = location;
    if (Array.isArray(preferredBeverages)) customer.preferredBeverages = preferredBeverages;
    if (Array.isArray(dietaryPreferences)) customer.dietaryPreferences = dietaryPreferences;
    if (Array.isArray(favoriteDrinkIds)) customer.favoriteDrinkIds = favoriteDrinkIds;

    if (healthProfile !== undefined) {
      if (healthProfile === null || healthProfile.consentGranted === false) {
        customer.healthProfile = undefined;
      } else {
        customer.healthProfile = {
          consentGranted: true,
          updatedAt: new Date().toISOString(),
          concerns: Array.isArray(healthProfile.concerns) ? healthProfile.concerns : [],
          allergies: Array.isArray(healthProfile.allergies) ? healthProfile.allergies : [],
          notes: String(healthProfile.notes || ''),
        };
      }
    }

    saveStore(store);
    res.json({ customer });
  });

  app.delete('/api/customers/:id/health', (req, res) => {
    const customer = store.customers.find((c) => c.id === req.params.id);
    if (!customer) {
      return res.status(404).json({ error: 'Customer profile not found.' });
    }
    customer.healthProfile = undefined;
    saveStore(store);
    res.json({ customer, message: 'Optional health information permanently removed.' });
  });

  // Orders & Live Tracking
  app.get('/api/orders', (req, res) => {
    const customerId = req.query.customerId as string | undefined;
    const orders = customerId
      ? store.orders.filter((o) => o.customerId === customerId)
      : store.orders;
    res.json({ orders });
  });

  app.post('/api/orders', (req, res) => {
    const {
      customerId,
      customerName,
      customerPhone,
      branchId,
      fulfillmentType,
      deliveryAddress,
      paymentMethod,
      items,
      couponCode,
    } = req.body || {};

    if (!customerName || !customerPhone || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Customer name, phone, and at least one beverage are required.' });
    }

    const branch = store.branches.find((b) => b.id === branchId) || store.branches[0];
    const verifiedItems: CartItem[] = [];
    let subtotalPkr = 0;

    for (const rawItem of items as CartItem[]) {
      const menuDrink = store.menu.find((m) => m.id === rawItem.drinkId);
      if (!menuDrink) continue;
      const qty = Math.max(1, Math.min(20, Number(rawItem.quantity) || 1));
      const unitPrice = calculateCustomizedPrice(menuDrink, rawItem.customization);
      subtotalPkr += unitPrice * qty;
      verifiedItems.push({
        ...rawItem,
        unitPricePkr: unitPrice,
        quantity: qty,
        recipeUsage: menuDrink.recipeUsage,
      });
    }

    if (verifiedItems.length === 0) {
      return res.status(400).json({ error: 'No valid menu items in order.' });
    }

    let discountPkr = 0;
    let appliedCoupon: string | undefined;
    if (couponCode) {
      const coupon = store.coupons.find(
        (c) => c.code.toUpperCase() === String(couponCode).trim().toUpperCase() && c.active
      );
      if (coupon && subtotalPkr >= coupon.minOrderPkr) {
        discountPkr = Math.round((subtotalPkr * coupon.discountPercent) / 100);
        appliedCoupon = coupon.code;
        coupon.usesCount += 1;
      }
    }

    const deliveryFeePkr =
      fulfillmentType === 'Pickup' || subtotalPkr - discountPkr >= FREE_DELIVERY_THRESHOLD_PKR
        ? 0
        : DELIVERY_FEE_PKR;
    const totalPkr = Math.max(0, subtotalPkr - discountPkr + deliveryFeePkr);

    const branchBarista =
      store.employees.find((e) => e.branchId === branch.id && e.department === 'Barista & Service') ||
      store.employees[0];

    const newOrder: Order = {
      id: `CP-${4082 + store.orders.length}`,
      customerId: String(customerId || 'cust-01'),
      customerName: String(customerName).trim(),
      customerPhone: String(customerPhone).trim(),
      branchId: branch.id,
      branchName: branch.name,
      fulfillmentType: fulfillmentType === 'Pickup' ? 'Pickup' : 'Delivery',
      deliveryAddress: fulfillmentType === 'Pickup' ? undefined : String(deliveryAddress || ''),
      paymentMethod:
        paymentMethod === 'Online Card' || paymentMethod === 'JazzCash / EasyPaisa'
          ? paymentMethod
          : 'Cash on Delivery',
      items: verifiedItems,
      subtotalPkr,
      discountPkr,
      deliveryFeePkr,
      totalPkr,
      couponCode: appliedCoupon,
      status: 'Received',
      assignedEmployeeId: branchBarista.id,
      assignedEmployeeName: branchBarista.name,
      prepTimeMinutes: 5 + verifiedItems.length * 2,
      refundStatus: 'None',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isSampleData: false,
    };

    store.orders.unshift(newOrder);

    const customer = store.customers.find((c) => c.id === newOrder.customerId);
    if (customer) {
      const earned = Math.round(totalPkr / 25);
      customer.loyaltyPoints += earned;
      if (customer.loyaltyPoints >= 1500) customer.tier = 'Unicorn Gold';
      else if (customer.loyaltyPoints >= 500) customer.tier = 'Rose Velvet';
    }

    addAudit('Customer Checkout', 'Placed Order', 'Orders', `Order ${newOrder.id} (${totalPkr} PKR) at ${branch.name}`);
    saveStore(store);

    res.status(201).json({ order: newOrder, loyaltyPointsEarned: Math.round(totalPkr / 25) });
  });

  app.post('/api/orders/:id/cancel', (req, res) => {
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    if (order.status === 'Completed' || order.status === 'Cancelled') {
      return res.status(400).json({ error: `Cannot cancel order in ${order.status} state.` });
    }
    order.status = 'Cancelled';
    order.cancellationReason = String(req.body?.reason || 'Requested by customer');
    order.refundStatus = order.paymentMethod === 'Cash on Delivery' ? 'None' : 'Requested';
    order.updatedAt = new Date().toISOString();
    addAudit('Customer', 'Cancelled Order', 'Orders', `Order ${order.id}: ${order.cancellationReason}`);
    saveStore(store);
    res.json({ order });
  });

  app.post('/api/orders/:id/rate', (req, res) => {
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    const rating = Math.max(1, Math.min(5, Number(req.body?.rating) || 5));
    const comment = String(req.body?.comment || '').trim();
    order.rating = rating;
    order.feedbackComment = comment;
    order.updatedAt = new Date().toISOString();

    if (comment) {
      const fb: CustomerFeedback = {
        id: `fb-${Date.now()}`,
        customerName: order.customerName,
        orderId: order.id,
        branchId: order.branchId,
        rating,
        comment,
        category: rating >= 4 ? 'Taste' : 'Customer Service',
        sentiment: rating >= 4 ? 'Positive' : rating === 3 ? 'Neutral' : 'Attention Needed',
        createdAt: new Date().toISOString(),
      };
      store.feedback.unshift(fb);
    }

    saveStore(store);
    res.json({ order });
  });

  // Management BI & Operations Endpoints (Role-Gated)
  app.get('/api/management/overview', (req, res) => {
    const role = getRequestRole(req);
    res.json(buildManagementSnapshot(role));
  });

  app.patch('/api/orders/:id/status', requireModulePermission('operations'), (req, res) => {
    const role = getRequestRole(req);
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found.' });

    const nextStatus = req.body?.status as OrderStatus;
    const validStatuses: OrderStatus[] = [
      'Received',
      'Confirmed',
      'Preparing',
      'Ready',
      'Out for delivery',
      'Completed',
      'Cancelled',
      'Pending',
    ];
    if (!validStatuses.includes(nextStatus)) {
      return res.status(400).json({ error: 'Invalid order status.' });
    }

    const wasCompleted = order.status === 'Completed';
    order.status = nextStatus;
    order.isDelayed = nextStatus === 'Pending' ? true : false;
    if (nextStatus === 'Cancelled' && order.paymentMethod !== 'Cash on Delivery') {
      order.refundStatus = 'Processed';
    }
    order.updatedAt = new Date().toISOString();

    if (nextStatus === 'Completed' && !wasCompleted) {
      deductInventoryForOrder(order);
      addAudit(role, 'Completed Order & Deducted Inventory', 'Operations', `Order ${order.id} fulfilled by ${order.assignedEmployeeName}`);
    } else {
      addAudit(role, 'Updated Order Status', 'Operations', `Order ${order.id} set to ${nextStatus}`);
    }

    saveStore(store);
    res.json({ order, snapshot: buildManagementSnapshot(role) });
  });

  app.post('/api/inventory/restock', requireModulePermission('inventory'), (req, res) => {
    const role = getRequestRole(req);
    const { inventoryId, quantity } = req.body || {};
    const item = store.inventory.find((i) => i.id === inventoryId);
    if (!item) return res.status(404).json({ error: 'Inventory item not found.' });

    const qty = Math.max(1, Number(quantity) || 10);
    item.currentStock = Number((item.currentStock + qty).toFixed(2));
    const costPkr = Math.round(qty * item.unitCostPkr);

    store.expenses.unshift({
      id: `exp-${Date.now()}`,
      category: item.category === 'Packaging' ? 'Packaging' : 'Raw Materials',
      branchId: 'br-lhr',
      description: `PO Restock: ${qty} ${item.unit} ${item.name} (${item.supplierName})`,
      amountPkr: costPkr,
      date: new Date().toISOString().slice(0, 10),
      status: role === 'Business Owner' ? 'Approved' : 'Pending Approval',
    });

    addAudit(role, 'Restocked Inventory', 'Inventory', `+${qty} ${item.unit} ${item.name} (PKR ${costPkr})`);
    saveStore(store);
    res.json({ snapshot: buildManagementSnapshot(role) });
  });

  app.post('/api/inventory/wastage', requireModulePermission('inventory'), (req, res) => {
    const role = getRequestRole(req);
    const { inventoryId, units } = req.body || {};
    const item = store.inventory.find((i) => i.id === inventoryId);
    if (!item) return res.status(404).json({ error: 'Inventory item not found.' });

    const wasted = Math.max(0.1, Number(units) || 0.5);
    item.currentStock = Math.max(0, Number((item.currentStock - wasted).toFixed(2)));
    item.wastageUnits = Number((item.wastageUnits + wasted).toFixed(2));
    addAudit(role, 'Logged Wastage', 'Inventory', `${wasted} ${item.unit} ${item.name}`);
    saveStore(store);
    res.json({ snapshot: buildManagementSnapshot(role) });
  });

  app.post('/api/finance/expenses', requireModulePermission('accounting-finance'), (req, res) => {
    const role = getRequestRole(req);
    const { category, branchId, description, amountPkr } = req.body || {};
    if (!description || !amountPkr) {
      return res.status(400).json({ error: 'Description and amount in PKR are required.' });
    }
    const newExp: ExpenseRecord = {
      id: `exp-${Date.now()}`,
      category: category || 'Other Operating Costs',
      branchId: branchId || 'br-lhr',
      description: String(description).trim(),
      amountPkr: Math.max(100, Number(amountPkr)),
      date: new Date().toISOString().slice(0, 10),
      status: role === 'Business Owner' ? 'Approved' : 'Pending Approval',
    };
    store.expenses.unshift(newExp);
    addAudit(role, 'Recorded Expense', 'Finance', `${newExp.category}: PKR ${newExp.amountPkr}`);
    saveStore(store);
    res.status(201).json({ snapshot: buildManagementSnapshot(role) });
  });

  app.patch('/api/finance/expenses/:id/approve', requireModulePermission('admin'), (req, res) => {
    const role = getRequestRole(req);
    const exp = store.expenses.find((e) => e.id === req.params.id);
    if (!exp) return res.status(404).json({ error: 'Expense not found.' });
    exp.status = 'Approved';
    addAudit(role, 'Approved Expense', 'Administration', `${exp.description} (PKR ${exp.amountPkr})`);
    saveStore(store);
    res.json({ snapshot: buildManagementSnapshot(role) });
  });

  app.post('/api/hr/employees', requireModulePermission('hr'), (req, res) => {
    const role = getRequestRole(req);
    const { name, roleTitle, systemRole, department, branchId, shift, salaryPkr } = req.body || {};
    if (!name || !roleTitle) {
      return res.status(400).json({ error: 'Employee name and role title are required.' });
    }
    const nextNum = store.employees.length + 1;
    const newEmp: Employee = {
      id: `emp-${Date.now()}`,
      code: `EMP-${String(nextNum).padStart(3, '0')}`,
      name: String(name).trim(),
      roleTitle: String(roleTitle).trim(),
      systemRole: systemRole || 'Employee',
      department: department || 'Barista & Service',
      branchId: branchId || 'br-lhr',
      shift: shift || 'Morning (8:00 AM – 4:00 PM)',
      workingHoursPerWeek: 40,
      attendanceRate: 100,
      leaveBalanceDays: 14,
      salaryPkr: Math.max(35000, Number(salaryPkr) || 55000),
      trainingCompletionPct: 80,
      orderAccuracyPct: 97,
      baseOrdersHandled: 0,
      baseCompleted: 0,
      baseCancelled: 0,
      basePending: 0,
      baseDelayed: 0,
      baseComplaints: 0,
      avgPrepMinutes: 6.5,
      rating: 4.8,
      status: 'Active',
    };
    store.employees.push(newEmp);
    addAudit(role, 'Created Employee Account', 'HR', `${newEmp.code} ${newEmp.name} (${newEmp.roleTitle})`);
    saveStore(store);
    res.status(201).json({ snapshot: buildManagementSnapshot(role) });
  });

  app.patch('/api/hr/leave/:id', requireModulePermission('hr'), (req, res) => {
    const role = getRequestRole(req);
    const lv = store.leaveRequests.find((l) => l.id === req.params.id);
    if (!lv) return res.status(404).json({ error: 'Leave request not found.' });
    const status = req.body?.status === 'Rejected' ? 'Rejected' : 'Approved';
    lv.status = status;
    addAudit(role, `${status} Leave Request`, 'HR', `${lv.employeeName} (${lv.dates})`);
    saveStore(store);
    res.json({ snapshot: buildManagementSnapshot(role) });
  });

  app.post('/api/marketing/campaigns', requireModulePermission('marketing'), (req, res) => {
    const role = getRequestRole(req);
    const { name, channel, spendPkr, targetSegment } = req.body || {};
    if (!name) return res.status(400).json({ error: 'Campaign name is required.' });
    const cmp: Campaign = {
      id: `cmp-${Date.now()}`,
      name: String(name).trim(),
      channel: channel || 'Instagram & TikTok',
      status: 'Active',
      spendPkr: Math.max(5000, Number(spendPkr) || 45000),
      revenueGeneratedPkr: 0,
      reach: 12500,
      conversions: 42,
      repeatPurchases: 14,
      targetSegment: String(targetSegment || 'Urban Café Lovers'),
    };
    store.campaigns.unshift(cmp);
    addAudit(role, 'Launched Campaign', 'Marketing', `${cmp.name} (Budget PKR ${cmp.spendPkr})`);
    saveStore(store);
    res.status(201).json({ snapshot: buildManagementSnapshot(role) });
  });

  app.post('/api/marketing/coupons', requireModulePermission('marketing'), (req, res) => {
    const role = getRequestRole(req);
    const { code, discountPercent, minOrderPkr, description } = req.body || {};
    if (!code) return res.status(400).json({ error: 'Coupon code is required.' });
    const cleanCode = String(code).trim().toUpperCase();
    store.coupons.unshift({
      code: cleanCode,
      discountPercent: Math.min(40, Math.max(5, Number(discountPercent) || 10)),
      minOrderPkr: Math.max(300, Number(minOrderPkr) || 800),
      active: true,
      description: String(description || `${discountPercent || 10}% off CloudPour treats`),
      usesCount: 0,
    });
    addAudit(role, 'Created Promo Code', 'Marketing', `${cleanCode}`);
    saveStore(store);
    res.status(201).json({ snapshot: buildManagementSnapshot(role) });
  });

  app.patch('/api/admin/permissions', requireModulePermission('admin'), (req, res) => {
    const actor = getRequestRole(req);
    const { targetRole, module, enabled } = req.body || {};
    if (!targetRole || !module) return res.status(400).json({ error: 'Target role and module are required.' });
    if (targetRole === 'Business Owner' && module === 'admin' && !enabled) {
      return res.status(400).json({ error: 'Business Owner admin access cannot be revoked.' });
    }
    const current = new Set(store.rolePermissions[targetRole] || []);
    if (enabled) current.add(module);
    else current.delete(module);
    store.rolePermissions[targetRole] = Array.from(current) as DashboardModule[];
    addAudit(actor, 'Updated Role Permission', 'Administration', `${targetRole}: ${module} -> ${enabled ? 'Enabled' : 'Disabled'}`);
    saveStore(store);
    res.json({ snapshot: buildManagementSnapshot(actor) });
  });

  // =========================================================================
  // SERVER-SIDE GEMINI AI ENDPOINTS (@google/genai)
  // =========================================================================

  // 1. PourBot Cute AI Robot Barista
  app.post('/api/ai/barista', async (req, res) => {
    try {
      const { message, history, activeOrders } = req.body || {};
      if (!message) return res.status(400).json({ error: 'Message is required.' });

      const ai = getGeminiClient();
      const menuCatalog = store.menu.map((m) => ({
        id: m.id,
        name: m.name,
        category: m.category,
        basePricePkr: m.basePricePkr,
        description: m.description,
        defaultTemp: m.defaultTemp,
      }));

      const orderSummary = Array.isArray(activeOrders)
        ? activeOrders.slice(0, 3).map((o: Order) => `${o.id}: ${o.status} at ${o.branchName}`)
        : [];

      const systemInstruction = `You are PourBot, the adorable, warm, fashion-savvy Barbie-pink AI robot barista at CloudPour (Pakistan's dreamy Korean-inspired café).
Prices are ALWAYS in Pakistani Rupees (PKR), mid-range café pricing.
Menu catalog: ${JSON.stringify(menuCatalog)}.
Recent customer orders for status checks: ${JSON.stringify(orderSummary)}.
Customization add-ons: Grande (+PKR 120), Venti (+PKR 220), Oat Milk (+PKR 180), Almond Milk (+PKR 160), Lactose-Free (+PKR 110), Pink Cloud Foam (+PKR 90), Lavender Cold Foam (+PKR 110), Whipped Cream (+PKR 85), Extra Espresso Shot (+PKR 150), Toppings (+PKR 75 each).
Always keep replies concise, cheerful, helpful, and natural (2-4 sentences). If the customer wants a drink recommendation or asks for something specific (like chocolatey but not too sweet, iced, decaf, etc.), recommend a specific drink from the catalog with exact customization and calculated PKR price, and populate suggestedDrink so they can add it to their bag in one tap.`;

      const conversationText = [
        ...(Array.isArray(history)
          ? history.slice(-6).map((h: { role: string; text: string }) => `${h.role}: ${h.text}`)
          : []),
        `customer: ${message}`,
      ].join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: conversationText,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: {
                type: Type.STRING,
                description: 'Friendly conversational reply from PourBot including PKR price if recommending a drink.',
              },
              suggestedDrink: {
                type: Type.OBJECT,
                nullable: true,
                properties: {
                  drinkId: { type: Type.STRING },
                  drinkName: { type: Type.STRING },
                  size: { type: Type.STRING },
                  milk: { type: Type.STRING },
                  sugar: { type: Type.STRING },
                  strength: { type: Type.STRING },
                  temperature: { type: Type.STRING },
                  foam: { type: Type.STRING },
                  calculatedPricePkr: { type: Type.NUMBER },
                },
              },
            },
            required: ['reply'],
          },
        },
      });

      const parsed = JSON.parse((response.text || '{}').trim());
      res.json(parsed);
    } catch (error: unknown) {
      console.error('PourBot AI error:', error);
      const msg = error instanceof Error ? error.message : 'PourBot AI request failed.';
      res.status(500).json({ error: msg });
    }
  });

  // 2. CloudCare AI Health-Conscious Recommendation Assistant
  app.post('/api/ai/cloudcare', async (req, res) => {
    try {
      const { concerns, allergies, goalNotes } = req.body || {};
      const ai = getGeminiClient();

      const menuNutrition = store.menu.map((m) => ({
        id: m.id,
        name: m.name,
        category: m.category,
        basePricePkr: m.basePricePkr,
        nutrition: m.nutrition,
        ingredients: m.ingredients,
      }));

      const systemInstruction = `You are CloudCare, CloudPour's cautious, evidence-grounded nutrition & beverage customization assistant.
CRITICAL SAFETY RULES:
1. NEVER diagnose, treat, cure, or claim any beverage is medically safe or suitable for a medical disease.
2. Base recommendations strictly on verified menu ingredients and nutrition facts provided below, suggesting practical beverage modifications (sugar-free, 25% light sugar, decaf, lactose-free, oat/almond milk, smaller Regular size, reduced syrup).
3. Always include a clear, gentle disclaimer advising customers with medical dietary restrictions (diabetes, hypertension, PCOS, allergies) to consult a qualified healthcare professional or dietitian.
4. Show prices in PKR.
Verified Menu: ${JSON.stringify(menuNutrition)}`;

      const prompt = `Customer voluntary dietary & wellness preferences:
Concerns: ${Array.isArray(concerns) && concerns.length ? concerns.join(', ') : 'General lighter wellness'}
Allergies/Sensitivities: ${Array.isArray(allergies) && allergies.length ? allergies.join(', ') : 'None specified'}
Additional notes: ${goalNotes || 'Looking for balanced enjoyment'}

Provide 3 tailored CloudPour drink recommendations with specific modifications, estimated nutrition after modification, estimated PKR price, and cautious guidance.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summaryNote: { type: Type.STRING },
              medicalDisclaimer: { type: Type.STRING },
              recommendations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    drinkId: { type: Type.STRING },
                    drinkName: { type: Type.STRING },
                    recommendedModifications: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    rationale: { type: Type.STRING },
                    estimatedPricePkr: { type: Type.NUMBER },
                    estimatedNutrition: {
                      type: Type.OBJECT,
                      properties: {
                        calories: { type: Type.NUMBER },
                        sugarG: { type: Type.NUMBER },
                        proteinG: { type: Type.NUMBER },
                        carbsG: { type: Type.NUMBER },
                        caffeineMg: { type: Type.NUMBER },
                        fatG: { type: Type.NUMBER },
                      },
                      required: ['calories', 'sugarG', 'proteinG', 'carbsG', 'caffeineMg', 'fatG'],
                    },
                  },
                  required: ['drinkId', 'drinkName', 'recommendedModifications', 'rationale', 'estimatedPricePkr', 'estimatedNutrition'],
                },
              },
            },
            required: ['summaryNote', 'medicalDisclaimer', 'recommendations'],
          },
        },
      });

      const parsed = JSON.parse((response.text || '{}').trim());
      res.json(parsed);
    } catch (error: unknown) {
      console.error('CloudCare AI error:', error);
      const msg = error instanceof Error ? error.message : 'CloudCare AI request failed.';
      res.status(500).json({ error: msg });
    }
  });

  // 3. Executive BI AI Assistant (Forecast, HR, Marketing, Feedback)
  app.post('/api/ai/bi-assistant', async (req, res) => {
    try {
      const role = getRequestRole(req);
      const { mode, customQuestion } = req.body || {};
      const snapshot = buildManagementSnapshot(role);
      const ai = getGeminiClient();

      const context = {
        kpis: snapshot.kpis,
        topDrinks: snapshot.popularityRanking.slice(0, 5),
        lowStockAlerts: snapshot.lowStockAlerts,
        feedbackSample: snapshot.feedback.slice(0, 6),
        campaigns: snapshot.campaigns,
        employeeMetrics: computeEmployeeScorecards(false).map((e) => ({
          code: e.code,
          name: e.name,
          role: e.roleTitle,
          ordersHandled: e.ordersHandled,
          completed: e.completed,
          cancelled: e.cancelled,
          delayed: e.delayed,
          avgPrepMinutes: e.avgPrepMinutes,
          attendanceRate: e.attendanceRate,
          rating: e.rating,
        })),
      };

      const systemInstruction = `You are CloudPour's Business Intelligence Analyst for a Pakistani mid-range luxury café chain (Lahore, Karachi, Islamabad). Currency is PKR.
Distinguish clearly between historical sample baseline metrics and predictive estimates. Provide confidence ranges, transparent assumptions, and actionable recommendations for human managers to review.
Current Store Snapshot: ${JSON.stringify(context)}`;

      const modePromptMap: Record<string, string> = {
        forecast:
          'Generate a 7-day demand forecast including expected daily orders, expected revenue in PKR with confidence range, top rising drink category, inventory reorder suggestions, and staffing shift recommendations.',
        hr:
          'Analyze employee & supervisor scorecards. Identify top strengths, explainable coaching or training suggestions for delayed/cancelled orders, and operational workload balance for human HR review.',
        marketing:
          'Analyze top-selling drinks, customer segments, and campaign ROAS to recommend 3 targeted promotional campaigns in PKR.',
        feedback:
          'Categorize recent customer feedback across Taste, Quality, Pricing, Packaging, Delivery, Customer Service, and Product Suggestions, highlighting 3 immediate improvements.',
      };

      const userPrompt = customQuestion
        ? `${modePromptMap[mode] || ''}\nManager question: ${customQuestion}`
        : modePromptMap[mode] || modePromptMap.forecast;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: userPrompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headline: { type: Type.STRING },
              confidenceRange: { type: Type.STRING },
              assumptions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              insights: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    detail: { type: Type.STRING },
                    recommendedAction: { type: Type.STRING },
                  },
                  required: ['title', 'detail', 'recommendedAction'],
                },
              },
            },
            required: ['headline', 'confidenceRange', 'assumptions', 'insights'],
          },
        },
      });

      const parsed = JSON.parse((response.text || '{}').trim());
      res.json(parsed);
    } catch (error: unknown) {
      console.error('BI AI error:', error);
      const msg = error instanceof Error ? error.message : 'BI AI request failed.';
      res.status(500).json({ error: msg });
    }
  });

  // Vite dev middleware or static production serving
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CloudPour server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CloudPour server:', err);
  process.exit(1);
});
