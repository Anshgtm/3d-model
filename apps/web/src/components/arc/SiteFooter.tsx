"use client";

import { forwardRef } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight, Box } from "lucide-react";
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

export interface SiteFooterProps {
  brand?: { name: string; href?: string; mark?: ReactNode };
  tagline?: string;
  columns?: SiteFooterColumn[];
  legal?: SiteFooterLink[];
  socials?: SiteFooterLink[];
  status?: { label: string; tone?: "success" | "warning" | "danger"; href?: string } | null;
  year?: number;
  onNavigate?: (link: SiteFooterLink) => void;
  className?: string;
}

const DEFAULT_COLUMNS: SiteFooterColumn[] = [
  {
    title: "Platform",
    links: [
      { label: "3D Studio", href: "/studio" },
      { label: "Generation History", href: "/history" },
    ],
  },
  {
    title: "Resources",
    links: [
      {
        label: "GitHub Repository",
        href: "https://github.com/Anshgtm/3d-model",
        external: true,
      },
    ],
  },
];

const DEFAULT_LEGAL: SiteFooterLink[] = [];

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
        <ArrowUpRight className={styles.external} size={10} strokeWidth={2} aria-hidden="true" />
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

/**
 * Arc UI SiteFooter adapted cleanly for MeshForge's 3D generation platform.
 */
export const SiteFooter = forwardRef<HTMLElement, SiteFooterProps>(function SiteFooter(
  {
    brand = { name: "MeshForge", href: "/" },
    tagline = "Text-to-3D and Image-to-3D studio.",
    columns = DEFAULT_COLUMNS,
    legal = DEFAULT_LEGAL,
    socials = [],
    status = { label: "Self-Hosted CUDA Pipeline", tone: "success" },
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
        {brand.mark ?? <Box className="h-3 w-3 text-[#F97316]" />}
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
