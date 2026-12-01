import CloudImage from "./CloudImage";
import Link from "next/link";

// Collection tile: image (or icon) that changes to a second image on hover.
export default function CollectionCard({
  slug,
  name,
  icon,
  images,
}: {
  slug: string;
  name: string;
  icon: string;
  images: string[]; // [main, hover]
}) {
  const [main, hover] = images;
  const sizes = "(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 200px";

  return (
    <Link
      href={`/collections/${slug}`}
      className="group flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-white transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-lg"
    >
      <div className="relative aspect-square overflow-hidden bg-gradient-to-br from-blue-50 to-slate-100">
        {main ? (
          <>
            <CloudImage
              src={main}
              alt={name}
              fill
              sizes={sizes}
              className={`object-cover transition duration-500 ${hover ? "group-hover:opacity-0" : "group-hover:scale-105"}`}
            />
            {hover && (
              <CloudImage
                src={hover}
                alt=""
                fill
                sizes={sizes}
                className="object-cover opacity-0 transition duration-500 group-hover:scale-105 group-hover:opacity-100"
              />
            )}
          </>
        ) : (
          <span className="flex h-full items-center justify-center text-5xl transition duration-500 group-hover:scale-110">
            {icon}
          </span>
        )}
      </div>
      <div className="px-2.5 py-2.5 text-center">
        <p className="line-clamp-1 text-xs font-semibold text-slate-800 sm:text-sm">{name}</p>
        <p className="mt-0.5 text-[11px] font-semibold text-blue-800 group-hover:text-orange-500">Explore Now →</p>
      </div>
    </Link>
  );
}
