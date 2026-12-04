import { useEffect, useState } from "react";
export default function ScrollToTopButton({ compact = false }) {
  const [isVisible, setIsVisible] = useState(false);
  useEffect(() => {
    const handleScroll = () => { setIsVisible(window.scrollY > 400); };
    window.addEventListener("scroll", handleScroll);
    return () => { window.removeEventListener("scroll", handleScroll); };
  }, []);
  const scrollToTop = () => window.scrollTo({ top: 0, behavior: compact && window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  if (!isVisible) return null;
  return <button type="button" onClick={scrollToTop} aria-label="Scroll to top" className={`fixed z-50 rounded-full bg-yellow-400 text-sm font-black text-gray-950 shadow-lg hover:bg-yellow-300 focus:outline-none focus:ring-2 focus:ring-yellow-300 focus:ring-offset-2 ${compact ? "bottom-3 right-3 flex h-11 min-w-11 items-center justify-center gap-1 px-3 sm:bottom-5 sm:right-5" : "bottom-5 right-5 px-4 py-3"}`}>{compact ? <><span aria-hidden="true">↑</span><span className="hidden sm:inline">Top</span></> : "↑ Top"}</button>;
}
