import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  DollarSign,
  LineChart,
  Megaphone,
  Package,
  PieChart,
  RefreshCw,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { formatPkr } from '../data/seedData.ts';
import type {
  AuditLogEntry,
  Branch,
  Campaign,
  CouponCode,
  CustomerFeedback,
  DashboardModule,
  Employee,
  ExpenseRecord,
  InventoryItem,
  LeaveRequest,
  Order,
  OrderStatus,
  RolePermissionMap,
  StaffRole,
} from '../types.ts';
import { CloudPourLogo } from './BrandArtwork.tsx';
import { ManagementAiAnalyst } from './ManagementAiAnalyst.tsx';

interface ManagementSnapshot {
  role: StaffRole;
  allowedModules: DashboardModule[];
  sampleDataNotice: string;
  kpis: {
    monthlyRevenuePkr: number;
    liveOrderRevenuePkr: number;
    grossProfitPkr: number;
    grossMarginPct: number;
    netProfitAfterTaxPkr: number;
    netMarginPct: number;
    totalExpensesPkr: number;
    estimatedTaxPkr: number;
    avgOrderValuePkr: number;
    totalOrders: number;
    liveOrdersCount: number;
    activeOrdersCount: number;
    completedOrdersCount: number;
    cancelledOrdersCount: number;
    delayedOrdersCount: number;
    avgPrepTimeMinutes: number;
    inventoryValuationPkr: number;
    customerRetentionPct: number;
    customerSatisfactionScore: number;
  };
  branches: Branch[];
  orders: Order[];
  employees: Array<
    Employee & {
      ordersHandled: number;
      completed: number;
      cancelled: number;
      pending: number;
      delayed: number;
      completionRatePct: number;
      salaryPkr: number | null;
    }
  >;
  leaveRequests: LeaveRequest[];
  inventory: InventoryItem[];
  lowStockAlerts: Array<{
    id: string;
    name: string;
    currentStock: number;
    reorderPoint: number;
    unit: string;
    daysRemaining: number;
    suggestedReorderUnits: number;
  }>;
  expenses: ExpenseRecord[];
  campaigns: Campaign[];
  coupons: CouponCode[];
  feedback: CustomerFeedback[];
  popularityRanking: Array<{ name: string; count: number; revenuePkr: number }>;
  branchRevenue: Array<{
    branchId: string;
    branchName: string;
    city: string;
    ordersCount: number;
    revenuePkr: number;
  }>;
  paymentBreakdown: Array<{
    method: string;
    count: number;
    totalPkr: number;
  }>;
  consumerMetrics: {
    repeatCustomersPct: number;
    newCustomersPct: number;
    avgMonthlySpendPkr: number;
    customerLifetimeValuePkr: number;
    preferredSizes: Array<{ label: string; pct: number }>;
    preferredMilks: Array<{ label: string; pct: number }>;
  };
  auditLogs: AuditLogEntry[];
  rolePermissions: RolePermissionMap;
  alerts: Array<{
    id: string;
    severity: 'critical' | 'warning' | 'info';
    title: string;
    detail: string;
  }>;
}

const ALL_ROLES: StaffRole[] = [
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

const NAV_MODULES: Array<{
  id: DashboardModule;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'kpis', label: 'Executive KPIs', icon: BarChart3 },
  { id: 'team-progress', label: 'Team Order Progress', icon: Activity },
  { id: 'forecast', label: 'Demand Forecast', icon: LineChart },
  { id: 'consumer-behaviour', label: 'Consumer Behaviour', icon: PieChart },
  { id: 'accounting-finance', label: 'Accounting & Finance', icon: DollarSign },
  { id: 'operations', label: 'Live Operations', icon: ClipboardList },
  { id: 'hr', label: 'HR & Payroll', icon: Users },
  { id: 'inventory', label: 'Inventory & Supply', icon: Package },
  { id: 'marketing', label: 'Marketing & Promos', icon: Megaphone },
  { id: 'admin', label: 'Admin & Governance', icon: ShieldCheck },
];

const STAGE_FLOW: OrderStatus[] = [
  'Received',
  'Confirmed',
  'Preparing',
  'Ready',
  'Out for delivery',
  'Completed',
];

interface ManagementDashboardProps {
  activeModule: DashboardModule;
  onSelectModule: (mod: DashboardModule) => void;
  onBackToCustomer: () => void;
  onOrdersChanged: () => Promise<void>;
}

