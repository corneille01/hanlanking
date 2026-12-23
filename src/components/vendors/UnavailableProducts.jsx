import { Image } from "@/components/ui/image";
import { formatXof } from "@/lib/format";

/** Articles momentanément indisponibles : visibles mais non commandables. */
export function UnavailableProducts({ products }) {
  if (!products.length) return null;

  return (
    <ul className="mt-[var(--s3)] divide-y divide-[var(--filet)] border-t border-[var(--filet)]">
      {products.map((product) => (
        <li key={product.id} className="flex items-center gap-[var(--s3)] py-[var(--s3)]">
          <div className="h-[48px] w-[48px] shrink-0 overflow-hidden bg-[var(--cendre-2)]">
            <Image
              src={product.image_url}
              alt={product.image_alt || product.name}
              fittingType="fill"
              className="h-full w-full object-cover opacity-60"
            />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-bold leading-tight text-[var(--gris)]">{product.name}</p>
            <p className="aide">Indisponible pour le moment</p>
          </div>
          {product.price_xof ? (
            <span className="shrink-0 text-[0.85rem] text-[var(--gris)]">
              {formatXof(product.price_xof)}
            </span>
          ) : null}
        </li>
      ))}
    </ul>
  );
}