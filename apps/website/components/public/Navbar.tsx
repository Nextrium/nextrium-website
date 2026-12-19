'use client'

import Link from 'next/link'
import { useState } from 'react'
import Wordmark from '@nextrium/brand/Wordmark'

const NAV_LINKS = [
  { label: 'Products', href: '/products' },
  { label: 'Services', href: '/services' },
  { label: 'Events',   href: '/events'   },
  { label: 'Hub',      href: '/hub'      },
  { label: 'Blog',     href: '/blog'     },
  { label: 'About',    href: '/about'    },
  { label: 'Careers',  href: '/careers'  },
]

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <>
      <style>{`
        .navbar {
          position: fixed; top: 0; left: 0; right: 0; z-index: 100;
          height: var(--nav-height);
          background: color-mix(in srgb, var(--navy-deep) 92%, transparent);
          backdrop-filter: blur(12px);
          border-bottom: 1px solid rgba(255,255,255,0.06);
        }
        .navbar-inner {
          display: flex; align-items: center; justify-content: space-between;
          gap: 16px;
          height: 100%;
          max-width: var(--max-width);
          margin-inline: auto;
          padding-inline: var(--container-px);
        }
        .navbar-links {
          display: flex; align-items: center; gap: clamp(16px, 2vw, 28px); list-style: none;
        }
        .navbar-links a {
          font-size: 14px; color: var(--grey-mid); text-decoration: none;
          transition: color var(--transition-base); white-space: nowrap;
        }
        .navbar-links a:hover { color: var(--white); }
        .navbar-actions {
          display: flex; align-items: center; gap: 8px; flex-shrink: 0;
        }
        .navbar-contact {
          font-size: 13px; font-weight: 500; color: var(--white);
          text-decoration: none; padding: 8px 18px;
          border: 1px solid rgba(255,255,255,0.25);
          transition: border-color var(--transition-base), background var(--transition-base);
          white-space: nowrap;
        }
        .navbar-contact:hover { border-color: var(--orange); }
        .navbar-opps {
          border-color: var(--orange);
        }
        .navbar-opps:hover {
          background: color-mix(in srgb, var(--orange) 14%, transparent);
        }
        .navbar-contact:focus-visible, .navbar-links a:focus-visible, .navbar-ham:focus-visible, .mobile-menu a:focus-visible {
          outline: 2px solid var(--orange);
          outline-offset: 2px;
        }
        .navbar-ham {
          display: none; flex-direction: column; gap: 5px;
          cursor: pointer; background: none; border: none;
          padding: 6px; margin-left: 8px;
        }
        .navbar-ham span {
          display: block; width: 22px; height: 2px; background: var(--white);
          transition: transform var(--transition-base), opacity var(--transition-base);
        }
        .mobile-menu {
          display: none; position: fixed;
          top: var(--nav-height); left: 0; right: 0;
          background: var(--navy-deep);
          border-bottom: 1px solid rgba(255,255,255,0.06);
          padding: 24px var(--container-px) 32px; z-index: 99;
          max-height: calc(100dvh - var(--nav-height));
          overflow-y: auto;
          overscroll-behavior: contain;
        }
        .mobile-menu.open { display: flex; flex-direction: column; gap: 0; }
        .mobile-menu a {
          font-size: 18px; color: var(--grey-mid); text-decoration: none;
          padding: 14px 0; border-bottom: 1px solid rgba(255,255,255,0.05);
          transition: color var(--transition-base);
        }
        .mobile-menu a:hover { color: var(--white); }
        .mobile-menu-actions {
          display: flex; flex-direction: column; gap: 10px; margin-top: 20px;
        }
        .mobile-menu-contact {
          font-size: 14px !important; font-weight: 500;
          color: var(--white) !important; text-decoration: none;
          padding: 14px 20px !important; border: 1px solid rgba(255,255,255,0.25) !important;
          display: flex; align-items: center; justify-content: space-between;
        }
        .mobile-menu-opps {
          border-color: var(--orange) !important;
        }
        @media (max-width: 1060px) {
          .navbar-links { display: none; }
          .navbar-ham   { display: flex; }
        }
        @media (max-width: 560px) {
          .navbar-inner { gap: 8px; }
          .navbar-contact-secondary { display: none; }
          .navbar-contact { padding: 7px 11px; font-size: 12px; }
          .navbar-ham { margin-left: 2px; }
        }
      `}</style>

      <header className="navbar" role="banner">
        <div className="navbar-inner">
          <Link href="/" aria-label="Home">
            <Wordmark size="md" variant="dark" />
          </Link>
          <nav aria-label="Main navigation">
            <ul className="navbar-links">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href}>{link.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="navbar-actions">
            <Link href="/apply" className="navbar-contact navbar-opps">Opportunities</Link>
            <Link href="/contact" className="navbar-contact navbar-contact-secondary">Contact →</Link>
            <button
              type="button"
              className="navbar-ham"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(!menuOpen)}
            >
              <span /><span /><span />
            </button>
          </div>
        </div>
      </header>

      <div className={`mobile-menu ${menuOpen ? 'open' : ''}`} aria-hidden={!menuOpen}>
        {NAV_LINKS.map((link) => (
          <Link key={link.href} href={link.href} onClick={() => setMenuOpen(false)}>
            {link.label}
          </Link>
        ))}
        <div className="mobile-menu-actions">
          <Link href="/apply" className="mobile-menu-contact mobile-menu-opps" onClick={() => setMenuOpen(false)}>
            <span>Opportunities</span>
            <span>→</span>
          </Link>
          <Link href="/contact" className="mobile-menu-contact" onClick={() => setMenuOpen(false)}>
            <span>Contact</span>
            <span>→</span>
          </Link>
        </div>
      </div>
    </>
  )
}
