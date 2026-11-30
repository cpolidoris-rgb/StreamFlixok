'use client';

import Link from 'next/link';
import { LogOut, Video, Search, X, Calendar, ShieldCheck } from 'lucide-react';
import { useUser } from '@/firebase/auth/use-user';
import { useAuth, useFirestore, useMemoFirebase } from '@/firebase/provider';
import { signOut } from 'firebase/auth';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import LoginDialog from './login-dialog';
import { useDoc } from '@/firebase/firestore/use-doc';
import { doc } from 'firebase/firestore';
import StreamFlixLogo from './streamflix-logo';
import type { UserProfile } from '@/lib/data';
import { isMasterAdmin } from '@/lib/admin';
import { cn } from '@/lib/utils';
import { useState, useEffect, useRef } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

export default function AppHeader({
  searchQuery,
  setSearchQuery,
}: {
  searchQuery?: string;
  setSearchQuery?: (q: string) => void;
}) {
  const { user } = useUser();
  const auth = useAuth();
  const firestore = useFirestore();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeCategory = searchParams.get('category') || '';

  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 16);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (searchOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [searchOpen]);

  const userProfileRef = useMemoFirebase(() => {
    if (!firestore || !user?.uid) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user?.uid]);
  const { data: userProfile } = useDoc<UserProfile>(userProfileRef);
  const isAdmin = isMasterAdmin(user, userProfile);

  const navItems = [
    { label: 'Inicio', href: '/', active: pathname === '/' && !activeCategory },
    { label: 'Grilla', href: '/schedule', active: pathname === '/schedule' },
    { label: 'Streaming', href: '/?category=Streaming', active: activeCategory === 'Streaming' },
    { label: 'Noticias', href: '/?category=TV%20Noticias', active: activeCategory === 'TV Noticias' },
    { label: 'Deportes', href: '/?category=Deportes', active: activeCategory === 'Deportes' },
  ];

  return (
    <header
      className={cn(
        'fixed top-0 left-0 right-0 z-50 w-full transition-colors duration-200',
        scrolled
          ? 'bg-black/90 backdrop-blur-xl border-b border-white/10 shadow-lg'
          : 'bg-gradient-to-b from-black/90 via-black/55 to-transparent'
      )}
    >
      <div className="w-full max-w-[1600px] mx-auto h-16 lg:h-20 px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-4 lg:gap-8">
        {/* Zona 1: Marca */}
        <Link href="/" className="shrink-0 flex items-center">
          <StreamFlixLogo className="w-[114px] sm:w-[136px] lg:w-[148px] h-auto transition-transform duration-200 hover:scale-[1.03]" />
        </Link>

        {/* Zona 2: Navegación principal */}
        <nav className="hidden md:flex items-center gap-6 min-w-0">
          {navItems.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className={cn(
                'text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-200 py-1 border-b-2',
                item.active
                  ? 'text-white border-[#e50914]'
                  : 'text-zinc-300 border-transparent hover:text-white'
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Zona 3: Acciones (siempre visibles dentro de la pantalla) */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {setSearchQuery && (
            <div className="flex items-center">
              {searchOpen || searchQuery ? (
                <div className="flex items-center bg-zinc-900/95 border border-white/15 rounded-lg h-9 px-2.5 w-36 sm:w-52">
                  <Search className="w-3.5 h-3.5 text-zinc-400 shrink-0 mr-1.5" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery || ''}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar canal..."
                    aria-label="Buscar canal"
                    className="bg-transparent text-xs text-white placeholder:text-zinc-500 focus:outline-none w-full min-w-0"
                  />
                  <button
                    type="button"
                    aria-label="Cerrar búsqueda"
                    onClick={() => {
                      setSearchQuery('');
                      setSearchOpen(false);
                    }}
                    className="text-zinc-400 hover:text-white ml-1 shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setSearchOpen(true)}
                  aria-label="Buscar canales"
                  className="h-9 w-9 rounded-lg flex items-center justify-center text-zinc-300 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <Search className="w-4 h-4" />
                </button>
              )}
            </div>
          )}

          <Link
            href="/schedule"
            aria-label="Grilla semanal"
            className="md:hidden inline-flex items-center justify-center h-9 w-9 rounded-lg bg-white/10 hover:bg-white/15 text-zinc-200 border border-white/10 shrink-0 transition-colors"
          >
            <Calendar className="w-4 h-4" />
          </Link>

          <Link
            href="/broadcast"
            className="inline-flex items-center gap-1.5 h-9 px-3 sm:px-4 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
          >
            <Video className="w-3.5 h-3.5 text-[#e50914] shrink-0" />
            <span className="hidden sm:inline">Transmitir</span>
          </Link>

          {isAdmin && (
            <Link
              href="/admin"
              className={cn(
                'inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 transition-colors',
                pathname === '/admin'
                  ? 'bg-[#e50914] border-[#e50914] text-white'
                  : 'bg-[#e50914]/15 hover:bg-[#e50914]/25 border-[#e50914]/40 text-white'
              )}
            >
              <ShieldCheck
                className={cn(
                  'w-3.5 h-3.5 shrink-0',
                  pathname === '/admin' ? 'text-white' : 'text-[#e50914]'
                )}
              />
              <span>Admin</span>
            </Link>
          )}

          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  aria-label="Menú de usuario"
                  className="relative h-9 w-9 rounded-full ring-1 ring-white/20 hover:ring-[#e50914] transition-all overflow-hidden shrink-0 outline-none"
                >
                  <Avatar className="h-9 w-9">
                    <AvatarImage src={userProfile?.avatarUrl} className="object-cover" />
                    <AvatarFallback className="bg-zinc-800 text-white font-semibold text-xs">
                      {userProfile?.username?.substring(0, 1).toUpperCase() ||
                        user.email?.substring(0, 1).toUpperCase() ||
                        'U'}
                    </AvatarFallback>
                  </Avatar>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                className="w-56 bg-zinc-950/95 backdrop-blur-xl border-white/10 text-white shadow-2xl mt-2 p-1.5"
                align="end"
              >
                <DropdownMenuLabel className="text-xs font-semibold text-zinc-200 px-3 py-2 truncate">
                  {userProfile?.username || user.displayName || user.email || 'Usuario'}
                </DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-white/10" />
                <DropdownMenuItem asChild className="px-3 py-2 cursor-pointer focus:bg-white/10 rounded-md text-xs">
                  <Link href="/schedule">Grilla Semanal</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild className="px-3 py-2 cursor-pointer focus:bg-white/10 rounded-md text-xs">
                  <Link href="/broadcast">Estudio de Transmisión</Link>
                </DropdownMenuItem>
                {isAdmin && (
                  <DropdownMenuItem asChild className="px-3 py-2 cursor-pointer focus:bg-white/10 rounded-md text-xs font-semibold text-[#e50914]">
                    <Link href="/admin" className="flex items-center gap-2">
                      <ShieldCheck className="h-3.5 w-3.5" /> Panel Admin
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator className="bg-white/10" />
                <DropdownMenuItem
                  onClick={() => signOut(auth)}
                  className="text-red-400 px-3 py-2 cursor-pointer text-xs font-medium focus:bg-red-500/10 rounded-md"
                >
                  <LogOut className="mr-2 h-3.5 w-3.5" /> Cerrar Sesión
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <LoginDialog />
          )}
        </div>
      </div>
    </header>
  );
}
