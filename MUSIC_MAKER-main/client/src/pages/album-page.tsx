
import { useQuery } from "@tanstack/react-query";
import { useRoute } from "wouter";
import { Sidebar } from "@/components/layout/sidebar";
import { TopBar } from "@/components/layout/top-bar";
import { Player } from "@/components/layout/player";
import { MobileNavbar } from "@/components/layout/mobile-navbar";
import { TrackCard } from "@/components/music/track-card";
import { Album, Song } from "@shared/schema";
import { PlayerProvider, usePlayer } from "@/lib/use-player";
import { Play, Pause, Clock } from "lucide-react";
import { ButtonSpotify } from "@/components/ui/button-spotify";
import { Loader2 } from "lucide-react";
import { formatDuration } from "@/lib/utils";

export default function AlbumPage() {
  return (
    <PlayerProvider>
      <AlbumPageContent />
    </PlayerProvider>
  );
}

function AlbumPageContent() {
  const [, params] = useRoute("/album/:id");
  const albumId = params?.id ? parseInt(params.id) : 0;
  const { currentSong, isPlaying, play, pause, resume } = usePlayer();
  
  const { data: album, isLoading } = useQuery<Album & { songs: Song[] }>({
    queryKey: [`/api/albums/${albumId}`],
    enabled: !!albumId
  });
  
  const handlePlayPause = () => {
    if (!album?.songs?.length) return;
    
    if (isPlaying && currentSong?.id === album.songs[0].id) {
      pause();
    } else if (currentSong?.id === album.songs[0].id) {
      resume();
    } else if (album.songs.length > 0) {
      play(album.songs[0], album.songs);
    }
  };
  
  const totalDuration = album?.songs?.reduce((acc, song) => acc + (song.duration || 0), 0) || 0;
  
  if (isLoading) {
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
  
  if (!album) {
    return (
      <div className="flex flex-col h-screen bg-spotify-dark text-white">
        <div className="flex flex-1 h-[calc(100vh-90px)]">
          <Sidebar />
          <div className="main-content flex-1 h-full overflow-y-auto hide-scrollbar">
            <TopBar />
            <div className="flex justify-center items-center h-full flex-col">
              <h2 className="text-2xl font-bold mb-4">Album not found</h2>
              <p className="text-gray-400">The album you're looking for doesn't exist.</p>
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
            
            <div className="px-8 pt-4 pb-8">
              <div className="flex flex-col md:flex-row items-center md:items-end gap-6 mb-8">
                <div className="w-48 h-48 md:w-56 md:h-56 shadow-lg bg-[#282828] flex items-center justify-center flex-shrink-0">
                  <span className="text-6xl font-bold">{album.title.charAt(0)}</span>
                </div>
                
                <div className="flex flex-col items-center md:items-start">
                  <span className="text-xs uppercase font-bold mb-2">Album</span>
                  <h1 className="text-3xl md:text-7xl font-bold mb-4 text-center md:text-left">{album.title}</h1>
                  <div className="text-sm text-gray-300 flex flex-wrap items-center justify-center md:justify-start gap-1">
                    <span>{album.releaseYear}</span>
                    <span>•</span>
                    <span>{album.songs?.length || 0} songs,</span>
                    <span className="text-gray-400">about {formatDuration(totalDuration)}</span>
                  </div>
                </div>
              </div>
              
              <div className="flex gap-4 items-center mb-8">
                <ButtonSpotify
                  size="lg"
                  className="rounded-full w-14 h-14 p-0 flex items-center justify-center shadow-lg"
                  onClick={handlePlayPause}
                  disabled={!album.songs?.length}
                >
                  {isPlaying && currentSong?.id === album.songs?.[0]?.id ? (
                    <Pause size={24} className="text-black" />
                  ) : (
                    <Play size={24} className="text-black ml-1" />
                  )}
                </ButtonSpotify>
              </div>
              
              {album.songs && album.songs.length > 0 ? (
                <>
                  <div className="border-b border-[#282828] grid grid-cols-[16px_4fr_minmax(120px,1fr)] gap-4 px-4 pb-2 text-gray-400 text-sm font-medium">
                    <div className="text-center">#</div>
                    <div>TITLE</div>
                    <div className="flex justify-end">
                      <Clock size={16} />
                    </div>
                  </div>
                  
                  <div className="mt-4">
                    {album.songs.map((song, index) => (
                      <TrackCard
                        key={song.id}
                        song={song}
                        index={index}
                        showCover={false}
                        showAddDate={false}
                        showAlbum={false}
                      />
                    ))}
                  </div>
                </>
              ) : (
                <div className="text-center p-10 bg-[#181818] rounded-lg mt-6">
                  <h3 className="text-xl font-bold mb-2">This album is empty</h3>
                  <p className="text-gray-400">No songs found in this album</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      
      <Player />
      <MobileNavbar />
    </div>
  );
}
