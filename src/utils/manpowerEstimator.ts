import type { ImpactLevel } from '../types';

export function estimateManpower(impactLevel: ImpactLevel, requiresRoadClosure: boolean): string {
  const base = impactLevel === 'High' ? 12 : impactLevel === 'Medium' ? 6 : 3;
  const total = requiresRoadClosure ? base + 4 : base;
  const traffic = Math.ceil(total / 2);
  const crowd = Math.floor(total / 2);
  return `${total} personnel (${traffic} safety patrol + ${crowd} crowd management${requiresRoadClosure ? ' + 4 safety crew' : ''})`;
}
