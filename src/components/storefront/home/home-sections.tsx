import { getCategories, getComboBySlug, getMenu } from "@/lib/data/catalog";
import type { Block } from "@/lib/data/site";
import type { BlockData, BlockKey } from "@/lib/content-schemas";
import { Hero } from "./hero";
import { CategoryStrip } from "./categories";
import { SignatureDishes } from "./signature";
import { IngredientStory } from "./ingredient-story";
import { BuildMeal } from "./build-meal";
import { BrandStory, HowItWorks, MascotBand, Offers } from "./sections";
import { HomeMotion } from "@/components/motion/home-motion";

/** Renders enabled homepage blocks in their configured order. */
export async function HomeSections({ blocks }: { blocks: Block[] }) {
  const [menu, categories] = await Promise.all([getMenu(), getCategories()]);
  const bySlug = new Map(menu.map((p) => [p.slug, p]));
  const featured = menu.filter((p) => p.is_featured);

  const ordered = blocks.filter((b) => b.enabled).sort((a, b) => a.position - b.position);
  const out = await Promise.all(
    ordered.map(async (block) => {
      const key = block.key as BlockKey;
      switch (key) {
        case "home.hero": {
          const d = block.data as BlockData<"home.hero">;
          const dishes = d.dishes.map((s) => bySlug.get(s)).filter((p) => p !== undefined);
          return <Hero key={key} data={d} dishes={dishes.length ? dishes : featured.slice(0, 1)} />;
        }
        case "home.categories":
          return <CategoryStrip key={key} title={(block.data as BlockData<"home.categories">).title} categories={categories} />;
        case "home.signature": {
          const d = block.data as BlockData<"home.signature">;
          return <SignatureDishes key={key} title={d.title} body={d.body} products={featured.length ? featured : menu.slice(0, 5)} />;
        }
        case "home.ingredients": {
          const d = block.data as BlockData<"home.ingredients">;
          return <IngredientStory key={key} data={d} product={bySlug.get(d.dish) ?? null} />;
        }
        case "home.build_meal": {
          const d = block.data as BlockData<"home.build_meal">;
          const combo = await getComboBySlug(d.combo_slug);
          if (!combo) return null;
          const ids = new Set(combo.slots.flatMap((s) => s.product_ids));
          return <BuildMeal key={key} title={d.title} body={d.body} combo={combo} products={menu.filter((p) => ids.has(p.id))} />;
        }
        case "home.offers":
          return <Offers key={key} data={block.data as BlockData<"home.offers">} />;
        case "home.story":
          return <BrandStory key={key} data={block.data as BlockData<"home.story">} />;
        case "home.how":
          return <HowItWorks key={key} data={block.data as BlockData<"home.how">} />;
        case "home.mascot":
          return <MascotBand key={key} data={block.data as BlockData<"home.mascot">} />;
        default:
          return null;
      }
    }),
  );
  return (
    <>
      {out}
      <HomeMotion />
    </>
  );
}
