import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "@fontsource/pixelify-sans/latin-700.css";
import "./style.css";
export const metadata = {
  title: "Pixelate — Photo to Pixel Art Studio",
  description:
    "Turn photos into pixel art in your browser. Explore palettes, tune dithering and export crisp PNG, JPEG or WebP artwork for free.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={GeistSans.variable + " " + GeistMono.variable}>
      <body>{children}</body>
    </html>
  );
}
