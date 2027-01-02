import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation, useNavigationType } from 'react-router-dom';
import { LanguageProvider } from './contexts/LanguageContext';
import Navigation from './components/Navigation';
import { trackPageView } from './utils/analytics';

const Home = lazy(() => import('./components/Home'));
const BlogList = lazy(() => import('./components/BlogList'));
const BlogPost = lazy(() => import('./components/BlogPost'));
const Books = lazy(() => import('./components/Books'));
const Services = lazy(() => import('./components/Services'));
// Career coaching page hidden for now (not offered yet); /career redirects home.
// const Career = lazy(() => import('./components/Career'));
// Products page hidden until a more mature product is ready; /products redirects home.
// const Products = lazy(() => import('./components/Products'));

// One page view per route change. The delay lets lazy pages mount and set document.title first.
function PageViewTracker() {
  const { pathname } = useLocation();
  useEffect(() => {
    const timer = setTimeout(() => trackPageView(pathname), 600);
    return () => clearTimeout(timer);
  }, [pathname]);
  return null;
}

// Open each page at the top. Back/forward keeps the browser's own position, and #anchors keep theirs.
function ScrollToTop() {
  const { pathname, hash } = useLocation();
  const navigationType = useNavigationType();
  useEffect(() => {
    if (!hash && navigationType !== 'POP') window.scrollTo({ top: 0, behavior: 'instant' });
    // Only a page change should reset the scroll, not a hash change on the same page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);
  return null;
}

function App() {
  return (
    <LanguageProvider>
      <Router>
        <PageViewTracker />
        <ScrollToTop />
        <div className="min-h-screen">
          <Navigation />
          <Suspense fallback={<div className="min-h-screen bg-white pt-32" />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/blog" element={<BlogList />} />
              <Route path="/blog/:id" element={<BlogPost />} />
              <Route path="/books" element={<Books />} />
              <Route path="/services" element={<Services />} />
              <Route path="/career" element={<Navigate to="/" replace />} />
              <Route path="/products" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </div>
      </Router>
    </LanguageProvider>
  );
}

export default App;