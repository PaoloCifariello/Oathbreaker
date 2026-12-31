import { DEBUG_ALL_SHOP_STOCK, TAILOR_SHOP_STOCK } from '@/data/items';

export interface ShopDefinition {
  id: string;
  packId: string;
  titleKey: string;
  greetingKey?: string;
  stockIds: string[];
  enableDyeVat?: boolean;
  dyeCost?: number;
  /** Optional blackboard boolean fact that reduces dyeCost to discountedDyeCost */
  dyeDiscountFact?: string;
  discountedDyeCost?: number;
  /** Optional curated subset of OUTFIT_RAMPS indices for regional dyers (undefined = all) */
  allowedOutfitDyeIndices?: number[];
  /** Optional curated subset of CLOAK_RAMPS indices for regional dyers (undefined = all) */
  allowedCloakDyeIndices?: number[];
  /** If true, respects dev `debugShopAll` toggle for full wardrobe try-on */
  supportsDebugAll?: boolean;
}

const shopMap = new Map<string, ShopDefinition>();

export function registerShop(packId: string, shop: Omit<ShopDefinition, 'packId'>): void {
  shopMap.set(shop.id, { ...shop, packId });
}

export function getShopById(shopId: string): ShopDefinition | undefined {
  return shopMap.get(shopId);
}

export function getAllRegisteredShops(): ShopDefinition[] {
  return Array.from(shopMap.values());
}

export function hasRegisteredShop(shopId: string): boolean {
  return shopMap.has(shopId);
}

export function resolveShopStock(shop: ShopDefinition, debugShopAll: boolean): string[] {
  if (shop.supportsDebugAll && debugShopAll) {
    return DEBUG_ALL_SHOP_STOCK;
  }
  return shop.stockIds;
}

// Register Alderbrook's default Tailor & Outfitter shop (Corin)
registerShop('pack-alderbrook', {
  id: 'tailor',
  titleKey: 'shop.corin.title',
  greetingKey: 'shop.corin.greeting',
  stockIds: TAILOR_SHOP_STOCK,
  enableDyeVat: true,
  dyeCost: 12,
  // Corin stocks the classic grounded Alderbrook dyes (0..7 outfits, 0..3 cloaks)
  allowedOutfitDyeIndices: [0, 1, 2, 3, 4, 5, 6, 7],
  allowedCloakDyeIndices: [0, 1, 2, 3],
  supportsDebugAll: true,
});
