import { headers } from "next/headers";
import { Header } from "@/components/storefront/header";
import { Footer } from "@/components/storefront/footer";
import { CartDrawer, StickyCartBar } from "@/components/cart/cart-drawer";
import { ProductSheetProvider } from "@/components/food/product-sheet";
import { getBlock, getSettings } from "@/lib/data/site";
import { kitchenState } from "@/lib/hours";
import { PointerFx } from "@/components/motion/pointer-fx";

export default async function StorefrontLayout({ children }: { children: React.ReactNode }) {
  const [settings, footer] = await Promise.all([getSettings(), getBlock("global.footer")]);
  const kitchen = kitchenState(settings.hours, settings.ordering);
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <ProductSheetProvider>
      <script
        nonce={nonce}
        // Static string, no user data: enables entrance motion before first paint.
        dangerouslySetInnerHTML={{
          __html: `if(!matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.classList.add("motion")`,
        }}
      />
      <div className="flex min-h-dvh flex-col">
        <Header brandName={settings.brand.name} kitchen={kitchen} />
        {!kitchen.open && (
          <p className="bg-turmeric px-4 py-2 text-center text-sm font-semibold text-charcoal" role="status">
            {kitchen.message} You can still browse the menu.
          </p>
        )}
        <main id="main" className="flex-1 overflow-x-clip">
          {children}
        </main>
        <Footer settings={settings} footer={footer?.data ?? null} />
      </div>
      <CartDrawer />
      <StickyCartBar />
      <PointerFx />
    </ProductSheetProvider>
  );
}
