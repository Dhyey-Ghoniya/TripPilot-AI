import React, { Suspense, lazy } from 'react';
import { Routes, Route } from 'react-router-dom';

// Layouts & Guards (kept eager for immediate shell render)
import PublicLayout from '../layouts/PublicLayout';
import UserLayout from '../layouts/UserLayout';
import AdminLayout from '../layouts/AdminLayout';
import ProtectedRoute from './ProtectedRoute';
import AdminRoute from './AdminRoute';
import Home from '../pages/public/Home';

// Lazy-loaded Public Pages
const Explore = lazy(() => import('../pages/public/Explore'));
const Flights = lazy(() => import('../pages/public/Flights'));
const Hotels = lazy(() => import('../pages/public/Hotels'));
const About = lazy(() => import('../pages/public/About'));
const Contact = lazy(() => import('../pages/public/Contact'));
const Login = lazy(() => import('../pages/public/Login'));
const Register = lazy(() => import('../pages/public/Register'));
const DestinationDetails = lazy(() => import('../pages/public/DestinationDetails'));
const AttractionsExplorer = lazy(() => import('../pages/public/AttractionsExplorer'));
const AttractionDetails = lazy(() => import('../pages/public/AttractionDetails'));
const AiPlanner = lazy(() => import('../pages/public/AiPlanner'));
const PrivacyPolicy = lazy(() => import('../pages/public/PrivacyPolicy'));
const TermsAndConditions = lazy(() => import('../pages/public/TermsAndConditions'));
const NotFound = lazy(() => import('../pages/public/NotFound'));
const SharedTrip = lazy(() => import('../pages/public/SharedTrip'));
const JoinTrip = lazy(() => import('../pages/public/JoinTrip'));
const Partners = lazy(() => import('../pages/public/Partners'));
const Community = lazy(() => import('../pages/public/Community'));
const Pricing = lazy(() => import('../pages/public/Pricing'));

// Lazy-loaded User / Planner Pages
const UserDashboard = lazy(() => import('../pages/user/UserDashboard'));
const PlanTrip = lazy(() => import('../pages/user/PlanTrip'));
const MyTrips = lazy(() => import('../pages/user/MyTrips'));
const TripWorkspace = lazy(() => import('../pages/user/TripWorkspace'));
const Wishlist = lazy(() => import('../pages/user/Wishlist'));
const Journal = lazy(() => import('../pages/user/Journal'));
const Profile = lazy(() => import('../pages/user/Profile'));
const Settings = lazy(() => import('../pages/user/Settings'));
const PartnerDashboard = lazy(() => import('../pages/user/PartnerDashboard'));

// Lazy-loaded Admin Pages
const AdminDashboard = lazy(() => import('../pages/admin/AdminDashboard'));
const AdminProviders = lazy(() => import('../pages/admin/AdminProviders'));
const AdminUsers = lazy(() => import('../pages/admin/AdminUsers'));
const AdminDestinations = lazy(() => import('../pages/admin/AdminDestinations'));
const AdminAttractions = lazy(() => import('../pages/admin/AdminAttractions'));
const AdminCollections = lazy(() => import('../pages/admin/AdminCollections'));
const AdminReports = lazy(() => import('../pages/admin/AdminReports'));
const AdminPartners = lazy(() => import('../pages/admin/AdminPartners'));
const AdminSubscriptions = lazy(() => import('../pages/admin/AdminSubscriptions'));
const AdminTrips = lazy(() => import('../pages/admin/AdminTrips'));
const AdminHotels = lazy(() => import('../pages/admin/AdminHotels'));
const AdminRestaurants = lazy(() => import('../pages/admin/AdminRestaurants'));
const AdminReviews = lazy(() => import('../pages/admin/AdminReviews'));
const AdminAnalytics = lazy(() => import('../pages/admin/AdminAnalytics'));
const AdminSettings = lazy(() => import('../pages/admin/AdminSettings'));

