export function formatCurrency(cents: number) {
  return new Intl.NumberFormat("en-US", {
    currency: "USD",
    maximumFractionDigits: 0,
    style: "currency",
  }).format(cents / 100);
}

export function formatDate(date: Date | null) {
  if (!date) {
    return "Not set";
  }

  return new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatDateInputValue(date: Date | null) {
  return date?.toISOString().slice(0, 10);
}

export function formatMoneyInputValue(cents: number) {
  return (cents / 100).toFixed(2);
}

export function formatHours(value: number) {
  return `${value.toLocaleString("en-US")} hours`;
}

export function formatRoundedHours(value: number) {
  return `${Math.round(value).toLocaleString("en-US")} hrs`;
}

export function formatPercent(value: number) {
  return `${Math.round(value).toLocaleString("en-US")}%`;
}

export function formatDecimalPercent(value: number) {
  return `${value.toLocaleString("en-US", { maximumFractionDigits: 1, minimumFractionDigits: 1 })}%`;
}

export function formatWeeks(value: number) {
  return `${value.toLocaleString("en-US", { maximumFractionDigits: 1, minimumFractionDigits: 1 })} weeks`;
}

export function formatWeightKg(value: number) {
  return `${value.toLocaleString("en-US")} kg`;
}
