
import { Switch, Route } from "wouter";
import { Toaster } from "@/components/ui/toaster";
import { AuthProvider } from "@/hooks/use-auth";
import NotFound from "@/pages/not-found";
import HomePage from "@/pages/home-page";
import AuthPage from "@/pages/auth-page";
import SearchPage from "@/pages/search-page";
import LibraryPage from "@/pages/library-page";
import PlaylistPage from "@/pages/playlist-page";
import ArtistPage from "@/pages/artist-page";
import AdminPage from "@/pages/admin-page";
import ProfilePage from "@/pages/profile-page";
import UpgradePage from "@/pages/upgrade-page";
import AlbumPage from "@/pages/album-page";
import AnalyticsPage from "@/pages/analytics-page";
import { ProtectedRoute } from "@/lib/protected-route";

function Router() {
  return (
    <AuthProvider>
      <Switch>
        <ProtectedRoute path="/" component={HomePage} />
        <ProtectedRoute path="/search" component={SearchPage} />
        <ProtectedRoute path="/library" component={LibraryPage} />
        <ProtectedRoute path="/playlist/:id" component={PlaylistPage} />
        <ProtectedRoute path="/artist/:id" component={ArtistPage} />
        <ProtectedRoute path="/album/:id" component={AlbumPage} />
        <ProtectedRoute path="/admin" component={AdminPage} />
        <ProtectedRoute path="/profile" component={ProfilePage} />
        <ProtectedRoute path="/upgrade" component={UpgradePage} />
        <ProtectedRoute path="/analytics" component={AnalyticsPage} />
        <Route path="/auth" component={AuthPage} />
        <Route component={NotFound} />
      </Switch>
    </AuthProvider>
  );
}

function App() {
  return (
    <>
      <Router />
      <Toaster />
    </>
  );
}

export default App;
