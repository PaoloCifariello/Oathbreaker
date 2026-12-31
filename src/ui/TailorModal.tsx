import { TAILOR_SHOP_STOCK } from '@/data/items';
import { useI18n } from '@/i18n/useI18n';
import { useGameStore } from '@/store/gameStore';
import { VisualShopModal } from './VisualShopModal';

const DYE_COST = 12;

export function TailorModal() {
  const { t } = useI18n();
  const activeModal = useGameStore((s) => s.activeModal);
  const openModal = useGameStore((s) => s.openModal);

  return (
    <VisualShopModal
      open={activeModal === 'tailor'}
      onClose={() => openModal(null)}
      title={t('shop.corin.title')}
      greeting={t('shop.corin.greeting')}
      stockIds={TAILOR_SHOP_STOCK}
      enableDyeVat
      dyeCost={DYE_COST}
    />
  );
}
