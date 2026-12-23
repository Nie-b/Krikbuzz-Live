'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Radio, Trophy, User } from 'lucide-react';
import { useApp } from '../lib/AppContext';

const ITEMS = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/live', label: 'Live', icon: Radio },
  { href: '/recap', label: 'Recap', icon: Trophy },
  { href: '/auth', label: 'Account', icon: User },
];

export default function MobileBottomNav() {
  const pathname = usePathname();
  const { auth } = useApp();

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-surface-container-low border-t border-outline-variant"
    >
      <div className="grid grid-cols-4 h-14">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
          const label = item.href === '/auth' && auth?.user ? 'Profile' : item.label;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 transition-colors duration-state-change ${
                active ? 'text-primary border-t-2 border-primary' : 'text-on-surface-variant'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              <span className="font-label text-[10px] uppercase tracking-wider">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
