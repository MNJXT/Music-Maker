import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Sidebar } from "@/components/layout/sidebar";
import { TopBar } from "@/components/layout/top-bar";
import { Player } from "@/components/layout/player";
import { MobileNavbar } from "@/components/layout/mobile-navbar";
import { TrackCard } from "@/components/music/track-card";
import { ArtistCard } from "@/components/music/artist-card";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Song, Artist, Album } from "@shared/schema";
import { PlayerProvider } from "@/lib/use-player";
import { Link } from "wouter";

export default function SearchPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedGenre, setSelectedGenre] = useState<string | null>(null);
  
  const { data: songs } = useQuery<Song[]>({
    queryKey: ['/api/songs'],
  });
  
  const { data: artists } = useQuery<Artist[]>({
    queryKey: ['/api/artists'],
  });
  
  const { data: albums } = useQuery<Album[]>({
    queryKey: ['/api/albums'],
  });
  
  // Function to filter songs by genre
  const getSongsByGenre = (genre: string) => {
    return songs?.filter(song => 
      song.genre?.toLowerCase() === genre.toLowerCase()
    ) || [];
  };
  
  // Filter items based on search query or selected genre
  const filteredSongs = selectedGenre 
    ? getSongsByGenre(selectedGenre)
    : songs?.filter(song => 
        song.title.toLowerCase().includes(searchQuery.toLowerCase())
      ) || [];
  
  const filteredArtists = artists?.filter(artist => 
    artist.name.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];
  
  const filteredAlbums = albums?.filter(album => 
    album.title.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];
  
  // Handle genre click
  const handleGenreClick = (genre: string) => {
    setSelectedGenre(genre);
    setSearchQuery("");
  };
  
  return (
    <PlayerProvider>
      <div className="flex flex-col h-screen bg-spotify-dark text-white">
        <div className="flex flex-1 h-[calc(100vh-90px)]">
          <Sidebar />
          
          <div className="main-content flex-1 h-full overflow-y-auto hide-scrollbar bg-gradient-to-b from-[#3b3b3b] to-spotify-dark to-15%">
            <TopBar />
            
            <div className="p-8">
              <div className="relative mb-8 max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                <Input
                  placeholder="What do you want to listen to?"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="bg-white text-black pl-10 h-12 rounded-full border-none focus-visible:ring-spotify-green"
                />
              </div>
              
              {searchQuery && (
                <>
                  {/* Songs Section */}
                  {filteredSongs.length > 0 && (
                    <div className="mb-10">
                      <h2 className="text-2xl font-bold mb-4">Songs</h2>
                      <div className="bg-[#181818] rounded-md overflow-hidden">
                        {filteredSongs.slice(0, 5).map((song, index) => (
                          <TrackCard 
                            key={song.id} 
                            song={song} 
                            index={index}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {/* Artists Section */}
                  {filteredArtists.length > 0 && (
                    <div className="mb-10">
                      <h2 className="text-2xl font-bold mb-4">Artists</h2>
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7 gap-6">
                        {filteredArtists.slice(0, 7).map((artist) => (
                          <ArtistCard key={artist.id} artist={artist} />
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {/* Albums Section */}
                  {filteredAlbums.length > 0 && (
                    <div className="mb-10">
                      <h2 className="text-2xl font-bold mb-4">Albums</h2>
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7 gap-6">
                        {filteredAlbums.slice(0, 7).map((album) => (
                          <Link 
                            key={album.id} 
                            href={`/album/${album.id}`}
                            className="bg-[#181818] p-4 rounded-md hover:bg-[#282828] transition-colors duration-300 group"
                          >
                            <div className="relative mb-4">
                              <div className="w-full aspect-square bg-[#333333] rounded-md shadow-lg flex items-center justify-center">
                                <span className="text-2xl font-bold">{album.title.charAt(0)}</span>
                              </div>
                              <button className="absolute bottom-2 right-2 bg-spotify-green rounded-full w-10 h-10 flex items-center justify-center shadow-lg opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all duration-300">
                                {/* <Play size={20} className="text-black ml-0.5" /> */}
                              </button>
                            </div>
                            <h3 className="font-bold text-white truncate">{album.title}</h3>
                            <p className="text-gray-400 text-sm mt-1">{album.releaseYear || 'Unknown Year'}</p>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {filteredSongs.length === 0 && filteredArtists.length === 0 && filteredAlbums.length === 0 && (
                    <div className="text-center my-20">
                      <h2 className="text-2xl font-bold mb-2">No results found for "{searchQuery}"</h2>
                      <p className="text-gray-400">Please try another search term</p>
                    </div>
                  )}
                </>
              )}
              
              {!searchQuery && !selectedGenre && (
                <>
                  <h1 className="text-3xl font-bold mb-8">Browse all</h1>
                  
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
                    {['Rock', 'Pop', 'Hip-Hop', 'Electronic', 'Jazz', 'R&B', 'Classical', 'Country', 'Metal', 'Folk'].map((genre, index) => (
                      <div 
                        key={index}
                        className="rounded-lg overflow-hidden h-56 relative cursor-pointer hover:scale-105 transition-transform duration-300"
                        style={{ 
                          backgroundColor: getRandomColor(index),
                        }}
                        onClick={() => handleGenreClick(genre)}
                      >
                        <h3 className="text-2xl font-bold p-6">{genre}</h3>
                      </div>
                    ))}
                  </div>
                </>
              )}
              
              {selectedGenre && !searchQuery && (
                <>
                  <div className="flex items-center justify-between mb-8">
                    <h1 className="text-3xl font-bold">{selectedGenre} Songs</h1>
                    <button 
                      onClick={() => setSelectedGenre(null)}
                      className="bg-white text-black px-4 py-2 rounded-full hover:scale-105 transition-transform"
                    >
                      Back to Browse
                    </button>
                  </div>
                  
                  {filteredSongs.length > 0 ? (
                    <div className="bg-[#181818] rounded-md overflow-hidden">
                      {filteredSongs.map((song, index) => (
                        <TrackCard 
                          key={song.id} 
                          song={song} 
                          index={index}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="text-center my-20">
                      <h2 className="text-2xl font-bold mb-2">No songs found in the "{selectedGenre}" genre</h2>
                      <p className="text-gray-400">Try another genre or ask the admin to add more songs</p>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
        
        <Player />
        <MobileNavbar />
      </div>
    </PlayerProvider>
  );
}

// Function to generate random but consistent colors
function getRandomColor(seed: number) {
  const colors = [
    '#1DB954', '#FF4632', '#4687D6', '#8c1aff', '#FF9800', 
    '#E91E63', '#9C27B0', '#3F51B5', '#009688', '#FFC107'
  ];
  return colors[seed % colors.length];
}
