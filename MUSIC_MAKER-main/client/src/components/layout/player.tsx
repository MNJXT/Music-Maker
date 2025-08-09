import { useState, useEffect, useRef } from 'react';
import { usePlayer } from '@/lib/use-player';
import { Heart, Repeat, Shuffle, SkipBack, Play, Pause, SkipForward, Mic2, ListMusic, Volume2, Volume1, VolumeX, Maximize2, AlertCircle, MonitorUp, LayoutList, Plus, MoreVertical } from 'lucide-react';
import { Slider } from '@/components/ui/slider';
import { cn } from '@/lib/utils';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { formatDuration } from '@/lib/utils';
import { useQuery } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

// Define a Playlist type for TypeScript
interface Playlist {
  id: number;
  title: string;
  userId: number;
}

// Artist type
interface Artist {
  id: number;
  name: string;
}

// Enhanced Song type that includes artists
interface SongWithArtists {
  id: number;
  title: string;
  duration: number | null;
  releaseDate: string | null;
  genre: string | null;
  language: string | null;
  audioFile: string | null;
  artists?: Artist[];
}

export function Player() {
  const {
    currentSong: songFromContext,
    isPlaying,
    volume,
    progress,
    duration,
    pause,
    resume,
    playNext,
    playPrevious,
    setVolume,
    setProgress,
    toggleShuffle,
    toggleRepeat,
    toggleLyrics,
    isShuffled,
    repeatMode,
    showLyrics,
    audioError
  } = usePlayer();
  
  // Cast the currentSong to SongWithArtists to work with artists
  const currentSong = songFromContext as unknown as SongWithArtists;
  
  const [showVolumeSlider, setShowVolumeSlider] = useState(false);
  const [isLyricsExpanded, setIsLyricsExpanded] = useState(false);
  const [addToPlaylistOpen, setAddToPlaylistOpen] = useState(false);
  const [selectedPlaylists, setSelectedPlaylists] = useState<number[]>([]);
  const volumeRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  // Get user playlists for the "Add to Playlist" dialog
  const { data: playlists = [] } = useQuery<Playlist[]>({
    queryKey: ["/api/playlists"],
    enabled: addToPlaylistOpen
  });

  // Query to check if song is liked
  const { data: likedStatus, refetch: refetchLikedStatus } = useQuery({
    queryKey: [`/api/me/liked-songs/${currentSong?.id}`],
    queryFn: async () => {
      if (!currentSong) return false;
      try {
        const response = await fetch(`/api/me/liked-songs/${currentSong.id}`);
        if (response.ok) {
          const data = await response.json();
          return data.isLiked;
        }
        return false;
      } catch (error) {
        console.error("Error checking liked status:", error);
        return false;
      }
    },
    enabled: !!currentSong
  });
  
  // Set up keyboard controls
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (document.activeElement?.tagName === 'INPUT' || 
          document.activeElement?.tagName === 'TEXTAREA') {
        return;
      }
      
      switch (event.code) {
        case 'Space':
          event.preventDefault();
          if (isPlaying) {
            pause();
          } else {
            resume();
          }
          break;
        case 'ArrowRight':
          if (event.ctrlKey || event.metaKey) {
            playNext();
          } else {
            setProgress(progress + 10); // Skip 10 seconds forward
          }
          break;
        case 'ArrowLeft':
          if (event.ctrlKey || event.metaKey) {
            playPrevious();
          } else {
            setProgress(Math.max(0, progress - 10)); // Skip 10 seconds backward
          }
          break;
        case 'KeyM':
          setVolume(volume > 0 ? 0 : 0.5); // Mute/unmute
          break;
        case 'ArrowUp':
          if (event.ctrlKey || event.metaKey) {
            setVolume(Math.min(1, volume + 0.1)); // Increase volume by 10%
          }
          break;
        case 'ArrowDown':
          if (event.ctrlKey || event.metaKey) {
            setVolume(Math.max(0, volume - 0.1)); // Decrease volume by 10%
          }
          break;
        case 'KeyL':
          toggleLyrics();
          break;
      }
    }
    
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isPlaying, pause, resume, playNext, playPrevious, setProgress, progress, setVolume, volume, toggleLyrics]);
  
  // Click outside volume slider
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (volumeRef.current && !volumeRef.current.contains(event.target as Node)) {
        setShowVolumeSlider(false);
      }
    }
    
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);
  
  const handlePlayPause = () => {
    if (isPlaying) {
      pause();
    } else {
      resume();
    }
  };
  
  const handleProgressChange = (values: number[]) => {
    setProgress(values[0]);
  };
  
  const handleVolumeChange = (values: number[]) => {
    setVolume(values[0] / 100);
  };

  const handleToggleLike = async () => {
    if (!currentSong) return;
    
    try {
      if (likedStatus) {
        // Unlike the song
        await apiRequest("DELETE", `/api/me/liked-songs/${currentSong.id}`);
        toast({
          title: "Removed from Liked Songs",
          description: `"${currentSong.title}" removed from your Liked Songs`
        });
      } else {
        // Like the song
        await apiRequest("POST", "/api/me/liked-songs", { songId: currentSong.id });
        toast({
          title: "Added to Liked Songs",
          description: `"${currentSong.title}" added to your Liked Songs`
        });
      }
      
      // Refresh the liked songs status and the liked songs playlist data
      refetchLikedStatus();
      queryClient.invalidateQueries({ queryKey: ["/api/me/liked-songs"] });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update Liked Songs",
        variant: "destructive"
      });
    }
  };

  const handleAddToPlaylist = async () => {
    try {
      // Add song to each selected playlist
      await Promise.all(
        selectedPlaylists.map(async (playlistId) => {
          await apiRequest("POST", `/api/playlists/${playlistId}/songs`, {
            songId: currentSong?.id
          });
        })
      );

      toast({
        title: "Success",
        description: "Song added to selected playlists"
      });

      // Close dialog and reset selection
      setAddToPlaylistOpen(false);
      setSelectedPlaylists([]);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to add song to playlist",
        variant: "destructive"
      });
    }
  };

  // Toggle a playlist in the selection
  const togglePlaylist = (playlistId: number) => {
    setSelectedPlaylists((prev) =>
      prev.includes(playlistId)
        ? prev.filter((id) => id !== playlistId)
        : [...prev, playlistId]
    );
  };

  // Format time for display (e.g. 3:45)
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Return empty player if no song is playing
  if (!currentSong) {
    return (
      <div className="h-[90px] bg-[#181818] border-t border-[#282828] flex items-center px-4 sticky bottom-0 md:bottom-0 z-30">
        <div className="w-full text-center text-gray-500">
          <p>Select a track to play</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative" ref={playerRef}>
      {/* Audio Error Alert */}
      {audioError && (
        <div className="absolute bottom-[90px] left-0 right-0 px-4 py-2">
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{audioError}</AlertDescription>
          </Alert>
        </div>
      )}
      
      {/* Lyrics Panel */}
      {showLyrics && (
        <div className={`absolute ${isLyricsExpanded ? 'top-[-400px]' : 'bottom-[90px]'} left-0 right-0 bg-gradient-to-b from-[#282828] to-[#181818] text-white p-6 transition-all duration-300 ease-in-out`}
            style={{ height: isLyricsExpanded ? '400px' : '200px' }}>
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-xl font-bold">Lyrics</h3>
            <button 
              className="text-gray-400 hover:text-white"
              onClick={() => setIsLyricsExpanded(!isLyricsExpanded)}
            >
              {isLyricsExpanded ? "Minimize" : "Expand"}
            </button>
          </div>
          <div className="overflow-y-auto h-[calc(100%-40px)]">
            <p className="text-gray-300 text-center italic">
              {currentSong?.title ? `Lyrics for "${currentSong.title}" would appear here.` : 'No lyrics available.'}
            </p>
          </div>
        </div>
      )}
      
      {/* Main Player */}
      <div className="h-[90px] bg-[#181818] border-t border-[#282828] flex items-center px-4 sticky bottom-0 md:bottom-0 z-30">
        <div className="flex items-center w-[30%]">
          <div className="h-14 w-14 bg-gray-700 mr-3 flex-shrink-0">
            {/* Placeholder for album art */}
            <div className="w-full h-full flex items-center justify-center text-xs text-center p-1 text-gray-300">
              {currentSong?.title?.slice(0, 1) || 'A'}
            </div>
          </div>
          <div className="mr-4 overflow-hidden">
            <h4 className="text-sm font-semibold text-white truncate">{currentSong.title}</h4>
            <p className="text-xs text-gray-400 truncate">
              {currentSong.artists ? 
                currentSong.artists.map((artist: Artist) => artist.name).join(", ") 
                : ""}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button 
              className={`text-gray-400 hover:text-white transition-colors ${
                likedStatus ? "text-red-500 fill-red-500" : ""
              }`}
              onClick={handleToggleLike}
              aria-label={likedStatus ? "Remove from Liked Songs" : "Add to Liked Songs"}
            >
              <Heart size={16} className={likedStatus ? "fill-red-500 text-red-500" : ""} />
            </button>
            
            <Dialog
              open={addToPlaylistOpen}
              onOpenChange={(open) => {
                setAddToPlaylistOpen(open);
                if (!open) {
                  setSelectedPlaylists([]);
                }
              }}
            >
              <DialogTrigger asChild>
                <button
                  className="text-gray-400 hover:text-white transition-colors"
                  aria-label="Add to playlist"
                >
                  <Plus size={16} />
                </button>
              </DialogTrigger>
              
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add to Playlist</DialogTitle>
                  <DialogDescription>
                    Select the playlists you want to add "{currentSong.title}" to.
                  </DialogDescription>
                </DialogHeader>
                
                <div className="space-y-4 py-4 max-h-[300px] overflow-y-auto">
                  {playlists.length > 0 ? (
                    playlists

                      .map((playlist) => (
                        <div key={playlist.id} className="flex items-center space-x-2">
                          <Checkbox
                            id={`playlist-${playlist.id}`}
                            checked={selectedPlaylists.includes(playlist.id)}
                            onCheckedChange={() => togglePlaylist(playlist.id)}
                          />
                          <Label htmlFor={`playlist-${playlist.id}`}>
                            {playlist.title}
                          </Label>
                        </div>
                      ))
                  ) : (
                    <p className="text-center text-muted-foreground">
                      You don't have any playlists yet
                    </p>
                  )}
                </div>
                
                <DialogFooter>
                  <Button onClick={handleAddToPlaylist} disabled={selectedPlaylists.length === 0}>
                    Add to Selected Playlists
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>
        
        <div className="flex flex-col items-center w-[40%]">
          <div className="flex items-center gap-4 mb-2">
            <button 
              className={cn(
                "text-gray-400 hover:text-white transition-colors relative",
                isShuffled && "text-spotify-green"
              )}
              onClick={toggleShuffle}
              aria-label="Toggle shuffle"
            >
              <Shuffle size={18} />
              {isShuffled && (
                <span className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-1 h-1 bg-spotify-green rounded-full"></span>
              )}
            </button>
            <button 
              className="text-gray-400 hover:text-white transition-colors"
              onClick={playPrevious}
              aria-label="Previous track"
            >
              <SkipBack size={18} />
            </button>
            <button 
              className="bg-white rounded-full h-8 w-8 flex items-center justify-center hover:scale-105 transition-transform"
              onClick={handlePlayPause}
              aria-label={isPlaying ? "Pause" : "Play"}
            >
              {isPlaying ? <Pause size={18} className="text-black" /> : <Play size={18} className="text-black ml-0.5" />}
            </button>
            <button 
              className="text-gray-400 hover:text-white transition-colors"
              onClick={playNext}
              aria-label="Next track"
            >
              <SkipForward size={18} />
            </button>
            <button 
              className={cn(
                "text-gray-400 hover:text-white transition-colors relative",
                repeatMode !== 'off' && "text-spotify-green"
              )}
              onClick={toggleRepeat}
              aria-label="Toggle repeat"
            >
              <Repeat size={18} />
              {repeatMode === 'one' && <span className="absolute -top-1 right-0 text-[8px]">1</span>}
              {repeatMode !== 'off' && (
                <span className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-1 h-1 bg-spotify-green rounded-full"></span>
              )}
            </button>
          </div>
          
          <div className="w-full flex items-center gap-2 text-xs text-gray-400">
            <span>{formatTime(progress)}</span>
            <div className="group flex-1 relative">
              <Slider
                value={[progress]}
                min={0}
                max={duration || 1}
                step={1}
                onValueChange={handleProgressChange}
                className="h-1"
                aria-label="Playback progress"
              />
            </div>
            <span>{formatTime(duration)}</span>
          </div>
        </div>
        
        <div className="flex items-center justify-end w-[30%] gap-3">
          <button 
            className={cn(
              "text-gray-400 hover:text-white transition-colors",
              showLyrics && "text-spotify-green"
            )}
            onClick={toggleLyrics}
            aria-label="Show lyrics"
          >
            <Mic2 size={18} />
          </button>
          <button 
            className="text-gray-400 hover:text-white transition-colors"
            aria-label="Queue"
          >
            <ListMusic size={18} />
          </button>
          <button 
            className="text-gray-400 hover:text-white transition-colors"
            aria-label="Connect to a device"
          >
            <MonitorUp size={18} />
          </button>
          <div className="flex items-center gap-1 w-24 relative" ref={volumeRef}>
            <button 
              className="text-gray-400 hover:text-white transition-colors"
              onClick={() => setVolume(volume > 0 ? 0 : 0.7)}
              aria-label={volume > 0 ? "Mute" : "Unmute"}
            >
              {volume > 0.5 ? (
                <Volume2 size={18} />
              ) : volume > 0 ? (
                <Volume1 size={18} />
              ) : (
                <VolumeX size={18} />
              )}
            </button>
            <Slider
              value={[volume * 100]}
              min={0}
              max={100}
              step={1}
              onValueChange={handleVolumeChange}
              className="w-full h-1"
              aria-label="Volume"
            />
          </div>
          <button 
            className="text-gray-400 hover:text-white transition-colors"
            onClick={() => setIsLyricsExpanded(!isLyricsExpanded)}
            aria-label="Fullscreen"
          >
            <Maximize2 size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
