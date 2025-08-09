import { Button } from "@/components/ui/button";
import { usePlayer } from "@/lib/use-player";
import { formatDuration } from "@/lib/utils";
import { Heart, Pause, Play, Plus } from "lucide-react";
import { useState } from "react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { useQuery } from "@tanstack/react-query";

// Song type simplified for this component
interface Song {
  id: number;
  title: string;
  duration: number | null;
  audioFile: string | null;
  artists?: { id: number; name: string }[];
}

interface SongListProps {
  songs: Song[];
  showArtist?: boolean;
  showAddToPlaylist?: boolean;
  showLikeButton?: boolean;
}

export function SongList({ 
  songs, 
  showArtist = true, 
  showAddToPlaylist = true,
  showLikeButton = true
}: SongListProps) {
  const { currentSong, play, isPlaying, pause, resume } = usePlayer();
  const { toast } = useToast();
  const [addToPlaylistOpen, setAddToPlaylistOpen] = useState(false);
  const [selectedSong, setSelectedSong] = useState<Song | null>(null);
  const [selectedPlaylists, setSelectedPlaylists] = useState<number[]>([]);

  // Get user playlists for the "Add to Playlist" dialog
  const { data: playlists } = useQuery({
    queryKey: ["/api/playlists"],
    enabled: addToPlaylistOpen
  });

  // Query to check if songs are liked
  const { data: likedSongsMap, refetch: refetchLikedStatus } = useQuery({
    queryKey: ["/api/me/liked-songs-status"],
    queryFn: async () => {
      // Check liked status for each song
      const likedStatusMap = new Map<number, boolean>();
      
      // Load the liked status for each song in parallel
      await Promise.all(songs.map(async (song) => {
        try {
          const response = await fetch(`/api/me/liked-songs/${song.id}`);
          if (response.ok) {
            const data = await response.json();
            likedStatusMap.set(song.id, data.isLiked);
          }
        } catch (error) {
          console.error("Error checking liked status:", error);
        }
      }));
      
      return likedStatusMap;
    }
  });

  const handlePlayPause = (song: Song) => {
    if (!song.audioFile) {
      toast({
        title: "Cannot play song",
        description: "This song doesn't have an audio file",
        variant: "destructive"
      });
      return;
    }

    if (currentSong?.id === song.id) {
      if (isPlaying) {
        pause();
      } else {
        resume();
      }
    } else {
      play(song);
    }
  };

  const handleAddToPlaylist = async () => {
    if (!selectedSong) return;

    try {
      // Add song to each selected playlist
      await Promise.all(
        selectedPlaylists.map(async (playlistId) => {
          await apiRequest("POST", `/api/playlists/${playlistId}/songs`, {
            songId: selectedSong.id
          });
        })
      );

      toast({
        title: "Success",
        description: "Song added to selected playlists"
      });

      // Close dialog and reset selection
      setAddToPlaylistOpen(false);
      setSelectedSong(null);
      setSelectedPlaylists([]);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to add song to playlist",
        variant: "destructive"
      });
    }
  };

  const handleToggleLike = async (song: Song) => {
    try {
      const isLiked = likedSongsMap?.get(song.id);
      
      if (isLiked) {
        // Unlike the song
        await apiRequest("DELETE", `/api/me/liked-songs/${song.id}`);
        toast({
          title: "Removed from Liked Songs",
          description: `"${song.title}" removed from your Liked Songs`
        });
      } else {
        // Like the song
        await apiRequest("POST", "/api/me/liked-songs", { songId: song.id });
        toast({
          title: "Added to Liked Songs",
          description: `"${song.title}" added to your Liked Songs`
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

  // Toggle a playlist in the selection
  const togglePlaylist = (playlistId: number) => {
    setSelectedPlaylists((prev) =>
      prev.includes(playlistId)
        ? prev.filter((id) => id !== playlistId)
        : [...prev, playlistId]
    );
  };

  return (
    <div className="space-y-2">
      {songs.map((song) => (
        <div
          key={song.id}
          className="flex items-center justify-between py-2 px-4 rounded-md hover:bg-accent/50 transition-colors"
        >
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => handlePlayPause(song)}
              disabled={!song.audioFile}
            >
              {currentSong?.id === song.id && isPlaying ? (
                <Pause className="h-4 w-4" />
              ) : (
                <Play className="h-4 w-4" />
              )}
            </Button>
            
            <div>
              <p className="font-medium">{song.title}</p>
              {showArtist && song.artists && song.artists.length > 0 && (
                <p className="text-sm text-muted-foreground">
                  {song.artists.map(artist => artist.name).join(", ")}
                </p>
              )}
            </div>
          </div>
          
          <div className="flex items-center">
            <span className="text-sm text-muted-foreground mr-4">
              {formatDuration(song.duration || 0)}
            </span>
            
            {showLikeButton && (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => handleToggleLike(song)}
              >
                <Heart
                  className={`h-4 w-4 ${
                    likedSongsMap?.get(song.id) ? "fill-red-500 text-red-500" : ""
                  }`}
                />
              </Button>
            )}
            
            {showAddToPlaylist && (
              <Dialog
                open={addToPlaylistOpen && selectedSong?.id === song.id}
                onOpenChange={(open) => {
                  setAddToPlaylistOpen(open);
                  if (!open) {
                    setSelectedSong(null);
                    setSelectedPlaylists([]);
                  }
                }}
              >
                <DialogTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => setSelectedSong(song)}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </DialogTrigger>
                
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add to Playlist</DialogTitle>
                    <DialogDescription>
                      Select the playlists you want to add "{song.title}" to.
                    </DialogDescription>
                  </DialogHeader>
                  
                  <div className="space-y-4 py-4 max-h-[300px] overflow-y-auto">
                    {playlists?.length > 0 ? (
                      playlists
                        .filter((playlist) => playlist.title !== "Liked Songs")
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
            )}
          </div>
        </div>
      ))}
    </div>
  );
}