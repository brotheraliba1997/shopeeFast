import CloudImage from "./CloudImage";
import Link from "next/link";

// Category tile: square image (or icon) with the name in small capitals underneath.
// A second image, if uploaded, fades in on hover.
export default function CollectionCard({
  href,
  name,
  icon,
  images,
}: {
  href: string; // collection page link (already in the page language)
  name: string;
  icon: string;
  images: string[]; // [main, hover]
}) {
  const [main, hover] = images;
  const sizes = "(max-width: 640px) 33vw, (max-width: 1024px) 25vw, 180px";

  return (
    <Link href={href} className="group flex flex-col items-center text-center">
      <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-slate-100 transition group-hover:shadow-md">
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
          <span className="flex h-full items-center justify-center text-4xl transition duration-500 group-hover:scale-110 sm:text-5xl">
            {icon}
          </span>
        )}
      </div>
      <p className="mt-2 line-clamp-2 text-[10px] font-medium uppercase leading-snug tracking-wide text-slate-700 group-hover:text-brand-700 sm:text-[11px]">
        {name}
      </p>
    </Link>
  );
}
