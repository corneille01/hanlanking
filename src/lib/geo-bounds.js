/**
 * Emprise du Bénin. Une coordonnée hors de ces bornes est une saisie erronée
 * (position d'un autre pays, valeur par défaut d'un navigateur) : elle est
 * écartée de la carte et refusée à l'enregistrement.
 */
export const BENIN_BOUNDS = {
  minLat: 6.0,
  maxLat: 12.6,
  minLng: 0.7,
  maxLng: 3.95,
};

/** Centre de repli : Porto-Novo, capitale du hanlan. */
export const PORTO_NOVO = [6.4969, 2.6289];

export const isInBenin = (lat, lng) => {
  const latitude = Number(lat);
  const longitude = Number(lng);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return false;
  return (
    latitude >= BENIN_BOUNDS.minLat &&
    latitude <= BENIN_BOUNDS.maxLat &&
    longitude >= BENIN_BOUNDS.minLng &&
    longitude <= BENIN_BOUNDS.maxLng
  );
};

/** Position exploitable d'un professionnel, ou null. */
export const positionOf = (vendor) => {
  if (!isInBenin(vendor?.latitude, vendor?.longitude)) return null;
  return [Number(vendor.latitude), Number(vendor.longitude)];
};