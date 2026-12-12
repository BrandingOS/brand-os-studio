/**
 * A name in Latin letters, for addresses and file names.
 *
 * Stripping everything outside a–z turned every Arabic brand into the same
 * address ("-" locally, an empty slug in the database). A rough spelling keeps
 * addresses readable and distinct; it is never shown as the brand's name.
 * `supabase/migrations/…_047_brand_slug_arabic.sql` carries the same table.
 */
const LETTERS: Record<string, string> = {
  ا: 'a', أ: 'a', إ: 'i', آ: 'a', ٱ: 'a', ب: 'b', ت: 't', ث: 'th', ج: 'j', ح: 'h', خ: 'kh', د: 'd', ذ: 'dh', ر: 'r', ز: 'z', س: 's', ش: 'sh',
  ص: 's', ض: 'd', ط: 't', ظ: 'z', ع: 'a', غ: 'gh', ف: 'f', ق: 'q', ك: 'k', ل: 'l', م: 'm', ن: 'n', ه: 'h', و: 'w', ي: 'y', ى: 'a', ة: 'a',
  ء: '', ؤ: 'w', ئ: 'y', پ: 'p', چ: 'ch', ڤ: 'v', گ: 'g',
};

export function latinize(text: string): string {
  return text
    .normalize('NFC')
    .replace(/[ً-ْـ]/g, '')
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[ء-گ]/g, (c) => LETTERS[c] ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}

/** "خبز الدار" → "khbz-aldar". `brand` when nothing in the name can be spelled. */
export function brandSlug(name: string): string {
  return latinize(name).toLowerCase().trim().replace(/[^a-z0-9\s_-]/g, '').replace(/[\s_-]+/g, '-').replace(/^-|-$/g, '') || 'brand';
}
