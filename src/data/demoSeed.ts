import type { Bill, Customer, Product, ShopState } from "../types";
import { buildInitialCatalogue } from "./catalogue";

function isoTodayMinusMinutes(minsAgo: number): string {
  const d = new Date();
  d.setMinutes(d.getMinutes() - minsAgo);
  return d.toISOString();
}

function isoDaysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

function makeBill(
  billNo: number,
  minsAgo: number,
  paymentMode: "Cash" | "UPI" | "Udhaar",
  products: Product[],
  picks: Array<{ id: string; qty: number; overridePrice?: number }>,
  customer?: { id: string; name: string }
): Bill {
  const lines = picks
    .map((pick, i) => {
      const p = products.find((item) => item.id === pick.id);
      if (!p) return null;
      return {
        lineId: `seed-${billNo}-${i}`,
        productId: p.id,
        name: p.name,
        brand: p.brand,
        unit: p.unit,
        quantity: pick.qty,
        salesPrice: pick.overridePrice ?? p.salesPrice,
        purchasePrice: p.purchasePrice,
        source: "manual" as const,
      };
    })
    .filter((l): l is NonNullable<typeof l> => Boolean(l));

  const totalSales = Math.round(lines.reduce((s, l) => s + l.salesPrice * l.quantity, 0) * 100) / 100;
  const totalCost = Math.round(lines.reduce((s, l) => s + l.purchasePrice * l.quantity, 0) * 100) / 100;
  const totalProfit = Math.round((totalSales - totalCost) * 100) / 100;

  return {
    id: `bill-seed-${billNo}`,
    billNo,
    createdAt: isoTodayMinusMinutes(minsAgo),
    paymentMode,
    customerId: customer?.id,
    customerName: customer?.name,
    lines,
    totalSales,
    totalCost,
    totalProfit,
  };
}

