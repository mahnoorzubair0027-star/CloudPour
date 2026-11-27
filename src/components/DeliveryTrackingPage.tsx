import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  MapPin,
  PackageCheck,
  RefreshCw,
  Search,
  Star,
  Truck,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { formatPkr } from '../data/seedData.ts';
import type { Branch, Order } from '../types.ts';
import { DrinkImage } from './BrandArtwork.tsx';

interface DeliveryTrackingPageProps {
  orders: Order[];
  branches: Branch[];
  onRefresh: () => Promise<void>;
  onCancelOrder: (orderId: string, reason: string) => Promise<void>;
  onRateOrder: (orderId: string, rating: number, comment: string) => Promise<void>;
  onGoToMenu: () => void;
}

const DELIVERY_STEPS: Array<{ status: string; label: string; detail: string }> = [
  { status: 'Received', label: 'Received', detail: 'Order logged at boutique POS' },
  { status: 'Confirmed', label: 'Confirmed', detail: 'Ingredients allocated & ticket queued' },
  { status: 'Preparing', label: 'Preparing', detail: 'Barista crafting your custom pour' },
  { status: 'Ready', label: 'Ready', detail: 'Sealed in insulated CloudPour sleeve' },
  { status: 'Out for delivery', label: 'Out for Delivery', detail: 'Rider en route to destination' },
  { status: 'Completed', label: 'Delivered', detail: 'Handed over & points credited' },
];

