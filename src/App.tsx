import React, { useState, useEffect, useCallback } from 'react';
import { SAMPLE_EVENTS } from './services/mockData';
import { EventItem, PendingSignupData, PurchasedTicket, UserProfile } from './types';
import {
  ApiError,
  clearAuthToken,
  CreatorDashboardData,
  deleteEvent,
  getAllEvents,
  getAuthToken,
  getCreatorDashboard,
  getCreatorEvents,
  getCurrentProfile,
  getEventById,
  isApiConfigured,
  updateEventWithTables,
} from './services/api';
import {
  extractEventIdFromSlug,
  extractEventIdentifierFromLocation,
  findEventByIdentifier,
  getEventPath,
} from './utils/eventLinks';

// Layout Components
import { Navbar } from './components/layout/Navbar';
import { MobileNav } from './components/layout/MobileNav';
import { Footer } from './components/layout/Footer';

// Pages
import { HomePage } from './views/HomePage';
import { ExplorePage } from './views/ExplorePage';
import { EventDetailsPage } from './views/EventDetailsPage';
import { LoginPage } from './views/LoginPage';
import { SignUpPage } from './views/SignUpPage';
import { ForgotPasswordPage } from './views/ForgotPasswordPage';
import { VerifyEmailPage } from './views/VerifyEmailPage';
import { OrganizerDashboardPage } from './views/OrganizerDashboardPage';
import { UserDashboardPage } from './views/UserDashboardPage';
import { CreateEventPage } from './views/CreateEventPage';
import { GateScannerPage } from './views/GateScannerPage';

// Shared Modals
import { CommunityJoinModal } from './components/shared/CommunityJoinModal';
import { OrganizerAuthModal } from './components/shared/OrganizerAuthModal';
import { GuestOnlyRoute, ProtectedRoute } from './components/shared/ProtectedRoute';

export type AppRoute = 
  | 'home' 
  | 'explore' 
  | 'event-details' 
  | 'login' 
  | 'signup' 
  | 'forgot-password' 
  | 'verify-email' 
  | 'organizer' 
  | 'my-tickets' 
  | 'create-event' 
  | 'gate-scanner';

const PROTECTED_ROUTES: AppRoute[] = ['organizer', 'create-event', 'gate-scanner', 'my-tickets'];
const ORGANIZER_ROUTES: AppRoute[] = ['organizer', 'create-event', 'gate-scanner'];
const AUTH_ROUTES: AppRoute[] = ['login', 'signup', 'forgot-password', 'verify-email'];

const PATH_TO_ROUTE: Record<string, AppRoute> = {
  '/': 'home',
  '/explore': 'explore',
  '/event-details': 'event-details',
  '/login': 'login',
  '/signup': 'signup',
  '/forgot-password': 'forgot-password',
  '/verify-email': 'verify-email',
  '/organizer': 'organizer',
  '/my-tickets': 'my-tickets',
  '/create-event': 'create-event',
  '/gate-scanner': 'gate-scanner',
};

const ROUTE_TO_PATH: Record<AppRoute, string> = {
  home: '/',
  explore: '/explore',
  'event-details': '/event-details',
  login: '/login',
  signup: '/signup',
  'forgot-password': '/forgot-password',
  'verify-email': '/verify-email',
  organizer: '/organizer',
  'my-tickets': '/my-tickets',
  'create-event': '/create-event',
  'gate-scanner': '/gate-scanner',
};

function getInitialRouteFromPath(): AppRoute {
  if (typeof window === 'undefined') return 'home';
  const eventIdentifier = extractEventIdentifierFromLocation(
    window.location.pathname,
    window.location.search
  );
  if (eventIdentifier) return 'event-details';
  const normalized = window.location.pathname.replace(/\/+$/, '') || '/';
  return PATH_TO_ROUTE[normalized] || 'home';
}

function getInitialEventIdentifier(): string | null {
  if (typeof window === 'undefined') return null;
  return extractEventIdentifierFromLocation(
    window.location.pathname,
    window.location.search
  );
}

