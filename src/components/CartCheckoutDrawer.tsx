import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Minus,
  PackageCheck,
  Plus,
  Star,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import {
  DELIVERY_FEE_PKR,
  FREE_DELIVERY_THRESHOLD_PKR,
  formatPkr,
} from '../data/seedData.ts';
import type {
  Branch,
  CartItem,
  CouponCode,
  CustomerProfile,
  Order,
  PaymentMethod,
} from '../types.ts';
import { DrinkImage } from './BrandArtwork.tsx';

interface CartCheckoutDrawerProps {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  branches: Branch[];
  coupons: CouponCode[];
  customer: CustomerProfile | null;
  orders: Order[];
  onUpdateQty: (cartId: string, delta: number) => void;
  onRemoveItem: (cartId: string) => void;
  onPlaceOrder: (payload: {
    customerName: string;
    customerPhone: string;
    branchId: string;
    fulfillmentType: 'Delivery' | 'Pickup';
    deliveryAddress: string;
    paymentMethod: PaymentMethod;
    couponCode?: string;
  }) => Promise<Order>;
  onCancelOrder: (orderId: string, reason: string) => Promise<void>;
  onRateOrder: (orderId: string, rating: number, comment: string) => Promise<void>;
}

export function CartCheckoutDrawer({
  open,
  onClose,
  cart,
  branches,
  coupons,
  customer,
  orders,
  onUpdateQty,
  onRemoveItem,
  onPlaceOrder,
  onCancelOrder,
  onRateOrder,
}: CartCheckoutDrawerProps) {
  const [tab, setTab] = useState<'bag' | 'track'>('bag');
  const [customerName, setCustomerName] = useState(customer?.fullName || '');
  const [customerPhone, setCustomerPhone] = useState(customer?.phone || '');
  const [branchId, setBranchId] = useState(branches[0]?.id || 'br-lhr');
  const [fulfillmentType, setFulfillmentType] = useState<'Delivery' | 'Pickup'>('Delivery');
  const [deliveryAddress, setDeliveryAddress] = useState(customer?.location || '');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash on Delivery');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<CouponCode | null>(null);
  const [couponMessage, setCouponMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastPlacedOrder, setLastPlacedOrder] = useState<Order | null>(null);

  const [ratingTargetId, setRatingTargetId] = useState<string | null>(null);
  const [ratingValue, setRatingValue] = useState(5);
  const [ratingComment, setRatingComment] = useState('');

  const subtotalPkr = useMemo(
    () => cart.reduce((sum, item) => sum + item.unitPricePkr * item.quantity, 0),
    [cart]
  );

  const discountPkr = useMemo(() => {
    if (!appliedCoupon || subtotalPkr < appliedCoupon.minOrderPkr) return 0;
    return Math.round((subtotalPkr * appliedCoupon.discountPercent) / 100);
  }, [appliedCoupon, subtotalPkr]);

  const deliveryFeePkr =
    fulfillmentType === 'Pickup' || subtotalPkr - discountPkr >= FREE_DELIVERY_THRESHOLD_PKR || cart.length === 0
      ? 0
      : DELIVERY_FEE_PKR;

  const totalPkr = Math.max(0, subtotalPkr - discountPkr + deliveryFeePkr);

  if (!open) return null;

  const handleApplyCoupon = () => {
    const found = coupons.find(
      (c) => c.code.toUpperCase() === couponInput.trim().toUpperCase() && c.active
    );
    if (!found) {
      setAppliedCoupon(null);
      setCouponMessage('Coupon not found or inactive. Try BARBIE15 or CLOUD10.');
      return;
    }
    if (subtotalPkr < found.minOrderPkr) {
      setAppliedCoupon(null);
      setCouponMessage(`Minimum order of ${formatPkr(found.minOrderPkr)} required for ${found.code}.`);
      return;
    }
    setAppliedCoupon(found);
    setCouponMessage(`${found.code} applied (${found.discountPercent}% off).`);
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const created = await onPlaceOrder({
        customerName: customerName || customer?.fullName || 'Guest Customer',
        customerPhone: customerPhone || customer?.phone || '+92 300 0000000',
        branchId,
        fulfillmentType,
        deliveryAddress,
        paymentMethod,
        couponCode: appliedCoupon?.code,
      });
      setLastPlacedOrder(created);
      setAppliedCoupon(null);
      setCouponInput('');
      setTab('track');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to place order.');
    } finally {
      setSubmitting(false);
    }
  };

  const progressSteps = ['Received', 'Confirmed', 'Preparing', 'Ready', 'Out for delivery', 'Completed'];

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#2A1824]/40 backdrop-blur-xs">
      <div className="w-full max-w-lg bg-[#FFF9FC] h-full flex flex-col border-l border-[#F3D1E2] shadow-2xl">
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-[#F3D1E2] bg-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('bag')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                tab === 'bag'
                  ? 'bg-[#E11D74] text-white'
                  : 'bg-[#FDF2F7] text-[#5C3A4E]'
              }`}
            >
              Order Bag ({cart.reduce((s, i) => s + i.quantity, 0)})
            </button>
            <button
              type="button"
              onClick={() => setTab('track')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                tab === 'track'
                  ? 'bg-[#E11D74] text-white'
                  : 'bg-[#FDF2F7] text-[#5C3A4E]'
              }`}
            >
              Track Orders ({orders.length})
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="p-2 rounded-lg text-[#5C3A4E] hover:bg-[#FDF2F7] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {tab === 'bag' && (
            <>
              {cart.length === 0 ? (
                <div className="py-16 text-center">
                  <p className="font-editorial text-xl text-[#2A1824] mb-2">
                    Your CloudPour bag is empty
                  </p>
                  <p className="text-sm text-[#6B4A5D] mb-6">
                    Explore our signature lattes or craft a custom drink in the Studio.
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-5 py-2.5 rounded-xl bg-[#E11D74] text-white text-sm font-medium cursor-pointer"
                  >
                    Browse Menu
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmitOrder} className="space-y-6">
                  {/* Items */}
                  <div className="space-y-3">
                    {cart.map((item) => (
                      <div
                        key={item.cartId}
                        className="bg-white border border-[#F3D1E2] rounded-xl p-3.5 flex gap-3.5 items-center"
                      >
                        <div className="w-16 h-16 rounded-lg overflow-hidden shrink-0 border border-[#F3D1E2]">
                          <DrinkImage src={item.image} alt={item.name} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="text-sm font-semibold text-[#2A1824] truncate">
                              {item.name}
                            </h4>
                            <button
                              type="button"
                              onClick={() => onRemoveItem(item.cartId)}
                              aria-label={`Remove ${item.name}`}
                              className="text-[#8B6378] hover:text-[#E11D74] cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                          <p className="text-[11px] text-[#6B4A5D] mt-0.5 truncate">
                            {item.customization.size} · {item.customization.milk} · {item.customization.sugar}
                          </p>
                          <div className="flex items-center justify-between mt-2">
                            <div className="inline-flex items-center gap-2 border border-[#F3D1E2] rounded-lg px-1.5 py-0.5 bg-[#FFF9FC]">
                              <button
                                type="button"
                                onClick={() => onUpdateQty(item.cartId, -1)}
                                className="p-1 text-[#5C3A4E] cursor-pointer"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="font-mono tabular-nums text-xs font-semibold px-1">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => onUpdateQty(item.cartId, 1)}
                                className="p-1 text-[#5C3A4E] cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                            <span className="font-mono tabular-nums text-sm font-semibold text-[#2A1824]">
                              {formatPkr(item.unitPricePkr * item.quantity)}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Coupon Code */}
                  <div className="bg-white border border-[#F3D1E2] rounded-xl p-4">
                    <label className="block text-xs font-semibold text-[#2A1824] mb-2">
                      Promo Code (Try BARBIE15 or CLOUD10)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        placeholder="Enter code"
                        className="flex-1 px-3 py-2 rounded-lg border border-[#F3D1E2] bg-[#FFF9FC] text-xs uppercase font-mono"
                      />
                      <button
                        type="button"
                        onClick={handleApplyCoupon}
                        className="px-4 py-2 rounded-lg border border-[#E11D74] text-[#E11D74] text-xs font-semibold hover:bg-[#FDF2F7] cursor-pointer"
                      >
                        Apply
                      </button>
                    </div>
                    {couponMessage && (
                      <p className="text-[11px] text-[#5C3A4E] mt-1.5">{couponMessage}</p>
                    )}
                  </div>

                  {/* Delivery / Pickup & Branch */}
                  <div className="bg-white border border-[#F3D1E2] rounded-xl p-4 space-y-3.5">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setFulfillmentType('Delivery')}
                        className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                          fulfillmentType === 'Delivery'
                            ? 'bg-[#E11D74] text-white border-[#E11D74]'
                            : 'bg-[#FFF9FC] text-[#5C3A4E] border-[#F3D1E2]'
                        }`}
                      >
                        <Truck className="w-3.5 h-3.5" />
                        <span>Delivery</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setFulfillmentType('Pickup')}
                        className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                          fulfillmentType === 'Pickup'
                            ? 'bg-[#E11D74] text-white border-[#E11D74]'
                            : 'bg-[#FFF9FC] text-[#5C3A4E] border-[#F3D1E2]'
                        }`}
                      >
                        <PackageCheck className="w-3.5 h-3.5" />
                        <span>Branch Pickup</span>
                      </button>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#5C3A4E] mb-1">
                        CloudPour Branch
                      </label>
                      <select
                        value={branchId}
                        onChange={(e) => setBranchId(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-[#F3D1E2] bg-[#FFF9FC] text-xs font-medium"
                      >
                        {branches.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.name} — {b.city}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-[#5C3A4E] mb-1">
                          Full Name
                        </label>
                        <input
                          required
                          type="text"
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          placeholder="Your name"
                          className="w-full px-3 py-2 rounded-lg border border-[#F3D1E2] bg-[#FFF9FC] text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#5C3A4E] mb-1">
                          Phone Number
                        </label>
                        <input
                          required
                          type="tel"
                          value={customerPhone}
                          onChange={(e) => setCustomerPhone(e.target.value)}
                          placeholder="+92 300 0000000"
                          className="w-full px-3 py-2 rounded-lg border border-[#F3D1E2] bg-[#FFF9FC] text-xs"
                        />
                      </div>
                    </div>

                    {fulfillmentType === 'Delivery' && (
                      <div>
                        <label className="block text-xs font-medium text-[#5C3A4E] mb-1">
                          Delivery Address
                        </label>
                        <input
                          required
                          type="text"
                          value={deliveryAddress}
                          onChange={(e) => setDeliveryAddress(e.target.value)}
                          placeholder="House / Street / Sector / City"
                          className="w-full px-3 py-2 rounded-lg border border-[#F3D1E2] bg-[#FFF9FC] text-xs"
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-medium text-[#5C3A4E] mb-1.5">
                        Payment Method
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {(['Cash on Delivery', 'Online Card', 'JazzCash / EasyPaisa'] as PaymentMethod[]).map(
                          (pm) => (
                            <button
                              key={pm}
                              type="button"
                              onClick={() => setPaymentMethod(pm)}
                              className={`py-2 px-2 rounded-lg text-[11px] font-medium border text-center cursor-pointer ${
                                paymentMethod === pm
                                  ? 'bg-[#2A1824] text-white border-[#2A1824]'
                                  : 'bg-[#FFF9FC] text-[#5C3A4E] border-[#F3D1E2]'
                              }`}
                            >
                              {pm}
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Summary */}
                  <div className="bg-white border border-[#F3D1E2] rounded-xl p-4 space-y-2 text-xs">
                    <div className="flex justify-between text-[#5C3A4E]">
                      <span>Subtotal</span>
                      <span className="font-mono tabular-nums">{formatPkr(subtotalPkr)}</span>
                    </div>
                    {discountPkr > 0 && (
                      <div className="flex justify-between text-emerald-700">
                        <span>Promo Discount ({appliedCoupon?.code})</span>
                        <span className="font-mono tabular-nums">-{formatPkr(discountPkr)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-[#5C3A4E]">
                      <span>
                        Delivery Fee (Free over {formatPkr(FREE_DELIVERY_THRESHOLD_PKR)})
                      </span>
                      <span className="font-mono tabular-nums">
                        {deliveryFeePkr === 0 ? 'Free' : formatPkr(deliveryFeePkr)}
                      </span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-[#F3D1E2] text-sm font-semibold text-[#2A1824]">
                      <span>Total Payable</span>
                      <span className="font-mono tabular-nums text-[#E11D74]">
                        {formatPkr(totalPkr)}
                      </span>
                    </div>
                  </div>

                  {errorMsg && (
                    <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
                      {errorMsg}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-[#E11D74] hover:bg-[#BE185D] disabled:opacity-50 text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>
                      {submitting ? 'Confirming Order...' : `Confirm Order · ${formatPkr(totalPkr)}`}
                    </span>
                  </button>
                </form>
              )}
            </>
          )}

          {tab === 'track' && (
            <div className="space-y-4">
              {lastPlacedOrder && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                  <div className="text-xs text-emerald-900">
                    <span className="font-semibold block">
                      Order {lastPlacedOrder.id} Confirmed
                    </span>
                    Your barista {lastPlacedOrder.assignedEmployeeName} at{' '}
                    {lastPlacedOrder.branchName} has received your order. Total:{' '}
                    {formatPkr(lastPlacedOrder.totalPkr)}.
                  </div>
                </div>
              )}

              {orders.map((order) => {
                const stepIdx = progressSteps.indexOf(order.status);
                const canCancel = !['Completed', 'Cancelled'].includes(order.status);

                return (
                  <div
                    key={order.id}
                    className="bg-white border border-[#F3D1E2] rounded-xl p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 text-xs font-semibold text-[#2A1824]">
                          <span className="font-mono tabular-nums">{order.id}</span>
                          <span aria-hidden="true">·</span>
                          <span>{order.branchName}</span>
                        </div>
                        <p className="text-[11px] text-[#6B4A5D] mt-0.5">
                          {order.fulfillmentType} · {order.paymentMethod} · Barista:{' '}
                          {order.assignedEmployeeName}
                        </p>
                      </div>
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-1 rounded-md ${
                          order.status === 'Completed'
                            ? 'bg-emerald-50 text-emerald-800'
                            : order.status === 'Cancelled'
                            ? 'bg-red-50 text-red-800'
                            : order.status === 'Pending'
                            ? 'bg-amber-50 text-amber-800'
                            : 'bg-sky-50 text-sky-800'
                        }`}
                      >
                        {order.status}
                      </span>
                    </div>

                    {/* Progress Bar */}
                    {order.status !== 'Cancelled' && (
                      <div className="grid grid-cols-6 gap-1 pt-1">
                        {progressSteps.map((st, idx) => (
                          <div key={st} className="space-y-1">
                            <div
                              className={`h-1.5 rounded-full ${
                                idx <= stepIdx ? 'bg-[#E11D74]' : 'bg-[#F3D1E2]'
                              }`}
                            />
                            <div className="text-[9px] text-[#6B4A5D] truncate text-center">
                              {st}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="text-xs text-[#2A1824] space-y-1 pt-2 border-t border-[#F3D1E2]/70">
                      {order.items.map((it) => (
                        <div key={it.cartId} className="flex justify-between">
                          <span>
                            {it.quantity}× {it.name} ({it.customization.size})
                          </span>
                          <span className="font-mono tabular-nums">
                            {formatPkr(it.unitPricePkr * it.quantity)}
                          </span>
                        </div>
                      ))}
                      <div className="flex justify-between font-semibold pt-1">
                        <span>Total</span>
                        <span className="font-mono tabular-nums text-[#E11D74]">
                          {formatPkr(order.totalPkr)}
                        </span>
                      </div>
                    </div>

                    {order.refundStatus && order.refundStatus !== 'None' && (
                      <p className="text-[11px] text-[#6B4A5D]">
                        Refund Status: <span className="font-semibold">{order.refundStatus}</span>
                      </p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                      {canCancel && (
                        <button
                          type="button"
                          onClick={() =>
                            onCancelOrder(order.id, 'Customer requested cancellation')
                          }
                          className="text-xs text-red-700 hover:underline font-medium cursor-pointer"
                        >
                          Request Cancellation
                        </button>
                      )}

                      {order.status === 'Completed' && !order.rating && (
                        <button
                          type="button"
                          onClick={() =>
                            setRatingTargetId(ratingTargetId === order.id ? null : order.id)
                          }
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#E11D74] hover:underline cursor-pointer"
                        >
                          <Star className="w-3.5 h-3.5" />
                          <span>Rate Beverage &amp; Service</span>
                        </button>
                      )}

                      {order.rating && (
                        <span className="text-xs text-[#5C3A4E]">
                          Rated {order.rating}/5 {order.feedbackComment ? `— "${order.feedbackComment}"` : ''}
                        </span>
                      )}
                    </div>

                    {ratingTargetId === order.id && (
                      <div className="pt-2 border-t border-[#F3D1E2] space-y-2">
                        <div className="flex items-center gap-1.5">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <button
                              key={s}
                              type="button"
                              onClick={() => setRatingValue(s)}
                              className="cursor-pointer"
                            >
                              <Star
                                className={`w-4 h-4 ${
                                  s <= ratingValue
                                    ? 'fill-[#E11D74] text-[#E11D74]'
                                    : 'text-[#D6B4C6]'
                                }`}
                              />
                            </button>
                          ))}
                        </div>
                        <input
                          type="text"
                          value={ratingComment}
                          onChange={(e) => setRatingComment(e.target.value)}
                          placeholder="Share taste, packaging, or delivery feedback..."
                          className="w-full px-3 py-1.5 rounded-lg border border-[#F3D1E2] text-xs"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            await onRateOrder(order.id, ratingValue, ratingComment);
                            setRatingTargetId(null);
                            setRatingComment('');
                          }}
                          className="px-3.5 py-1.5 rounded-lg bg-[#E11D74] text-white text-xs font-medium cursor-pointer"
                        >
                          Submit Rating
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
