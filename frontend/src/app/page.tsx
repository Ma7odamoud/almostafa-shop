// Home page (server). Fetches the selected fabrics during server rendering so they — and their photos —
// are in the first HTML response instead of being requested by the browser after JavaScript loads.
import { existsSync } from "node:fs";
import path from "node:path";
import HomePage from "@/features/home/components/HomePage";
import { catalogService } from "@/features/catalog/services/catalog";
import type { FabricSummary } from "@/features/catalog/types";
import { HOME_IMAGES } from "@/features/home/home-content";

/** Use the owner's photo when it has been added to public/, otherwise the fallback. */
function photoOr(photo: string, fallback: string | null) {
  return existsSync(path.join(process.cwd(), "public", photo)) ? photo : fallback;
}

export default async function Page() {
  // The owner's own photos take priority over the stock placeholders.
  const heroSrc = photoOr("/assets/hero/hero.jpg", HOME_IMAGES.hero) ?? HOME_IMAGES.hero;
  const showroomSrc = photoOr("/assets/showroom/showroom.jpg", null);

  let fabrics: FabricSummary[] = [];
  let featuredFabrics: FabricSummary[] = [];
  let fabricCount = 0;
  try {
    const [page, featured] = await Promise.all([
      catalogService.list({ pageSize: 8 }),
      catalogService.featured().catch(() => null),
    ]);
    fabrics = page.items;
    fabricCount = page.totalCount;
    featuredFabrics = featured?.items?.length ? featured.items : page.items.slice(0, 3);
  } catch {
    // The page still renders (without the fabric row and the count) if the API is briefly unavailable.
  }
  return (
    <HomePage
      initialFabrics={fabrics}
      featuredFabrics={featuredFabrics}
      fabricCount={fabricCount}
      heroSrc={heroSrc}
      showroomSrc={showroomSrc}
    />
  );
}
