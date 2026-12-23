export type WebDateFieldProps = {
  label: string;
  accessibilityLabel: string;
  value: string;
  max?: string;
  error?: string;
  onChangeText: (value: string) => void;
};

/**
 * Native platforms render their own date picker field; the web build resolves
 * `web-date-field.web.tsx` instead.
 */
export function WebDateField(_props: WebDateFieldProps) {
  return null;
}
