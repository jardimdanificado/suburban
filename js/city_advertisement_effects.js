export const AD_MEMORY_DURATION = 3 * 1440;

/** Records a commercial advertisement impression while preserving knownAdvertisements expiry. */
export function recordAdvertisementImpression(city, citizen, companyId, { weight = 1, duration = AD_MEMORY_DURATION, now = city?.minute ?? 0 } = {}) {
  if (!citizen || companyId == null) return 0;
  citizen.knownAdvertisements ??= {};
  const expiry = now + duration;
  citizen.knownAdvertisements[companyId] = Math.max(citizen.knownAdvertisements[companyId] || 0, expiry);
  citizen.advertisementStrength ??= {};
  const previous = citizen.advertisementStrength[companyId];
  const decayed = previous && previous.until > now
    ? previous.score * Math.max(0, Math.min(1, (previous.until - now) / duration))
    : 0;
  const nextScore = Math.min(3, decayed + Math.max(.5, Number(weight) || 1));
  citizen.advertisementStrength[companyId] = { score: nextScore, until: Math.max(previous?.until || 0, expiry) };
  return nextScore;
}

/** Returns citizen's active impression strength for a business (0 if unseen or expired). */
export function advertisementImpressionStrength(city, citizen, companyId) {
  if (!citizen || companyId == null) return 0;
  const now = city?.minute ?? 0;
  const knownUntil = citizen.knownAdvertisements?.[companyId] || 0;
  if (knownUntil <= now) return 0;
  const tracked = citizen.advertisementStrength?.[companyId];
  if (tracked && tracked.until > now) {
    const freshness = Math.max(.35, Math.min(1, (tracked.until - now) / AD_MEMORY_DURATION));
    return Math.max(1, tracked.score * freshness);
  }
  return Math.max(.4, Math.min(1, (knownUntil - now) / AD_MEMORY_DURATION));
}

/** Preference score bonus subtracted from distance/cost when choosing advertised businesses. */
export function advertisementPreferenceBonus(city, citizen, companyId, weight = 9) {
  const strength = advertisementImpressionStrength(city, citizen, companyId);
  if (!strength) return 0;
  return weight * (.8 + .55 * Math.min(3, strength));
}