const RouteLoader = () => (
  <div className="page-shell py-12 space-y-6 animate-pulse" aria-busy="true" aria-label="Loading page">
    <div className="h-8 w-56 rounded-lg bg-stone-200 dark:bg-stone-800" />
    <div className="h-44 rounded-xl bg-stone-200/70 dark:bg-stone-800/70" />
    <div className="grid gap-4 sm:grid-cols-3">
      <div className="h-32 rounded-xl bg-stone-200/60 dark:bg-stone-800/60" />
      <div className="h-32 rounded-xl bg-stone-200/60 dark:bg-stone-800/60" />
      <div className="h-32 rounded-xl bg-stone-200/60 dark:bg-stone-800/60" />
    </div>
  </div>
);

class RouteErrorBoundary extends React.Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error('[RouteErrorBoundary] A routed page failed to render.', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="flex min-h-[50vh] items-center justify-center px-5 py-16">
          <section
            role="alert"
            className="w-full max-w-lg space-y-4 rounded-xl border border-stone-200 bg-white p-8 text-center shadow-sm dark:border-stone-700 dark:bg-stone-900"
          >
            <h1 className="text-xl font-bold text-stone-900 dark:text-white">Something went wrong.</h1>
            <p className="text-sm text-stone-600 dark:text-stone-300">Reload the page to continue.</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white transition-colors duration-200 hover:bg-stone-700 dark:bg-secondary-700 dark:hover:bg-secondary-600"
            >
              Reload
            </button>
          </section>
        </main>
      );
    }

    return this.props.children;
  }
}

const AppRoutes = () => {
  return (
    <RouteErrorBoundary>
      <Suspense fallback={<RouteLoader />}>
        <Routes>
          {/* Public Routes */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/explore" element={<Explore />} />
            <Route path="/flights" element={<Flights />} />
            <Route path="/hotels" element={<Hotels />} />
            <Route path="/plan-trip" element={<PlanTrip />} />
            <Route path="/ai-planner" element={<AiPlanner />} />
            <Route path="/explore/attractions" element={<AttractionsExplorer />} />
            <Route path="/explore/attractions/:slug" element={<AttractionDetails />} />
            <Route path="/destinations/:slug" element={<DestinationDetails />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/privacy" element={<PrivacyPolicy />} />
            <Route path="/terms" element={<TermsAndConditions />} />
            <Route path="/share/trip/:shareCode" element={<SharedTrip />} />
            <Route path="/join/:inviteCode" element={<JoinTrip />} />
            <Route path="/partners" element={<Partners />} />
            <Route path="/community" element={<Community />} />
            <Route path="/pricing" element={<Pricing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="*" element={<NotFound />} />
          </Route>

          {/* Protected User Dashboard Routes */}
          <Route element={<ProtectedRoute />}>
            <Route element={<UserLayout />}>
              <Route path="/dashboard" element={<UserDashboard />} />
              <Route path="/my-trips" element={<MyTrips />} />
              <Route path="/trips/:id" element={<TripWorkspace />} />
              <Route path="/my-trips/:id" element={<TripWorkspace />} />
              <Route path="/wishlist" element={<Wishlist />} />
              <Route path="/journal" element={<Journal />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/partner" element={<PartnerDashboard />} />
            </Route>
          </Route>

          {/* Admin Dashboard Routes */}
          <Route element={<AdminRoute />}>
            <Route element={<AdminLayout />}>
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/providers" element={<AdminProviders />} />
              <Route path="/admin/users" element={<AdminUsers />} />
              <Route path="/admin/destinations" element={<AdminDestinations />} />
              <Route path="/admin/attractions" element={<AdminAttractions />} />
              <Route path="/admin/collections" element={<AdminCollections />} />
              <Route path="/admin/reports" element={<AdminReports />} />
              <Route path="/admin/partners" element={<AdminPartners />} />
              <Route path="/admin/subscriptions" element={<AdminSubscriptions />} />
              <Route path="/admin/trips" element={<AdminTrips />} />
              <Route path="/admin/hotels" element={<AdminHotels />} />
              <Route path="/admin/restaurants" element={<AdminRestaurants />} />
              <Route path="/admin/reviews" element={<AdminReviews />} />
              <Route path="/admin/analytics" element={<AdminAnalytics />} />
              <Route path="/admin/settings" element={<AdminSettings />} />
            </Route>
          </Route>
        </Routes>
      </Suspense>
    </RouteErrorBoundary>
  );
};

export default AppRoutes;
