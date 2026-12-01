"use client";

// next/image that lets Cloudinary resize/compress its own images (loaded straight from
// Cloudinary's CDN in the right size, WebP/AVIF). Other images (pasted links, /public files)
// are shown as they are. Replaces a global `images.loaderFile` in next.config.ts.

import Image, { type ImageProps } from "next/image";
import { cloudinaryUrl, isCloudinary } from "../lib/images";

const cloudinaryLoader = ({ src, width, quality }: { src: string; width: number; quality?: number }) =>
  cloudinaryUrl(src, width, quality);

export default function CloudImage(props: ImageProps & { src: string }) {
  const { src, alt, ...rest } = props;
  return isCloudinary(src) ? (
    <Image src={src} alt={alt} loader={cloudinaryLoader} {...rest} />
  ) : (
    <Image src={src} alt={alt} unoptimized {...rest} />
  );
}
