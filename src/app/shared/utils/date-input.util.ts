/** Convierte ISO (yyyy-MM-dd) a texto dd/mm/yyyy para el usuario. */
export function isoToDateInputEs(iso: string | undefined | null): string {
  if (!iso?.trim()) {
    return '';
  }
  const part = iso.trim().slice(0, 10);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(part);
  if (!match) {
    return '';
  }
  const [, year, month, day] = match;
  return `${day}/${month}/${year}`;
}

/** Parsea dd/mm/yyyy (también d/m/yyyy) a Date local o null si es inválida. */
export function parseDateInputEs(value: string): Date | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(trimmed);
  if (!match) {
    return null;
  }
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

/** Date → ISO yyyy-MM-dd (API). */
export function isoDateFromDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Fecha de hoy en ISO yyyy-MM-dd. */
export function todayIsoDate(): string {
  return isoDateFromDate(new Date());
}

/** Aplica máscara dd/mm/yyyy mientras el usuario escribe. */
export function maskDateInputEs(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) {
    return digits;
  }
  if (digits.length <= 4) {
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}
