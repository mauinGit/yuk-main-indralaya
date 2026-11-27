/** "Merajut Bareng: Gantungan Kunci!" → "merajut-bareng-gantungan-kunci" */
export function slugify(input: string, max = 60) {
  const slug = input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " dan ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, max)
    .replace(/-+$/g, "");
  return slug || "kegiatan";
}

export const randomSuffix = () => Math.random().toString(36).slice(2, 6);
