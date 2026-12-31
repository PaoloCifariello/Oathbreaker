import { DEBUG_ALL_SHOP_STOCK, TAILOR_SHOP_STOCK } from '@/data/items';
import { useI18n } from '@/i18n/useI18n';
import { useGameStore } from '@/store/gameStore';
import { VisualShopModal } from './VisualShopModal';

const DYE_COST = 12;

export function TailorModal() {
  const { t } = useI18n();
  const activeModal = useGameStore((s) => s.activeModal);
  const debugShopAll = useGameStore((s) => s.debugShopAll);
  const openModal = useGameStore((s) => s.openModal);

  return (
    <VisualShopModal
      open={activeModal === 'tailor'}
      onClose={() => openModal(null)}
      title={debugShopAll ? `${t('shop.corin.title')} [DEV ALL]` : t('shop.corin.title')}
      greeting={t('shop.corin.greeting')}
      stockIds={debugShopAll ? DEBUG_ALL_SHOP_STOCK : TAILOR_SHOP_STOCK}
      enableDyeVat
      dyeCost={DYE_COST}
    />
  );
}
