import { Icon } from "@/components/ui/Icon";
import type { IconName } from "@/components/ui/icons";
import { formatPrice } from "@/lib/catalog/format";
import { SHOP } from "@/lib/shop";

const ITEMS: Array<[IconName, string]> = [
  ["truck", `Kostenloser Versand ab ${formatPrice(SHOP.freeShippingFrom).replace(",00", "")}`],
  ["flame", "Jeden Dienstag frisch geröstet"],
  ["map-pin", "Aus Hamburg-Altona"],
];

/** Promises above the header (design system: TopBar). Mobile shows only the first. */
export function TopBar() {
  return (
    <div className="bg-primary text-[13px] leading-[18px] font-medium text-on-primary">
      <div className="mx-auto flex min-h-(--topbar-height) max-w-(--container-max) items-center justify-center gap-8 px-4 md:justify-between md:px-8">
        {ITEMS.map(([icon, text], index) => (
          <span
            key={text}
            className={
              index === 0
                ? "inline-flex items-center gap-2"
                : "hidden items-center gap-2 md:inline-flex"
            }
          >
            <Icon name={icon} size={16} />
            {text}
          </span>
        ))}
      </div>
    </div>
  );
}