export function buildDemoShopState(): ShopState {
  const products = buildInitialCatalogue();

  // Sample Bihar village customers with realistic pending balances
  const customers: Customer[] = [
    {
      id: "c-ramesh",
      name: "Ramesh Yadav",
      phone: "98350 11204",
      village: "Ward 4",
      balance: 635,
      entries: [
        { id: "k-1", date: isoDaysAgo(6), type: "udhaar", amount: 890, note: "Ration saman (atta, tel, dal)", billNo: 94 },
        { id: "k-2", date: isoDaysAgo(3), type: "jama", amount: 500, note: "Cash jama kiya", mode: "Cash" },
        { id: "k-3", date: isoTodayMinusMinutes(145), type: "udhaar", amount: 245, note: "Bill #103 saman", billNo: 103 },
      ],
    },
    {
      id: "c-sunita",
      name: "Sunita Devi",
      phone: "99341 44509",
      village: "Bazaar Tola",
      balance: 420,
      entries: [
        { id: "k-4", date: isoDaysAgo(5), type: "udhaar", amount: 520, note: "Cosmetic + sabun", billNo: 96 },
        { id: "k-5", date: isoDaysAgo(2), type: "jama", amount: 100, note: "UPI jama", mode: "UPI" },
      ],
    },
    {
      id: "c-manoj",
      name: "Manoj Mahto",
      phone: "94312 78015",
      village: "Dakshin Tola",
      balance: 1180,
      entries: [
        { id: "k-6", date: isoDaysAgo(9), type: "udhaar", amount: 1680, note: "Mahine ka kirana", billNo: 89 },
        { id: "k-7", date: isoDaysAgo(4), type: "jama", amount: 500, note: "Cash jama", mode: "Cash" },
      ],
    },
    {
      id: "c-guddu",
      name: "Guddu Paswan",
      phone: "87091 33412",
      village: "Station Road",
      balance: 275,
      entries: [
        { id: "k-8", date: isoDaysAgo(2), type: "udhaar", amount: 275, note: "Chai, biscuit, maggi", billNo: 99 },
      ],
    },
    {
      id: "c-rekha",
      name: "Rekha Verma",
      phone: "91220 55670",
      village: "Ward 2",
      balance: 310,
      entries: [
        { id: "k-9", date: isoDaysAgo(4), type: "udhaar", amount: 310, note: "Baby diaper + soap", billNo: 97 },
      ],
    },
    {
      id: "c-sanjay",
      name: "Sanjay Jha",
      phone: "98014 66201",
      village: "Mandir Gali",
      balance: 0,
      entries: [
        { id: "k-10", date: isoDaysAgo(7), type: "udhaar", amount: 450, note: "Pooja + kirana", billNo: 92 },
        { id: "k-11", date: isoDaysAgo(2), type: "jama", amount: 450, note: "Pura hisaab chuka diya", mode: "UPI" },
      ],
    },
    {
      id: "c-babli",
      name: "Babli Kumari",
      phone: "79034 90211",
      village: "Ward 5",
      balance: 185,
      entries: [
        { id: "k-12", date: isoDaysAgo(1), type: "udhaar", amount: 185, note: "Cream, bindi, chudi", billNo: 100 },
      ],
    },
    {
      id: "c-pappu",
      name: "Pappu Mandal",
      phone: "95702 18423",
      village: "Nahar Paar",
      balance: 530,
      entries: [
        { id: "k-13", date: isoDaysAgo(3), type: "udhaar", amount: 530, note: "Tel, chawal, masala", billNo: 98 },
      ],
    },
  ];

  // Sample bills recorded earlier today so Aaj and Ginti have realistic numbers immediately
  const bills: Bill[] = [
    makeBill(101, 220, "Cash", products, [
      { id: "p002", qty: 2 }, // Aashirvaad Atta 1kg
      { id: "p011", qty: 1 }, // Cheeni 1kg
      { id: "p012", qty: 1 }, // Tata Salt
      { id: "p030", qty: 2 }, // Chai Patti ₹10
    ]),
    makeBill(102, 180, "UPI", products, [
      { id: "p063", qty: 1, overridePrice: 150 }, // Fortune Sarso Tel (₹5 kam diya)
      { id: "p033", qty: 3 }, // Parle-G ₹5
      { id: "p040", qty: 2 }, // Maggi ₹14
      { id: "p085", qty: 2 }, // Lifebuoy
    ]),
    makeBill(
      103,
      145,
      "Udhaar",
      products,
      [
        { id: "p095", qty: 4 }, // Surf Excel ₹10
        { id: "p091", qty: 2 }, // Rin Bar ₹10
        { id: "p109", qty: 6 }, // Clinic Plus ₹1
        { id: "p135", qty: 2 }, // Agarbatti ₹10
        { id: "p138", qty: 2 }, // Maachis
        { id: "p007", qty: 1 }, // Toor Dal 1kg
      ],
      { id: "c-ramesh", name: "Ramesh Yadav" }
    ),
    makeBill(104, 65, "Cash", products, [
      { id: "p034", qty: 2 }, // Parle-G ₹10
      { id: "p040", qty: 1 }, // Maggi ₹14
      { id: "p109", qty: 5 }, // Clinic Plus ₹1
      { id: "p135", qty: 1 }, // Agarbatti
    ]),
  ];

  // Pre-seed a few draft Ginti counts where actual stock left is lower than expected (showing extra sold without bill!)
  const draftGinti: Record<string, number> = {
    p002: Math.max(0, (products.find((p) => p.id === "p002")?.stock ?? 18) - 1), // 1 extra atta sold
    p033: Math.max(0, (products.find((p) => p.id === "p033")?.stock ?? 65) - 3), // 3 extra Parle-G
    p109: Math.max(0, (products.find((p) => p.id === "p109")?.stock ?? 120) - 8), // 8 extra shampoo sachets
    p138: Math.max(0, (products.find((p) => p.id === "p138")?.stock ?? 140) - 5), // 5 extra matchboxes
  };

  return {
    shopName: "Sharma Kirana",
    ownerName: "Vikash Sharma",
    products,
    bills,
    customers,
    gintiHistory: [],
    nextBillNo: 105,
    draftGinti,
  };
}