export function ManagementDashboard({
  activeModule,
  onSelectModule,
  onBackToCustomer,
  onOrdersChanged,
}: ManagementDashboardProps) {
  const [role, setRole] = useState<StaffRole>('Business Owner');
  const [snapshot, setSnapshot] = useState<ManagementSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [newExpDesc, setNewExpDesc] = useState('');
  const [newExpCat, setNewExpCat] = useState<ExpenseRecord['category']>('Maintenance');
  const [newExpAmt, setNewExpAmt] = useState('');
  const [newEmpName, setNewEmpName] = useState('');
  const [newEmpRole, setNewEmpRole] = useState('Barista');
  const [newEmpSalary, setNewEmpSalary] = useState('52000');
  const [newCmpName, setNewCmpName] = useState('');
  const [newCmpSpend, setNewCmpSpend] = useState('45000');
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponPct, setNewCouponPct] = useState('15');
  const [hrReportText, setHrReportText] = useState<string | null>(null);

  const fetchSnapshot = useCallback(
    async (selectedRole: StaffRole) => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetch('/api/management/overview', {
          headers: { 'x-staff-role': selectedRole },
        });
        const data = (await res.json()) as ManagementSnapshot;
        if (!res.ok) throw new Error('Failed to load management portal.');
        setSnapshot(data);
        if (!data.allowedModules.includes(activeModule) && data.allowedModules.length > 0) {
          onSelectModule(data.allowedModules[0]);
        }
      } catch (err: unknown) {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to load BI dashboard.');
      } finally {
        setLoading(false);
      }
    },
    [activeModule, onSelectModule]
  );

  useEffect(() => {
    fetchSnapshot(role);
  }, [role, fetchSnapshot]);

  const handleOrderStatus = async (orderId: string, status: OrderStatus) => {
    try {
      const res = await fetch(`/api/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-staff-role': role },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not update order.');
      setSnapshot(data.snapshot);
      await onOrdersChanged();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Order update failed.');
    }
  };

  const handleRestock = async (inventoryId: string, quantity: number) => {
    try {
      const res = await fetch('/api/inventory/restock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-staff-role': role },
        body: JSON.stringify({ inventoryId, quantity }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Restock failed.');
      setSnapshot(data.snapshot);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Restock failed.');
    }
  };

  const handleLogWastage = async (inventoryId: string) => {
    try {
      const res = await fetch('/api/inventory/wastage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-staff-role': role },
        body: JSON.stringify({ inventoryId, units: 0.5 }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Wastage log failed.');
      setSnapshot(data.snapshot);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Wastage log failed.');
    }
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/finance/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-staff-role': role },
        body: JSON.stringify({
          category: newExpCat,
          branchId: 'br-lhr',
          description: newExpDesc,
          amountPkr: Number(newExpAmt),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not log expense.');
      setSnapshot(data.snapshot);
      setNewExpDesc('');
      setNewExpAmt('');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Expense creation failed.');
    }
  };

  const handleApproveExpense = async (id: string) => {
    try {
      const res = await fetch(`/api/finance/expenses/${id}/approve`, {
        method: 'PATCH',
        headers: { 'x-staff-role': role },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Approval denied.');
      setSnapshot(data.snapshot);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Approval failed.');
    }
  };

  const handleAddEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/hr/employees', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-staff-role': role },
        body: JSON.stringify({
          name: newEmpName,
          roleTitle: newEmpRole,
          salaryPkr: Number(newEmpSalary),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to add employee.');
      setSnapshot(data.snapshot);
      setNewEmpName('');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not add employee.');
    }
  };

  const handleLeaveAction = async (id: string, status: 'Approved' | 'Rejected') => {
    try {
      const res = await fetch(`/api/hr/leave/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-staff-role': role },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Leave update failed.');
      setSnapshot(data.snapshot);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Leave update failed.');
    }
  };

  const handleAddCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/marketing/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-staff-role': role },
        body: JSON.stringify({ name: newCmpName, spendPkr: Number(newCmpSpend) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create campaign.');
      setSnapshot(data.snapshot);
      setNewCmpName('');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Campaign creation failed.');
    }
  };

  const handleAddCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/marketing/coupons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-staff-role': role },
        body: JSON.stringify({ code: newCouponCode, discountPercent: Number(newCouponPct) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to add coupon.');
      setSnapshot(data.snapshot);
      setNewCouponCode('');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Coupon creation failed.');
    }
  };

  const togglePermission = async (targetRole: string, mod: DashboardModule, enabled: boolean) => {
    try {
      const res = await fetch('/api/admin/permissions', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-staff-role': role },
        body: JSON.stringify({ targetRole, module: mod, enabled }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update permission.');
      setSnapshot(data.snapshot);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Permission update failed.');
    }
  };

  const statusColorBadge = (status: OrderStatus, isDelayed?: boolean) => {
    if (status === 'Completed') return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    if (status === 'Cancelled' || isDelayed) return 'bg-red-50 text-red-800 border-red-200';
    if (status === 'Pending') return 'bg-amber-50 text-amber-800 border-amber-200';
    return 'bg-sky-50 text-sky-800 border-sky-200';
  };

  const historicalDemand = [
    { day: 'Mon', actual: 142, predicted: null },
    { day: 'Tue', actual: 158, predicted: null },
    { day: 'Wed', actual: 164, predicted: null },
    { day: 'Thu', actual: 185, predicted: null },
    { day: 'Fri', actual: 224, predicted: null },
    { day: 'Sat (Est)', actual: null, predicted: 268 },
    { day: 'Sun (Est)', actual: null, predicted: 252 },
  ];

  return (
    <div className="min-h-screen bg-[#FAF7F9] text-[#2A1824] flex flex-col lg:flex-row">
      {/* Analytical Sidebar */}
      <aside className="w-full lg:w-64 bg-white border-b lg:border-b-0 lg:border-r border-[#EAD9E3] flex flex-col shrink-0">
        <div className="p-5 border-b border-[#EAD9E3] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <CloudPourLogo className="w-7 h-7" />
            <div>
              <div className="font-editorial text-base font-semibold text-[#2A1824]">CloudPour BI</div>
              <div className="text-[11px] text-[#6B4A5D]">Enterprise Suite</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onBackToCustomer}
            title="Return to Storefront"
            className="p-1.5 rounded-lg border border-[#EAD9E3] text-[#5C3A4E] hover:text-[#E11D74] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 border-b border-[#EAD9E3] bg-[#FFF9FC]">
          <label htmlFor="rbac-role" className="block text-[11px] font-semibold text-[#6B4A5D] mb-1.5">
            Active RBAC Role
          </label>
          <select
            id="rbac-role"
            value={role}
            onChange={(e) => setRole(e.target.value as StaffRole)}
            className="w-full px-3 py-2 rounded-lg border border-[#E7C2D4] bg-white text-xs font-semibold text-[#2A1824]"
          >
            {ALL_ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
          {NAV_MODULES.map((mod) => {
            const Icon = mod.icon;
            const permitted = snapshot?.allowedModules.includes(mod.id) ?? true;
            const active = activeModule === mod.id;
            return (
              <button
                key={mod.id}
                type="button"
                disabled={!permitted}
                onClick={() => onSelectModule(mod.id)}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  !permitted
                    ? 'opacity-40 cursor-not-allowed text-[#8B6378]'
                    : active
                    ? 'bg-[#E11D74] text-white'
                    : 'text-[#5C3A4E] hover:bg-[#FDF2F7]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{mod.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Main Content Viewport */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-[#EAD9E3] px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="text-xs text-[#6B4A5D]">
            <span>CloudPour Management</span>
            <span className="mx-2">/</span>
            <span className="font-semibold text-[#2A1824]">
              {NAV_MODULES.find((m) => m.id === activeModule)?.label}
            </span>
            <span className="mx-2">·</span>
            <span className="text-[#E11D74] font-medium">{role}</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => fetchSnapshot(role)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#EAD9E3] text-xs font-medium text-[#2A1824] hover:bg-[#FDF2F7] cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh Data</span>
            </button>
            <button
              type="button"
              onClick={onBackToCustomer}
              className="px-3.5 py-1.5 rounded-lg bg-[#2A1824] text-white text-xs font-medium cursor-pointer"
            >
              Customer Storefront
            </button>
          </div>
        </header>

        <div className="p-6 space-y-6 max-w-[1320px] w-full mx-auto">
          {snapshot && (
            <div className="px-4 py-2.5 rounded-lg bg-[#FFF9FC] border border-[#E7C2D4] text-xs text-[#5C3A4E] flex items-center justify-between gap-4">
              <span>{snapshot.sampleDataNotice}</span>
              <span className="font-mono text-[11px] text-[#E11D74] whitespace-nowrap">
                Currency: PKR
              </span>
            </div>
          )}

          {errorMsg && (
            <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {errorMsg}
            </div>
          )}

          {loading && !snapshot ? (
            <div className="py-16 text-center text-sm text-[#6B4A5D]">
              Loading CloudPour Business Intelligence...
            </div>
          ) : (
            snapshot && (
              <>
                {/* 1. EXECUTIVE KPIs PAGE */}
                {activeModule === 'kpis' && (
                  <div className="space-y-6">
                    {snapshot.alerts.length > 0 && (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {snapshot.alerts.map((al) => (
                          <div
                            key={al.id}
                            className={`p-3.5 rounded-xl border text-xs flex items-start gap-2.5 ${
                              al.severity === 'critical'
                                ? 'bg-red-50 border-red-200 text-red-900'
                                : al.severity === 'warning'
                                ? 'bg-amber-50 border-amber-200 text-amber-900'
                                : 'bg-white border-[#EAD9E3] text-[#2A1824]'
                            }`}
                          >
                            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                            <div>
                              <div className="font-semibold">{al.title}</div>
                              <div className="opacity-85 mt-0.5">{al.detail}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* 5 KPI Pillars */}
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                      <div className="bg-white border border-[#EAD9E3] rounded-xl p-5 space-y-3">
                        <h2 className="text-xs font-semibold text-[#E11D74]">Sales KPIs (PKR)</h2>
                        <div className="space-y-2 text-xs">
                          <div className="flex justify-between">
                            <span className="text-[#5C3A4E]">Total Monthly Revenue</span>
                            <span className="font-mono tabular-nums font-semibold">
                              {formatPkr(snapshot.kpis.monthlyRevenuePkr)}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#5C3A4E]">Sales Growth (MoM)</span>
                            <span className="font-mono tabular-nums font-semibold text-emerald-700">
                              +14.8%
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#5C3A4E]">Average Order Value</span>
                            <span className="font-mono tabular-nums font-semibold">
                              {formatPkr(snapshot.kpis.avgOrderValuePkr)}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#5C3A4E]">Top Branch Revenue (Lahore)</span>
                            <span className="font-mono tabular-nums font-semibold">
                              {formatPkr(snapshot.branchRevenue[0]?.revenuePkr || 1280000)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="bg-white border border-[#EAD9E3] rounded-xl p-5 space-y-3">
                        <h2 className="text-xs font-semibold text-[#E11D74]">Operational KPIs</h2>
                        <div className="space-y-2 text-xs">
                          <div className="flex justify-between">
                            <span className="text-[#5C3A4E]">Order Fulfilment Rate</span>
                            <span className="font-mono tabular-nums font-semibold">94.2%</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#5C3A4E]">Cancellation Rate</span>
                            <span className="font-mono tabular-nums font-semibold">3.8%</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#5C3A4E]">Average Prep Time</span>
                            <span className="font-mono tabular-nums font-semibold">
                              {snapshot.kpis.avgPrepTimeMinutes} mins
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#5C3A4E]">Order Accuracy &amp; Inventory Turn</span>
                            <span className="font-mono tabular-nums font-semibold">
                              97.2% · 4.6×/mo
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="bg-white border border-[#EAD9E3] rounded-xl p-5 space-y-3">
                        <h2 className="text-xs font-semibold text-[#E11D74]">Financial KPIs (PKR)</h2>
                        <div className="space-y-2 text-xs">
                          <div className="flex justify-between">
                            <span className="text-[#5C3A4E]">Gross Profit Margin</span>
                            <span className="font-mono tabular-nums font-semibold text-emerald-700">
                              {snapshot.kpis.grossMarginPct}% ({formatPkr(snapshot.kpis.grossProfitPkr)})
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#5C3A4E]">Net Profit Margin</span>
                            <span className="font-mono tabular-nums font-semibold">
                              {snapshot.kpis.netMarginPct}% ({formatPkr(snapshot.kpis.netProfitAfterTaxPkr)})
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#5C3A4E]">Approved OpEx</span>
                            <span className="font-mono tabular-nums font-semibold">
                              {formatPkr(snapshot.kpis.totalExpensesPkr)}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#5C3A4E]">Monthly Cash Flow</span>
                            <span className="font-mono tabular-nums font-semibold text-emerald-700">
                              +{formatPkr(snapshot.kpis.netProfitAfterTaxPkr + 115000)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="bg-white border border-[#EAD9E3] rounded-xl p-5 space-y-3">
                        <h2 className="text-xs font-semibold text-[#E11D74]">HR KPIs</h2>
                        <div className="space-y-2 text-xs">
                          <div className="flex justify-between">
                            <span className="text-[#5C3A4E]">Employee Productivity</span>
                            <span className="font-mono tabular-nums font-semibold">
                              18.4 cups / shift
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#5C3A4E]">Attendance Rate</span>
                            <span className="font-mono tabular-nums font-semibold">96.3%</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#5C3A4E]">Employee Retention</span>
                            <span className="font-mono tabular-nums font-semibold">93.8%</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#5C3A4E]">Team Efficiency Score</span>
                            <span className="font-mono tabular-nums font-semibold">95.1%</span>
                          </div>
                        </div>
                      </div>

                      <div className="bg-white border border-[#EAD9E3] rounded-xl p-5 space-y-3">
                        <h2 className="text-xs font-semibold text-[#E11D74]">Customer KPIs</h2>
                        <div className="space-y-2 text-xs">
                          <div className="flex justify-between">
                            <span className="text-[#5C3A4E]">Customer Satisfaction (CSAT)</span>
                            <span className="font-mono tabular-nums font-semibold">
                              {snapshot.kpis.customerSatisfactionScore} / 5.0
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#5C3A4E]">Customer Retention</span>
                            <span className="font-mono tabular-nums font-semibold">
                              {snapshot.kpis.customerRetentionPct}%
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#5C3A4E]">Repeat Purchase Rate</span>
                            <span className="font-mono tabular-nums font-semibold">64.2%</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#5C3A4E]">Customer Lifetime Value</span>
                            <span className="font-mono tabular-nums font-semibold">
                              {formatPkr(snapshot.consumerMetrics.customerLifetimeValuePkr)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 2. TEAM MEMBERS' WORK PROGRESS WHILE DEALING WITH ORDERS */}
                {activeModule === 'team-progress' && (
                  <div className="space-y-6">
                    <div className="bg-white border border-[#EAD9E3] rounded-xl p-5">
                      <h2 className="text-base font-semibold text-[#2A1824]">
                        Live Team Work Progress While Dealing With Orders
                      </h2>
                      <p className="text-xs text-[#6B4A5D] mt-1">
                        Monitor each barista and supervisor’s active order queue, stage-by-stage completion progress, prep speed against the 7-minute SLA, and advance live order stages directly.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {snapshot.employees
                        .filter((e) => e.ordersHandled > 0 || e.department === 'Barista & Service' || e.department === 'Operations')
                        .map((emp) => {
                          const empOrders = snapshot.orders.filter(
                            (o) => o.assignedEmployeeId === emp.id
                          );
                          const activeEmpOrders = empOrders.filter(
                            (o) => !['Completed', 'Cancelled'].includes(o.status)
                          );
                          const prepTargetPct = Math.min(
                            100,
                            Math.round((7 / Math.max(4, emp.avgPrepMinutes || 7)) * 100)
                          );

                          return (
                            <div
                              key={emp.id}
                              className="bg-white border border-[#EAD9E3] rounded-xl p-5 space-y-4"
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div>
                                  <div className="text-sm font-semibold text-[#2A1824]">
                                    {emp.code} · {emp.name}
                                  </div>
                                  <div className="text-xs text-[#6B4A5D]">
                                    {emp.roleTitle} · {emp.shift}
                                  </div>
                                </div>
                                <div className="text-right font-mono tabular-nums text-xs">
                                  <div className="font-semibold text-[#E11D74]">
                                    {emp.completionRatePct}% Completion
                                  </div>
                                  <div className="text-[#6B4A5D]">
                                    Rating {emp.rating}/5 · Acc {emp.orderAccuracyPct}%
                                  </div>
                                </div>
                              </div>

                              {/* Overall Order Handling Metrics Bar */}
                              <div className="grid grid-cols-4 gap-2 text-center bg-[#FFF9FC] border border-[#F3D1E2] rounded-lg p-2.5 text-xs">
                                <div>
                                  <div className="text-[10px] text-[#6B4A5D]">Handled</div>
                                  <div className="font-mono tabular-nums font-semibold">
                                    {emp.ordersHandled}
                                  </div>
                                </div>
                                <div>
                                  <div className="text-[10px] text-[#6B4A5D]">Completed</div>
                                  <div className="font-mono tabular-nums font-semibold text-emerald-700">
                                    {emp.completed}
                                  </div>
                                </div>
                                <div>
                                  <div className="text-[10px] text-[#6B4A5D]">Pending</div>
                                  <div className="font-mono tabular-nums font-semibold text-amber-700">
                                    {emp.pending}
                                  </div>
                                </div>
                                <div>
                                  <div className="text-[10px] text-[#6B4A5D]">Avg Prep</div>
                                  <div className="font-mono tabular-nums font-semibold">
                                    {emp.avgPrepMinutes}m
                                  </div>
                                </div>
                              </div>

                              {/* Prep SLA Progress */}
                              <div>
                                <div className="flex justify-between text-[11px] text-[#5C3A4E] mb-1">
                                  <span>Barista Speed vs 7-Min Target</span>
                                  <span className="font-mono tabular-nums">{prepTargetPct}%</span>
                                </div>
                                <div className="h-2 rounded-full bg-[#F3D1E2] overflow-hidden">
                                  <div
                                    className="h-full bg-[#E11D74] rounded-full"
                                    style={{ width: `${prepTargetPct}%` }}
                                  />
                                </div>
                              </div>

                              {/* Live Assigned Orders Work Progress */}
                              <div className="space-y-2.5 pt-2 border-t border-[#EAD9E3]">
                                <div className="text-xs font-semibold text-[#2A1824]">
                                  Active Orders In Progress ({activeEmpOrders.length})
                                </div>
                                {empOrders.length === 0 ? (
                                  <p className="text-xs text-[#6B4A5D]">
                                    No live orders assigned in current shift queue.
                                  </p>
                                ) : (
                                  empOrders.map((ord) => {
                                    const stepIdx = STAGE_FLOW.indexOf(ord.status);
                                    const pct =
                                      ord.status === 'Cancelled'
                                        ? 0
                                        : ord.status === 'Pending'
                                        ? 20
                                        : Math.max(15, Math.round(((stepIdx + 1) / STAGE_FLOW.length) * 100));
                                    const nextStage =
                                      stepIdx >= 0 && stepIdx < STAGE_FLOW.length - 1
                                        ? STAGE_FLOW[stepIdx + 1]
                                        : ord.status === 'Pending'
                                        ? 'Preparing'
                                        : null;

                                    return (
                                      <div
                                        key={ord.id}
                                        className="p-3 rounded-lg bg-[#FAF7F9] border border-[#EAD9E3] space-y-2 text-xs"
                                      >
                                        <div className="flex items-center justify-between gap-2">
                                          <div>
                                            <span className="font-mono font-semibold">{ord.id}</span> ·{' '}
                                            <span>{ord.customerName}</span>
                                          </div>
                                          <span
                                            className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${statusColorBadge(
                                              ord.status,
                                              ord.isDelayed
                                            )}`}
                                          >
                                            {ord.status}
                                          </span>
                                        </div>

                                        <div className="text-[11px] text-[#5C3A4E]">
                                          {ord.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                                        </div>

                                        <div className="flex items-center gap-3">
                                          <div className="flex-1 h-1.5 rounded-full bg-[#EAD9E3] overflow-hidden">
                                            <div
                                              className={`h-full rounded-full ${
                                                ord.status === 'Completed'
                                                  ? 'bg-emerald-600'
                                                  : ord.status === 'Cancelled'
                                                  ? 'bg-red-500'
                                                  : 'bg-[#E11D74]'
                                              }`}
                                              style={{ width: `${pct}%` }}
                                            />
                                          </div>
                                          {nextStage && (
                                            <button
                                              type="button"
                                              onClick={() => handleOrderStatus(ord.id, nextStage)}
                                              className="px-2.5 py-1 rounded bg-[#E11D74] text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                                            >
                                              Advance → {nextStage}
                                            </button>
                                          )}
                                        </div>
                                      </div>
                                    );
                                  })
                                )}
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  </div>
                )}

                {/* 3. DEMAND FORECAST PAGE */}
                {activeModule === 'forecast' && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      <div className="bg-white border border-[#EAD9E3] rounded-xl p-4">
                        <div className="text-xs text-[#6B4A5D]">Expected Next 7 Days Orders</div>
                        <div className="font-mono tabular-nums text-xl font-semibold mt-1">
                          1,390 – 1,540 cups
                        </div>
                      </div>
                      <div className="bg-white border border-[#EAD9E3] rounded-xl p-4">
                        <div className="text-xs text-[#6B4A5D]">Projected Weekly Revenue</div>
                        <div className="font-mono tabular-nums text-xl font-semibold text-[#E11D74] mt-1">
                          PKR 1.18M – 1.32M
                        </div>
                      </div>
                      <div className="bg-white border border-[#EAD9E3] rounded-xl p-4">
                        <div className="text-xs text-[#6B4A5D]">Iced Beverage Growth</div>
                        <div className="font-mono tabular-nums text-xl font-semibold text-emerald-700 mt-1">
                          +25% (Est.)
                        </div>
                      </div>
                      <div className="bg-white border border-[#EAD9E3] rounded-xl p-4">
                        <div className="text-xs text-[#6B4A5D]">Recommended Extra Shifts</div>
                        <div className="font-mono tabular-nums text-xl font-semibold mt-1">
                          +3 Weekend Baristas
                        </div>
                      </div>
                    </div>

                    <div className="bg-white border border-[#EAD9E3] rounded-xl p-5">
                      <h2 className="text-sm font-semibold text-[#2A1824] mb-1">
                        Actual Historical vs. Predicted Cup Demand
                      </h2>
                      <p className="text-xs text-[#6B4A5D] mb-4">
                        Solid magenta bars = historical sample orders; dashed lavender bars = predicted demand (±10% confidence interval).
                      </p>

                      <div className="grid grid-cols-7 gap-3 items-end h-48 pt-4 border-b border-[#EAD9E3] pb-2">
                        {historicalDemand.map((d) => {
                          const val = d.actual ?? d.predicted ?? 0;
                          const heightPct = Math.round((val / 300) * 100);
                          return (
                            <div
                              key={d.day}
                              className="flex flex-col items-center h-full justify-end gap-1.5"
                            >
                              <span className="font-mono tabular-nums text-[11px] font-semibold">
                                {val}
                              </span>
                              <div
                                className={`w-full max-w-[44px] rounded-t-md ${
                                  d.actual !== null
                                    ? 'bg-[#E11D74]'
                                    : 'bg-[#DCCBFA] border border-dashed border-[#7C3AED]'
                                }`}
                                style={{ height: `${heightPct}%` }}
                              />
                              <span className="text-[11px] text-[#6B4A5D] whitespace-nowrap">
                                {d.day}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="bg-white border border-[#EAD9E3] rounded-xl p-5">
                      <h3 className="text-sm font-semibold text-[#2A1824] mb-3">
                        7-Day Ingredient Requirement Forecast
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                        {snapshot.inventory.slice(0, 6).map((item) => (
                          <div
                            key={item.id}
                            className="p-3 rounded-lg bg-[#FFF9FC] border border-[#EAD9E3] flex justify-between"
                          >
                            <div>
                              <div className="font-semibold">{item.name}</div>
                              <div className="text-[#6B4A5D]">
                                Stock: {item.currentStock} {item.unit}
                              </div>
                            </div>
                            <div className="text-right font-mono tabular-nums">
                              <div className="font-semibold text-[#E11D74]">
                                Need {Math.ceil(item.dailyBurnRate * 7)} {item.unit}
                              </div>
                              <div className="text-[#6B4A5D]">
                                {formatPkr(Math.ceil(item.dailyBurnRate * 7) * item.unitCostPkr)}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <ManagementAiAnalyst
                      mode="forecast"
                      role={role}
                      title="Gemini AI Demand, Inventory & Staffing Forecaster"
                      description="Generates live confidence-bounded demand predictions grounded in current stock burn rates and sales."
                      buttonLabel="Generate Live AI Forecast"
                    />
                  </div>
                )}

                {/* 4. CONSUMER BEHAVIOUR PAGE */}
                {activeModule === 'consumer-behaviour' && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="bg-white border border-[#EAD9E3] rounded-xl p-4">
                        <div className="text-xs text-[#6B4A5D]">Repeat Customers</div>
                        <div className="font-mono tabular-nums text-xl font-semibold text-emerald-700 mt-1">
                          {snapshot.consumerMetrics.repeatCustomersPct}%
                        </div>
                      </div>
                      <div className="bg-white border border-[#EAD9E3] rounded-xl p-4">
                        <div className="text-xs text-[#6B4A5D]">New Customers</div>
                        <div className="font-mono tabular-nums text-xl font-semibold mt-1">
                          {snapshot.consumerMetrics.newCustomersPct}%
                        </div>
                      </div>
                      <div className="bg-white border border-[#EAD9E3] rounded-xl p-4">
                        <div className="text-xs text-[#6B4A5D]">Avg Monthly Spend</div>
                        <div className="font-mono tabular-nums text-xl font-semibold mt-1">
                          {formatPkr(snapshot.consumerMetrics.avgMonthlySpendPkr)}
                        </div>
                      </div>
                      <div className="bg-white border border-[#EAD9E3] rounded-xl p-4">
                        <div className="text-xs text-[#6B4A5D]">Customer Lifetime Value</div>
                        <div className="font-mono tabular-nums text-xl font-semibold text-[#E11D74] mt-1">
                          {formatPkr(snapshot.consumerMetrics.customerLifetimeValuePkr)}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                      <div className="bg-white border border-[#EAD9E3] rounded-xl p-5 space-y-3">
                        <h3 className="text-sm font-semibold text-[#2A1824]">
                          Preferred Cup Sizes &amp; Milk Choices
                        </h3>
                        <div className="space-y-2.5 text-xs">
                          {snapshot.consumerMetrics.preferredSizes.map((sz) => (
                            <div key={sz.label}>
                              <div className="flex justify-between mb-1">
                                <span>{sz.label}</span>
                                <span className="font-mono tabular-nums font-semibold">
                                  {sz.pct}%
                                </span>
                              </div>
                              <div className="h-2 rounded-full bg-[#F3D1E2]">
                                <div
                                  className="h-full rounded-full bg-[#E11D74]"
                                  style={{ width: `${sz.pct}%` }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                        <div className="pt-3 border-t border-[#EAD9E3] space-y-2.5 text-xs">
                          {snapshot.consumerMetrics.preferredMilks.map((mk) => (
                            <div key={mk.label}>
                              <div className="flex justify-between mb-1">
                                <span>{mk.label}</span>
                                <span className="font-mono tabular-nums font-semibold">
                                  {mk.pct}%
                                </span>
                              </div>
                              <div className="h-2 rounded-full bg-[#F3D1E2]">
                                <div
                                  className="h-full rounded-full bg-[#2A1824]"
                                  style={{ width: `${mk.pct}%` }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="bg-white border border-[#EAD9E3] rounded-xl p-5">
                        <h3 className="text-sm font-semibold text-[#2A1824] mb-3">
                          Most vs. Least Popular Beverages
                        </h3>
                        <div className="space-y-2">
                          {snapshot.popularityRanking.map((item, i) => (
                            <div
                              key={item.name}
                              className="flex items-center justify-between text-xs py-1.5 border-b border-[#EAD9E3]/60 last:border-0"
                            >
                              <span>
                                <span className="font-mono text-[#6B4A5D] mr-2">
                                  {String(i + 1).padStart(2, '0')}.
                                </span>
                                <span className="font-medium">{item.name}</span>
                              </span>
                              <span className="font-mono tabular-nums font-semibold">
                                {item.count} cups
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="bg-white border border-[#EAD9E3] rounded-xl p-5 space-y-3">
                        <h3 className="text-sm font-semibold text-[#2A1824]">
                          Customer Feedback &amp; Suggestions
                        </h3>
                        {snapshot.feedback.map((fb) => (
                          <div
                            key={fb.id}
                            className="p-3 rounded-lg bg-[#FFF9FC] border border-[#EAD9E3] text-xs space-y-1"
                          >
                            <div className="flex justify-between font-semibold">
                              <span>
                                {fb.customerName} · {fb.category}
                              </span>
                              <span className="font-mono">{fb.rating}/5</span>
                            </div>
                            <p className="text-[#5C3A4E]">{fb.comment}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <ManagementAiAnalyst
                      mode="feedback"
                      role={role}
                      title="AI Consumer Behaviour & Feedback Categoriser"
                      description="Analyses customer sentiment across Taste, Quality, Pricing, Packaging, Delivery, Customer Service & Suggestions."
                      buttonLabel="Analyse Consumer Feedback"
                    />
                  </div>
                )}

                {/* 5. ACCOUNTING & FINANCE PAGE (PKR) */}
                {activeModule === 'accounting-finance' && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="bg-white border border-[#EAD9E3] rounded-xl p-4">
                        <div className="text-xs text-[#6B4A5D]">Monthly Gross Revenue</div>
                        <div className="font-mono tabular-nums text-lg font-semibold mt-1">
                          {formatPkr(snapshot.kpis.monthlyRevenuePkr)}
                        </div>
                      </div>
                      <div className="bg-white border border-[#EAD9E3] rounded-xl p-4">
                        <div className="text-xs text-[#6B4A5D]">
                          Gross Profit ({snapshot.kpis.grossMarginPct}%)
                        </div>
                        <div className="font-mono tabular-nums text-lg font-semibold text-emerald-700 mt-1">
                          {formatPkr(snapshot.kpis.grossProfitPkr)}
                        </div>
                      </div>
                      <div className="bg-white border border-[#EAD9E3] rounded-xl p-4">
                        <div className="text-xs text-[#6B4A5D]">Approved OpEx</div>
                        <div className="font-mono tabular-nums text-lg font-semibold text-amber-800 mt-1">
                          {formatPkr(snapshot.kpis.totalExpensesPkr)}
                        </div>
                      </div>
                      <div className="bg-white border border-[#EAD9E3] rounded-xl p-4">
                        <div className="text-xs text-[#6B4A5D]">Break-Even Point</div>
                        <div className="font-mono tabular-nums text-lg font-semibold mt-1">
                          PKR 2,140,000 / mo
                        </div>
                      </div>
                    </div>

                    {/* Revenue by Branch & Payment Method */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div className="bg-white border border-[#EAD9E3] rounded-xl p-5 space-y-3 text-xs">
                        <h3 className="text-sm font-semibold text-[#2A1824]">
                          Revenue by Branch (PKR)
                        </h3>
                        {snapshot.branchRevenue.map((br) => (
                          <div
                            key={br.branchId}
                            className="flex justify-between py-2 border-b border-[#EAD9E3]/70 last:border-0"
                          >
                            <span>
                              <span className="font-semibold">{br.branchName}</span> ({br.city})
                            </span>
                            <span className="font-mono tabular-nums font-semibold">
                              {formatPkr(br.revenuePkr)}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="bg-white border border-[#EAD9E3] rounded-xl p-5 space-y-3 text-xs">
                        <h3 className="text-sm font-semibold text-[#2A1824]">
                          Live Payment Method Mix
                        </h3>
                        {snapshot.paymentBreakdown.map((pm) => (
                          <div
                            key={pm.method}
                            className="flex justify-between py-2 border-b border-[#EAD9E3]/70 last:border-0"
                          >
                            <span className="font-medium">
                              {pm.method} ({pm.count} orders)
                            </span>
                            <span className="font-mono tabular-nums font-semibold">
                              {formatPkr(pm.totalPkr)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* P&L Statement + Balance Sheet */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div className="bg-white border border-[#EAD9E3] rounded-xl p-5 space-y-2.5 text-xs">
                        <h3 className="text-sm font-semibold text-[#2A1824] mb-2">
                          Profit &amp; Loss Statement (PKR)
                        </h3>
                        <div className="flex justify-between py-1.5 border-b border-[#EAD9E3]">
                          <span>Beverage Sales Revenue</span>
                          <span className="font-mono tabular-nums font-semibold">
                            {formatPkr(snapshot.kpis.monthlyRevenuePkr)}
                          </span>
                        </div>
                        <div className="flex justify-between py-1.5 border-b border-[#EAD9E3]">
                          <span>Cost of Goods Sold (Raw Materials &amp; Packaging)</span>
                          <span className="font-mono tabular-nums text-red-700">
                            -
                            {formatPkr(
                              snapshot.kpis.monthlyRevenuePkr - snapshot.kpis.grossProfitPkr
                            )}
                          </span>
                        </div>
                        <div className="flex justify-between py-1.5 border-b border-[#EAD9E3] font-semibold">
                          <span>Gross Profit</span>
                          <span className="font-mono tabular-nums">
                            {formatPkr(snapshot.kpis.grossProfitPkr)}
                          </span>
                        </div>
                        <div className="flex justify-between py-1.5 border-b border-[#EAD9E3]">
                          <span>Approved Operating Expenses</span>
                          <span className="font-mono tabular-nums text-red-700">
                            -{formatPkr(snapshot.kpis.totalExpensesPkr)}
                          </span>
                        </div>
                        <div className="flex justify-between py-1.5 border-b border-[#EAD9E3]">
                          <span>Tax Provision Estimate (16%)</span>
                          <span className="font-mono tabular-nums">
                            -{formatPkr(snapshot.kpis.estimatedTaxPkr)}
                          </span>
                        </div>
                        <div className="flex justify-between pt-2 text-sm font-semibold text-[#E11D74]">
                          <span>Net Profit After Tax</span>
                          <span className="font-mono tabular-nums">
                            {formatPkr(snapshot.kpis.netProfitAfterTaxPkr)}
                          </span>
                        </div>
                      </div>

                      <div className="bg-white border border-[#EAD9E3] rounded-xl p-5 space-y-2.5 text-xs">
                        <h3 className="text-sm font-semibold text-[#2A1824] mb-2">
                          Balance Sheet Snapshot (PKR)
                        </h3>
                        <div className="flex justify-between py-1.5 border-b border-[#EAD9E3]">
                          <span>Cash &amp; Bank Equivalents</span>
                          <span className="font-mono tabular-nums font-semibold">
                            PKR 2,840,000
                          </span>
                        </div>
                        <div className="flex justify-between py-1.5 border-b border-[#EAD9E3]">
                          <span>Inventory Valuation (Live Stock)</span>
                          <span className="font-mono tabular-nums font-semibold">
                            {formatPkr(snapshot.kpis.inventoryValuationPkr)}
                          </span>
                        </div>
                        <div className="flex justify-between py-1.5 border-b border-[#EAD9E3]">
                          <span>Accounts Receivable (Card / Digital Settlements)</span>
                          <span className="font-mono tabular-nums font-semibold">PKR 195,000</span>
                        </div>
                        <div className="flex justify-between py-1.5 border-b border-[#EAD9E3]">
                          <span>Accounts Payable (Supplier Invoices)</span>
                          <span className="font-mono tabular-nums text-red-700">-PKR 310,000</span>
                        </div>
                        <div className="flex justify-between py-1.5 border-b border-[#EAD9E3]">
                          <span>Accrued Tax Liability</span>
                          <span className="font-mono tabular-nums text-red-700">
                            -{formatPkr(snapshot.kpis.estimatedTaxPkr)}
                          </span>
                        </div>
                        <div className="flex justify-between pt-2 text-sm font-semibold text-[#2A1824]">
                          <span>Net Owner Equity</span>
                          <span className="font-mono tabular-nums">
                            {formatPkr(
                              2840000 +
                                snapshot.kpis.inventoryValuationPkr +
                                195000 -
                                310000 -
                                snapshot.kpis.estimatedTaxPkr
                            )}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Sales Ledger + Expense Voucher Form */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div className="bg-white border border-[#EAD9E3] rounded-xl p-5 space-y-3">
                        <h3 className="text-sm font-semibold text-[#2A1824]">
                          Live Sales Ledger
                        </h3>
                        <div className="space-y-2 max-h-64 overflow-y-auto text-xs">
                          {snapshot.orders.map((ord) => (
                            <div
                              key={ord.id}
                              className="flex justify-between py-1.5 border-b border-[#EAD9E3]/60 last:border-0"
                            >
                              <div>
                                <span className="font-mono font-semibold">{ord.id}</span> ·{' '}
                                <span>{ord.customerName}</span> ({ord.paymentMethod})
                              </div>
                              <span className="font-mono tabular-nums font-semibold">
                                {formatPkr(ord.totalPkr)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <form
                        onSubmit={handleAddExpense}
                        className="bg-white border border-[#EAD9E3] rounded-xl p-5 space-y-3"
                      >
                        <h3 className="text-sm font-semibold text-[#2A1824]">
                          Purchase Ledger &amp; Expense Entry (PKR)
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          <select
                            value={newExpCat}
                            onChange={(e) =>
                              setNewExpCat(e.target.value as ExpenseRecord['category'])
                            }
                            className="px-3 py-2 rounded-lg border border-[#EAD9E3] text-xs"
                          >
                            {[
                              'Raw Materials',
                              'Employee Salaries',
                              'Rent',
                              'Electricity',
                              'Packaging',
                              'Delivery Expenses',
                              'Marketing Expenses',
                              'Maintenance',
                              'Other Operating Costs',
                            ].map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                          <input
                            required
                            type="text"
                            value={newExpDesc}
                            onChange={(e) => setNewExpDesc(e.target.value)}
                            placeholder="Description"
                            className="px-3 py-2 rounded-lg border border-[#EAD9E3] text-xs"
                          />
                          <input
                            required
                            type="number"
                            value={newExpAmt}
                            onChange={(e) => setNewExpAmt(e.target.value)}
                            placeholder="Amount (PKR)"
                            className="px-3 py-2 rounded-lg border border-[#EAD9E3] text-xs font-mono"
                          />
                        </div>
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-lg bg-[#E11D74] text-white text-xs font-semibold cursor-pointer"
                        >
                          Record Expense
                        </button>

                        <div className="pt-2 border-t border-[#EAD9E3] max-h-44 overflow-y-auto space-y-2">
                          {snapshot.expenses.map((exp) => (
                            <div
                              key={exp.id}
                              className="flex items-center justify-between text-xs py-1 border-b border-[#EAD9E3]/60 last:border-0"
                            >
                              <div className="truncate pr-2">
                                <span className="font-semibold">{exp.category}</span> ·{' '}
                                <span className="text-[#5C3A4E]">{exp.description}</span>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <span className="font-mono tabular-nums font-semibold">
                                  {formatPkr(exp.amountPkr)}
                                </span>
                                <span
                                  className={`text-[11px] font-medium ${
                                    exp.status === 'Approved'
                                      ? 'text-emerald-700'
                                      : 'text-amber-700'
                                  }`}
                                >
                                  {exp.status}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </form>
                    </div>
                  </div>
                )}

                {/* 6. LIVE OPERATIONS */}
                {activeModule === 'operations' && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="bg-white border border-[#EAD9E3] rounded-xl p-4">
                        <div className="text-xs text-[#6B4A5D]">Active Queue</div>
                        <div className="font-mono tabular-nums text-2xl font-semibold mt-1">
                          {snapshot.kpis.activeOrdersCount}
                        </div>
                      </div>
                      <div className="bg-white border border-[#EAD9E3] rounded-xl p-4">
                        <div className="text-xs text-[#6B4A5D]">Completed</div>
                        <div className="font-mono tabular-nums text-2xl font-semibold text-emerald-700 mt-1">
                          {snapshot.kpis.completedOrdersCount}
                        </div>
                      </div>
                      <div className="bg-white border border-[#EAD9E3] rounded-xl p-4">
                        <div className="text-xs text-[#6B4A5D]">Delayed / Pending</div>
                        <div className="font-mono tabular-nums text-2xl font-semibold text-amber-700 mt-1">
                          {snapshot.kpis.delayedOrdersCount}
                        </div>
                      </div>
                      <div className="bg-white border border-[#EAD9E3] rounded-xl p-4">
                        <div className="text-xs text-[#6B4A5D]">Cancelled</div>
                        <div className="font-mono tabular-nums text-2xl font-semibold text-red-700 mt-1">
                          {snapshot.kpis.cancelledOrdersCount}
                        </div>
                      </div>
                    </div>

                    <div className="bg-white border border-[#EAD9E3] rounded-xl overflow-hidden">
                      <div className="px-5 py-4 border-b border-[#EAD9E3]">
                        <h2 className="text-sm font-semibold text-[#2A1824]">
                          Live Order Control Screen
                        </h2>
                        <p className="text-xs text-[#6B4A5D]">
                          Marking an order Completed automatically deducts recipe ingredients from inventory and updates customer delivery tracking.
                        </p>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-[#FFF9FC] border-b border-[#EAD9E3] text-[#6B4A5D]">
                            <tr>
                              <th className="px-4 py-3 font-semibold">Order ID</th>
                              <th className="px-4 py-3 font-semibold">Customer &amp; Branch</th>
                              <th className="px-4 py-3 font-semibold">Items</th>
                              <th className="px-4 py-3 font-semibold">Assigned Staff</th>
                              <th className="px-4 py-3 font-semibold text-right">Total</th>
                              <th className="px-4 py-3 font-semibold">Status</th>
                              <th className="px-4 py-3 font-semibold">Update Stage</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#EAD9E3]">
                            {snapshot.orders.map((ord) => (
                              <tr key={ord.id} className="hover:bg-[#FFF9FC]">
                                <td className="px-4 py-3 font-mono tabular-nums font-semibold">
                                  {ord.id}
                                </td>
                                <td className="px-4 py-3">
                                  <div className="font-medium text-[#2A1824]">{ord.customerName}</div>
                                  <div className="text-[11px] text-[#6B4A5D]">
                                    {ord.branchName} · {ord.fulfillmentType}
                                  </div>
                                </td>
                                <td className="px-4 py-3">
                                  {ord.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                                </td>
                                <td className="px-4 py-3">{ord.assignedEmployeeName}</td>
                                <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold">
                                  {formatPkr(ord.totalPkr)}
                                </td>
                                <td className="px-4 py-3">
                                  <span
                                    className={`inline-block px-2.5 py-1 rounded-md border text-[11px] font-semibold ${statusColorBadge(
                                      ord.status,
                                      ord.isDelayed
                                    )}`}
                                  >
                                    {ord.status}
                                    {ord.isDelayed ? ' (Delayed)' : ''}
                                  </span>
                                </td>
                                <td className="px-4 py-3">
                                  <select
                                    value={ord.status}
                                    onChange={(e) =>
                                      handleOrderStatus(ord.id, e.target.value as OrderStatus)
                                    }
                                    className="px-2.5 py-1.5 rounded-lg border border-[#EAD9E3] bg-white text-xs font-medium"
                                  >
                                    {[
                                      'Received',
                                      'Confirmed',
                                      'Preparing',
                                      'Ready',
                                      'Out for delivery',
                                      'Completed',
                                      'Pending',
                                      'Cancelled',
                                    ].map((st) => (
                                      <option key={st} value={st}>
                                        {st}
                                      </option>
                                    ))}
                                  </select>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

                {/* 7. HR & PAYROLL */}
                {activeModule === 'hr' && (
                  <div className="space-y-6">
                    <div className="bg-white border border-[#EAD9E3] rounded-xl overflow-hidden">
                      <div className="px-5 py-4 border-b border-[#EAD9E3] flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h2 className="text-sm font-semibold text-[#2A1824]">
                            Employee Directory &amp; Performance Scorecards
                          </h2>
                          <p className="text-xs text-[#6B4A5D]">
                            Restricted salary visibility for Business Owner, HR Manager &amp; Finance Manager.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setHrReportText(
                              `Weekly HR Summary (${new Date().toLocaleDateString()}): Attendance 96.3%, retention 93.8%, top barista Ayesha Khan (EMP-001, 4.7/5 rating).`
                            )
                          }
                          className="px-3.5 py-1.5 rounded-lg border border-[#E11D74] text-[#E11D74] text-xs font-semibold hover:bg-[#FDF2F7] cursor-pointer"
                        >
                          Generate Weekly HR Report
                        </button>
                      </div>

                      {hrReportText && (
                        <div className="mx-5 mt-4 p-3 rounded-lg bg-[#FDF2F7] border border-[#F3D1E2] text-xs text-[#2A1824]">
                          {hrReportText}
                        </div>
                      )}

                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-[#FFF9FC] border-b border-[#EAD9E3] text-[#6B4A5D]">
                            <tr>
                              <th className="px-4 py-3 font-semibold">ID &amp; Employee</th>
                              <th className="px-4 py-3 font-semibold">Dept &amp; Shift</th>
                              <th className="px-4 py-3 font-semibold text-right">Handled</th>
                              <th className="px-4 py-3 font-semibold text-right">Completed</th>
                              <th className="px-4 py-3 font-semibold text-right">Cancelled</th>
                              <th className="px-4 py-3 font-semibold text-right">Pending</th>
                              <th className="px-4 py-3 font-semibold text-right">Avg Prep</th>
                              <th className="px-4 py-3 font-semibold text-right">Rating</th>
                              <th className="px-4 py-3 font-semibold text-right">Attendance</th>
                              <th className="px-4 py-3 font-semibold text-right">Salary (PKR)</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#EAD9E3]">
                            {snapshot.employees.map((emp) => (
                              <tr key={emp.id} className="hover:bg-[#FFF9FC]">
                                <td className="px-4 py-3">
                                  <div className="font-semibold text-[#2A1824]">
                                    {emp.code} · {emp.name}
                                  </div>
                                  <div className="text-[11px] text-[#6B4A5D]">{emp.roleTitle}</div>
                                </td>
                                <td className="px-4 py-3">
                                  <div>{emp.department}</div>
                                  <div className="text-[11px] text-[#6B4A5D]">{emp.shift}</div>
                                </td>
                                <td className="px-4 py-3 text-right font-mono tabular-nums">
                                  {emp.ordersHandled}
                                </td>
                                <td className="px-4 py-3 text-right font-mono tabular-nums text-emerald-700 font-semibold">
                                  {emp.completed}
                                </td>
                                <td className="px-4 py-3 text-right font-mono tabular-nums text-red-700">
                                  {emp.cancelled}
                                </td>
                                <td className="px-4 py-3 text-right font-mono tabular-nums text-amber-700">
                                  {emp.pending}
                                </td>
                                <td className="px-4 py-3 text-right font-mono tabular-nums">
                                  {emp.avgPrepMinutes > 0 ? `${emp.avgPrepMinutes}m` : '—'}
                                </td>
                                <td className="px-4 py-3 text-right font-mono tabular-nums">
                                  {emp.rating}/5
                                </td>
                                <td className="px-4 py-3 text-right font-mono tabular-nums">
                                  {emp.attendanceRate}%
                                </td>
                                <td className="px-4 py-3 text-right font-mono tabular-nums">
                                  {emp.salaryPkr !== null ? formatPkr(emp.salaryPkr) : 'Restricted'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div className="bg-white border border-[#EAD9E3] rounded-xl p-5 space-y-3">
                        <h3 className="text-sm font-semibold text-[#2A1824]">Leave Management</h3>
                        {snapshot.leaveRequests.map((lv) => (
                          <div
                            key={lv.id}
                            className="p-3 rounded-lg bg-[#FFF9FC] border border-[#EAD9E3] flex items-center justify-between gap-3 text-xs"
                          >
                            <div>
                              <div className="font-semibold">
                                {lv.employeeName} ({lv.days}d · {lv.dates})
                              </div>
                              <div className="text-[#6B4A5D]">{lv.reason}</div>
                            </div>
                            {lv.status === 'Pending' ? (
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleLeaveAction(lv.id, 'Approved')}
                                  className="px-2.5 py-1 rounded bg-emerald-600 text-white font-medium cursor-pointer"
                                >
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleLeaveAction(lv.id, 'Rejected')}
                                  className="px-2.5 py-1 rounded bg-red-600 text-white font-medium cursor-pointer"
                                >
                                  Reject
                                </button>
                              </div>
                            ) : (
                              <span className="font-semibold text-[#5C3A4E]">{lv.status}</span>
                            )}
                          </div>
                        ))}
                      </div>

                      <form
                        onSubmit={handleAddEmployee}
                        className="bg-white border border-[#EAD9E3] rounded-xl p-5 space-y-3"
                      >
                        <h3 className="text-sm font-semibold text-[#2A1824]">
                          Onboard New Staff Member
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          <input
                            required
                            type="text"
                            value={newEmpName}
                            onChange={(e) => setNewEmpName(e.target.value)}
                            placeholder="Full Name"
                            className="px-3 py-2 rounded-lg border border-[#EAD9E3] text-xs"
                          />
                          <input
                            required
                            type="text"
                            value={newEmpRole}
                            onChange={(e) => setNewEmpRole(e.target.value)}
                            placeholder="Role Title"
                            className="px-3 py-2 rounded-lg border border-[#EAD9E3] text-xs"
                          />
                          <input
                            required
                            type="number"
                            value={newEmpSalary}
                            onChange={(e) => setNewEmpSalary(e.target.value)}
                            placeholder="Salary PKR"
                            className="px-3 py-2 rounded-lg border border-[#EAD9E3] text-xs font-mono"
                          />
                        </div>
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-lg bg-[#E11D74] text-white text-xs font-semibold cursor-pointer"
                        >
                          Create Employee Account
                        </button>
                      </form>
                    </div>

                    <ManagementAiAnalyst
                      mode="hr"
                      role={role}
                      title="AI HR & Performance Coach"
                      description="Provides explainable training suggestions and workload balancing notes for human manager review."
                      buttonLabel="Analyze Team Scorecards"
                    />
                  </div>
                )}

                {/* 8. INVENTORY & SUPPLY CHAIN */}
                {activeModule === 'inventory' && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="bg-white border border-[#EAD9E3] rounded-xl p-4">
                        <div className="text-xs text-[#6B4A5D]">Current Stock Valuation</div>
                        <div className="font-mono tabular-nums text-xl font-semibold mt-1">
                          {formatPkr(snapshot.kpis.inventoryValuationPkr)}
                        </div>
                      </div>
                      <div className="bg-white border border-[#EAD9E3] rounded-xl p-4">
                        <div className="text-xs text-[#6B4A5D]">Low-Stock Alerts</div>
                        <div className="font-mono tabular-nums text-xl font-semibold text-amber-700 mt-1">
                          {snapshot.lowStockAlerts.length}
                        </div>
                      </div>
                      <div className="bg-white border border-[#EAD9E3] rounded-xl p-4">
                        <div className="text-xs text-[#6B4A5D]">Tracked SKUs</div>
                        <div className="font-mono tabular-nums text-xl font-semibold mt-1">
                          {snapshot.inventory.length}
                        </div>
                      </div>
                    </div>

                    <div className="bg-white border border-[#EAD9E3] rounded-xl overflow-hidden">
                      <div className="px-5 py-4 border-b border-[#EAD9E3]">
                        <h2 className="text-sm font-semibold text-[#2A1824]">
                          Recipe-Linked Inventory &amp; Auto-Reorder Forecast
                        </h2>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-[#FFF9FC] border-b border-[#EAD9E3] text-[#6B4A5D]">
                            <tr>
                              <th className="px-4 py-3 font-semibold">Ingredient / Item</th>
                              <th className="px-4 py-3 font-semibold">Supplier</th>
                              <th className="px-4 py-3 font-semibold text-right">Stock</th>
                              <th className="px-4 py-3 font-semibold text-right">Reorder Pt</th>
                              <th className="px-4 py-3 font-semibold text-right">Days Left</th>
                              <th className="px-4 py-3 font-semibold text-right">Unit Cost</th>
                              <th className="px-4 py-3 font-semibold">Expiry</th>
                              <th className="px-4 py-3 font-semibold">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#EAD9E3]">
                            {snapshot.inventory.map((item) => {
                              const daysLeft = Number(
                                (item.currentStock / Math.max(0.1, item.dailyBurnRate)).toFixed(1)
                              );
                              const low = item.currentStock <= item.reorderPoint * 1.15;
                              return (
                                <tr key={item.id} className="hover:bg-[#FFF9FC]">
                                  <td className="px-4 py-3">
                                    <div className="font-semibold text-[#2A1824]">{item.name}</div>
                                    <div className="text-[11px] text-[#6B4A5D]">{item.category}</div>
                                  </td>
                                  <td className="px-4 py-3">{item.supplierName}</td>
                                  <td
                                    className={`px-4 py-3 text-right font-mono tabular-nums font-semibold ${
                                      low ? 'text-red-700' : 'text-[#2A1824]'
                                    }`}
                                  >
                                    {item.currentStock} {item.unit}
                                  </td>
                                  <td className="px-4 py-3 text-right font-mono tabular-nums">
                                    {item.reorderPoint} {item.unit}
                                  </td>
                                  <td className="px-4 py-3 text-right font-mono tabular-nums">
                                    {daysLeft}d
                                  </td>
                                  <td className="px-4 py-3 text-right font-mono tabular-nums">
                                    {formatPkr(item.unitCostPkr)}
                                  </td>
                                  <td className="px-4 py-3 font-mono text-[11px]">
                                    {item.expiryDate}
                                  </td>
                                  <td className="px-4 py-3">
                                    <div className="flex items-center gap-2">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleRestock(item.id, Math.ceil(item.dailyBurnRate * 5))
                                        }
                                        className="px-2.5 py-1 rounded bg-[#E11D74] text-white text-[11px] font-medium cursor-pointer whitespace-nowrap"
                                      >
                                        + Restock PO
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleLogWastage(item.id)}
                                        className="px-2 py-1 rounded border border-[#EAD9E3] text-[#5C3A4E] text-[11px] cursor-pointer whitespace-nowrap"
                                      >
                                        -0.5 Waste
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

                {/* 9. MARKETING & PROMOS */}
                {activeModule === 'marketing' && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <form
                        onSubmit={handleAddCampaign}
                        className="bg-white border border-[#EAD9E3] rounded-xl p-5 space-y-3"
                      >
                        <h3 className="text-sm font-semibold text-[#2A1824]">
                          Launch New Campaign
                        </h3>
                        <div className="grid grid-cols-2 gap-2.5">
                          <input
                            required
                            type="text"
                            value={newCmpName}
                            onChange={(e) => setNewCmpName(e.target.value)}
                            placeholder="Campaign Name"
                            className="px-3 py-2 rounded-lg border border-[#EAD9E3] text-xs"
                          />
                          <input
                            required
                            type="number"
                            value={newCmpSpend}
                            onChange={(e) => setNewCmpSpend(e.target.value)}
                            placeholder="Budget PKR"
                            className="px-3 py-2 rounded-lg border border-[#EAD9E3] text-xs font-mono"
                          />
                        </div>
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-lg bg-[#E11D74] text-white text-xs font-semibold cursor-pointer"
                        >
                          Launch Campaign
                        </button>
                      </form>

                      <form
                        onSubmit={handleAddCoupon}
                        className="bg-white border border-[#EAD9E3] rounded-xl p-5 space-y-3"
                      >
                        <h3 className="text-sm font-semibold text-[#2A1824]">
                          Create Checkout Promo Code
                        </h3>
                        <div className="grid grid-cols-2 gap-2.5">
                          <input
                            required
                            type="text"
                            value={newCouponCode}
                            onChange={(e) => setNewCouponCode(e.target.value)}
                            placeholder="Code (e.g. PINK25)"
                            className="px-3 py-2 rounded-lg border border-[#EAD9E3] text-xs uppercase font-mono"
                          />
                          <input
                            required
                            type="number"
                            value={newCouponPct}
                            onChange={(e) => setNewCouponPct(e.target.value)}
                            placeholder="Discount %"
                            className="px-3 py-2 rounded-lg border border-[#EAD9E3] text-xs font-mono"
                          />
                        </div>
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-lg bg-[#2A1824] text-white text-xs font-semibold cursor-pointer"
                        >
                          Activate Promo Code
                        </button>
                      </form>
                    </div>

                    <div className="bg-white border border-[#EAD9E3] rounded-xl overflow-hidden">
                      <div className="px-5 py-4 border-b border-[#EAD9E3]">
                        <h3 className="text-sm font-semibold text-[#2A1824]">
                          Campaign Performance &amp; ROI
                        </h3>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-[#FFF9FC] border-b border-[#EAD9E3] text-[#6B4A5D]">
                            <tr>
                              <th className="px-4 py-3 font-semibold">Campaign</th>
                              <th className="px-4 py-3 font-semibold">Channel</th>
                              <th className="px-4 py-3 font-semibold text-right">Spend</th>
                              <th className="px-4 py-3 font-semibold text-right">Revenue</th>
                              <th className="px-4 py-3 font-semibold text-right">Reach</th>
                              <th className="px-4 py-3 font-semibold text-right">Conversions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#EAD9E3]">
                            {snapshot.campaigns.map((c) => (
                              <tr key={c.id}>
                                <td className="px-4 py-3 font-semibold">{c.name}</td>
                                <td className="px-4 py-3">{c.channel}</td>
                                <td className="px-4 py-3 text-right font-mono tabular-nums">
                                  {formatPkr(c.spendPkr)}
                                </td>
                                <td className="px-4 py-3 text-right font-mono tabular-nums text-emerald-700 font-semibold">
                                  {formatPkr(c.revenueGeneratedPkr)}
                                </td>
                                <td className="px-4 py-3 text-right font-mono tabular-nums">
                                  {c.reach.toLocaleString()}
                                </td>
                                <td className="px-4 py-3 text-right font-mono tabular-nums">
                                  {c.conversions}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <ManagementAiAnalyst
                      mode="marketing"
                      role={role}
                      title="AI Marketing Strategist"
                      description="Generates seasonal campaign ideas and promo strategies in PKR based on trending drinks."
                      buttonLabel="Suggest Campaigns"
                    />
                  </div>
                )}

                {/* 10. ADMIN & GOVERNANCE */}
                {activeModule === 'admin' && (
                  <div className="space-y-6">
                    <div className="bg-white border border-[#EAD9E3] rounded-xl p-5 space-y-3">
                      <h3 className="text-sm font-semibold text-[#2A1824]">
                        Owner Expense Approval Queue
                      </h3>
                      {snapshot.expenses.filter((e) => e.status === 'Pending Approval').length ===
                      0 ? (
                        <p className="text-xs text-[#6B4A5D]">All expense vouchers are approved.</p>
                      ) : (
                        snapshot.expenses
                          .filter((e) => e.status === 'Pending Approval')
                          .map((exp) => (
                            <div
                              key={exp.id}
                              className="p-3 rounded-lg bg-[#FFF9FC] border border-[#EAD9E3] flex items-center justify-between gap-3 text-xs"
                            >
                              <div>
                                <span className="font-semibold">{exp.category}</span> —{' '}
                                {exp.description} ({formatPkr(exp.amountPkr)})
                              </div>
                              <button
                                type="button"
                                onClick={() => handleApproveExpense(exp.id)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Approve</span>
                              </button>
                            </div>
                          ))
                      )}
                    </div>

                    <div className="bg-white border border-[#EAD9E3] rounded-xl overflow-hidden">
                      <div className="px-5 py-4 border-b border-[#EAD9E3]">
                        <h3 className="text-sm font-semibold text-[#2A1824]">
                          Role-Based Access Control (RBAC) Matrix
                        </h3>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-[#FFF9FC] border-b border-[#EAD9E3] text-[#6B4A5D]">
                            <tr>
                              <th className="px-4 py-3 font-semibold">Role</th>
                              {NAV_MODULES.map((m) => (
                                <th key={m.id} className="px-2 py-3 font-semibold text-center">
                                  {m.id}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#EAD9E3]">
                            {ALL_ROLES.map((r) => (
                              <tr key={r}>
                                <td className="px-4 py-2.5 font-semibold">{r}</td>
                                {NAV_MODULES.map((m) => {
                                  const checked = (snapshot.rolePermissions[r] || []).includes(m.id);
                                  return (
                                    <td key={m.id} className="px-2 py-2.5 text-center">
                                      <input
                                        type="checkbox"
                                        checked={checked}
                                        disabled={r === 'Business Owner' && m.id === 'admin'}
                                        onChange={(e) =>
                                          togglePermission(r, m.id, e.target.checked)
                                        }
                                        className="w-4 h-4 accent-[#E11D74] cursor-pointer"
                                      />
                                    </td>
                                  );
                                })}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div className="bg-white border border-[#EAD9E3] rounded-xl p-5">
                      <h3 className="text-sm font-semibold text-[#2A1824] mb-3">
                        System Audit Trail
                      </h3>
                      <div className="space-y-2 max-h-64 overflow-y-auto text-xs">
                        {snapshot.auditLogs.map((log) => (
                          <div
                            key={log.id}
                            className="flex flex-wrap items-center justify-between gap-2 py-1.5 border-b border-[#EAD9E3]/60 last:border-0"
                          >
                            <div>
                              <span className="font-semibold text-[#E11D74]">{log.actorRole}</span> ·{' '}
                              <span className="font-medium">{log.action}</span> —{' '}
                              <span className="text-[#5C3A4E]">{log.detail}</span>
                            </div>
                            <span className="font-mono text-[11px] text-[#6B4A5D]">
                              {new Date(log.timestamp).toLocaleString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </>
            )
          )}
        </div>
      </div>
    </div>
  );
}
