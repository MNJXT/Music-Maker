import { Button } from "@/components/ui/button";
import { usePlayer } from "@/lib/use-player";
import { formatDuration } from "@/lib/utils";
import { Heart, Pause, Play, Plus } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

// Song type simplified for this component
interface Song {
  id: number;
  title: string;
  duration: number | null;
  audioFile: string | null;
  artists?: { id: number; name: string }[];
}

interface SongRowProps {
  song: Song;
  showArtist?: boolean;
  showAddToPlaylist?: boolean;
  showLikeButton?: boolean;
}

export function SongRow({ 
  song, 
  showArtist = true, 
  showAddToPlaylist = true,
  showLikeButton = true
}: SongRowProps) {
  const { currentSong, play, isPlaying, pause, resume } = usePlayer();
  const { toast } = useToast();
  const [addToPlaylistOpen, setAddToPlaylistOpen] = useState(false);
  const [selectedPlaylists, setSelectedPlaylists] = useState<number[]>([]);

  // Get user playlists for the "Add to Playlist" dialog
  const { data: playlists } = useQuery({
    queryKey: ["/api/playlists"],
    enabled: addToPlaylistOpen
  });


  const handlePlayPause = () => {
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
    try {
      // Add song to each selected playlist
      await Promise.all(
        selectedPlaylists.map(async (playlistId) => {
          await apiRequest("POST", `/api/playlists/${playlistId}/songs`, {
            songId: song.id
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

  return (
    <div
      className="flex items-center justify-between py-2 px-4 rounded-md hover:bg-accent/50 transition-colors"
    >
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={handlePlayPause}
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

        
        {showAddToPlaylist && (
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
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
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
                {(playlists as any[])?.length > 0 ? (
                  (playlists as any[]).map((playlist) => (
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
  );
}