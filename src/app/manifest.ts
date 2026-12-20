import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Lift Log",
    short_name: "Lift Log",
    description: "Log your workouts, exercises, sets and reps.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0b0b0c",
    theme_color: "#0b0b0c",
    // Full-bleed artwork with the dumbbell inside the maskable safe zone, so the same files serve
    // both purposes. Source: design/app-icon.svg. Bump ?v= when the art changes so phones refetch.
    icons: [
      { src: "/icon-192.png?v=2", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png?v=2", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-192.png?v=2", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icon-512.png?v=2", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
