"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  BadgeCheck,
  Briefcase,
  Code2,
  Contrast,
  LogOut,
  Mail,
  Pencil,
  Terminal,
  User,
} from "lucide-react";
import { PROFILE } from "@/data/portfolio";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { AuthModal } from "./AuthModal";

const NAV_ITEMS = [
  { id: "about-me", label: "About me", mobileLabel: "About", href: "#about-me", icon: User },
  { id: "experience", label: "Experience", mobileLabel: "Experience", href: "#experience", icon: Briefcase },
  { id: "certification", label: "Certification", mobileLabel: "Certs", href: "#certification", icon: BadgeCheck },
  { id: "projects", label: "Projects", mobileLabel: "Projects", href: "#projects", icon: Terminal },
  { id: "contact", label: "Contact", mobileLabel: "Contact", href: "#contact", icon: Mail },
] as const;

export function Navbar() {
  const [activeSection, setActiveSection] = useState<string>("about-me");
  const { isDark, toggleTheme } = useTheme();
  const { isAdmin, openAuthModal, logout } = useAuth();

  useEffect(() => {
    const sections = NAV_ITEMS.map((item) => document.getElementById(item.id)).filter(
      Boolean
    ) as HTMLElement[];

    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

        if (visible.length > 0) {
          setActiveSection(visible[0].target.id);
        }
      },
      {
        rootMargin: "-25% 0px -55% 0px",
        threshold: [0.1, 0.3, 0.5],
      }
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  const handleAuthAction = () => {
    if (isAdmin) {
      void logout();
    } else {
      openAuthModal();
    }
  };

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50 pointer-events-none pt-3 sm:pt-4">
        <div className="h-16 sm:h-20 w-full px-4 sm:px-6 max-w-7xl mx-auto flex items-center justify-between gap-3 sm:gap-6">
          {/* Brand Pill */}
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-auto min-w-0 flex items-center gap-3 sm:gap-4 bg-surface-container-lowest/80 backdrop-blur-md px-3.5 sm:px-6 py-2 rounded-full shadow-[0_8px_32px_rgba(0,0,0,0.06)] border border-outline-variant/30 transition-transform duration-300 hover:scale-[1.01]"
          >
            <a
              href="#about-me"
              onClick={() => setActiveSection("about-me")}
              className="flex items-center gap-2.5 sm:gap-4 group min-w-0"
            >
              <div className="w-8 h-8 sm:w-9 sm:h-9 shrink-0 rounded-full bg-primary flex items-center justify-center text-on-primary transition-transform duration-300 group-hover:rotate-12">
                <Code2 className="w-4 h-4" strokeWidth={2.2} />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-[15px] sm:text-[18px] font-semibold tracking-[-0.01em] text-on-surface leading-none truncate">
                  {PROFILE.name}
                </span>
                <span className="text-[10px] sm:text-[11px] font-medium text-on-surface-variant tracking-[0.06em] uppercase mt-1 leading-none">
                  {isAdmin ? "Edit Mode" : PROFILE.subtitle}
                </span>
              </div>
            </a>
          </motion.div>

          {/* Mobile Actions Pill (Dark Mode + Auth/Signout beside header brand) */}
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-auto flex md:hidden shrink-0 items-center gap-1.5 bg-surface-container-lowest/80 backdrop-blur-md p-1.5 rounded-full shadow-[0_8px_32px_rgba(0,0,0,0.06)] border border-outline-variant/30"
          >
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color mode"
              title={isDark ? "Switch to light mode" : "Switch to dark mode"}
              className="w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-variant/50 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              <Contrast className="w-[18px] h-[18px]" />
            </button>
            <button
              type="button"
              onClick={handleAuthAction}
              aria-label={isAdmin ? "Sign out of edit mode" : "Sign in to edit portfolio"}
              title={isAdmin ? "Sign out" : "Sign in to edit"}
              className="w-9 h-9 rounded-full bg-primary text-on-primary flex items-center justify-center hover:scale-105 transition-transform cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              {isAdmin ? <LogOut className="w-4 h-4" /> : <Pencil className="w-4 h-4" />}
            </button>
          </motion.div>

          {/* Desktop Navigation Pill */}
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-auto hidden md:flex items-center gap-2 bg-surface-container-lowest/80 backdrop-blur-md p-1 rounded-full shadow-[0_8px_32px_rgba(0,0,0,0.06)] border border-outline-variant/30"
          >
            <nav aria-label="Primary Navigation" className="flex items-center p-1 gap-1">
              {NAV_ITEMS.map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <a
                    key={item.id}
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    onClick={() => setActiveSection(item.id)}
                    className={`relative px-4 py-2 rounded-full text-[14px] font-medium tracking-[0.01em] transition-colors duration-200 ${
                      isActive
                        ? "text-on-primary"
                        : "text-on-surface-variant hover:text-on-surface hover:bg-surface-variant/50"
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="activeNavPill"
                        transition={{ type: "spring", stiffness: 380, damping: 30 }}
                        className="absolute inset-0 rounded-full bg-primary shadow-sm -z-10"
                      />
                    )}
                    {item.label}
                  </a>
                );
              })}
            </nav>

            <div className="h-6 w-px bg-outline-variant/40 mx-1" />

            <div className="flex items-center gap-1 pr-1">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle color mode"
                title={isDark ? "Switch to light mode" : "Switch to dark mode"}
                className="w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-variant/50 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                <Contrast className="w-[18px] h-[18px]" />
              </button>
              <button
                type="button"
                onClick={handleAuthAction}
                aria-label={isAdmin ? "Sign out of edit mode" : "Sign in to edit portfolio"}
                title={isAdmin ? "Sign out" : "Sign in to edit"}
                className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center hover:scale-105 transition-transform cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                {isAdmin ? <LogOut className="w-4 h-4" /> : <Pencil className="w-4 h-4" />}
              </button>
            </div>
          </motion.div>
        </div>
      </header>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-4 left-4 right-4 z-50 md:hidden flex items-center justify-around bg-neutral-950/90 backdrop-blur-xl border border-white/10 rounded-full p-1.5 shadow-2xl text-white"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <a
              key={item.id}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              onClick={() => setActiveSection(item.id)}
              className={`relative flex flex-col items-center justify-center flex-1 py-1.5 min-h-[44px] rounded-full transition-colors ${
                isActive ? "text-white" : "text-white/60 hover:text-white"
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="activeMobileNavPill"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  className="absolute inset-0 rounded-full bg-white/15 -z-10"
                />
              )}
              <Icon className="w-[18px] h-[18px] mb-1" />
              <span className="text-[10px] font-medium leading-none tracking-tight">
                {item.mobileLabel}
              </span>
            </a>
          );
        })}
      </nav>

      {/* Admin Authentication Modal */}
      <AuthModal />
    </>
  );
}
