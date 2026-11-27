export type MenuCategory =
  | 'Coffee & Espresso'
  | 'Customised Lattes'
  | 'Hot Chocolate'
  | 'Milkshakes'
  | 'Iced Beverages'
  | 'Seasonal Specials'
  | 'Signature CloudPour';

export type DrinkSize = 'Regular' | 'Grande' | 'Venti';
export type MilkType = 'Whole Dairy' | 'Skim Milk' | 'Lactose-Free' | 'Almond Milk' | 'Oat Milk';
export type SugarLevel = '0% Sugar-Free' | '25% Light' | '50% Balanced' | '75% Classic' | '100% Dreamy';
export type CoffeeStrength = 'Decaf' | 'Mild' | 'Signature' | 'Bold';
export type TemperatureType = 'Hot' | 'Iced' | 'Blended';

export interface NutritionInfo {
  calories: number;
  sugarG: number;
  proteinG: number;
  carbsG: number;
  caffeineMg: number;
  fatG: number;
}

export interface RecipeIngredientUsage {
  inventoryId: string;
  units: number;
}

export interface DrinkItem {
  id: string;
  name: string;
  category: MenuCategory;
  basePricePkr: number;
  description: string;
  image: string;
  tag?: string;
  liquidColor: string;
  foamColor: string;
  defaultTemp: TemperatureType;
  caffeineBaseMg: number;
  nutrition: NutritionInfo;
  ingredients: string[];
  recipeUsage: RecipeIngredientUsage[];
}

export interface DrinkCustomization {
  size: DrinkSize;
  milk: MilkType;
  sugar: SugarLevel;
  strength: CoffeeStrength;
  syrup: string;
  chocolateIntensity: 'None' | 'Light Cocoa' | 'Velvet Milk' | 'Rich Dark';
  whippedCream: boolean;
  foam: 'None' | 'Microfoam' | 'Pink Cloud Foam' | 'Lavender Cold Foam';
  toppings: string[];
  temperature: TemperatureType;
  extraShots: number;
}

export interface CartItem {
  cartId: string;
  drinkId: string;
  name: string;
  image: string;
  customization: DrinkCustomization;
  unitPricePkr: number;
  quantity: number;
  nutrition: NutritionInfo;
  recipeUsage: RecipeIngredientUsage[];
}

export interface CustomerHealthProfile {
  consentGranted: boolean;
  updatedAt?: string;
  concerns: string[];
  allergies: string[];
  notes: string;
}

export interface CustomerProfile {
  id: string;
  fullName: string;
  ageRange: string;
  email: string;
  phone: string;
  location: string;
  preferredBeverages: string[];
  dietaryPreferences: string[];
  loyaltyPoints: number;
  tier: 'Cloud Pearl' | 'Rose Velvet' | 'Unicorn Gold';
  favoriteDrinkIds: string[];
  healthProfile?: CustomerHealthProfile;
  createdAt: string;
}

export type OrderStatus =
  | 'Received'
  | 'Confirmed'
  | 'Preparing'
  | 'Ready'
  | 'Out for delivery'
  | 'Completed'
  | 'Cancelled'
  | 'Pending';

export type PaymentMethod = 'Cash on Delivery' | 'Online Card' | 'JazzCash / EasyPaisa';

export interface Order {
  id: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  branchId: string;
  branchName: string;
  fulfillmentType: 'Delivery' | 'Pickup';
  deliveryAddress?: string;
  paymentMethod: PaymentMethod;
  items: CartItem[];
  subtotalPkr: number;
  discountPkr: number;
  deliveryFeePkr: number;
  totalPkr: number;
  couponCode?: string;
  status: OrderStatus;
  assignedEmployeeId: string;
  assignedEmployeeName: string;
  prepTimeMinutes: number;
  isDelayed?: boolean;
  cancellationReason?: string;
  refundStatus?: 'None' | 'Requested' | 'Processed';
  rating?: number;
  feedbackComment?: string;
  createdAt: string;
  updatedAt: string;
  isSampleData?: boolean;
}

export type StaffRole =
  | 'Business Owner'
  | 'General Manager'
  | 'Branch Manager'
  | 'Supervisor'
  | 'HR Manager'
  | 'Finance Manager'
  | 'Marketing Manager'
  | 'Operations Manager'
  | 'Employee';

export interface Branch {
  id: string;
  name: string;
  city: string;
  address: string;
  phone: string;
  hours: string;
  managerName: string;
  monthlyRentPkr: number;
}

export interface Employee {
  id: string;
  code: string;
  name: string;
  roleTitle: string;
  systemRole: StaffRole;
  department: 'Barista & Service' | 'Operations' | 'HR' | 'Finance' | 'Marketing' | 'Management';
  branchId: string;
  supervisorId?: string;
  shift: string;
  workingHoursPerWeek: number;
  attendanceRate: number;
  leaveBalanceDays: number;
  salaryPkr: number;
  trainingCompletionPct: number;
  orderAccuracyPct: number;
  baseOrdersHandled: number;
  baseCompleted: number;
  baseCancelled: number;
  basePending: number;
  baseDelayed: number;
  baseComplaints: number;
  avgPrepMinutes: number;
  rating: number;
  status: 'Active' | 'On Leave';
}

export interface LeaveRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  days: number;
  reason: string;
  dates: string;
  status: 'Pending' | 'Approved' | 'Rejected';
}

export interface InventoryItem {
  id: string;
  name: string;
  category: 'Coffee & Cocoa' | 'Dairy & Alt-Milk' | 'Sweeteners & Syrups' | 'Toppings & Fruits' | 'Packaging';
  unit: string;
  currentStock: number;
  reorderPoint: number;
  dailyBurnRate: number;
  unitCostPkr: number;
  supplierName: string;
  expiryDate: string;
  wastageUnits: number;
}

export interface ExpenseRecord {
  id: string;
  category:
    | 'Raw Materials'
    | 'Employee Salaries'
    | 'Rent'
    | 'Electricity'
    | 'Packaging'
    | 'Delivery Expenses'
    | 'Marketing Expenses'
    | 'Maintenance'
    | 'Other Operating Costs';
  branchId: string;
  description: string;
  amountPkr: number;
  date: string;
  status: 'Approved' | 'Pending Approval';
}

export interface Campaign {
  id: string;
  name: string;
  channel: 'Instagram & TikTok' | 'In-App Push' | 'WhatsApp VIP' | 'Influencer Collab';
  status: 'Active' | 'Scheduled' | 'Completed';
  spendPkr: number;
  revenueGeneratedPkr: number;
  reach: number;
  conversions: number;
  repeatPurchases: number;
  targetSegment: string;
}

export interface CouponCode {
  code: string;
  discountPercent: number;
  minOrderPkr: number;
  active: boolean;
  description: string;
  usesCount: number;
}

export interface CustomerFeedback {
  id: string;
  customerName: string;
  orderId: string;
  branchId: string;
  rating: number;
  comment: string;
  category:
    | 'Taste'
    | 'Quality'
    | 'Pricing'
    | 'Packaging'
    | 'Delivery'
    | 'Customer Service'
    | 'Product Suggestions';
  sentiment: 'Positive' | 'Neutral' | 'Attention Needed';
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorRole: string;
  action: string;
  module: string;
  detail: string;
  timestamp: string;
}

export type DashboardModule =
  | 'kpis'
  | 'team-progress'
  | 'operations'
  | 'forecast'
  | 'consumer-behaviour'
  | 'accounting-finance'
  | 'hr'
  | 'inventory'
  | 'marketing'
  | 'admin';

export interface RolePermissionMap {
  [role: string]: DashboardModule[];
}
