"use client";

import { forwardRef, useId, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Box, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motionTokens } from "@/lib/motion-tokens";
import { cn } from "@/lib/utils";
import styles from "./site-footer.module.css";

export interface SiteFooterLink {
  label: string;
  href?: string;
  external?: boolean;
}

export interface SiteFooterColumn {
  title: string;
  links: SiteFooterLink[];
}

export interface SiteFooterNewsletter {
  title?: string;
  description?: string;
  placeholder?: string;
  onSubscribe?: (email: string) => void | Promise<void>;
}

export interface SiteFooterProps {
  brand?: { name: string; href?: string; mark?: ReactNode };
  tagline?: string;
  columns?: SiteFooterColumn[];
  legal?: SiteFooterLink[];
  socials?: SiteFooterLink[];
  newsletter?: SiteFooterNewsletter | null;
  status?: { label: string; tone?: "success" | "warning" | "danger"; href?: string } | null;
  year?: number;
  onNavigate?: (link: SiteFooterLink) => void;
  className?: string;
}

type Bezier = [number, number, number, number];
const enter = [...motionTokens.ease.enter] as Bezier;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const DEFAULT_COLUMNS: SiteFooterColumn[] = [
  {
    title: "Platform",
    links: [
      { label: "3D Workspace", href: "/workspace" },
      { label: "Dashboard", href: "/dashboard" },
      { label: "Generation History", href: "/history" },
      { label: "Create Account", href: "/register" },
    ],
  },
  {
    title: "AI Pipelines",
    links: [
      { label: "TRELLIS.2 (4B)", href: "/docs" },
      { label: "Hunyuan3D 2.1", href: "/docs" },
      { label: "TripoSR", href: "/docs" },
      { label: "GLB Post-Processing", href: "/docs" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Documentation", href: "/docs" },
      { label: "Sign In", href: "/login" },
      { label: "Reset Password", href: "/forgot-password" },
      {
        label: "GitHub Repository",
        href: "https://github.com/Anshgtm/Ad-blocker",
        external: true,
      },
    ],
  },
];

const DEFAULT_LEGAL: SiteFooterLink[] = [
  { label: "Architecture Docs", href: "/docs" },
  { label: "Open-Source Models", href: "/docs" },
];

function FooterLink({
  link,
  onNavigate,
  className,
}: {
  link: SiteFooterLink;
  onNavigate?: (link: SiteFooterLink) => void;
  className?: string;
}) {
  const content = (
    <>
      <span>{link.label}</span>
      {link.external && (
        <ArrowUpRight className={styles.external} size={12} strokeWidth={2} aria-hidden="true" />
      )}
    </>
  );

  if (link.href && link.href.startsWith("/")) {
    return (
      <Link
        href={link.href}
        className={className ?? styles.link}
        onClick={() => onNavigate?.(link)}
      >
        {content}
      </Link>
    );
  }

  if (link.href) {
    return (
      <a
        href={link.href}
        className={className ?? styles.link}
        onClick={() => onNavigate?.(link)}
        {...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      >
        {content}
      </a>
    );
  }

  return (
    <button
      type="button"
      className={className ?? styles.link}
      onClick={() => onNavigate?.(link)}
    >
      {content}
    </button>
  );
}

function Newsletter({
  title,
  description,
  placeholder = "you@studio.dev",
  onSubscribe,
}: SiteFooterNewsletter) {
  const id = useId();
  const reduced = !!useReducedMotion();
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);

  const validate = (value: string) =>
    !value.trim()
      ? "Enter your email address"
      : EMAIL.test(value.trim())
        ? null
        : "That email doesn't look right";

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (state !== "idle") return;
    setTouched(true);
    const problem = validate(email);
    setError(problem);
    if (problem) return;
    setState("loading");
    try {
      await (onSubscribe
        ? onSubscribe(email.trim())
        : new Promise((resolve) => setTimeout(resolve, 600)));
      setState("done");
    } catch {
      setState("idle");
      setError("Unable to save address right now. Try again in a moment.");
    }
  }

  const message =
    state === "done"
      ? `Release notes preference saved for ${email.trim()}`
      : error ?? description;
  const tone = state === "done" ? "success" : error ? "error" : "hint";

  return (
    <form
      className={styles.newsletter}
      onSubmit={submit}
      noValidate
      aria-labelledby={title ? `${id}-title` : undefined}
    >
      {title && (
        <h2 id={`${id}-title`} className={styles.newsletterTitle}>
          {title}
        </h2>
      )}
      <div
        className={styles.newsletterRow}
        data-invalid={error ? "" : undefined}
        data-done={state === "done" ? "" : undefined}
      >
        <label className={styles.srOnly} htmlFor={`${id}-email`}>
          Email address
        </label>
        <input
          id={`${id}-email`}
          className={styles.newsletterInput}
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder={placeholder}
          value={email}
          readOnly={state !== "idle"}
          aria-invalid={error ? true : undefined}
          aria-describedby={`${id}-message`}
          onChange={(event) => {
            setEmail(event.target.value);
            if (touched) setError(validate(event.target.value));
          }}
          onBlur={() => {
            if (email) {
              setTouched(true);
              setError(validate(email));
            }
          }}
        />
        <Button
          type="submit"
          size="sm"
          variant="default"
          disabled={state === "loading" || state === "done"}
          className={styles.newsletterButton}
        >
          {state === "done" ? (
            <>
              <Check size={14} strokeWidth={2.25} aria-hidden="true" />
              <span>Subscribed</span>
            </>
          ) : state === "loading" ? (
            "Saving..."
          ) : (
            "Subscribe"
          )}
        </Button>
      </div>
      <div className={styles.messageSlot} id={`${id}-message`} aria-live="polite">
        <AnimatePresence initial={false} mode="popLayout">
          {message && (
            <motion.p
              key={message}
              className={styles.message}
              data-tone={tone}
              role={tone === "error" ? "alert" : undefined}
              initial={
                reduced
                  ? { opacity: 0 }
                  : { opacity: 0, y: 4, filter: `blur(${motionTokens.blur.subtle}px)` }
              }
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={
                reduced
                  ? { opacity: 0, transition: { duration: 0 } }
                  : {
                      opacity: 0,
                      y: -4,
                      filter: `blur(${motionTokens.blur.subtle}px)`,
                      transition: { duration: motionTokens.duration.instant },
                    }
              }
              transition={{ duration: reduced ? 0 : motionTokens.duration.standard, ease: enter }}
            >
              {message}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </form>
  );
}

/**
 * Arc UI SiteFooter adapted cleanly for MeshForge's 3D generation platform.
 */
export const SiteFooter = forwardRef<HTMLElement, SiteFooterProps>(function SiteFooter(
  {
    brand = { name: "MeshForge", href: "/" },
    tagline = "Open-source Text-to-3D and Image-to-3D studio powered by self-hosted CUDA inference.",
    columns = DEFAULT_COLUMNS,
    legal = DEFAULT_LEGAL,
    socials = [],
    newsletter = {
      title: "Release notes & model updates",
      description: "Updates on TRELLIS.2, Hunyuan3D 2.1, and TripoSR worker support.",
      placeholder: "you@studio.dev",
    },
    status = { label: "Self-Hosted CUDA Pipeline", tone: "success", href: "/docs" },
    year = 2026,
    onNavigate,
    className,
  },
  ref
) {
  const brandNode = (
    <FooterLink
      link={{ label: brand.name, href: brand.href }}
      onNavigate={onNavigate}
      className={styles.brand}
    />
  );

  const brandWithMark = (
    <span className={styles.brandRow}>
      <span className={styles.brandIconWrap}>
        {brand.mark ?? <Box className="h-3.5 w-3.5 text-[#F97316]" />}
      </span>
      {brandNode}
    </span>
  );

  const statusNode =
    status &&
    (status.href ? (
      <Link
        className={styles.status}
        href={status.href}
        data-tone={status.tone ?? "success"}
        onClick={() => onNavigate?.({ label: status.label, href: status.href })}
      >
        <span className={styles.statusDot} aria-hidden="true" />
        <span>{status.label}</span>
      </Link>
    ) : (
      <span className={styles.status} data-tone={status.tone ?? "success"}>
        <span className={styles.statusDot} aria-hidden="true" />
        <span>{status.label}</span>
      </span>
    ));

  const socialNode = socials.length > 0 && (
    <ul className={styles.inline} aria-label="Social">
      {socials.map((link) => (
        <li key={link.label}>
          <FooterLink link={link} onNavigate={onNavigate} />
        </li>
      ))}
    </ul>
  );

  return (
    <footer ref={ref} className={cn(styles.footer, className)}>
      <div className={styles.inner}>
        <div className={styles.top}>
          <div className={styles.intro}>
            {brandWithMark}
            {tagline && <p className={styles.tagline}>{tagline}</p>}
            {newsletter && <Newsletter {...newsletter} />}
          </div>
          <nav className={styles.columns} aria-label="Footer">
            {columns.map((column) => (
              <div key={column.title} className={styles.column}>
                <h2>{column.title}</h2>
                <ul>
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <FooterLink link={link} onNavigate={onNavigate} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className={styles.bottom}>
          <div className={styles.bottomStart}>
            <span className={styles.copyright}>
              © {year} {brand.name}
            </span>
            {legal.length > 0 && (
              <ul className={styles.inline} aria-label="Legal">
                {legal.map((link) => (
                  <li key={link.label}>
                    <FooterLink link={link} onNavigate={onNavigate} />
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className={styles.bottomEnd}>
            {statusNode}
            {socialNode}
          </div>
        </div>
      </div>
    </footer>
  );
});

SiteFooter.displayName = "SiteFooter";

export default SiteFooter;
