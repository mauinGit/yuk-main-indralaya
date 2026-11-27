import { Languages, Palette, PartyPopper, Sparkles, Spool, Target, type LucideProps } from "lucide-react";

type Kind = "painting" | "archery" | "knitting" | "language" | "event" | "other";

const rules: [RegExp, Kind][] = [
  [/paint|lukis|art|gambar/, "painting"],
  [/panah|archery/, "archery"],
  [/rajut|renda|knit|crochet/, "knitting"],
  [/english|bahasa|language|club/, "language"],
  [/event|khusus|piknik|special/, "event"],
];

function kindOf(slugOrName: string | null | undefined): Kind {
  const key = (slugOrName ?? "").toLowerCase();
  return rules.find(([re]) => re.test(key))?.[1] ?? "other";
}

/** Ikon kategori, ditebak dari slug/nama. Kategori baru → Sparkles. */
export function CategoryIcon({ category, ...props }: LucideProps & { category: string | null | undefined }) {
  switch (kindOf(category)) {
    case "painting":
      return <Palette {...props} />;
    case "archery":
      return <Target {...props} />;
    case "knitting":
      return <Spool {...props} />;
    case "language":
      return <Languages {...props} />;
    case "event":
      return <PartyPopper {...props} />;
    default:
      return <Sparkles {...props} />;
  }
}
