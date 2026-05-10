import NicheCard from "./NicheCard";
import type { Category } from "@/lib/api";

interface Props {
  categories: Category[];
}

const NSFW_SLUGS = new Set(["nsfw", "adult", "nsfw-prints", "adult-prints"]);

export default function NicheGrid({ categories }: Props) {
  const niches = categories.slice(0, 2);

  return (
    <section className="bg-night py-24 px-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col gap-3 mb-16 text-center">
          <p className="text-[0.7rem] font-semibold tracking-[0.22em] uppercase text-gold">
            Two Worlds
          </p>
          <h2 className="font-display text-[clamp(2.4rem,5vw,4rem)] font-light tracking-tightest text-snow">
            Choose your collection
          </h2>
          <p className="text-mist text-[1rem] max-w-md mx-auto mt-2">
            Both niches. One studio. Uncompromising quality.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {niches.map((cat) => (
            <NicheCard
              key={cat.id}
              category={cat}
              isNSFW={NSFW_SLUGS.has(cat.slug)}
            />
          ))}
        </div>

        {/* Show remaining categories in a smaller row if there are more than 2 */}
        {categories.length > 2 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 mt-6">
            {categories.slice(2).map((cat) => (
              <NicheCard
                key={cat.id}
                category={cat}
                isNSFW={NSFW_SLUGS.has(cat.slug)}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
