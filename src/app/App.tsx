import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router';
import { Header, TabBar } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { HomePage } from '@/pages/HomePage';
import { CatalogPage } from '@/pages/CatalogPage';
import { GamePage } from '@/pages/GamePage';
import { FriendsPage } from '@/pages/FriendsPage';
import { FavoritesPage } from '@/pages/FavoritesPage';
import { ProfilePage } from '@/pages/ProfilePage';
import { PrivacyPage } from '@/pages/PrivacyPage';
import { TextPage } from '@/pages/TextPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { applyHead, cleanPath, seoForPath } from '@/platform/seo/seo';
import { useAccountLifecycle } from '@/platform/account/account';
import { getGameBySlug } from '@/platform/registry/registry';
import { usePlayer } from '@/platform/player/usePlayer';

export function App() {
  const { pathname } = useLocation();
  const { motion } = usePlayer().settings;

  // En la página de un juego se esconde lo que estorba para jugar.
  const [, section, slug, ...rest] = cleanPath(pathname).split('/');
  const playing = section === 'games' && rest.length === 0 && getGameBySlug(slug) !== undefined;

  useAccountLifecycle();
  useEffect(() => {
    applyHead(seoForPath(pathname));
    window.scrollTo(0, 0);
  }, [pathname]);
  useEffect(() => {
    document.body.dataset.playing = String(playing);
  }, [playing]);
  useEffect(() => {
    document.documentElement.dataset.motion = motion;
  }, [motion]);

  return (
    <>
      <a className="skip-link" href="#main">Saltar al contenido</a>
      <Header />
      <main id="main" tabIndex={-1}>
        <ErrorBoundary key={pathname} message="Algo ha fallado al mostrar esta página.">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/games" element={<CatalogPage />} />
            <Route path="/games/:slug" element={<GamePage />} />
            <Route path="/categories/:category" element={<CatalogPage />} />
            <Route path="/friends" element={<FriendsPage />} />
            <Route path="/favorites" element={<FavoritesPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/about" element={<TextPage key="about" id="about" />} />
            <Route path="/contact" element={<TextPage key="contact" id="contact" />} />
            <Route path="/terms" element={<TextPage key="terms" id="terms" />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </ErrorBoundary>
      </main>
      <Footer />
      <TabBar />
    </>
  );
}
