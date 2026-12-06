'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, animate, motion, useDragControls, useMotionValue, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { Wifi, LayoutDashboard, FilePlus, Package, Archive, Download, LogOut, History, Shield, Users, UserCircle2, FileText, WalletCards, MoreHorizontal, ArrowUpRight, StickyNote, MessageCircle, CalendarDays, ScanLine } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import ThemeToggle from '@/components/ThemeToggle';
import { cn } from '@/lib/utils';
import { useTheme } from 'next-themes';
import { useCurrentUser } from '@/components/CurrentUserProvider';
import { getScheduledTheme, THEME_PREFERENCE_KEY } from '@/components/ThemeProvider';

const navGroups = [
  { label: 'Ringkasan', items: [
    { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/monthly-recap', label: 'Rekap Bulanan', icon: CalendarDays },
  ] },
  { label: 'Operasional', items: [
    { href: '/customers/all', label: 'Pelanggan', icon: Users },
    { href: '/collector', label: 'Setoran Harian', icon: WalletCards },
    { href: '/arrears', label: 'Tunggakan', icon: FileText },
    { href: '/cek-nota', label: 'Cek Nota', icon: ScanLine },
    { href: '/chat', label: 'Chat AI', icon: MessageCircle },
    { href: '/notes', label: 'Catatan', icon: StickyNote },
    { href: '/billing/add', label: 'Tambah Pelanggan', icon: FilePlus },
  ] },
  { label: 'Data', items: [
    { href: '/packages', label: 'Paket Internet', icon: Package },
    { href: '/archived', label: 'Arsip Pelanggan', icon: Archive },
    { href: '/export', label: 'Ekspor Data', icon: Download },
  ] },
  { label: 'Pengawasan', items: [
    { href: '/audit', label: 'Log Aktivitas', icon: History },
    { href: '/admins', label: 'Pengelolaan Admin', icon: Shield },
  ] },
  { label: 'Akun', items: [{ href: '/profile', label: 'Profil', icon: UserCircle2 }] },
];

const mobileNav = [
  { href: '/dashboard', label: 'Ringkasan', icon: LayoutDashboard },
  { href: '/customers/all', label: 'Pelanggan', icon: Users },
  { href: '/collector', label: 'Setoran', icon: WalletCards },
  { href: '/arrears', label: 'Tunggakan', icon: FileText },
];

const desktopNav = [
  { href: '/dashboard', label: 'Ringkasan' },
  { href: '/customers/all', label: 'Pelanggan' },
  { href: '/collector', label: 'Setoran' },
  { href: '/arrears', label: 'Tunggakan' },
  { href: '/monthly-recap', label: 'Rekap' },
];

export default function NavSidebar() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [backdropInteractive, setBackdropInteractive] = useState(true);
  const [sheetHeight, setSheetHeight] = useState(600);
  const sheetRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const sheetDragY = useMotionValue(0);
  const sheetAnimationRef = useRef<{ stop: () => void } | null>(null);
  const backdropInteractiveRef = useRef(true);
  const dragControls = useDragControls();
  const { setTheme } = useTheme();
  const prefersReducedMotion = useReducedMotion();
  const sheetMaxDrag = Math.max(sheetHeight - 56, 1);
  const backdropOpacity = useTransform(sheetDragY, [0, 240], [1, 0.15]);
  const [isScrolling, setIsScrolling] = useState(false);
  const [isMobileScrolling, setIsMobileScrolling] = useState(false);
  const [isMobileNavFocused, setIsMobileNavFocused] = useState(false);
  const [isLogoHovered, setIsLogoHovered] = useState(false);
  const [isLogoFocused, setIsLogoFocused] = useState(false);
  const [isLogoPressed, setIsLogoPressed] = useState(false);
  const scrollResetTimeout = useRef<number | null>(null);
  const mobileScrollResetTimeout = useRef<number | null>(null);
  const logoResetTimeout = useRef<number | null>(null);
  const { scrollY } = useScroll();
  const currentUser = useCurrentUser();
  const username = currentUser?.username || '';
  const roles = currentUser?.roles || [];
  const isSuperadmin = roles.includes('superadmin');
  const visibleGroups = navGroups.map((group) => ({
    ...group,
    items: group.items.filter((item) => item.href !== '/admins' || isSuperadmin),
  })).filter((group) => group.items.length > 0);
  const desktopNavHrefs = new Set(desktopNav.map((item) => item.href));
  const desktopMoreGroups = visibleGroups.map((group) => ({
    ...group,
    items: group.items.filter((item) => !desktopNavHrefs.has(item.href) && item.href !== '/profile'),
  })).filter((group) => group.items.length > 0);
  const activeItem = visibleGroups.flatMap((group) => group.items)
    .find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));

  useMotionValueEvent(scrollY, 'change', (latest) => {
    if (scrollResetTimeout.current !== null) {
      window.clearTimeout(scrollResetTimeout.current);
    }
    if (mobileScrollResetTimeout.current !== null) {
      window.clearTimeout(mobileScrollResetTimeout.current);
    }

    if (latest <= 0) {
      setIsScrolling(false);
      setIsMobileScrolling(false);
      scrollResetTimeout.current = null;
      mobileScrollResetTimeout.current = null;
      return;
    }

    setIsScrolling(true);
    scrollResetTimeout.current = window.setTimeout(() => {
      setIsScrolling(false);
      scrollResetTimeout.current = null;
    }, 160);

    if (latest >= 100) {
      setIsMobileScrolling(true);
      mobileScrollResetTimeout.current = window.setTimeout(() => {
        setIsMobileScrolling(false);
        mobileScrollResetTimeout.current = null;
      }, 900);
    } else {
      setIsMobileScrolling(false);
      if (mobileScrollResetTimeout.current !== null) {
        window.clearTimeout(mobileScrollResetTimeout.current);
        mobileScrollResetTimeout.current = null;
      }
    }
  });

  useEffect(() => {
    return () => {
      if (scrollResetTimeout.current !== null) {
        window.clearTimeout(scrollResetTimeout.current);
      }
      if (mobileScrollResetTimeout.current !== null) {
        window.clearTimeout(mobileScrollResetTimeout.current);
      }
      if (logoResetTimeout.current !== null) {
        window.clearTimeout(logoResetTimeout.current);
      }
    };
  }, []);

  useEffect(() => {
    setIsMobileNavFocused(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [mobileOpen]);

  useEffect(() => {
    if (!mobileOpen) return;
    const sheet = sheetRef.current;
    const menuButton = menuButtonRef.current;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const focusables = () => Array.from(
      sheet?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])',
      ) ?? [],
    ).filter((element) => element.offsetParent !== null);

    focusables()[0]?.focus();

    const trapFocus = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      const items = focusables();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', trapFocus);
    return () => {
      document.removeEventListener('keydown', trapFocus);
      (previouslyFocused && previouslyFocused !== document.body ? previouslyFocused : menuButton)?.focus();
    };
  }, [mobileOpen]);

  useEffect(() => {
    return () => {
      sheetAnimationRef.current?.stop();
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    backdropInteractiveRef.current = true;
    setBackdropInteractive(true);
    sheetAnimationRef.current?.stop();
    const controls = animate(sheetDragY, 0, {
      duration: prefersReducedMotion ? 0 : 0.6,
      ease: [0.4, 0, 0.2, 1],
    });
    sheetAnimationRef.current = controls;
    return () => controls.stop();
  }, [mobileOpen, sheetDragY, prefersReducedMotion]);

  useEffect(() => {
    if (!mobileOpen) return;
    const element = sheetRef.current;
    if (!element) return;
    const updateHeight = () => setSheetHeight(element.offsetHeight);
    updateHeight();
    const observer = new ResizeObserver(updateHeight);
    observer.observe(element);
    return () => observer.disconnect();
  }, [mobileOpen]);

  const syncBackdrop = (interactive: boolean) => {
    if (backdropInteractiveRef.current === interactive) return;
    backdropInteractiveRef.current = interactive;
    setBackdropInteractive(interactive);
  };

  const toggleMobileMenu = () => {
    if (mobileOpen) {
      setMobileOpen(false);
      return;
    }
    sheetDragY.set(prefersReducedMotion ? 0 : 56);
    setMobileOpen(true);
  };

  const handleLogout = async () => {
    setTheme(getScheduledTheme());
    window.localStorage.removeItem(THEME_PREFERENCE_KEY);
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  };

  const isCompact = isScrolling && !isLogoHovered && !isLogoFocused && !isLogoPressed;
  const compactMobileNav = isMobileScrolling && !mobileOpen && !isMobileNavFocused;
  const hasCompactActive = mobileNav.some((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
  const compactActiveItem = activeItem ?? { href: '/dashboard', label: 'Tagihan WiFi', icon: LayoutDashboard };
  const CompactActiveIcon = compactActiveItem.icon;

  const startLogoPress = () => {
    if (logoResetTimeout.current !== null) {
      window.clearTimeout(logoResetTimeout.current);
      logoResetTimeout.current = null;
    }
    setIsLogoPressed(true);
  };

  const releaseLogoAfterPress = () => {
    if (logoResetTimeout.current !== null) {
      window.clearTimeout(logoResetTimeout.current);
    }
    logoResetTimeout.current = window.setTimeout(() => {
      setIsLogoPressed(false);
      logoResetTimeout.current = null;
    }, 650);
  };

  const NavContent = () => (
    <>
      <div
        className="ledger-reveal px-4 pb-4 pt-3"
        style={{ '--ledger-delay': '0.02s' } as React.CSSProperties}
      >
        <Link
          href="/dashboard"
          className="flex items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)]"
          onClick={() => setMobileOpen(false)}
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[var(--ll-accent)] text-[var(--ll-cta-ink)]">
            <Wifi className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-sm font-medium text-[var(--ll-ink)]">Tagihan WiFi</h1>
            <p className="truncate text-xs text-[var(--ll-muted)]">Administrasi jaringan</p>
          </div>
        </Link>
      </div>

      <nav className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-3 pb-4" aria-label="Navigasi utama">
        {visibleGroups.map((group, groupIndex) => (
          <div
            key={group.label}
            className="ledger-reveal"
            style={{ '--ledger-delay': `${0.06 + groupIndex * 0.04}s` } as React.CSSProperties}
          >
            <p className="ledger-mono mb-1.5 px-3 text-[var(--ll-muted)]">{group.label}</p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    aria-current={isActive ? 'page' : undefined}
                    className={cn(
                      'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)]',
                      isActive
                        ? 'bg-[var(--ll-chip)] font-medium text-[var(--ll-ink)]'
                        : 'text-[var(--ll-muted)] hover:bg-[var(--ll-chip)] hover:text-[var(--ll-ink)]'
                    )}
                  >
                    <motion.span
                      whileHover={prefersReducedMotion ? undefined : { y: -1 }}
                      className={cn(isActive ? 'text-[var(--ll-accent)]' : 'text-[var(--ll-muted)]')}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </motion.span>
                    <span>{item.label}</span>
                    {isActive && <ArrowUpRight className="ml-auto h-3.5 w-3.5 text-[var(--ll-accent)]" aria-hidden="true" />}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div
        className="ledger-reveal border-t border-[var(--ll-line)] px-3 pb-1 pt-3"
        style={{ '--ledger-delay': '0.26s' } as React.CSSProperties}
      >
        <ThemeToggle className="mb-2 w-full justify-start rounded-xl text-[var(--ll-muted)] hover:bg-[var(--ll-chip)] hover:text-[var(--ll-ink)]" />
        <div className="flex items-center justify-between gap-2 overflow-hidden rounded-xl border border-[var(--ll-line)] bg-[var(--ll-field)] px-2.5 py-2">
          <Link
            href="/profile"
            onClick={() => setMobileOpen(false)}
            className="flex min-w-0 items-center gap-2 rounded-lg text-sm font-medium text-[var(--ll-ink)] transition-colors hover:text-[var(--ll-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)]"
          >
            <UserCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="min-w-0 truncate" title={username || 'Admin'}>{username || 'Admin'}</span>
            <span className="sr-only">Profil</span>
          </Link>
          <Button
            variant="ghost"
            onClick={handleLogout}
            className="shrink-0 justify-start gap-2 px-2 text-[var(--ll-muted)] hover:bg-transparent hover:text-destructive"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span className="hidden xl:inline">Keluar</span>
          </Button>
        </div>
      </div>
    </>
  );

  return (
    <>
      <header className="fixed inset-x-0 top-3 z-40 hidden justify-center px-3 min-[60rem]:flex">
        <motion.div
          layout
          animate={{ opacity: isCompact ? 0.5 : 1 }}
          transition={prefersReducedMotion
            ? { layout: { duration: 0 }, opacity: { duration: 0 } }
            : {
                layout: { type: 'spring', stiffness: 520, damping: 38, mass: 0.5 },
                  opacity: { duration: 0.14, ease: 'easeOut' },
              }}
          className={cn(
            'flex max-w-full items-center whitespace-nowrap rounded-full border border-border/80 bg-background p-1',
            isCompact ? 'gap-0' : 'gap-0.5'
          )}
        >
          <Link
            href="/dashboard"
            className="flex shrink-0 items-center gap-2 rounded-full px-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Tagihan WiFi, Dashboard"
            onPointerEnter={(event) => {
              if (event.pointerType !== 'touch') setIsLogoHovered(true);
            }}
            onPointerLeave={(event) => {
              if (event.pointerType !== 'touch') setIsLogoHovered(false);
            }}
            onPointerDown={startLogoPress}
            onPointerUp={releaseLogoAfterPress}
            onPointerCancel={() => setIsLogoPressed(false)}
            onFocus={() => setIsLogoFocused(true)}
            onBlur={() => setIsLogoFocused(false)}
            onClick={releaseLogoAfterPress}
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <Wifi className="h-4 w-4" aria-hidden="true" />
            </span>
            <AnimatePresence initial={false}>
              {!isCompact && (
                <motion.span
                  initial={prefersReducedMotion ? false : { opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0, x: -6 }}
                  transition={{ duration: prefersReducedMotion ? 0 : 0.12, ease: 'easeOut' }}
                  className="hidden text-sm font-semibold min-[60rem]:inline"
                >
                  Tagihan WiFi
                </motion.span>
              )}
            </AnimatePresence>
          </Link>

          <motion.div
            initial={false}
            animate={{
              width: isCompact ? 0 : 'auto',
              opacity: isCompact ? 0 : 1,
              x: isCompact ? 8 : 0,
              scale: isCompact ? 0.98 : 1,
            }}
            transition={prefersReducedMotion
              ? { duration: 0 }
              : {
                  width: { type: 'spring', stiffness: 540, damping: 38, mass: 0.5 },
                  opacity: { duration: 0.14, ease: 'easeOut' },
                  x: { type: 'spring', stiffness: 540, damping: 38, mass: 0.5 },
                  scale: { type: 'spring', stiffness: 540, damping: 38, mass: 0.5 },
                }}
            aria-hidden={isCompact}
            {...({ inert: isCompact } as any)}
            className="flex min-w-0 shrink-0 items-center gap-0.5 overflow-hidden"
          >
            <nav className="flex shrink-0 items-center gap-0.5" aria-label="Navigasi utama">
              {desktopNav.map((item) => {
                const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={isActive ? 'page' : undefined}
                    className={cn(
                      'relative inline-flex h-11 shrink-0 items-center whitespace-nowrap rounded-full px-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring xl:px-3',
                      isActive ? 'text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    )}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="desktop-nav-active-pill"
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-full bg-primary/10"
                        transition={prefersReducedMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 560, damping: 38, mass: 0.5 }}
                      />
                    )}
                    <span className="relative">{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            {desktopMoreGroups.length > 0 && mounted && (
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    aria-label="Lainnya"
                    className="ml-1 h-11 gap-1.5 rounded-full px-2.5 text-sm text-muted-foreground"
                  >
                    <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                    <span className="hidden min-[60rem]:inline">Lainnya</span>
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-72 rounded-xl p-2">
                  <nav aria-label="Navigasi lainnya" className="max-h-[min(70dvh,32rem)] space-y-3 overflow-y-auto">
                    {desktopMoreGroups.map((group) => (
                      <div key={group.label}>
                        <p className="px-2 pb-1 text-[11px] font-medium text-muted-foreground">{group.label}</p>
                        <ul className="space-y-0.5">
                          {group.items.map((item) => {
                            const Icon = item.icon;
                            const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
                            return (
                              <li key={item.href}>
                                <Link
                                  href={item.href}
                                  aria-current={isActive ? 'page' : undefined}
                                  className={cn(
                                    'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors',
                                    isActive ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                                  )}
                                >
                                  <Icon className="h-4 w-4" aria-hidden="true" />
                                  {item.label}
                                </Link>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    ))}
                  </nav>
                </PopoverContent>
              </Popover>
            )}

            <ThemeToggle showLabel={false} className="h-11 w-11 rounded-full p-0" />
            <Link
              href="/profile"
              title={username || 'Profil'}
              aria-label={username ? `Profil ${username}` : 'Profil'}
              className="inline-flex h-11 max-w-36 items-center gap-2 rounded-full px-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <UserCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden truncate xl:inline">{username || 'Admin'}</span>
            </Link>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Keluar"
              title="Keluar"
              onClick={handleLogout}
              className="h-11 w-11 rounded-full text-muted-foreground hover:text-destructive"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </Button>
          </motion.div>
        </motion.div>
      </header>

      <header
        className={cn(
          'fixed inset-x-0 top-0 z-40 border-b border-[var(--ll-line)] bg-[var(--ll-sheet)] transition-shadow duration-300 min-[60rem]:hidden',
          isScrolling ? 'shadow-[0_10px_30px_-24px_var(--ll-sheet-shadow)]' : 'shadow-none'
        )}
      >
        <div className="flex h-14 items-center justify-between gap-3 px-3">
          <Link
            href="/dashboard"
            className="flex min-w-0 items-center gap-2.5 rounded-xl pr-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)]"
            onClick={() => setMobileOpen(false)}
            aria-label="Tagihan WiFi, Dashboard"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[var(--ll-accent)] text-[var(--ll-cta-ink)]">
              <Wifi className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="ledger-mono block truncate text-[var(--ll-muted)]">Tagihan WiFi</span>
              <span className="relative block h-4 overflow-hidden">
                <AnimatePresence initial={false} mode="popLayout">
                  <motion.span
                    key={activeItem?.href || 'fallback'}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
                    transition={{ duration: prefersReducedMotion ? 0 : 0.2, ease: [0.16, 1, 0.3, 1] }}
                    className="block truncate text-[13px] font-medium leading-4 text-[var(--ll-ink)]"
                  >
                    {activeItem?.label || 'Tagihan WiFi'}
                  </motion.span>
                </AnimatePresence>
              </span>
            </span>
          </Link>
          <ThemeToggle
            showLabel={false}
            size="icon"
            className="h-11 w-11 shrink-0 rounded-full text-[var(--ll-ink)] hover:bg-[var(--ll-chip)] dark:text-[var(--ll-ink)] dark:hover:bg-[var(--ll-chip)]"
          />
        </div>
      </header>

      <nav
        className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] z-40 flex justify-center min-[60rem]:hidden"
        aria-label="Navigasi cepat"
        onFocusCapture={(event) => {
          const target = event.target as HTMLElement | null;
          if (target?.matches(':focus-visible')) setIsMobileNavFocused(true);
        }}
        onBlurCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            setIsMobileNavFocused(false);
          }
        }}
      >
        <div
          className={cn(
            'relative flex items-stretch gap-0.5 overflow-hidden border border-[var(--ll-line)] p-1 transition-[width,background-color,box-shadow,border-color] duration-200 ease-out will-change-transform',
            compactMobileNav
              ? 'ledger-glass mx-auto h-[3.25rem] w-[13.5rem] rounded-[18px] shadow-[0_14px_35px_-18px_var(--ll-sheet-shadow)]'
              : 'h-[4.25rem] w-full rounded-[20px] bg-[var(--ll-sheet)] shadow-[0_18px_45px_-20px_var(--ll-sheet-shadow)]'
          )}
        >
          {compactMobileNav && !hasCompactActive && (
            <div className="min-w-0 shrink-0 overflow-hidden transition-[width,opacity] duration-200 ease-out">
              <Link
                href={compactActiveItem.href}
                aria-current="page"
                onClick={() => setMobileOpen(false)}
                className="flex h-full items-center gap-2 rounded-[12px] px-2 text-[11px] font-semibold text-[var(--ll-ink)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)]"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[9px] bg-[var(--ll-chip)] text-[var(--ll-accent)]">
                  <CompactActiveIcon className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>
                <span className="max-w-[6.5rem] truncate">{compactActiveItem.label}</span>
              </Link>
            </div>
          )}
          {mobileNav.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const hidden = compactMobileNav && !isActive;
            return (
              <div
                key={item.href}
                className={cn(
                  'min-w-0 overflow-hidden transition-[width,opacity] duration-200 ease-out',
                  hidden ? 'w-0 opacity-0 pointer-events-none' : 'opacity-100',
                  compactMobileNav ? 'shrink-0' : 'flex-1'
                )}
                aria-hidden={hidden || undefined}
              >
                <Link
                  href={item.href}
                  aria-current={isActive ? 'page' : undefined}
                  tabIndex={hidden ? -1 : undefined}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    'relative flex h-full w-full min-w-0 items-center justify-center rounded-[14px] text-[10px] font-medium transition-[color,transform,background-color] duration-150 motion-safe:active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)]',
                    compactMobileNav
                      ? 'gap-2 px-2 text-[11px] font-semibold'
                      : 'flex-col gap-0.5 px-1 pb-1',
                    isActive ? 'text-[var(--ll-ink)]' : 'text-[var(--ll-muted)] hover:text-[var(--ll-ink)]'
                  )}
                >
                  {compactMobileNav ? (
                    <>
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[9px] bg-[var(--ll-chip)] text-[var(--ll-accent)]">
                        <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                      </span>
                      <span className="max-w-[6.5rem] truncate">{item.label}</span>
                    </>
                  ) : (
                    <>
                      <span className="relative flex h-7 w-11 items-center justify-center">
                        {isActive && (
                          <motion.span
                            layoutId="mobile-nav-active-pill"
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 rounded-[10px] bg-[var(--ll-chip)]"
                            transition={prefersReducedMotion
                              ? { duration: 0 }
                              : { type: 'spring', stiffness: 560, damping: 38, mass: 0.5 }}
                          />
                        )}
                        <motion.span
                          animate={isActive ? { y: -1, scale: 1.06 } : { y: 0, scale: 1 }}
                          transition={prefersReducedMotion
                            ? { duration: 0 }
                            : { type: 'spring', stiffness: 520, damping: 26, mass: 0.5 }}
                          className={cn('relative flex items-center justify-center', isActive && 'text-[var(--ll-accent)]')}
                        >
                          <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                        </motion.span>
                      </span>
                      <span className={cn('truncate leading-none', isActive && 'font-semibold')}>{item.label}</span>
                      {isActive && (
                        <motion.span
                          layoutId="mobile-nav-active-bar"
                          aria-hidden="true"
                          className="pointer-events-none absolute bottom-1 h-[2px] w-4 rounded-full bg-[var(--ll-accent)]"
                          transition={prefersReducedMotion
                            ? { duration: 0 }
                            : { type: 'spring', stiffness: 560, damping: 38, mass: 0.5 }}
                        />
                      )}
                    </>
                  )}
                </Link>
              </div>
            );
          })}
          <Button
            ref={menuButtonRef}
            type="button"
            variant="ghost"
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            onClick={toggleMobileMenu}
            className={cn(
              'relative flex h-full items-center justify-center rounded-[14px] text-[10px] font-medium transition-[color,transform,background-color] duration-150 hover:bg-transparent motion-safe:active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)]',
              compactMobileNav ? 'shrink-0 flex-row gap-1.5 px-2.5 text-[11px]' : 'flex-1 flex-col gap-0.5 px-1 pb-1',
              mobileOpen ? 'bg-[var(--ll-chip)] text-[var(--ll-ink)]' : 'text-[var(--ll-muted)] hover:text-[var(--ll-ink)]'
            )}
          >
            <motion.span
              animate={{ rotate: mobileOpen ? 90 : 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.5, ease: [0.16, 1, 0.3, 1] }}
              className={cn(
                'flex items-center justify-center',
                compactMobileNav ? 'h-7 w-7' : 'h-7 w-11',
                mobileOpen && 'text-[var(--ll-accent)]'
              )}
            >
              <MoreHorizontal className="h-[18px] w-[18px]" aria-hidden="true" />
            </motion.span>
            <span className="leading-none">{mobileOpen ? 'Tutup' : 'Menu'}</span>
          </Button>
        </div>
      </nav>

      <AnimatePresence initial={false}>
        {mobileOpen && (
          <motion.div
            className="pointer-events-none fixed inset-0 z-30 min-[60rem]:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.25, ease: [0.4, 0, 0.2, 1] }}
          >
            <motion.div
              aria-hidden="true"
              className="absolute inset-0 bg-black/35"
              style={{ opacity: backdropOpacity, pointerEvents: backdropInteractive ? 'auto' : 'none' }}
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              ref={sheetRef}
              id="mobile-navigation"
              role="dialog"
              aria-modal="true"
              aria-label="Semua menu"
              className="pointer-events-auto fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] flex max-h-[72dvh] flex-col overflow-hidden overscroll-contain rounded-[26px] border border-[var(--ll-line)] bg-[var(--ll-sheet)] pb-3 shadow-[0_28px_70px_-24px_var(--ll-sheet-shadow)]"
              style={prefersReducedMotion ? undefined : { y: sheetDragY }}
              drag={prefersReducedMotion ? false : 'y'}
              dragControls={dragControls}
              dragListener={false}
              dragConstraints={{ top: 0, bottom: sheetMaxDrag }}
              dragElastic={0.06}
              dragMomentum={false}
              dragTransition={{ bounceStiffness: 520, bounceDamping: 38, power: 0.18, timeConstant: 180 }}
              onDragStart={() => {
                sheetAnimationRef.current?.stop();
                sheetAnimationRef.current = null;
              }}
              onDrag={() => {
                const height = sheetHeight || 1;
                syncBackdrop(sheetDragY.get() <= height * 0.6);
              }}
              onDragEnd={(_event, info) => {
                const height = sheetHeight || 1;
                if (info.velocity.y > 900) {
                  setMobileOpen(false);
                  return;
                }
                const nextY = Math.min(Math.max(sheetDragY.get(), 0), sheetMaxDrag);
                syncBackdrop(nextY <= height * 0.6);
                sheetAnimationRef.current?.stop();
                sheetAnimationRef.current = animate(sheetDragY, nextY, {
                  type: 'spring',
                  stiffness: 420,
                  damping: 34,
                  mass: 0.6,
                });
              }}
            >
              <button
                type="button"
                aria-label="Geser menu"
                className="flex w-full shrink-0 cursor-grab touch-none select-none justify-center py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ll-accent)] active:cursor-grabbing"
                onPointerDown={(event) => dragControls.start(event)}
              >
                <span className="h-1.5 w-12 rounded-full bg-[var(--ll-line)] transition-colors" />
              </button>
              {NavContent()}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