export default function App() {
  // Navigation Route State
  const [currentRoute, setCurrentRoute] = useState<AppRoute>(getInitialRouteFromPath);
  const [urlEventIdentifier, setUrlEventIdentifier] = useState<string | null>(
    getInitialEventIdentifier
  );
  const [isLoadingSelectedEvent, setIsLoadingSelectedEvent] = useState<boolean>(() =>
    Boolean(getInitialEventIdentifier()) && isApiConfigured()
  );
  const [postLoginRoute, setPostLoginRoute] = useState<AppRoute | null>(null);
  const [isAuthChecking, setIsAuthChecking] = useState<boolean>(() =>
    isApiConfigured() && Boolean(getAuthToken())
  );

  // Core Data
  const [events, setEvents] = useState<EventItem[]>(() =>
    isApiConfigured() ? [] : SAMPLE_EVENTS
  );
  const [isLoadingEvents, setIsLoadingEvents] = useState<boolean>(() =>
    isApiConfigured()
  );
  const [eventsError, setEventsError] = useState<string | null>(null);
  const [savedEventIds, setSavedEventIds] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    const saved = localStorage.getItem('echelontix_saved_events');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }
    return [];
  });
  const [pendingSignup, setPendingSignup] = useState<PendingSignupData | null>(null);
  const [creatorEventsList, setCreatorEventsList] = useState<EventItem[]>([]);
  const [creatorDashboard, setCreatorDashboard] = useState<CreatorDashboardData | undefined>(undefined);
  const [isLoadingOrganizer, setIsLoadingOrganizer] = useState(false);
  
  // Default to null (Guest explorer) so users can explore and purchase without login
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => {
    if (typeof window === 'undefined') return null;
    const saved = localStorage.getItem('echelontix_user');
    if (!saved) return null;
    try {
      return JSON.parse(saved) as UserProfile;
    } catch {
      localStorage.removeItem('echelontix_user');
      return null;
    }
  });

  // Active Selected Event for Details Page
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(() => {
    const initialIdentifier = getInitialEventIdentifier();
    if (!isApiConfigured()) {
      return findEventByIdentifier(SAMPLE_EVENTS, initialIdentifier) || SAMPLE_EVENTS[0];
    }
    return null;
  });

  // Tickets stored in state + browser storage for guest accessibility
  const [purchasedTickets, setPurchasedTickets] = useState<PurchasedTicket[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('echelontix_passes');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) return parsed;
        } catch {
          // fallback
        }
      }
    }
    return [];
  });

  // Hydrate events and authenticated user profile from backend on mount
  const refreshAllEvents = useCallback(async () => {
    if (!isApiConfigured()) {
      setIsLoadingEvents(false);
      return;
    }
    setIsLoadingEvents(true);
    setEventsError(null);
    try {
      const liveEvents = await getAllEvents();
      setEvents(liveEvents);
      setSelectedEvent((prev) => {
        const currentIdentifier =
          typeof window !== 'undefined'
            ? extractEventIdentifierFromLocation(
                window.location.pathname,
                window.location.search
              )
            : null;
        if (currentIdentifier) {
          const matchedFromUrl = findEventByIdentifier(liveEvents, currentIdentifier);
          if (matchedFromUrl) return matchedFromUrl;
          if (prev) return prev;
          return null;
        }
        return prev && liveEvents.some((ev) => ev.id === prev.id)
          ? prev
          : liveEvents[0] || null;
      });
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Could not load events from the server. Please try again.';
      setEventsError(msg);
      console.error('Failed to load events from backend:', err);
    } finally {
      setIsLoadingEvents(false);
    }
  }, []);

  const refreshCreatorData = useCallback(async (user: UserProfile | null) => {
    if (!isApiConfigured() || user?.role !== 'organizer') return;
    const brand = (user.brandname || user.organizationName || '').trim();
    if (!brand) return;

    setIsLoadingOrganizer(true);
    try {
      const [createdEvents, dashData] = await Promise.all([
        getCreatorEvents(brand),
        getCreatorDashboard(brand),
      ]);
      setCreatorEventsList(createdEvents);
      setCreatorDashboard(dashData);
    } catch (err) {
      console.error('Failed to load creator dashboard data:', err);
    } finally {
      setIsLoadingOrganizer(false);
    }
  }, []);

  useEffect(() => {
    if (!isApiConfigured()) {
      setIsAuthChecking(false);
      return;
    }

    void refreshAllEvents();

    const token = getAuthToken();
    if (token) {
      getCurrentProfile()
        .then((profile) => {
          setCurrentUser(profile);
        })
        .catch(() => {
          clearAuthToken();
          setCurrentUser(null);
        })
        .finally(() => {
          setIsAuthChecking(false);
        });
    } else {
      setCurrentUser(null);
      setIsAuthChecking(false);
    }
  }, [refreshAllEvents]);

  useEffect(() => {
    if (currentUser?.role === 'organizer' && currentRoute === 'organizer') {
      void refreshCreatorData(currentUser);
    }
  }, [currentUser, currentRoute, refreshCreatorData]);

  // Resolve direct per-event URL (/events/:slug) from loaded events or backend API
  useEffect(() => {
    if (currentRoute !== 'event-details' || !urlEventIdentifier) return;

    const matched = findEventByIdentifier(events, urlEventIdentifier);
    if (matched) {
      setSelectedEvent(matched);
      setIsLoadingSelectedEvent(false);
      return;
    }

    if (!isApiConfigured()) {
      setSelectedEvent(null);
      setIsLoadingSelectedEvent(false);
      return;
    }

    let cancelled = false;
    setIsLoadingSelectedEvent(true);
    const idToFetch = extractEventIdFromSlug(urlEventIdentifier);

    getEventById(idToFetch)
      .then((fetchedEvent) => {
        if (!cancelled) {
          setSelectedEvent(fetchedEvent);
          setIsLoadingSelectedEvent(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          if (!isLoadingEvents) {
            setSelectedEvent(null);
          }
          setIsLoadingSelectedEvent(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [currentRoute, urlEventIdentifier, events, isLoadingEvents]);

  // Save tickets & saved events to local storage on update
  useEffect(() => {
    localStorage.setItem('echelontix_passes', JSON.stringify(purchasedTickets));
  }, [purchasedTickets]);

  useEffect(() => {
    localStorage.setItem('echelontix_saved_events', JSON.stringify(savedEventIds));
  }, [savedEventIds]);

  // Save user profile to local storage on update
  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('echelontix_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('echelontix_user');
    }
  }, [currentUser]);

  // Sync browser URL pathname with SPA route & support browser Back/Forward
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (currentRoute === 'event-details') {
      if (!selectedEvent && urlEventIdentifier) return;
      const targetPath = selectedEvent
        ? getEventPath(selectedEvent)
        : ROUTE_TO_PATH['event-details'];
      const currentPath = window.location.pathname.replace(/\/+$/, '') || '/';
      if (currentPath !== targetPath) {
        window.history.pushState(
          { route: currentRoute, eventIdentifier: selectedEvent?.slug || selectedEvent?.id },
          '',
          targetPath
        );
      }
      return;
    }

    const targetPath = ROUTE_TO_PATH[currentRoute] || '/';
    const currentPath = window.location.pathname.replace(/\/+$/, '') || '/';
    if (currentPath !== targetPath) {
      window.history.pushState({ route: currentRoute }, '', targetPath);
    }
  }, [currentRoute, selectedEvent?.id, selectedEvent?.slug, urlEventIdentifier]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPopState = () => {
      const nextIdentifier = extractEventIdentifierFromLocation(
        window.location.pathname,
        window.location.search
      );
      setUrlEventIdentifier(nextIdentifier);
      if (nextIdentifier) {
        const matched = findEventByIdentifier(events, nextIdentifier);
        if (matched) setSelectedEvent(matched);
      }
      setCurrentRoute(getInitialRouteFromPath());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [events]);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('All Locations');
  const [selectedCategory, setSelectedCategory] = useState('All Categories');
  const [selectedDate, setSelectedDate] = useState('all');

  // Selected Event Tier for Direct Checkout on EventDetailsPage
  const [selectedTierId, setSelectedTierId] = useState<string | undefined>(undefined);

  // Modals Visibility
  const [authInitialRole, setAuthInitialRole] = useState<UserProfile['role']>('attendee');
  const [isOrganizerAuthModalOpen, setIsOrganizerAuthModalOpen] = useState(false);
  const [isCommunityModalOpen, setIsCommunityModalOpen] = useState(false);

  // Toast Notification
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  }, []);

  const isAuthenticated = Boolean(currentUser) && (!isApiConfigured() || Boolean(getAuthToken()));

  const handleGuardRedirect = useCallback(
    (targetRoute: AppRoute, message?: string) => {
      if (targetRoute === 'login' && PROTECTED_ROUTES.includes(currentRoute)) {
        setPostLoginRoute(currentRoute);
        setAuthInitialRole(
          ORGANIZER_ROUTES.includes(currentRoute) ? 'organizer' : 'attendee'
        );
      }
      if (message) {
        showToast(message);
      }
      setCurrentRoute(targetRoute);
    },
    [currentRoute, showToast]
  );

  const handleStartSellingTickets = () => {
    if (isAuthenticated && currentUser?.role === 'organizer') {
      handleNavigate('create-event');
    } else if (isAuthenticated && currentUser?.role !== 'organizer') {
      showToast('Organizer account required to create and sell event tickets.');
      setIsOrganizerAuthModalOpen(true);
    } else {
      setPostLoginRoute('create-event');
      setIsOrganizerAuthModalOpen(true);
    }
  };

  const handleNavigate = (route: string) => {
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (
      (route === 'organizer' || route === 'gate-scanner') &&
      currentUser?.role !== 'organizer'
    ) {
      setAuthInitialRole('organizer');
      setCurrentRoute('login');
      return;
    }

    if (route === 'community') {
      setIsCommunityModalOpen(true);
      return;
    }

    const targetRoute = route as AppRoute;

    if (PROTECTED_ROUTES.includes(targetRoute)) {
      if (!isAuthenticated) {
        setPostLoginRoute(targetRoute);
        setAuthInitialRole(
          ORGANIZER_ROUTES.includes(targetRoute) ? 'organizer' : 'attendee'
        );
        setCurrentRoute('login');
        showToast('Please sign in to continue.');
        return;
      }

      if (ORGANIZER_ROUTES.includes(targetRoute) && currentUser?.role !== 'organizer') {
        showToast('Organizer account required to access this page.');
        setCurrentRoute('my-tickets');
        return;
      }

      setCurrentRoute(targetRoute);
      return;
    }

    if (AUTH_ROUTES.includes(targetRoute)) {
      if (isAuthenticated) {
        setCurrentRoute(currentUser?.role === 'organizer' ? 'organizer' : 'my-tickets');
        return;
      }

      if (targetRoute === 'verify-email' && !pendingSignup) {
        showToast('Please create an account first to verify your email.');
        setCurrentRoute('signup');
        return;
      }

      setCurrentRoute(targetRoute);
      return;
    }

    if (['home', 'explore', 'event-details'].includes(route)) {
      setCurrentRoute(targetRoute);
    }
  };

  const handleAuthComplete = (user: UserProfile, welcomeMessage: string) => {
    setCurrentUser(user);
    setPendingSignup(null);
    showToast(welcomeMessage);

    const canAccessPostLogin =
      postLoginRoute &&
      (!ORGANIZER_ROUTES.includes(postLoginRoute) || user.role === 'organizer');

    const nextRoute: AppRoute = canAccessPostLogin
      ? postLoginRoute
      : user.role === 'organizer'
      ? 'organizer'
      : 'my-tickets';

    setPostLoginRoute(null);
    setCurrentRoute(nextRoute);
  };

  const handleToggleSave = (eventId: string) => {
    if (savedEventIds.includes(eventId)) {
      setSavedEventIds(savedEventIds.filter((id) => id !== eventId));
      showToast('Removed from saved list');
    } else {
      setSavedEventIds([...savedEventIds, eventId]);
      showToast('Saved to wishlist ❤️');
    }
  };

  const handleSelectEvent = (event: EventItem, tierId?: string) => {
    setSelectedEvent(event);
    setUrlEventIdentifier(event.slug || event.id);
    setIsLoadingSelectedEvent(false);
    setSelectedTierId(tierId);
    setCurrentRoute('event-details');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuickBuy = (event: EventItem, tierId?: string) => {
    handleSelectEvent(event, tierId);
  };

  const handleTicketPurchased = (
    ticketsInput: PurchasedTicket | PurchasedTicket[]
  ) => {
    const issued = Array.isArray(ticketsInput) ? ticketsInput : [ticketsInput];
    if (issued.length === 0) return;
    setPurchasedTickets((prev) => [...issued, ...prev]);
    showToast(
      issued.length > 1
        ? `${issued.length} VIP Passes issued for ${issued[0].eventTitle}! 🎟️`
        : `VIP Pass issued for ${issued[0].eventTitle}! 🎟️`
    );
  };

  const handleLogout = () => {
    clearAuthToken();
    setCurrentUser(null);
    setPostLoginRoute(null);
    setCreatorEventsList([]);
    setCreatorDashboard(undefined);
    if (PROTECTED_ROUTES.includes(currentRoute)) {
      setCurrentRoute('home');
    }
    showToast('Signed out to Guest Session ⚡');
  };

  const handleEventCreated = (newEvent: EventItem) => {
    setEvents((prev) => [newEvent, ...prev]);
    setCreatorEventsList((prev) => [newEvent, ...prev]);
    showToast(`Event "${newEvent.title}" published live! ⚡`);
    setCurrentRoute('organizer');
    void refreshAllEvents();
    void refreshCreatorData(currentUser);
  };

  const handleEventUpdated = async (updatedEvent: EventItem, imageFile?: File | null) => {
    if (
      currentUser?.role !== 'organizer' ||
      (!isApiConfigured() && updatedEvent.organizer.id !== currentUser.id)
    ) {
      showToast('You can only edit events created by your organizer account.');
      return;
    }

    if (isApiConfigured()) {
      const brandName =
        currentUser.brandname || currentUser.organizationName || updatedEvent.organizer.name;
      await updateEventWithTables({
        event: updatedEvent,
        brandName,
        imageFile,
      });
      await Promise.all([refreshAllEvents(), refreshCreatorData(currentUser)]);
    } else {
      setEvents((currentEvents) =>
        currentEvents.map((event) => (event.id === updatedEvent.id ? updatedEvent : event))
      );
    }

    if (selectedEvent?.id === updatedEvent.id) setSelectedEvent(updatedEvent);
    showToast(`"${updatedEvent.title}" was updated.`);
  };

  const handleEventDeleted = async (eventId: string) => {
    if (isApiConfigured()) {
      await deleteEvent(eventId);
    }
    setEvents((prev) => prev.filter((e) => e.id !== eventId));
    setCreatorEventsList((prev) => prev.filter((e) => e.id !== eventId));
    setCreatorDashboard((prev) =>
      prev
        ? { ...prev, events: prev.events.filter((e) => e.id !== eventId) }
        : prev
    );
    showToast('Event deleted.');
  };

  const organizerEvents = currentUser?.role === 'organizer'
    ? isApiConfigured()
      ? creatorEventsList
      : events.filter((event) => event.organizer.id === currentUser.id)
    : [];

  const savedEventsList = events.filter((e) => savedEventIds.includes(e.id));

  return (
    <div className="min-h-screen bg-[#070709] text-white flex flex-col font-sans selection:bg-[#E5A93C]/30 selection:text-[#FDE68A]">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl bg-[#141422] border border-[#E5A93C]/60 text-white text-xs font-mono font-bold shadow-2xl flex items-center gap-2 animate-bounce">
          <span className="w-2 h-2 rounded-full bg-[#E5A93C]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Component 1: Navbar */}
      <Navbar
        activeTab={currentRoute}
        onTabChange={handleNavigate}
        currentUser={currentUser}
        ticketsCount={purchasedTickets.length}
        savedCount={savedEventIds.length}
        onLoginClick={() => {
          setAuthInitialRole('attendee');
          handleNavigate('login');
        }}
        onSignUpClick={() => {
          setAuthInitialRole('attendee');
          handleNavigate('signup');
        }}
        onCreateEventClick={handleStartSellingTickets}
        onLogout={handleLogout}
      />

      {/* Page Router */}
      <main className="flex-1 w-full">
        <div className="w-full">
        {currentRoute === 'home' && (
          <HomePage
            events={events}
            isOrganizer={currentUser?.role === 'organizer'}
            isLoading={isLoadingEvents}
            error={eventsError}
            onRetry={refreshAllEvents}
            savedEventIds={savedEventIds}
            searchQuery={searchQuery}
            selectedLocation={selectedLocation}
            selectedCategory={selectedCategory}
            selectedDate={selectedDate}
            onSearchChange={setSearchQuery}
            onLocationChange={setSelectedLocation}
            onCategoryChange={setSelectedCategory}
            onDateChange={setSelectedDate}
            onSelectEvent={handleSelectEvent}
            onQuickBuy={handleQuickBuy}
            onToggleSave={handleToggleSave}
            onNavigate={handleNavigate}
            onOpenCreateEvent={handleStartSellingTickets}
            onOpenOrganizerSignUp={() => {
              setAuthInitialRole('organizer');
              handleNavigate('signup');
            }}
            onStartSellingClick={handleStartSellingTickets}
            onOpenJoinCommunity={() => setIsCommunityModalOpen(true)}
            onOpenScannerDemo={() => handleNavigate('gate-scanner')}
          />
        )}

        {currentRoute === 'explore' && (
          <ExplorePage
            events={events}
            isLoading={isLoadingEvents}
            error={eventsError}
            onRetry={refreshAllEvents}
            savedEventIds={savedEventIds}
            searchQuery={searchQuery}
            selectedLocation={selectedLocation}
            selectedCategory={selectedCategory}
            selectedDate={selectedDate}
            onSearchChange={setSearchQuery}
            onLocationChange={setSelectedLocation}
            onCategoryChange={setSelectedCategory}
            onDateChange={setSelectedDate}
            onSelectEvent={handleSelectEvent}
            onQuickBuy={handleQuickBuy}
            onToggleSave={handleToggleSave}
          />
        )}

        {currentRoute === 'event-details' && (
          <EventDetailsPage
            event={selectedEvent}
            initialTierId={selectedTierId}
            isLoading={isLoadingSelectedEvent || (isLoadingEvents && !selectedEvent)}
            currentUser={currentUser}
            isSaved={selectedEvent ? savedEventIds.includes(selectedEvent.id) : false}
            onToggleSave={handleToggleSave}
            onTicketPurchased={handleTicketPurchased}
            onViewMyTickets={() => handleNavigate('my-tickets')}
            onSelectRelatedEvent={(relEvent) => handleSelectEvent(relEvent)}
            onLinkCopied={() => showToast('Event link copied to clipboard! 🔗')}
            onBack={() => handleNavigate('explore')}
            allEvents={events}
          />
        )}

        {currentRoute === 'login' && (
          <GuestOnlyRoute
            isAuthenticated={isAuthenticated}
            isAuthChecking={isAuthChecking}
            userRole={currentUser?.role}
            onRedirect={handleGuardRedirect}
          >
            <LoginPage
              initialRole={authInitialRole}
              onLoginSuccess={(user) =>
                handleAuthComplete(user, `Welcome back, ${user.name}!`)
              }
              onNavigate={handleNavigate}
            />
          </GuestOnlyRoute>
        )}

        {currentRoute === 'signup' && (
          <GuestOnlyRoute
            isAuthenticated={isAuthenticated}
            isAuthChecking={isAuthChecking}
            userRole={currentUser?.role}
            onRedirect={handleGuardRedirect}
          >
            <SignUpPage
              initialRole={authInitialRole}
              onSignupInitiated={(pending) => {
                setPendingSignup(pending);
                setCurrentRoute('verify-email');
                window.scrollTo({ top: 0, behavior: 'smooth' });
                showToast(`Verification code sent to ${pending.email}!`);
              }}
              onNavigate={handleNavigate}
            />
          </GuestOnlyRoute>
        )}

        {currentRoute === 'forgot-password' && (
          <GuestOnlyRoute
            isAuthenticated={isAuthenticated}
            isAuthChecking={isAuthChecking}
            userRole={currentUser?.role}
            onRedirect={handleGuardRedirect}
          >
            <ForgotPasswordPage
              onNavigate={handleNavigate}
            />
          </GuestOnlyRoute>
        )}

        {currentRoute === 'verify-email' && (
          <GuestOnlyRoute
            isAuthenticated={isAuthenticated}
            isAuthChecking={isAuthChecking}
            userRole={currentUser?.role}
            requirePendingSignup
            hasPendingSignup={Boolean(pendingSignup)}
            onRedirect={handleGuardRedirect}
          >
            <VerifyEmailPage
              pendingSignup={pendingSignup}
              onVerificationSuccess={(user) =>
                handleAuthComplete(user, `Welcome to Echelon, ${user.name}!`)
              }
              onClearPendingSignup={() => setPendingSignup(null)}
              onNavigate={handleNavigate}
            />
          </GuestOnlyRoute>
        )}

        {currentRoute === 'organizer' && (
          <ProtectedRoute
            isAuthenticated={isAuthenticated}
            isAuthChecking={isAuthChecking}
            userRole={currentUser?.role}
            requiredRole="organizer"
            onRedirect={handleGuardRedirect}
          >
            <OrganizerDashboardPage
              currentUser={currentUser}
              events={organizerEvents}
              dashboardMetrics={creatorDashboard}
              isLoading={isLoadingOrganizer}
              onOpenCreateEvent={() => handleNavigate('create-event')}
              onOpenScanner={() => handleNavigate('gate-scanner')}
              onSelectEvent={handleSelectEvent}
              onUpdateEvent={handleEventUpdated}
              onDeleteEvent={handleEventDeleted}
              onProfileUpdated={(updated) => {
                setCurrentUser(updated);
                showToast('Organizer profile updated successfully!');
                void refreshCreatorData(updated);
              }}
            />
          </ProtectedRoute>
        )}

        {currentRoute === 'my-tickets' && (
          <ProtectedRoute
            isAuthenticated={isAuthenticated}
            isAuthChecking={isAuthChecking}
            userRole={currentUser?.role}
            onRedirect={handleGuardRedirect}
          >
            <UserDashboardPage
              currentUser={currentUser}
              purchasedTickets={purchasedTickets}
              savedEvents={savedEventsList}
              allEvents={events}
              onSelectEvent={handleSelectEvent}
              onQuickBuy={handleQuickBuy}
              onToggleSave={handleToggleSave}
              onOpenScanner={() => handleNavigate('gate-scanner')}
              onProfileUpdated={(updated) => {
                setCurrentUser(updated);
                showToast('Profile updated successfully!');
              }}
            />
          </ProtectedRoute>
        )}

        {currentRoute === 'create-event' && (
          <ProtectedRoute
            isAuthenticated={isAuthenticated}
            isAuthChecking={isAuthChecking}
            userRole={currentUser?.role}
            requiredRole="organizer"
            onRedirect={handleGuardRedirect}
          >
            {currentUser && (
              <CreateEventPage
                currentUser={currentUser}
                onEventCreated={handleEventCreated}
                onNavigate={handleNavigate}
              />
            )}
          </ProtectedRoute>
        )}

        {currentRoute === 'gate-scanner' && (
          <ProtectedRoute
            isAuthenticated={isAuthenticated}
            isAuthChecking={isAuthChecking}
            userRole={currentUser?.role}
            requiredRole="organizer"
            onRedirect={handleGuardRedirect}
          >
            <GateScannerPage
              onBack={() => handleNavigate('organizer')}
            />
          </ProtectedRoute>
        )}
        </div>
      </main>

      {/* Component 12: Footer */}
      <Footer
        onNavigate={handleNavigate}
        isOrganizer={currentUser?.role === 'organizer'}
        onOpenCreateEvent={handleStartSellingTickets}
        onOpenScanner={() => handleNavigate('gate-scanner')}
        onOpenCommunity={() => setIsCommunityModalOpen(true)}
      />

      {/* Floating Bottom Mobile Nav */}
      <MobileNav
        activeTab={currentRoute}
        onTabChange={handleNavigate}
        ticketsCount={purchasedTickets.length}
        savedCount={savedEventIds.length}
      />

      {/* Organizer Sign In / Sign Up Choice Modal */}
      <OrganizerAuthModal
        isOpen={isOrganizerAuthModalOpen}
        onClose={() => setIsOrganizerAuthModalOpen(false)}
        onSelectSignIn={() => {
          setAuthInitialRole('organizer');
          handleNavigate('login');
        }}
        onSelectSignUp={() => {
          setAuthInitialRole('organizer');
          handleNavigate('signup');
        }}
      />

      {/* Community Lounge Join Modal */}
      <CommunityJoinModal
        isOpen={isCommunityModalOpen}
        onClose={() => setIsCommunityModalOpen(false)}
      />

    </div>
  );
}
