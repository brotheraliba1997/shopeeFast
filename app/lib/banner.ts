import type { Banner } from "./types";

// Look of a banner slide, shared by the home page slider and the dashboard preview.
// An empty `bg` means "no colour": the image is shown as it is, with no colour over it.
export function bannerStyle(b: Pick<Banner, "bg" | "image">) {
  const plain = !b.bg;
  return {
    // Without a colour, dark slate is only seen when there is no image (keeps white text readable).
    box: plain ? "bg-slate-800" : `bg-gradient-to-r ${b.bg}`,
    image: plain ? "" : "opacity-40",
    // A shadow keeps white text readable on any image when there is no colour behind it.
    text: plain ? "[text-shadow:0_2px_8px_rgba(0,0,0,0.65)]" : "",
  };
}
