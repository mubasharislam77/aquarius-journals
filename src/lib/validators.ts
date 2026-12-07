export function isValidOrcid(value: string) {
  const m = value.trim().match(/^(\d{4})-(\d{4})-(\d{4})-(\d{3}[\dX])$/);
  if (!m) return false;
  const digits = m.slice(1).join("");
  let total = 0;
  for (const ch of digits.slice(0, 15)) total = (total + Number(ch)) * 2;
  const result = (12 - (total % 11)) % 11;
  return digits[15] === (result === 10 ? "X" : String(result));
}

export function isValidIssn(value: string) {
  const m = value.trim().toUpperCase().match(/^(\d{4})-(\d{3})([\dX])$/);
  if (!m) return false;
  const digits = (m[1] + m[2]).split("").map(Number);
  const sum = digits.reduce((acc, d, i) => acc + d * (8 - i), 0);
  const check = (11 - (sum % 11)) % 11;
  return m[3] === (check === 10 ? "X" : String(check));
}

export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
