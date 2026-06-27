export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}

export function requiredText(formData: FormData, key: string, label = key) {
  const value = formData.get(key)?.toString().trim();

  if (!value) {
    throw new ValidationError(`${label} is required.`);
  }

  return value;
}

export function optionalText(formData: FormData, key: string) {
  const value = formData.get(key)?.toString().trim();
  return value ? value : null;
}

export function parseInteger(formData: FormData, key: string, label = key, min = 0, max?: number) {
  const rawValue = requiredText(formData, key, label);
  const value = Number.parseInt(rawValue, 10);

  if (!Number.isFinite(value) || value < min || (max !== undefined && value > max)) {
    const range = max === undefined ? `at least ${min}` : `between ${min} and ${max}`;
    throw new ValidationError(`${label} must be ${range}.`);
  }

  return value;
}

export function parseNumber(formData: FormData, key: string, label = key, min = 0) {
  const rawValue = requiredText(formData, key, label);
  const value = Number.parseFloat(rawValue.replace(/,/g, ""));

  if (!Number.isFinite(value) || value < min) {
    throw new ValidationError(`${label} must be at least ${min}.`);
  }

  return value;
}

export function parseMoneyCents(formData: FormData, key: string, label = key) {
  return Math.round(parseNumber(formData, key, label, 0) * 100);
}

export function parseOptionalDate(formData: FormData, key: string, label = key) {
  const value = optionalText(formData, key);

  if (!value) {
    return null;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  if (Number.isNaN(date.getTime())) {
    throw new ValidationError(`${label} must be a valid date.`);
  }

  return date;
}

export function parseEnumValue<T extends string>(
  formData: FormData,
  key: string,
  values: readonly T[],
  label = key,
) {
  const value = requiredText(formData, key, label);

  if (!values.includes(value as T)) {
    throw new ValidationError(`${label} is invalid.`);
  }

  return value as T;
}

export function messageFromError(error: unknown) {
  if (error instanceof ValidationError) {
    return error.message;
  }

  return "The request could not be completed. Please review the form and try again.";
}
