import { Artist } from "@shared/schema";
import { Play } from "lucide-react";
import { Link } from "wouter";

interface ArtistCardProps {
  artist: Artist;
}

export function ArtistCard({ artist }: ArtistCardProps) {
  return (
    <Link
      href={`/artist/${artist.id}`}
      className="bg-[#181818] p-4 rounded-md hover:bg-[#282828] transition-colors duration-300 group"
    >
      <div className="relative mb-4">
        <div className="w-full aspect-square rounded-full bg-[#333333] overflow-hidden flex items-center justify-center shadow-lg">
          <span className="text-2xl font-bold text-white">{artist.name.charAt(0)}</span>
        </div>
        <button className="absolute bottom-2 right-2 bg-spotify-green rounded-full w-10 h-10 flex items-center justify-center shadow-lg opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all duration-300">
          <Play size={20} className="text-black ml-0.5" />
        </button>
      </div>
      <h3 className="font-bold text-white truncate">{artist.name}</h3>
      <p className="text-gray-400 text-sm mt-1">Artist</p>
    </Link>

  );
}
