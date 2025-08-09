import { useQuery } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { Sidebar } from "@/components/layout/sidebar";
import { TopBar } from "@/components/layout/top-bar";
import { Player } from "@/components/layout/player";
import { MobileNavbar } from "@/components/layout/mobile-navbar";
import { TrackCard } from "@/components/music/track-card";
import { ArtistWithAlbums, Artist, Album, Song } from "@shared/schema";
import { PlayerProvider, usePlayer } from "@/lib/use-player";
import { Play, Pause, MoreHorizontal, Heart, Clock } from "lucide-react";
import { ButtonSpotify } from "@/components/ui/button-spotify";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";

export default function ArtistPage() {
  return (
    <PlayerProvider>
      <ArtistPageContent />
    </PlayerProvider>
  );
}

function ArtistPageContent() {
  const [, params] = useRoute("/artist/:id");
  const artistId = params?.id ? parseInt(params.id) : 0;
  const { currentSong, isPlaying, play, pause, resume } = usePlayer();
  const { toast } = useToast();
  const { user } = useAuth();

  const { data: artist, isLoading: isArtistLoading } = useQuery<ArtistWithAlbums>({
    queryKey: [`/api/artists/${artistId}`],
    enabled: !!artistId
  });

  const { data: artistSongs = [], isLoading: isSongsLoading } = useQuery<SongWithRelations[]>({
    queryKey: [`/api/artists/${artistId}/songs`],
    enabled: !!artistId
  });

  const { data: followedArtists, isLoading: isFollowedLoading } = useQuery<Artist[]>({
    queryKey: ['/api/me/following'],
    enabled: !!user
  });

  const isFollowing = followedArtists?.some(a => a.id === artistId) || false;


  const handlePlayPause = () => {
    if (!artistSongs.length) return;

    if (isPlaying && currentSong?.id === artistSongs[0].id) {
      pause();
    } else if (currentSong?.id === artistSongs[0].id) {
      resume();
    } else if (artistSongs.length > 0) {
      play(artistSongs[0], artistSongs);
    }
  };

  const toggleFollow = async () => {
    if (!user) return;

    try {
      if (isFollowing) {
        await apiRequest('DELETE', `/api/artists/${artistId}/follow`);
        toast({
          title: "Success",
          description: `Unfollowed ${artist?.name}`,
        });
      } else {
        await apiRequest('POST', `/api/artists/${artistId}/follow`);
        toast({
          title: "Success",
          description: `Now following ${artist?.name}`,
        });
      }

      // Invalidate the following query to refetch it
      queryClient.invalidateQueries({ queryKey: ['/api/me/following'] });
    } catch (error) {
      toast({
        title: "Error",
        description: `Failed to ${isFollowing ? 'unfollow' : 'follow'} artist`,
        variant: "destructive",
      });
    }
  };

  if (isArtistLoading || isSongsLoading || isFollowedLoading) {
    return (
      <div className="flex flex-col h-screen bg-spotify-dark text-white">
        <div className="flex flex-1 h-[calc(100vh-90px)]">
          <Sidebar />
          <div className="main-content flex-1 h-full overflow-y-auto hide-scrollbar bg-gradient-to-b from-[#3b3b3b] to-spotify-dark to-15%">
            <TopBar />
            <div className="flex justify-center items-center h-full">
              <Loader2 className="h-10 w-10 animate-spin text-spotify-green" />
            </div>
          </div>
        </div>
        <Player />
        <MobileNavbar />
      </div>
    );
  }

  if (!artist) {
    return (
      <div className="flex flex-col h-screen bg-spotify-dark text-white">
        <div className="flex flex-1 h-[calc(100vh-90px)]">
          <Sidebar />
          <div className="main-content flex-1 h-full overflow-y-auto hide-scrollbar bg-gradient-to-b from-[#3b3b3b] to-spotify-dark to-15%">
            <TopBar />
            <div className="flex justify-center items-center h-full flex-col">
              <h2 className="text-2xl font-bold mb-4">Artist not found</h2>
              <p className="text-gray-400">The artist you're looking for doesn't exist.</p>
            </div>
          </div>
        </div>
        <Player />
        <MobileNavbar />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-spotify-dark text-white">
      <div className="flex flex-1 h-[calc(100vh-90px)]">
        <Sidebar />

        <div className="main-content flex-1 h-full overflow-y-auto hide-scrollbar">
          <div className="bg-gradient-to-b from-[#3b3b3b] to-spotify-dark">
            <TopBar />

            {/* Artist Header */}
            <div
              className="px-8 pt-20 pb-8 flex flex-col items-center md:items-start text-center md:text-left"
              style={{
                background: 'linear-gradient(transparent 0, rgba(0,0,0,.5) 100%), #3b3b3b',
                paddingTop: '12rem',
              }}
            >
              <div className="mb-6">
                <div className="w-40 h-40 md:w-56 md:h-56 rounded-full bg-[#282828] mx-auto md:mx-0 flex items-center justify-center">
                  <span className="text-7xl font-bold">{artist.name.charAt(0)}</span>
                </div>
              </div>

              <div className="flex flex-col items-center md:items-start">
                <span className="text-sm font-bold mb-2">
                  {isFollowing ? 'FOLLOWING' : 'ARTIST'}
                </span>
                <h1 className="text-5xl md:text-8xl font-bold mb-6">{artist.name}</h1>
                <div className="text-sm text-gray-300 mb-6">
                  <span>{artist.countryFrom ? `${artist.countryFrom}` : 'Unknown origin'}</span>
                  {artist.debutYear && <span> • Since {artist.debutYear}</span>}
                  {artist.albums && <span> • {artist.albums.length} Albums</span>}
                </div>
              </div>

              <div className="flex gap-4 items-center">
                <ButtonSpotify
                  size="lg"
                  className="rounded-full w-14 h-14 p-0 flex items-center justify-center shadow-lg"
                  onClick={handlePlayPause}
                  disabled={!artistSongs.length}
                >
                  {isPlaying && currentSong?.id === artistSongs[0]?.id ? (
                    <Pause size={24} className="text-black" />
                  ) : (
                    <Play size={24} className="text-black ml-1" />
                  )}
                </ButtonSpotify>

                <Button
                  variant="outline"
                  className={`rounded-full border ${isFollowing ? 'border-white' : 'border-gray-500'} text-white hover:border-white px-6`}
                  onClick={toggleFollow}
                >
                  {isFollowing ? 'Following' : 'Follow'}
                </Button>

                <button className="text-gray-400 hover:text-white transition-colors">
                  <MoreHorizontal size={24} />
                </button>
              </div>
            </div>

            <div className="px-8 py-6">
              {/* Popular Songs Section */}
              <div className="mb-10">
                <h2 className="text-2xl font-bold mb-4">Popular</h2>

                {artistSongs.length > 0 ? (
                  <div>
                    {artistSongs.slice(0, 5).map((song, index) => (
                      <TrackCard
                        key={song.id}
                        song={song}
                        index={index}
                        showCover={true}
                        showAddDate={false}
                        showAlbum={false}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="text-center p-10 bg-[#181818] rounded-lg">
                    <h3 className="text-xl font-bold mb-2">No songs available</h3>
                    <p className="text-gray-400">This artist doesn't have any songs yet</p>
                  </div>
                )}
              </div>

              {/* Albums Section */}
              {artist.albums && artist.albums.length > 0 && (
                <div className="mb-10">
                  <h2 className="text-2xl font-bold mb-4">Albums</h2>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7 gap-6">
                    {artist.albums.map((album) => (
                      <Link key={album.id} href={`/album/${album.id}`}>
                        <div className="bg-[#181818] p-4 rounded-md hover:bg-[#282828] transition-colors duration-300 group">
                          <div className="relative mb-4">
                            <div className="w-full aspect-square bg-[#333333] rounded shadow-lg flex items-center justify-center">
                              <span className="text-2xl font-bold">{album.title.charAt(0)}</span>
                            </div>
                            <button className="absolute bottom-2 right-2 bg-spotify-green rounded-full w-10 h-10 flex items-center justify-center shadow-lg opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all duration-300">
                              <Play size={20} className="text-black ml-0.5" />
                            </button>
                          </div>
                          <h3 className="font-bold text-white truncate">{album.title}</h3>
                          <p className="text-gray-400 text-sm mt-1">{album.releaseYear || 'Unknown Year'}</p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Artist Bio Section */}
              <div className="mb-10">
                <h2 className="text-2xl font-bold mb-4">About</h2>

                <div className="bg-[#181818] p-6 rounded-lg">
                  <div className="flex items-center gap-4 mb-6">
                    <div className="w-32 h-32 rounded-full bg-[#282828] flex items-center justify-center flex-shrink-0">
                      <span className="text-4xl font-bold">{artist.name.charAt(0)}</span>
                    </div>
                    <div>
                      <h3 className="text-2xl font-bold mb-2">{artist.name}</h3>
                      <div className="text-sm text-gray-300">
                        {artist.countryFrom && (
                          <p className="mb-1">From: {artist.countryFrom}</p>
                        )}
                        {artist.debutYear && (
                          <p>Career start: {artist.debutYear}</p>
                        )}
                      </div>
                    </div>
                  </div>

                  <p className="text-gray-300">
                    {artist.countryFrom
                      ? `${artist.name} is an artist from ${artist.countryFrom}${artist.debutYear ? ` who started their career in ${artist.debutYear}` : ''}.`
                      : `${artist.name} is a music artist in our database.`
                    } Explore their discography and discover their unique sound through the available tracks and albums.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Player />
      <MobileNavbar />
    </div>
  );
}

// New Album Page Component
function AlbumPage() {
  const [routeParams] = useRoute('/album/:id');
  const albumId = parseInt(routeParams[1] as string, 10);

  const { data: album, isLoading } = useQuery<Album>({
    queryKey: [`/api/albums/${albumId}`],
    enabled: !!albumId,
  });

  if (isLoading) return <p>Loading...</p>;

  if (!album) return <p>Album not found</p>;

  return (
    <div>
      <h1>{album.title}</h1>
      {/* Display songs for the album */}
      {album.songs?.map(song => (
        <div key={song.id}>
          <p>{song.title}</p>
        </div>
      ))}
    </div>
  );
}

// Added AlbumPage route to App.tsx (This section assumes the existence of an App.tsx file and its routing setup)
// Example using react-router or similar:
// import { Route } from 'react-router';
// <Route path="/album/:id" element={<AlbumPage />} />