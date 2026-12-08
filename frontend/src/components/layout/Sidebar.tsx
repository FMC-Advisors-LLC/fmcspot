"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import "./sidebar.css";

/* ── Icons (20px, stroke-based, inherit currentColor) ───────── */

type IconProps = { className?: string };

function HomeIcon({ className }: IconProps) {
  return (
    <svg className={className} width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 8.5L10 3l7 5.5V16a1 1 0 01-1 1h-3.5v-4.5h-5V17H4a1 1 0 01-1-1V8.5z" />
    </svg>
  );
}

function BookmarkIcon({ className }: IconProps) {
  return (
    <svg className={className} width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 3h10v14l-5-3.5L5 17V3z" />
    </svg>
  );
}

function CrmIcon({ className }: IconProps) {
  return (
    <svg className={className} width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="14" height="14" rx="2" />
      <path d="M3 7h14" />
      <circle cx="7" cy="11.5" r="1.6" />
      <path d="M11 10.5h3M11 13h3" />
    </svg>
  );
}

function MarketingIcon({ className }: IconProps) {
  return (
    <svg className={className} width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 8v4l9 4V4L4 8z" />
      <path d="M4 8H3a1 1 0 00-1 1v2a1 1 0 001 1h1" />
      <path d="M6 12.5V16a1 1 0 001 1h1.5" />
    </svg>
  );
}

function ContentIcon({ className }: IconProps) {
  return (
    <svg className={className} width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="4" width="14" height="12" rx="1.5" />
      <path d="M6 8h5M6 11h8M6 13.5h6" />
    </svg>
  );
}

function SalesIcon({ className }: IconProps) {
  return (
    <svg className={className} width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 4h14l-5 6v6l-4 2v-8L3 4z" />
    </svg>
  );
}

function RevenueIcon({ className }: IconProps) {
  return (
    <svg className={className} width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="10" height="10" rx="1.5" />
      <path d="M7 17h8a2 2 0 002-2V7" />
    </svg>
  );
}

function ServiceIcon({ className }: IconProps) {
  return (
    <svg className={className} width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10 3a5 5 0 00-5 5v4l-1.5 2h13L15 12V8a5 5 0 00-5-5z" />
      <path d="M8 16.5a2 2 0 004 0" />
    </svg>
  );
}

function DataIcon({ className }: IconProps) {
  return (
    <svg className={className} width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <ellipse cx="10" cy="5" rx="6" ry="2.5" />
      <path d="M4 5v5c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5V5" />
      <path d="M4 10v5c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5v-5" />
    </svg>
  );
}

function AgentsIcon({ className }: IconProps) {
  return (
    <svg className={className} width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10 2.5l1.8 3.7 4 .6-2.9 2.8.7 4-3.6-1.9-3.6 1.9.7-4L4.2 6.8l4-.6L10 2.5z" />
    </svg>
  );
}

function AutomationIcon({ className }: IconProps) {
  return (
    <svg className={className} width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="5" cy="5" r="2" />
      <circle cx="15" cy="15" r="2" />
      <path d="M7 5h5a3 3 0 013 3v5" />
      <path d="M5 7v5a3 3 0 003 3h5" />
    </svg>
  );
}

function ReportingIcon({ className }: IconProps) {
  return (
    <svg className={className} width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 16V9M10 16V4M16 16v-5" />
    </svg>
  );
}

function ChevronRight({ className }: IconProps) {
  return (
    <svg className={className} width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 3l4 4-4 4" />
    </svg>
  );
}

function ChevronDown({ className }: IconProps) {
  return (
    <svg className={className} width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 5l4 4 4-4" />
    </svg>
  );
}

/* ── Navigation model ───────────────────────────────────────── */

type NavLeaf = { label: string; href: string };
type NavGroup = {
  key: string;
  label: string;
  icon: (p: IconProps) => JSX.Element;
  /** Direct destination when the group has no children. */
  href?: string;
  /** Flyout entries, optionally split by a divider. */
  children?: NavLeaf[][];
};

const primaryNav: NavGroup[] = [
  { key: "home", label: "Home", icon: HomeIcon, href: "/dashboard" },
  { key: "bookmarks", label: "Bookmarks", icon: BookmarkIcon, href: "/bookmarks" },
];

