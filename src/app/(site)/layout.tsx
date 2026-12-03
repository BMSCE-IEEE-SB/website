import AnnouncementBar from '@/components/site/AnnouncementBar';
import Header from '@/components/site/Header';
import Footer from '@/components/site/Footer';
import ScrollProgress from '@/components/site/ScrollProgress';
import HideOnAdmin from '@/components/site/HideOnAdmin';

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:text-white"
      >
        Skip to content
      </a>
      <ScrollProgress />
      <AnnouncementBar />
      <Header />
      <main id="main" className="flex-1">
        {children}
      </main>
      <HideOnAdmin>
        <Footer />
      </HideOnAdmin>
    </div>
  );
}
