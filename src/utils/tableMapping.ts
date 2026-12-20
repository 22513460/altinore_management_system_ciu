export interface TableOption {
  value: string;
  label: string;
}

export const TABLE_OPTIONS: readonly TableOption[] = [
  { value: 'm1', label: 'Table 1' },
  { value: 'm2', label: 'Table 2' },
  { value: 'm3', label: 'Table 3' },
  { value: 'm4', label: 'Table 4' },
  { value: 'm5', label: 'Table 5' },
  { value: 'm6', label: 'Table 6' },
  { value: 'm8', label: 'Table 8' },
  { value: 'm9', label: 'Table 9' },
  { value: 'm10', label: 'Table 10' },
  { value: 'm12', label: 'Table 12' },
  { value: 'm13', label: 'Table 13' },
  { value: 'm14', label: 'Table 14' },
  { value: 'TW', label: 'Takeaway' },
] as const;

export type ValidTableCode = (typeof TABLE_OPTIONS)[number]['value'];

const VALID_CODE_SET = new Set<string>(TABLE_OPTIONS.map((t) => t.value));
const CODE_TO_LABEL_MAP = new Map<string, string>(TABLE_OPTIONS.map((t) => [t.value, t.label]));
const LABEL_TO_CODE_MAP = new Map<string, string>(
  TABLE_OPTIONS.map((t) => [t.label.toLowerCase(), t.value])
);

/**
 * Validates that a string is an exact valid database table code.
 * (e.g. 'm1', 'm2', ..., 'm14', 'TW').
 */
export function isValidTableCode(code: unknown): code is ValidTableCode {
  return typeof code === 'string' && VALID_CODE_SET.has(code);
}

/**
 * Converts a database table code (e.g. 'm8', 'TW', 'm12') into its human-readable display label ('Table 8', 'Takeaway', 'Table 12').
 * Also gracefully handles legacy labels if encountered.
 */
export function getTableLabel(tableCodeOrLabel: string | null | undefined): string {
  if (!tableCodeOrLabel) return '';
  const fromCode = CODE_TO_LABEL_MAP.get(tableCodeOrLabel);
  if (fromCode) return fromCode;
  const fromLabel = LABEL_TO_CODE_MAP.get(tableCodeOrLabel.toLowerCase());
  if (fromLabel) {
    const label = CODE_TO_LABEL_MAP.get(fromLabel);
    if (label) return label;
  }
  return tableCodeOrLabel;
}

/**
 * Converts a display label or code into the canonical database table code (e.g. 'Table 8' -> 'm8', 'Takeaway' -> 'TW').
 * Returns null if not valid.
 */
export function getTableCode(labelOrCode: string | null | undefined): string | null {
  if (!labelOrCode) return null;
  if (VALID_CODE_SET.has(labelOrCode)) return labelOrCode;
  const fromLabel = LABEL_TO_CODE_MAP.get(labelOrCode.trim().toLowerCase());
  if (fromLabel) return fromLabel;
  return null;
}

/**
 * Checks if a table code or label represents a Takeaway order.
 */
export function isTakeawayTable(tableCodeOrLabel: string | null | undefined): boolean {
  if (!tableCodeOrLabel) return false;
  return tableCodeOrLabel === 'TW' || tableCodeOrLabel.toLowerCase() === 'takeaway';
}
