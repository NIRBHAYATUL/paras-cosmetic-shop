import type { ShopState } from "../types";

/**
 * App khaali shuru hota hai — koi item, bill, grahak ya total pehle se nahi.
 * Dukaandaar khud item jodta hai, uske baad bill, udhaar aur ginti chalti hai.
 */
export function buildEmptyShopState(): ShopState {
  return {
    shopName: "Bahu Beti Cosmetics",
    ownerName: "",
    products: [],
    bills: [],
    customers: [],
    gintiHistory: [],
    nextBillNo: 1,
    draftGinti: {},
  };
}
