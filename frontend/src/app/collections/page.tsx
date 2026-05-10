import NicheShowcase from "@/components/NicheShowcase";
import Reveal from "@/components/Reveal";
import { logger } from "@/lib/logger";

export const metadata = {
  title: "Collections — Puku Prints",
  description: "Browse our two curated collections: Premium Art Prints and NSFW Adult Art Prints. Choose your world.",
};

export default function CollectionsPage() {
  logger.debug("collections", "page-render", {});

  return (
    <main className="bg-night min-h-screen">
      <div className="pt-32 pb-6 px-6 text-center max-w-5xl mx-auto">
        <Reveal>
          <p className="label mb-3">Our Collections</p>
          <h1
            className="font-display font-light text-snow"
            style={{ fontSize: "clamp(2.5rem,6vw,5rem)" }}
          >
            Choose your world.
          </h1>
        </Reveal>
      </div>
      <NicheShowcase />
    </main>
  );
}
