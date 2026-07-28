import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";

interface LogoProps {
  isScrolled?: boolean;
  className?: string;
  style?: React.CSSProperties;
  variant?: "default" | "footer";
}

// The ALRABAT wordmark is shared by every division lockup. It sits on the same
// canvas as the division sub-lockups below, so both layers can simply be
// stacked with `inset-0` and stay pixel-aligned.
const WORDMARK = {
  onLight: "/logos/word/alrabat-dark.png",
  onDark: "/logos/word/alrabat-light.png",
};

const DIVISION_SLUGS = [
  "foundations",
  "ground-improvement",
  "infrastructure",
  "marine",
  "specialized-engineering",
];

export const Logo = ({
  isScrolled = false,
  className = "",
  style,
  variant = "default",
}: LogoProps) => {
  const location = useLocation();
  const [divisionIndex, setDivisionIndex] = useState(0);

  useEffect(() => {
    // On a division detail page, pin the lockup to that division.
    const pathParts = location.pathname.split("/");
    const isDivisionDetail =
      pathParts[1] === "divisions" && pathParts[2] && pathParts[2] !== "";

    if (isDivisionDetail) {
      const pinned = DIVISION_SLUGS.indexOf(pathParts[2]);
      if (pinned !== -1) {
        setDivisionIndex(pinned);
        return; // Pause animation
      }
    }

    const interval = setInterval(() => {
      setDivisionIndex((prev) => (prev + 1) % DIVISION_SLUGS.length);
    }, 4500);
    return () => clearInterval(interval);
  }, [location.pathname]);

  const isFooter = variant === "footer";

  return (
    <Link
      to="/"
      className={`relative z-50 block group ${className}`}
      style={style}
    >
      <div
        className={`relative aspect-[1400/352] ${
          isFooter ? "w-[190px] md:w-[240px]" : "w-[160px] md:w-[220px]"
        }`}
      >
        {/* Wordmark — light version over dark backgrounds, dark over light */}
        <motion.img
          src={WORDMARK.onDark}
          alt="Alrabat"
          initial={false}
          animate={{ opacity: isScrolled ? 0 : 1 }}
          transition={{ duration: 0.3 }}
          className="absolute inset-0 h-full w-full object-contain"
        />
        <motion.img
          src={WORDMARK.onLight}
          alt=""
          aria-hidden="true"
          initial={false}
          animate={{ opacity: isScrolled ? 1 : 0 }}
          transition={{ duration: 0.3 }}
          className="absolute inset-0 h-full w-full object-contain"
        />

        {/* Division sub-lockup — cycles through the divisions */}
        <div className="absolute inset-0 pointer-events-none">
          <AnimatePresence>
            <motion.img
              key={divisionIndex}
              src={`/logos/divisions/${DIVISION_SLUGS[divisionIndex]}.png`}
              alt=""
              aria-hidden="true"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.45, ease: "easeOut" }}
              className="absolute inset-0 h-full w-full object-contain"
            />
          </AnimatePresence>
        </div>
      </div>
    </Link>
  );
};