const mainNav: NavGroup[] = [
  {
    key: "crm",
    label: "CRM",
    icon: CrmIcon,
    children: [
      [
        { label: "Contacts", href: "/contacts" },
        { label: "Companies", href: "/companies" },
        { label: "Deals", href: "/deals" },
        { label: "Tickets", href: "/tickets" },
      ],
      [
        { label: "Activities", href: "/activities" },
        { label: "Pipelines", href: "/pipelines" },
        { label: "Notes", href: "/notes" },
      ],
    ],
  },
  {
    key: "marketing",
    label: "Marketing",
    icon: MarketingIcon,
    children: [[{ label: "Campaigns", href: "/campaigns" }]],
  },
  {
    key: "content",
    label: "Content",
    icon: ContentIcon,
    children: [[{ label: "Notes", href: "/notes" }]],
  },
  {
    key: "sales",
    label: "Sales",
    icon: SalesIcon,
    children: [
      [
        { label: "Deals", href: "/deals" },
        { label: "Pipelines", href: "/pipelines" },
      ],
      [{ label: "Tasks", href: "/tasks" }],
    ],
  },
  {
    key: "revenue",
    label: "Revenue",
    icon: RevenueIcon,
    children: [[{ label: "Deals", href: "/deals" }]],
  },
  {
    key: "service",
    label: "Service",
    icon: ServiceIcon,
    children: [[{ label: "Tickets", href: "/tickets" }]],
  },
  {
    key: "data",
    label: "Data Management",
    icon: DataIcon,
    children: [
      [
        { label: "Contacts", href: "/contacts" },
        { label: "Companies", href: "/companies" },
      ],
      [{ label: "Settings", href: "/settings" }],
    ],
  },
  { key: "agents", label: "Agents", icon: AgentsIcon, href: "/agents" },
  { key: "automation", label: "Automation", icon: AutomationIcon, href: "/automation" },
  { key: "reporting", label: "Reporting", icon: ReportingIcon, href: "/reporting" },
];

/* ── Component ──────────────────────────────────────────────── */

export default function Sidebar() {
  const pathname = usePathname();
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [showMore, setShowMore] = useState(false);
  const navRef = useRef<HTMLElement>(null);

  const isGroupActive = (group: NavGroup) => {
    if (group.href) return pathname === group.href || pathname.startsWith(group.href + "/");
    return (group.children ?? []).some((section) =>
      section.some((leaf) => pathname === leaf.href || pathname.startsWith(leaf.href + "/"))
    );
  };

  // Close the flyout on navigation.
  useEffect(() => {
    setOpenKey(null);
  }, [pathname]);

  // Close on outside click and Escape.
  useEffect(() => {
    if (!openKey) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!navRef.current?.contains(event.target as Node)) setOpenKey(null);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenKey(null);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [openKey]);

  const renderRow = (group: NavGroup) => {
    const Icon = group.icon;
    const active = isGroupActive(group);
    const expanded = openKey === group.key;
    const hasChildren = Boolean(group.children?.length);
    const rowClass = `hs-nav-row${active ? " is-active" : ""}${expanded ? " is-open" : ""}`;

    const content = (
      <>
        <Icon className="hs-nav-icon" />
        <span className="hs-nav-label">{group.label}</span>
        {hasChildren && <ChevronRight className="hs-nav-chevron" />}
      </>
    );

    if (!hasChildren && group.href) {
      return (
        <li key={group.key}>
          <Link href={group.href} className={rowClass} aria-current={active ? "page" : undefined}>
            {content}
          </Link>
        </li>
      );
    }

    return (
      <li key={group.key} className="hs-nav-item">
        <button
          type="button"
          className={rowClass}
          aria-expanded={expanded}
          aria-haspopup="true"
          onClick={() => setOpenKey(expanded ? null : group.key)}
          onMouseEnter={() => setOpenKey(group.key)}
        >
          {content}
        </button>

        {expanded && group.children && (
          <div className="hs-flyout" role="menu" aria-label={`${group.label} menu`}>
            <div className="hs-flyout-title">{group.label}</div>
            {group.children.map((section, index) => (
              <div key={index} className="hs-flyout-section">
                {section.map((leaf) => {
                  const leafActive = pathname === leaf.href || pathname.startsWith(leaf.href + "/");
                  return (
                    <Link
                      key={leaf.href + leaf.label}
                      href={leaf.href}
                      role="menuitem"
                      className={`hs-flyout-link${leafActive ? " is-active" : ""}`}
                      aria-current={leafActive ? "page" : undefined}
                    >
                      {leaf.label}
                    </Link>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </li>
    );
  };

  return (
    <nav className="hs-sidebar" aria-label="Main navigation" ref={navRef}>
      <ul className="hs-nav-list">
        {primaryNav.map(renderRow)}
      </ul>

      <div className="hs-divider" role="presentation" />

      <ul className="hs-nav-list">
        {mainNav.slice(0, showMore ? mainNav.length : 8).map(renderRow)}
      </ul>

      <button
        type="button"
        className="hs-more-toggle"
        onClick={() => setShowMore((v) => !v)}
        aria-expanded={showMore}
      >
        <span>{showMore ? "Show less" : "More"}</span>
        <ChevronDown className={`hs-more-chevron${showMore ? " is-open" : ""}`} />
      </button>

      <div className="hs-sidebar-footer">
        <div className="hs-upgrade">
          <p className="hs-upgrade-title">
            <span aria-hidden="true">🚀</span> Upgrade to Enterprise
          </p>
          <Link href="/settings/billing" className="hs-upgrade-btn">
            Talk to Sales
          </Link>
        </div>
      </div>
    </nav>
  );
}
