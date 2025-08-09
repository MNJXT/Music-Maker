import { useQuery } from "@tanstack/react-query";
import { Sidebar } from "@/components/layout/sidebar";
import { TopBar } from "@/components/layout/top-bar";
import { Player } from "@/components/layout/player";
import { MobileNavbar } from "@/components/layout/mobile-navbar";
import { PlaylistCard } from "@/components/music/playlist-card";
import { ArtistCard } from "@/components/music/artist-card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Playlist, Artist } from "@shared/schema";
import { PlayerProvider } from "@/lib/use-player";
import { useAuth } from "@/hooks/use-auth";
import { Loader2 } from "lucide-react";

export default function LibraryPage() {
  const { user } = useAuth();
  
  const { data: playlists, isLoading: isPlaylistsLoading } = useQuery<Playlist[]>({
    queryKey: ['/api/playlists'],
    enabled: !!user
  });
  
  const { data: followedArtists, isLoading: isArtistsLoading } = useQuery<Artist[]>({
    queryKey: ['/api/me/following'],
    enabled: !!user
  });
  
  return (
    <PlayerProvider>
      <div className="flex flex-col h-screen bg-spotify-dark text-white">
        <div className="flex flex-1 h-[calc(100vh-90px)]">
          <Sidebar />
          
          <div className="main-content flex-1 h-full overflow-y-auto hide-scrollbar bg-gradient-to-b from-[#3b3b3b] to-spotify-dark to-15%">
            <TopBar />
            
            <div className="p-8">
              <h1 className="text-3xl font-bold mb-6">Your Library</h1>
              
              <Tabs defaultValue="playlists" className="mb-10">
                <TabsList className="mb-6">
                  <TabsTrigger value="playlists">Playlists</TabsTrigger>
                  <TabsTrigger value="artists">Artists</TabsTrigger>
                  <TabsTrigger value="albums">Albums</TabsTrigger>
                </TabsList>
                
                <TabsContent value="playlists">
                  {isPlaylistsLoading ? (
                    <div className="flex justify-center items-center h-48">
                      <Loader2 className="h-8 w-8 animate-spin text-spotify-green" />
                    </div>
                  ) : playlists && playlists.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6">
                      {playlists.map((playlist) => (
                        <PlaylistCard key={playlist.id} playlist={playlist} />
                      ))}
                    </div>
                  ) : (
                    <div className="text-center p-10 bg-[#181818] rounded-lg border border-[#282828] mt-6">
                      <h3 className="text-xl font-bold mb-2">Create your first playlist</h3>
                      <p className="text-gray-400 mb-6">It's easy, we'll help you</p>
                      <button className="bg-white text-black hover:bg-gray-200 transition-colors py-3 px-8 rounded-full font-semibold">
                        Create playlist
                      </button>
                    </div>
                  )}
                </TabsContent>
                
                <TabsContent value="artists">
                  {isArtistsLoading ? (
                    <div className="flex justify-center items-center h-48">
                      <Loader2 className="h-8 w-8 animate-spin text-spotify-green" />
                    </div>
                  ) : followedArtists && followedArtists.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6">
                      {followedArtists.map((artist) => (
                        <ArtistCard key={artist.id} artist={artist} />
                      ))}
                    </div>
                  ) : (
                    <div className="text-center p-10 bg-[#181818] rounded-lg border border-[#282828] mt-6">
                      <h3 className="text-xl font-bold mb-2">Follow your first artist</h3>
                      <p className="text-gray-400 mb-6">Follow artists you like by clicking the follow button</p>
                      <button className="bg-white text-black hover:bg-gray-200 transition-colors py-3 px-8 rounded-full font-semibold">
                        Find artists
                      </button>
                    </div>
                  )}
                </TabsContent>
                
                <TabsContent value="albums">
                  <div className="text-center p-10 bg-[#181818] rounded-lg border border-[#282828] mt-6">
                    <h3 className="text-xl font-bold mb-2">Save your first album</h3>
                    <p className="text-gray-400 mb-6">Save albums you like by clicking the heart icon</p>
                    <button className="bg-white text-black hover:bg-gray-200 transition-colors py-3 px-8 rounded-full font-semibold">
                      Browse albums
                    </button>
                  </div>
                </TabsContent>
              </Tabs>
              
              <div className="mt-10">
                <h2 className="text-2xl font-bold mb-6">Recently played</h2>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                  {[1, 2, 3, 4].map((index) => (
                    <div key={index} className="bg-[#181818] p-4 rounded-md hover:bg-[#282828] transition-colors duration-300 group flex items-center gap-4">
                      <div className="h-14 w-14 bg-[#333333] rounded flex-shrink-0 flex items-center justify-center">
                        <span className="text-lg font-bold">{index}</span>
                      </div>
                      <div>
                        <h3 className="font-bold text-white truncate">
                          {index === 1 ? 'Liked Songs' : 
                           index === 2 ? 'Discover Weekly' : 
                           index === 3 ? 'Release Radar' : 'Your Top Songs'}
                        </h3>
                        <p className="text-sm text-gray-400">Playlist</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <Player />
        <MobileNavbar />
      </div>
    </PlayerProvider>
  );
}
