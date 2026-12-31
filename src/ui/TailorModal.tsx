import { getShopById, resolveShopStock } from '@/data/shops';
import { useI18n } from '@/i18n/useI18n';
import { useGameStore } from '@/store/gameStore';
import { VisualShopModal } from './VisualShopModal';

/**
 * Registry-driven vendor modal mounting any registered shop (`tailor`, future `shadow_fence`, etc.)
 * through the unified VisualShopModal shell.
 */
export function TailorModal() {
  const { t } = useI18n();
  const activeModal = useGameStore((s) => s.activeModal);
  const activeShopId = useGameStore((s) => s.activeShopId);
  const debugShopAll = useGameStore((s) => s.debugShopAll);
  const packs = useGameStore((s) => s.packs);
  const openModal = useGameStore((s) => s.openModal);

  const isOpen = activeModal === 'shop' || activeModal === 'tailor';
  const shop = getShopById(activeShopId ?? 'tailor');
  if (!isOpen || !shop) return null;

  const baseTitle = t(shop.titleKey);
  const showDevTag = Boolean(shop.supportsDebugAll && debugShopAll);
  void packs;
  const hasDyeDiscount = Boolean(
    shop.dyeDiscountFact &&
      shop.discountedDyeCost !== undefined &&
      useGameStore.getState().getLiveFacts()[shop.dyeDiscountFact] === true,
  );
  const effectiveDyeCost = hasDyeDiscount ? shop.discountedDyeCost : shop.dyeCost;

  return (
    <VisualShopModal
      open={isOpen}
      onClose={() => openModal(null)}
      title={showDevTag ? `${baseTitle} [DEV ALL]` : baseTitle}
      greeting={shop.greetingKey ? t(shop.greetingKey) : undefined}
      stockIds={resolveShopStock(shop, debugShopAll)}
      enableDyeVat={shop.enableDyeVat}
      dyeCost={effectiveDyeCost}
      allowedOutfitDyeIndices={
        showDevTag ? undefined : shop.allowedOutfitDyeIndices
      }
      allowedCloakDyeIndices={
        showDevTag ? undefined : shop.allowedCloakDyeIndices
      }
    />
  );
}
