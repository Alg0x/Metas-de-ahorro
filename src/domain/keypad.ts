/**
 * Pure reducer behind the in-app numeric keypad.
 * Appends a digit/token to the raw amount string, allowing at most 2 decimals
 * and never producing leading zeros or absurdly long numbers.
 */
export function appendKeypadToken(value: string, rawToken: string): string {
  if (rawToken === '.') {
    if (value.includes('.')) return value;
    return value === '' ? '0.' : `${value}.`;
  }

  let token = rawToken;
  if (value.includes('.')) {
    const room = 2 - value.split('.')[1].length;
    if (room <= 0) return value;
    token = token.slice(0, room);
  }

  const onlyZeros = /^0+$/.test(token);
  if (value === '' || value === '0') {
    return onlyZeros ? '0' : token;
  }

  const candidate = `${value}${token}`;
  return candidate.replace('.', '').length > 11 ? value : candidate;
}
