export function whatsappUrl(phone: string, message: string): string | null {
  let digits = phone.replace(/\D/g, "");
  if (digits.length === 9 && digits.startsWith("7")) digits = `967${digits}`;
  if (digits.length < 8) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function smsUrl(phone: string, message: string): string | null {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 7) return null;
  return `sms:${digits}?body=${encodeURIComponent(message)}`;
}
