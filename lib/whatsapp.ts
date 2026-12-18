export function waNumber(): string {
  return process.env.NEXT_PUBLIC_WA_NUMBER || "6281234567899";
}

export function waUrl(message: string): string {
  return `https://wa.me/${waNumber()}?text=${encodeURIComponent(message)}`;
}
