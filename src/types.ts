export type CategoryId =
  | "Kirana"
  | "Chai"
  | "Cold drink"
  | "Masala"
  | "Sabun"
  | "Personal"
  | "Baby"
  | "Pooja"
  | "Cosmetic"
  | "Other";

export type PaymentMode = "Cash" | "UPI" | "Udhaar";

export type TabId = "aaj" | "bill" | "ginti" | "udhaar" | "stock" | "kaise";

export interface Product {
  id: string;
  name: string;
  brand: string;
  category: CategoryId;
  unit: string;
  salesPrice: number;
  purchasePrice: number;
  stock: number;
  openingStock: number;
  receivedToday: number;
  lowThreshold: number;
  expiryDate?: string; // YYYY-MM-DD
  photoUrl?: string; // custom uploaded camera/gallery photo (data URL)
  size?: string; // pack size, e.g. "100 ml" / "50 g" / "1 pc"
  isDemoPhoto?: boolean;
  fastMoving?: boolean;
  allowHalf?: boolean;
  aliases?: string[];
  badgeHint?: string; // short 2-3 char visual monogram
}

export interface BillLine {
  lineId: string;
  productId: string;
  name: string;
  brand: string;
  unit: string;
  quantity: number;
  salesPrice: number; // editable per bill line (can be below MRP)
  purchasePrice: number; // cost price for profit calculation
  source: "manual" | "voice" | "camera";
  heardText?: string;
}

export interface UnmatchedVoiceLine {
  id: string;
  heardText: string;
  quantity: number;
}

export interface Bill {
  id: string;
  billNo: number;
  createdAt: string; // ISO string
  paymentMode: PaymentMode;
  customerId?: string;
  customerName?: string;
  lines: BillLine[];
  totalSales: number;
  totalCost: number;
  totalProfit: number;
}

export interface KhataEntry {
  id: string;
  date: string; // ISO string
  type: "udhaar" | "jama";
  amount: number;
  note: string;
  mode?: "Cash" | "UPI";
  billNo?: number;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  village: string;
  balance: number; // positive = pending udhaar to receive
  entries: KhataEntry[];
}

export interface GintiEntry {
  date: string; // YYYY-MM-DD
  savedAt: string; // ISO
  items: Array<{
    productId: string;
    name: string;
    opening: number;
    received: number;
    counted: number;
    soldTotal: number;
    billedToday: number;
    extraSold: number;
    extraProfit: number;
  }>;
  totalExtraUnits: number;
  totalExtraSales: number;
  totalExtraProfit: number;
}

export interface ShopState {
  shopName: string;
  ownerName: string;
  products: Product[];
  bills: Bill[];
  customers: Customer[];
  gintiHistory: GintiEntry[];
  nextBillNo: number;
  draftGinti: Record<string, number>;
}
