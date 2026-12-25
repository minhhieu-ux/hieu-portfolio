"use client";

// Register GSAP plugins once for the whole app. Import gsap from here,
// never straight from "gsap", so plugins are always registered.
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);
gsap.defaults({ duration: 0.8, ease: "power3.out" });

// Animations only run when the visitor hasn't asked for reduced motion.
export const MOTION_OK = "(prefers-reduced-motion: no-preference)";

export { gsap, ScrollTrigger, SplitText, useGSAP };
