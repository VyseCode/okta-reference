"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, useState } from "react";
import { Icon, type IconName } from "@/components/icons";

type NavItem = { label: string; href: string; icon: IconName };

const primaryNavigation: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: "dashboard" },
  { label: "People", href: "/directory/people", icon: "users" },
  { label: "Groups", href: "/directory/groups", icon: "group" },
  { label: "Applications", href: "/applications", icon: "apps" },
];

const securityNavigation: NavItem[] = [
  { label: "Authenticators", href: "/security/authenticators", icon: "key" },
  { label: "Policies", href: "/security/policies", icon: "shield" },
];

const reportNavigation: NavItem[] = [
  { label: "System Log", href: "/reports/system-log", icon: "activity" },
];

const suggestions = [
  { label: "People directory", href: "/directory/people", terms: "people users directory" },
  { label: "Applications", href: "/applications", terms: "apps applications integrations" },
  { label: "Groups", href: "/directory/groups", terms: "groups membership" },
  { label: "Policies", href: "/security/policies", terms: "policies sign-on mfa security" },
  { label: "System Log", href: "/reports/system-log", terms: "system log audit events" },
];

function NavigationGroup({
  title,
  items,
  pathname,
}: {
  title: string;
  items: NavItem[];
  pathname: string;
}) {
  return (
    <div className="nav-group">
      <div className="nav-group-title">{title}</div>
      {items.map((item) => {
        const active =
          pathname === item.href ||
          (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));
        return (
          <Link
            aria-current={active ? "page" : undefined}
            className={`nav-link${active ? " is-active" : ""}`}
            href={item.href}
            key={item.href}
          >
            <Icon name={item.icon} size={17} />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </div>
  );
}

export function ConsoleShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const filteredSuggestions = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return [];
    return suggestions.filter(
      (item) =>
        item.label.toLowerCase().includes(needle) ||
        item.terms.split(" ").some((term) => term.startsWith(needle)),
    );
  }, [query]);

  return (
    <div className="console-layout">
      <aside className="sidebar">
        <Link className="brand-lockup" href="/dashboard" aria-label="Okta Admin Console home">
          <span className="okta-mark" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </span>
          <span className="brand-word">okta</span>
          <span className="brand-divider" />
          <span className="brand-admin">Admin</span>
        </Link>

        <button className="org-switcher" type="button" aria-label="Current organization">
          <span className="org-avatar">A</span>
          <span className="org-copy">
            <span className="org-name">Acme Workforce</span>
            <span className="org-domain">acme.okta.local</span>
          </span>
          <Icon className="org-chevron" name="chevron" size={14} />
        </button>

        <div className="sidebar-scroll">
          <NavigationGroup title="ADMIN" items={primaryNavigation} pathname={pathname} />
          <NavigationGroup title="SECURITY" items={securityNavigation} pathname={pathname} />
          <NavigationGroup title="REPORTS" items={reportNavigation} pathname={pathname} />
          <div className="nav-group">
            <div className="nav-group-title">CONFIGURE</div>
            <Link className="nav-link" href="/security/policies">
              <Icon name="settings" size={17} />
              <span>Settings</span>
            </Link>
          </div>
        </div>

        <div className="sidebar-bottom">
          <div className="sidebar-footnote">
            <span className="local-dot" />
            Local simulation
          </div>
          <button className="profile-button" type="button">
            <span className="profile-avatar">AM</span>
            <span className="profile-copy">
              <span>Alex Morgan</span>
              <small>Super Administrator</small>
            </span>
            <Icon name="more" size={17} />
          </button>
        </div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <div className="breadcrumbs">
            <span>Acme Workforce</span>
            <Icon name="chevron" size={13} />
            <span className="crumb-current">Admin Console</span>
          </div>
          <div className="topbar-actions">
            <div className="global-search-wrap">
              <form
                className={`global-search${searchOpen ? " search-focused" : ""}`}
                onSubmit={(event) => {
                  event.preventDefault();
                  if (filteredSuggestions[0]) {
                    window.location.href = filteredSuggestions[0].href;
                    setSearchOpen(false);
                  }
                }}
              >
                <Icon name="search" size={16} />
                <input
                  aria-label="Search the admin console"
                  onBlur={() => window.setTimeout(() => setSearchOpen(false), 120)}
                  onChange={(event) => setQuery(event.target.value)}
                  onFocus={() => setSearchOpen(true)}
                  placeholder="Search"
                  value={query}
                />
                <kbd>⌘ K</kbd>
              </form>
              {searchOpen && query && (
                <div className="search-popover">
                  <div className="search-popover-label">QUICK NAVIGATION</div>
                  {filteredSuggestions.length ? (
                    filteredSuggestions.map((item) => (
                      <Link
                        href={item.href}
                        key={item.href}
                        onMouseDown={() => setSearchOpen(false)}
                      >
                        <Icon name="search" size={14} />
                        {item.label}
                        <Icon className="search-arrow" name="arrow" size={14} />
                      </Link>
                    ))
                  ) : (
                    <div className="search-no-results">No matching sections found</div>
                  )}
                </div>
              )}
            </div>
            <span className="topbar-separator" />
            <button className="icon-button" aria-label="Help" type="button">
              <Icon name="help" size={18} />
            </button>
            <button className="icon-button notification-button" aria-label="Notifications" type="button">
              <Icon name="bell" size={18} />
              <span />
            </button>
            <span className="topbar-avatar">AM</span>
          </div>
        </header>
        <main className="main-content">{children}</main>
        <footer className="workspace-footer">
          <span>Okta Workforce Identity</span>
          <span className="footer-divider">·</span>
          <span>Preview environment</span>
          <span className="footer-spacer" />
          <span>Build 2026.12</span>
        </footer>
      </div>
    </div>
  );
}
