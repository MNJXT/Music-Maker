import { Song } from "@shared/schema";
import { Play, Pause } from "lucide-react";
import { usePlayer } from "@/lib/use-player";
import { formatDuration } from "@/lib/utils";

interface TrackCardProps {
  song: Song;
  index?: number;
  showArtist?: boolean;
  showAlbum?: boolean;
  showDuration?: boolean;
  showCover?: boolean;
  showAddDate?: boolean;
  addDate?: string;
  artists?: { id: number; name: string }[];
  album?: { id: number; title: string };
}

export function TrackCard({
  song,
  index,
  showArtist = true,
  showAlbum = false,
  showDuration = true,
  showCover = true,
  showAddDate = false,
  addDate,
  artists,
  album
}: TrackCardProps) {
  const { currentSong, isPlaying, play, pause, resume } = usePlayer();
  
  const isCurrentSong = currentSong?.id === song.id;
  
  const handlePlayPause = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    
    if (isCurrentSong) {
      if (isPlaying) {
        pause();
      } else {
        resume();
      }
    } else {
      play(song);
    }
  };
  
  return (
    <div 
      className="group px-4 py-2 rounded-md grid gap-4 hover:bg-white/10 text-gray-400 cursor-pointer transition-colors"
      style={{ 
        gridTemplateColumns: `${showCover ? '16px' : ''} ${showCover ? '40px' : ''} 4fr ${showAlbum ? '2fr' : ''} ${showAddDate ? '2fr' : ''} ${showDuration ? 'auto' : ''}` 
      }}
      onClick={handlePlayPause}
    >
      {index !== undefined && (
        <div className="flex items-center justify-center">
          <span className="group-hover:hidden">{index + 1}</span>
          <button 
            className="hidden group-hover:flex items-center justify-center"
            onClick={handlePlayPause}
          >
            {isCurrentSong && isPlaying ? (
              <Pause size={16} className="text-white" />
            ) : (
              <Play size={16} className="text-white" />
            )}
          </button>
        </div>
      )}
      
      {showCover && (
        <div className="h-10 w-10 bg-gray-700 flex-shrink-0 flex items-center justify-center">
          {/* Placeholder for song cover */}
          <span className="text-xs">{song.title?.charAt(0)}</span>
        </div>
      )}
      
      <div className="flex flex-col justify-center overflow-hidden">
        <div className={`font-semibold truncate ${isCurrentSong ? 'text-spotify-green' : 'text-white'}`}>
          {song.title}
        </div>
        {showArtist && (
          <div className="text-sm truncate">
            {artists?.map(artist => artist.name).join(', ') || ''}
          </div>
        )}
      </div>
      
      {showAlbum && album && (
        <div className="flex items-center text-sm truncate">
          {album.title || ''}
        </div>
      )}
      
      {showAddDate && addDate && (
        <div className="flex items-center text-sm">
          {addDate}
        </div>
      )}
      
      {showDuration && (
        <div className="flex items-center text-sm">
          {formatDuration(song.duration || 0)}
        </div>
      )}
    </div>
  );
}
