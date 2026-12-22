import { getImageProps } from "next/image";

// Use the same sized resources for DOM images, WebGL textures and canvas
// portraits. Preserve third-party URLs outside the configured image loader.
export function speciesImage(src: string, width: number) {
  if (!src || !(src.startsWith("/") || src.startsWith("https://res.cloudinary.com/"))) return src;
  const { props } = getImageProps({ src, width, height: width, alt: "" });
  return props.srcSet?.split(" ")[0] || props.src;
}
