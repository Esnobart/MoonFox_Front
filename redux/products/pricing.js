export function discountOf(product) {
  const percent = product.discountPercent;
  return product.price > 0 && Number.isInteger(percent) && percent > 0 && percent < 100
    ? percent : 0;
}

export function priceCents(product) {
  const cents = Math.round(Number(product.price || 0) * 100);
  return Math.round(cents * (100 - discountOf(product)) / 100);
}

export const formatCents = (cents) => "€" + (cents / 100).toFixed(2);
