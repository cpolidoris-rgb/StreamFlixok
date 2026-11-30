import React from 'react';
import Home from './app/page';
import StreamPage from './app/stream/[id]/page';
import BroadcastStudio from './components/broadcast-studio';
import SchedulePage from './app/schedule/page';
import AdminPage from './app/admin/page';
import { FirebaseProvider } from './firebase/provider';
import { MiniPlayerProvider } from './providers/mini-player-provider';
import { usePathname } from './shims/next-navigation';
import AppFooter from './components/app-footer';

class RouteErrorBoundary extends React.Component<
  { routeKey: string; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { routeKey: string; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidUpdate(prevProps: { routeKey: string }) {
    if (prevProps.routeKey !== this.props.routeKey && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  componentDidCatch(error: unknown) {
    console.error('Error de renderizado en ruta:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[70vh] flex flex-col items-center justify-center px-6 py-24 text-center bg-black text-white gap-4">
          <h2 className="text-xl font-bold">No se pudo cargar esta pantalla</h2>
          <p className="text-sm text-zinc-400 max-w-md">
            Ocurrió un inconveniente al abrir este contenido. Puedes volver al inicio o recargar la página.
          </p>
          <div className="flex items-center gap-3">
            <a
              href="/"
              className="px-5 py-2.5 rounded-lg bg-[#e50914] hover:bg-[#c80812] text-white text-xs font-bold transition-colors"
            >
              Volver al inicio
            </a>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              Recargar
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export function App() {
  const pathname = usePathname();

  let content = <Home />;

  if (pathname.startsWith('/stream/')) {
    content = <StreamPage />;
  } else if (pathname === '/broadcast') {
    content = <BroadcastStudio />;
  } else if (pathname === '/schedule') {
    content = <SchedulePage />;
  } else if (pathname === '/admin') {
    content = <AdminPage />;
  }

  return (
    <FirebaseProvider>
      <MiniPlayerProvider>
        <div className="flex flex-col min-h-screen bg-black text-white">
          <div className="flex-1">
            <RouteErrorBoundary routeKey={pathname}>{content}</RouteErrorBoundary>
          </div>
          <AppFooter />
        </div>
      </MiniPlayerProvider>
    </FirebaseProvider>
  );
}

export default App;
