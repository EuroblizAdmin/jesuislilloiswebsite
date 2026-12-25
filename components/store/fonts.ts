import { DM_Serif_Display } from "next/font/google"

// Display serif for the store's postcard look. Exposed as --font-serif so the
// Tailwind `font-serif` utility picks it up wherever this class is applied
// (including portalled dialogs and sheets).
export const storeSerif = DM_Serif_Display({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-serif",
})
