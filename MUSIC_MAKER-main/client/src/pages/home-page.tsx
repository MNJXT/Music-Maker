import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Sidebar } from "@/components/layout/sidebar";
import { TopBar } from "@/components/layout/top-bar";
import { Player } from "@/components/layout/player";
import { MobileNavbar } from "@/components/layout/mobile-navbar";
import { PlaylistCard } from "@/components/music/playlist-card";
import { ArtistCard } from "@/components/music/artist-card";
import { TrackCard } from "@/components/music/track-card";
import { Play } from "lucide-react";
import { Playlist, Artist, Song } from "@shared/schema";
import { PlayerProvider } from "@/lib/use-player";
import { useAuth } from "@/hooks/use-auth";
import { Link } from "wouter";

export default function HomePage() {
  let user;
  try {
    const auth = useAuth();
    user = auth.user;
  } catch (error) {
    return (
      <div className="min-h-screen bg-spotify-dark flex items-center justify-center">
        <div className="animate-spin h-10 w-10 border-4 border-spotify-green border-t-transparent rounded-full"></div>
      </div>
    );
  }

  const { data: playlists } = useQuery<Playlist[]>({
    queryKey: ['/api/playlists'],
    enabled: !!user
  });

  const { data: artists } = useQuery<Artist[]>({
    queryKey: ['/api/me/following'],
    enabled: !!user
  });

  const { data: recentlyPlayed } = useQuery<Song[]>({
    queryKey: ['/api/me/recently-played'],
    enabled: !!user
  });

  const topItems = [
    { title: 'Kishore Kumar', route: '/artist/12' },
    { title: 'Adele', route: '/artist/13' },
    { title: 'Liked Songs', route: '/playlist/1' },
    { title: 'Trending Songs', route: '/playlist/12' },
    { title: 'G.O.A.T.', route: '/album/3' },
    { title: 'Stolen Dreams', route: '/album/4' },
  ];

  return (
    <PlayerProvider>
      <div className="flex flex-col h-screen bg-spotify-dark text-white">
        <div className="flex flex-1 h-[calc(100vh-90px)]">
          <Sidebar />

          <div className="main-content flex-1 h-full overflow-y-auto hide-scrollbar bg-gradient-to-b from-[#3b3b3b] to-spotify-dark to-15%">
            <TopBar />

            <div className="p-8">
              {/* Top Section */}
              <div className="mb-10">
                <h1 className="text-3xl font-bold mb-6">Good {greeting()}</h1>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {topItems.map((item, index) => (
                    <Link 
                      key={index}
                      href={item.route}
                      className="bg-[#282828]/40 hover:bg-[#282828] rounded-md overflow-hidden flex items-center h-16 cursor-pointer transition-colors"
                    >
                      <div className="h-16 w-16 bg-[#333333] flex-shrink-0 flex items-center justify-center">
                        <span className="text-lg font-bold">{index + 1}</span>
                      </div>
                      <span className="font-bold ml-4">{item.title}</span>
                      <div className="ml-auto mr-4 opacity-0 hover:opacity-100">
                        <button className="bg-spotify-green rounded-full w-12 h-12 flex items-center justify-center shadow-lg hover:scale-105 transition-transform">
                          <Play size={20} className="text-black ml-0.5" />
                        </button>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>

              {/* Recently Played Section */}
              {recentlyPlayed && recentlyPlayed.length > 0 && (
                <div className="mb-10">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-2xl font-bold">Recently played</h2>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7 gap-6">
                    {recentlyPlayed.slice(0, 5).map((song) => (
                      <div key={song.id} className="bg-[#181818] p-4 rounded-md hover:bg-[#282828] transition-colors duration-300 group">
                        <div className="relative mb-4">
                          <div className="w-full aspect-square bg-[#333333] rounded-md shadow-lg flex items-center justify-center">
                            <span className="text-2xl font-bold">{song.title.charAt(0)}</span>
                          </div>
                          <button className="absolute bottom-2 right-2 bg-spotify-green rounded-full w-10 h-10 flex items-center justify-center shadow-lg opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all duration-300">
                            <Play size={20} className="text-black ml-0.5" />
                          </button>
                        </div>
                        <h3 className="font-bold text-white truncate">{song.title}</h3>
                        <p className="text-gray-400 text-sm line-clamp-2 mt-1">{song.genre || 'Unknown Genre'}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Playlists Section */}
              {playlists && playlists.length > 0 && (
                <div className="mb-10">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-2xl font-bold">Your Playlists</h2>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7 gap-6">
                    {playlists.map((playlist) => (
                      <PlaylistCard key={playlist.id} playlist={playlist} />
                    ))}
                  </div>
                </div>
              )}

              {/* Artists Section */}
              {artists && artists.length > 0 && (
                <div className="mb-10">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-2xl font-bold">Artists you follow</h2>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7 gap-6">
                    {artists.map((artist) => (
                      <ArtistCard key={artist.id} artist={artist} />
                    ))}
                  </div>
                </div>
              )}

              {/* Footer */}
              <footer className="py-8 border-t border-gray-800 mt-10">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  <div>
                    <h3 className="font-bold mb-4">Company</h3>
                    <ul className="space-y-2 text-gray-400">
                      <li><a href="#" className="hover:text-white transition-colors">About</a></li>
                      <li><a href="#" className="hover:text-white transition-colors">Jobs</a></li>
                      <li><a href="#" className="hover:text-white transition-colors">For the Record</a></li>
                    </ul>
                  </div>

                  <div>
                    <h3 className="font-bold mb-4">Communities</h3>
                    <ul className="space-y-2 text-gray-400">
                      <li><a href="#" className="hover:text-white transition-colors">For Artists</a></li>
                      <li><a href="#" className="hover:text-white transition-colors">Developers</a></li>
                      <li><a href="#" className="hover:text-white transition-colors">Advertising</a></li>
                      <li><a href="#" className="hover:text-white transition-colors">Investors</a></li>
                    </ul>
                  </div>

                  <div>
                    <h3 className="font-bold mb-4">Useful Links</h3>
                    <ul className="space-y-2 text-gray-400">
                      <li><a href="#" className="hover:text-white transition-colors">Support</a></li>
                      <li><a href="#" className="hover:text-white transition-colors">Web Player</a></li>
                      <li><a href="#" className="hover:text-white transition-colors">Free Mobile App</a></li>
                    </ul>
                  </div>
                </div>

                <div className="mt-10 text-gray-400 text-sm">
                  <p>&copy; {new Date().getFullYear()} Spotify Clone</p>
                </div>
              </footer>
            </div>
          </div>
        </div>

        <Player />
        <MobileNavbar />
      </div>
    </PlayerProvider>
  );
}

// Helper function to determine greeting based on time of day
function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'morning';
  if (hour < 18) return 'afternoon';
  return 'evening';
}
