import type { Offer } from '../model';
import { ProducerPlanCard } from './ProducerPlanCard';

export function OfferCard({ offer, width }: { offer: Offer; width: number }) {
  return <ProducerPlanCard offer={offer} width={width} />;
}
