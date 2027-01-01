export function formatCurrency(value: number, currency = 'USD') {
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency,
      maximumFractionDigits: 2
    }).format(value);
  } catch {
    // Intl throws on malformed codes, which older versions of the app could save.
    return `${currency} ${value.toFixed(2)}`;
  }
}

export function formatPercent(value: number) {
  return `${value.toFixed(1)}%`;
}

export function titleCase(value: string) {
  return value
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}