export function DeliveryTrackingPage({
  orders,
  branches,
  onRefresh,
  onCancelOrder,
  onRateOrder,
  onGoToMenu,
}: DeliveryTrackingPageProps) {
  const [searchId, setSearchId] = useState('');
  const [selectedOrderId, setSelectedOrderId] = useState<string>(orders[0]?.id || '');
  const [refreshing, setRefreshing] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [showCancelBox, setShowCancelBox] = useState(false);
  const [ratingVal, setRatingVal] = useState(5);
  const [ratingComment, setRatingComment] = useState('');

  const filteredOrders = useMemo(() => {
    const q = searchId.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter(
      (o) =>
        o.id.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.branchName.toLowerCase().includes(q)
    );
  }, [orders, searchId]);

  const activeOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) || filteredOrders[0] || null,
    [orders, selectedOrderId, filteredOrders]
  );

  const activeBranch = useMemo(
    () => branches.find((b) => b.id === activeOrder?.branchId) || branches[0],
    [branches, activeOrder]
  );

  const currentStepIndex = activeOrder
    ? DELIVERY_STEPS.findIndex((s) => s.status === activeOrder.status)
    : -1;

  const handleRefresh = async () => {
    setRefreshing(true);
    await onRefresh();
    setRefreshing(false);
  };

  return (
    <section className="py-12 bg-[#FFF9FC] min-h-[calc(100vh-10rem)]">
      <div className="max-w-[1280px] mx-auto px-6 space-y-8">
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#E11D74] mb-2">
              Live Order &amp; Delivery Tracking
            </p>
            <h1 className="font-editorial text-3xl md:text-4xl font-semibold text-[#2A1824]">
              Track your CloudPour delivery in real time
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[#8B6378] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchId}
                onChange={(e) => setSearchId(e.target.value)}
                placeholder="Search Order ID (e.g. CP-4081)..."
                className="pl-9 pr-4 py-2 rounded-xl border border-[#E7C2D4] bg-white text-xs text-[#2A1824] w-64"
              />
            </div>
            <button
              type="button"
              onClick={handleRefresh}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#E7C2D4] text-xs font-semibold text-[#2A1824] hover:border-[#E11D74] cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>Sync Status</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Orders List */}
          <div className="lg:col-span-4 bg-white border border-[#F3D1E2] rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-xs font-semibold text-[#2A1824]">
                Orders ({filteredOrders.length})
              </h2>
              <button
                type="button"
                onClick={onGoToMenu}
                className="text-xs font-medium text-[#E11D74] hover:underline cursor-pointer"
              >
                + New Order
              </button>
            </div>

            <div className="space-y-2 max-h-[540px] overflow-y-auto">
              {filteredOrders.map((ord) => {
                const selected = activeOrder?.id === ord.id;
                return (
                  <button
                    key={ord.id}
                    type="button"
                    onClick={() => setSelectedOrderId(ord.id)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#FDF2F7] border-[#E11D74]'
                        : 'bg-[#FFF9FC] border-[#F3D1E2] hover:border-[#E7C2D4]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="font-mono tabular-nums text-[#2A1824]">{ord.id}</span>
                      <span
                        className={
                          ord.status === 'Completed'
                            ? 'text-emerald-700'
                            : ord.status === 'Cancelled'
                            ? 'text-red-700'
                            : ord.status === 'Pending'
                            ? 'text-amber-700'
                            : 'text-[#E11D74]'
                        }
                      >
                        {ord.status}
                      </span>
                    </div>
                    <div className="text-xs text-[#5C3A4E] mt-1 truncate">
                      {ord.customerName} · {ord.branchName}
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-[#6B4A5D] mt-1.5">
                      <span>{ord.fulfillmentType}</span>
                      <span className="font-mono tabular-nums font-semibold text-[#2A1824]">
                        {formatPkr(ord.totalPkr)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column: Live Delivery Detail & Route Stepper */}
          <div className="lg:col-span-8 space-y-6">
            {!activeOrder ? (
              <div className="bg-white border border-[#F3D1E2] rounded-2xl p-10 text-center">
                <p className="font-editorial text-xl text-[#2A1824]">No matching order found</p>
                <p className="text-xs text-[#6B4A5D] mt-1">
                  Check the Order ID or place a new order from the Menu.
                </p>
              </div>
            ) : (
              <>
                <div className="bg-white border border-[#F3D1E2] rounded-2xl p-6 space-y-6">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="text-xs text-[#6B4A5D]">
                        Order Reference ·{' '}
                        <span className="font-mono font-semibold text-[#2A1824]">
                          {activeOrder.id}
                        </span>
                      </div>
                      <h2 className="font-editorial text-2xl font-semibold text-[#2A1824] mt-1">
                        {activeOrder.status === 'Completed'
                          ? 'Delivered & Enjoyed'
                          : activeOrder.status === 'Cancelled'
                          ? 'Order Cancelled'
                          : activeOrder.status === 'Out for delivery'
                          ? 'Rider is on the way to you'
                          : activeOrder.status === 'Preparing'
                          ? `${activeOrder.assignedEmployeeName} is crafting your drinks`
                          : `Current Status: ${activeOrder.status}`}
                      </h2>
                      <p className="text-xs text-[#5C3A4E] mt-1">
                        Placed {new Date(activeOrder.createdAt).toLocaleString()} ·{' '}
                        {activeOrder.paymentMethod}
                      </p>
                    </div>

                    <div className="text-right">
                      <div className="text-xs text-[#6B4A5D]">Estimated Prep &amp; Dispatch</div>
                      <div className="font-mono tabular-nums text-lg font-semibold text-[#E11D74]">
                        {activeOrder.status === 'Completed'
                          ? 'Arrived'
                          : activeOrder.status === 'Cancelled'
                          ? 'Closed'
                          : `${activeOrder.prepTimeMinutes + (activeOrder.fulfillmentType === 'Delivery' ? 18 : 2)} mins total`}
                      </div>
                    </div>
                  </div>

                  {/* Cancelled / Pending Notice */}
                  {activeOrder.status === 'Cancelled' && (
                    <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex items-start gap-3 text-xs text-red-900">
                      <XCircle className="w-5 h-5 shrink-0 mt-0.5" />
                      <div>
                        <div className="font-semibold">
                          Cancelled — {activeOrder.cancellationReason || 'Order cancelled'}
                        </div>
                        <div className="mt-0.5">
                          Refund Status: <span className="font-semibold">{activeOrder.refundStatus || 'N/A'}</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeOrder.isDelayed && activeOrder.status !== 'Completed' && (
                    <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-xs text-amber-900">
                      <Clock className="w-5 h-5 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-semibold">Peak-Hour Queue Notice: </span>
                        This order is currently experiencing slight bar congestion and is prioritised by the branch supervisor.
                      </div>
                    </div>
                  )}

                  {/* 6-Stage Horizontal/Vertical Stepper */}
                  {activeOrder.status !== 'Cancelled' && (
                    <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 pt-2">
                      {DELIVERY_STEPS.map((step, idx) => {
                        const reached =
                          activeOrder.status === 'Pending'
                            ? idx === 0
                            : idx <= currentStepIndex;
                        const current = step.status === activeOrder.status;
                        return (
                          <div
                            key={step.status}
                            className={`p-3 rounded-xl border transition-colors ${
                              current
                                ? 'bg-[#FDF2F7] border-[#E11D74]'
                                : reached
                                ? 'bg-white border-[#E7C2D4]'
                                : 'bg-[#FAF7F9] border-[#F3D1E2]/60 opacity-60'
                            }`}
                          >
                            <div className="flex items-center justify-between mb-1.5">
                              <span className="font-mono text-[10px] text-[#6B4A5D]">
                                0{idx + 1}
                              </span>
                              {reached && (
                                <CheckCircle2
                                  className={`w-3.5 h-3.5 ${
                                    current ? 'text-[#E11D74]' : 'text-emerald-600'
                                  }`}
                                />
                              )}
                            </div>
                            <div className="text-xs font-semibold text-[#2A1824]">{step.label}</div>
                            <div className="text-[11px] text-[#6B4A5D] mt-0.5 leading-snug">
                              {step.detail}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Route & Barista Assignment Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-[#F3D1E2]">
                    <div className="p-4 rounded-xl bg-[#FFF9FC] border border-[#F3D1E2] space-y-1">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#2A1824]">
                        <MapPin className="w-3.5 h-3.5 text-[#E11D74]" />
                        <span>Origin Boutique</span>
                      </div>
                      <div className="text-xs font-medium">{activeOrder.branchName}</div>
                      <div className="text-[11px] text-[#6B4A5D]">{activeBranch?.address}</div>
                    </div>

                    <div className="p-4 rounded-xl bg-[#FFF9FC] border border-[#F3D1E2] space-y-1">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#2A1824]">
                        <UserCheck className="w-3.5 h-3.5 text-[#E11D74]" />
                        <span>Assigned Team Member</span>
                      </div>
                      <div className="text-xs font-medium">{activeOrder.assignedEmployeeName}</div>
                      <div className="text-[11px] text-[#6B4A5D]">
                        Target prep SLA: {activeOrder.prepTimeMinutes} mins
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-[#FFF9FC] border border-[#F3D1E2] space-y-1">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#2A1824]">
                        {activeOrder.fulfillmentType === 'Delivery' ? (
                          <Truck className="w-3.5 h-3.5 text-[#E11D74]" />
                        ) : (
                          <PackageCheck className="w-3.5 h-3.5 text-[#E11D74]" />
                        )}
                        <span>{activeOrder.fulfillmentType} Destination</span>
                      </div>
                      <div className="text-xs font-medium">{activeOrder.customerName}</div>
                      <div className="text-[11px] text-[#6B4A5D]">
                        {activeOrder.fulfillmentType === 'Delivery'
                          ? activeOrder.deliveryAddress || 'City Delivery Zone'
                          : 'Counter Pickup at Boutique'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Itemized Receipt + Actions */}
                <div className="bg-white border border-[#F3D1E2] rounded-2xl p-6 space-y-4">
                  <h3 className="text-sm font-semibold text-[#2A1824]">
                    Beverage Items &amp; Payment Breakdown (PKR)
                  </h3>
                  <div className="space-y-3">
                    {activeOrder.items.map((item) => (
                      <div
                        key={item.cartId}
                        className="flex items-center justify-between gap-4 py-2 border-b border-[#F3D1E2]/70 last:border-0"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-lg overflow-hidden border border-[#F3D1E2] shrink-0">
                            <DrinkImage src={item.image} alt={item.name} />
                          </div>
                          <div>
                            <div className="text-xs font-semibold text-[#2A1824]">
                              {item.quantity}× {item.name}
                            </div>
                            <div className="text-[11px] text-[#6B4A5D]">
                              {item.customization.size} · {item.customization.milk} ·{' '}
                              {item.customization.sugar}
                            </div>
                          </div>
                        </div>
                        <span className="font-mono tabular-nums text-xs font-semibold">
                          {formatPkr(item.unitPricePkr * item.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-3 border-t border-[#F3D1E2] space-y-1.5 text-xs">
                    <div className="flex justify-between text-[#6B4A5D]">
                      <span>Subtotal</span>
                      <span className="font-mono tabular-nums">
                        {formatPkr(activeOrder.subtotalPkr)}
                      </span>
                    </div>
                    {activeOrder.discountPkr > 0 && (
                      <div className="flex justify-between text-emerald-700">
                        <span>Discount ({activeOrder.couponCode})</span>
                        <span className="font-mono tabular-nums">
                          -{formatPkr(activeOrder.discountPkr)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between text-[#6B4A5D]">
                      <span>Delivery Fee</span>
                      <span className="font-mono tabular-nums">
                        {activeOrder.deliveryFeePkr === 0
                          ? 'Free'
                          : formatPkr(activeOrder.deliveryFeePkr)}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm font-semibold text-[#2A1824] pt-1">
                      <span>Total Paid / Payable</span>
                      <span className="font-mono tabular-nums text-[#E11D74]">
                        {formatPkr(activeOrder.totalPkr)}
                      </span>
                    </div>
                  </div>

                  {/* Cancel or Rate */}
                  <div className="pt-3 flex flex-wrap items-center justify-between gap-4">
                    {!['Completed', 'Cancelled'].includes(activeOrder.status) && (
                      <div>
                        {!showCancelBox ? (
                          <button
                            type="button"
                            onClick={() => setShowCancelBox(true)}
                            className="text-xs font-semibold text-red-700 hover:underline cursor-pointer"
                          >
                            Request Order Cancellation
                          </button>
                        ) : (
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="text"
                              value={cancelReason}
                              onChange={(e) => setCancelReason(e.target.value)}
                              placeholder="Reason for cancellation..."
                              className="px-3 py-1.5 rounded-lg border border-[#F3D1E2] text-xs"
                            />
                            <button
                              type="button"
                              onClick={async () => {
                                await onCancelOrder(
                                  activeOrder.id,
                                  cancelReason || 'Customer requested cancellation'
                                );
                                setShowCancelBox(false);
                                setCancelReason('');
                              }}
                              className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold cursor-pointer"
                            >
                              Confirm Cancel
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {activeOrder.status === 'Completed' && !activeOrder.rating && (
                      <div className="w-full pt-3 border-t border-[#F3D1E2] space-y-2.5">
                        <div className="text-xs font-semibold text-[#2A1824]">
                          Rate Your Delivery &amp; Drink Quality
                        </div>
                        <div className="flex items-center gap-1.5">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <button
                              key={s}
                              type="button"
                              onClick={() => setRatingVal(s)}
                              className="cursor-pointer"
                            >
                              <Star
                                className={`w-4 h-4 ${
                                  s <= ratingVal
                                    ? 'fill-[#E11D74] text-[#E11D74]'
                                    : 'text-[#D6B4C6]'
                                }`}
                              />
                            </button>
                          ))}
                        </div>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={ratingComment}
                            onChange={(e) => setRatingComment(e.target.value)}
                            placeholder="Comment on taste, temperature, packaging, or rider..."
                            className="flex-1 px-3 py-2 rounded-lg border border-[#F3D1E2] text-xs"
                          />
                          <button
                            type="button"
                            onClick={async () => {
                              await onRateOrder(activeOrder.id, ratingVal, ratingComment);
                              setRatingComment('');
                            }}
                            className="px-4 py-2 rounded-lg bg-[#E11D74] text-white text-xs font-semibold cursor-pointer"
                          >
                            Submit Rating
                          </button>
                        </div>
                      </div>
                    )}

                    {activeOrder.rating && (
                      <div className="text-xs text-[#5C3A4E]">
                        Rated <span className="font-semibold">{activeOrder.rating}/5</span>
                        {activeOrder.feedbackComment ? ` — "${activeOrder.feedbackComment}"` : ''}
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
