import { NextResponse, type NextRequest } from "next/server";
import { formatPrice } from "@/lib/catalog/format";
import { suggestProducts } from "@/lib/catalog/queries";

export interface SearchSuggestion {
  name: string;
  href: string;
  price: string;
}

/** Live search suggestions for the header search field (server-side, key stays secret). */
export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (query.length < 2) return NextResponse.json([] satisfies SearchSuggestion[]);
  const products = await suggestProducts(query.slice(0, 80));
  return NextResponse.json(
    products.map((product) => ({
      name: product.name,
      href: `/produkt/${product.slug}`,
      price: formatPrice(product.price.amount),
    })) satisfies SearchSuggestion[],
  );
}
