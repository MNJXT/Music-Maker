import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AlertCircle, BarChart3, LineChart, PieChart, TrendingUp, Users, Calendar, Music, Tag, Award, Clock, ListMusic } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export default function AnalyticsPage() {
  const { user } = useAuth();
  const [playlistId, setPlaylistId] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [activeTab, setActiveTab] = useState("top-songs");

  // Queries for each analytics endpoint
  const topSongsQuery = useQuery({
    queryKey: ["/api/analytics/top-songs"],
    enabled: activeTab === "top-songs"
  });

  const userRankingsQuery = useQuery({
    queryKey: ["/api/analytics/user-rankings"],
    enabled: activeTab === "user-rankings"
  });

  const premiumUsersQuery = useQuery({
    queryKey: ["/api/analytics/premium-users"],
    enabled: activeTab === "premium-users"
  });

  const topAlbumsQuery = useQuery({
    queryKey: ["/api/analytics/top-albums"],
    enabled: activeTab === "top-albums"
  });

  const playlistSongsQuery = useQuery({
    queryKey: ["/api/analytics/playlist", playlistId, "songs"],
    queryFn: async () => {
      const res = await fetch(`/api/analytics/playlist/${playlistId}`);
      if (!res.ok) throw new Error("Failed to fetch playlist songs");
      return res.json();
    },
    enabled: activeTab === "playlist-songs" && !!playlistId,
  });


  const searchSongsQuery = useQuery({
    queryKey: ["/api/analytics/songs/search", searchTerm],
    enabled: activeTab === "song-search" && !!searchTerm,
    queryFn: async () => {
      const response = await fetch(`/api/analytics/songs/search?q=${encodeURIComponent(searchTerm)}`);
      if (!response.ok) throw new Error("Failed to search songs");
      return response.json();
    }
  });

  const topSongsByGenreQuery = useQuery({
    queryKey: ["/api/analytics/genres/top-songs"],
    enabled: activeTab === "top-songs-by-genre"
  });

  const genresByListeningQuery = useQuery({
    queryKey: ["/api/analytics/genres/listening-count"],
    enabled: activeTab === "genres-by-listening"
  });

  const artistGrowthQuery = useQuery({
    // console.log("artistGrowthQuery");
    queryKey: ["/api/analytics/artists/top-growth"],
    enabled: activeTab === "artist-growth"
  });

  const recentSongsQuery = useQuery({
    queryKey: ["/api/analytics/songs/recent"],
    enabled: activeTab === "recent-songs"
  });

  const userTopSongsQuery = useQuery({
    queryKey: ["/api/analytics/users/top-songs"],
    enabled: activeTab === "user-top-songs"
  });

  const artistListeningTimeQuery = useQuery({
    queryKey: ["/api/analytics/artists/listening-time"],
    enabled: activeTab === "artist-listening-time"
  });

  const mostPlaylistedSongsQuery = useQuery({
    queryKey: ["/api/analytics/songs/most-playlisted"],
    enabled: activeTab === "most-playlisted"
  });

  if (!user) return <div>Please log in to view analytics</div>;

  const renderTabContent = () => {
    const renderQueryResult = (query: any, formatter?: (data: any) => React.ReactNode) => {
      if (query.isLoading) return <div>Loading...</div>;
      if (query.isError) return <Alert variant="destructive"><AlertCircle className="h-4 w-4" /><AlertTitle>Error</AlertTitle><AlertDescription>{(query.error as Error).message}</AlertDescription></Alert>;
      if (!query.data) return <div>No data available</div>;
      
      return formatter ? formatter(query.data) : (
        <pre className="text-xs overflow-auto bg-gray-900 p-4 rounded">
          {JSON.stringify(query.data, null, 2)}
        </pre>
      );
    };

    switch (activeTab) {
      case "top-songs":
        return renderQueryResult(topSongsQuery, (data) => (
          <div className="space-y-4">
            <h3 className="text-lg font-medium">Most Played Songs (Last 30 Days)</h3>
            <div className="grid grid-cols-1 gap-4">
              {data.map((song: any, i: number) => (
                <div key={i} className="flex items-center justify-between bg-gray-800 p-3 rounded">
                  <div>
                    <span className="font-medium">{song.title}</span>
                    <p className="text-sm text-gray-400">ID: {song.songId}</p>
                  </div>
                  <span className="text-sm font-bold bg-green-800 px-2 py-1 rounded">
                    {song.totalPlays} plays
                  </span>
                </div>
              ))}
            </div>
          </div>
        ));

      case "user-rankings":
        return renderQueryResult(userRankingsQuery, (data) => (
          <div className="space-y-4">
            <h3 className="text-lg font-medium">User Rankings by Listening Time</h3>
            <div className="grid grid-cols-1 gap-4">
              {data.map((user: any, i: number) => (
                <div key={i} className="flex items-center justify-between bg-gray-800 p-3 rounded">
                  <div>
                    <span className="font-medium">{user.firstName} {user.lastName}</span>
                    <p className="text-sm text-gray-400">ID: {user.userId}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-bold bg-purple-800 px-2 py-1 rounded">
                      Rank: {user.listeningRank}
                    </span>
                    <p className="text-sm text-gray-400 mt-1">
                      {Math.round(user.totalListeningTime / 60)} minutes
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ));

      case "premium-users":
        return renderQueryResult(premiumUsersQuery, (data) => (
          <div className="space-y-4">
            <h3 className="text-lg font-medium">Premium Users</h3>
            <div className="grid grid-cols-1 gap-4">
              {data.map((user: any, i: number) => (
                <div key={i} className="flex items-center justify-between bg-gray-800 p-3 rounded">
                  <div>
                    <span className="font-medium">{user.firstName} {user.lastName}</span>
                    <p className="text-sm text-gray-400">Email: {user.email}</p>
                  </div>
                  <span className="text-sm font-bold bg-yellow-600 px-2 py-1 rounded">
                    Premium
                  </span>
                </div>
              ))}
            </div>
          </div>
        ));

      case "top-albums":
        return renderQueryResult(topAlbumsQuery, (data) => (
          <div className="space-y-4">
            <h3 className="text-lg font-medium">Albums with Highest Listening Count</h3>
            <div className="grid grid-cols-1 gap-4">
              {data.map((album: any, i: number) => (
                <div key={i} className="flex items-center justify-between bg-gray-800 p-3 rounded">
                  <div>
                    <span className="font-medium">{album.albumTitle}</span>
                    <p className="text-sm text-gray-400">ID: {album.albumId}</p>
                  </div>
                  <span className="text-sm font-bold bg-green-800 px-2 py-1 rounded">
                    {album.totalPlays} plays
                  </span>
                </div>
              ))}
            </div>
          </div>
        ));

      case "playlist-songs":
        return (
          <div className="space-y-4">
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <Label htmlFor="playlist-id">Playlist ID</Label>
                <Input 
                  id="playlist-id" 
                  type="number" 
                  value={playlistId} 
                  onChange={(e) => setPlaylistId(e.target.value)}
                  placeholder="Enter playlist ID" 
                />
              </div>
              <Button 
                disabled={!playlistId} 
                onClick={() => playlistSongsQuery.refetch()}
              >
                Get Songs
              </Button>
            </div>
            
            {playlistId && renderQueryResult(playlistSongsQuery, (data) => (
              <div>
                <h3 className="text-lg font-medium mb-4">Songs in Playlist (Alphabetical)</h3>
                <div className="grid grid-cols-1 gap-2">
                  {data.map((song: any, i: number) => (
                    <div key={i} className="bg-gray-800 p-3 rounded flex justify-between">
                      <span>{song.title}</span>
                      <span className="text-gray-400">ID: {song.songId}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        );

      case "song-search":
        return (
          <div className="space-y-4">
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <Label htmlFor="search-term">Search Songs</Label>
                <Input 
                  id="search-term" 
                  type="text" 
                  value={searchTerm} 
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Enter part of a song name" 
                />
              </div>
              <Button 
                disabled={!searchTerm} 
                onClick={() => searchSongsQuery.refetch()}
              >
                Search
              </Button>
            </div>
            
            {searchTerm && renderQueryResult(searchSongsQuery, (data) => (
              <div>
                <h3 className="text-lg font-medium mb-4">Search Results for "{searchTerm}"</h3>
                {data.length === 0 ? (
                  <p>No songs found</p>
                ) : (
                  <div className="grid grid-cols-1 gap-2">
                    {data.map((song: any, i: number) => (
                      <div key={i} className="bg-gray-800 p-3 rounded">
                        <div className="font-medium">{song.title}</div>
                        <div className="text-sm text-gray-400">
                          {song.genre && <span className="mr-2">Genre: {song.genre}</span>}
                          {song.language && <span>Language: {song.language}</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        );

      case "top-songs-by-genre":
        return renderQueryResult(topSongsByGenreQuery, (data) => (
          <div className="space-y-4">
            <h3 className="text-lg font-medium">Most Played Songs per Genre</h3>
            <div className="grid grid-cols-1 gap-4">
              {data.map((item: any, i: number) => (
                <div key={i} className="bg-gray-800 p-3 rounded">
                  <div className="flex justify-between items-center">
                    <span className="font-medium text-green-400">{item.genre || "Unknown Genre"}</span>
                    <span className="text-xs bg-green-900 px-2 py-1 rounded">{item.playCount} plays</span>
                  </div>
                  <div className="mt-1 text-sm">{item.title}</div>
                </div>
              ))}
            </div>
          </div>
        ));

      case "genres-by-listening":
        return renderQueryResult(genresByListeningQuery, (data) => (
          <div className="space-y-4">
            <h3 className="text-lg font-medium">Genres by Listening Count</h3>
            <div className="grid grid-cols-1 gap-2">
              {data.map((genre: any, i: number) => (
                <div key={i} className="flex justify-between items-center bg-gray-800 p-3 rounded">
                  <span className="font-medium">{genre.genre || "Unknown"}</span>
                  <span className="text-sm bg-blue-900 px-2 py-1 rounded">{genre.totalListens} listens</span>
                </div>
              ))}
            </div>
          </div>
        ));

      case "artist-growth":
      return renderQueryResult(artistGrowthQuery, (data) => {
        // 1. Guard against no data
        if (!data || data.length === 0) {
          return <p>No data available</p>;
        }

        // 2. Grab the first (and only) artist
        const artist = data[0];

        return (
          <div className="space-y-4">
            <h3 className="text-lg font-medium">Artist with Most New Followers (Last Month)</h3>
            <div className="bg-gray-800 p-4 rounded">
              <div className="text-xl font-bold">{artist.name}</div>
              <div className="mt-2 flex justify-between items-center">
                <span className="text-gray-400">Artist ID: {artist.artistId}</span>
                <span className="text-lg font-bold bg-purple-800 px-3 py-1 rounded-full">
                  +{artist.newFollows} followers
                </span>
              </div>
            </div>
          </div>
        );
      });


      case "recent-songs":
        return renderQueryResult(recentSongsQuery, (data) => (
          <div className="space-y-4">
            <h3 className="text-lg font-medium">Songs Released in the Last 6 Months</h3>
            <div className="grid grid-cols-1 gap-2">
              {data.map((song: any, i: number) => (
                <div key={i} className="bg-gray-800 p-3 rounded">
                  <div className="font-medium">{song.title}</div>
                  <div className="flex justify-between text-sm text-gray-400">
                    <span>Released: {new Date(song.releaseDate).toLocaleDateString()}</span>
                    <span>{song.genre}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ));

      case "user-top-songs":
        return renderQueryResult(userTopSongsQuery, (data) => (
          <div className="space-y-4">
            <h3 className="text-lg font-medium">Top Song for Each User (Last Year)</h3>
            <div className="grid grid-cols-1 gap-4">
              {data.map((item: any, i: number) => (
                <div key={i} className="bg-gray-800 p-3 rounded">
                  <div className="flex justify-between items-center">
                    <span className="font-medium">{item.firstName} {item.lastName}</span>
                    <span className="text-xs bg-green-900 px-2 py-1 rounded">{item.totalListens} plays</span>
                  </div>
                  <div className="mt-1 text-sm text-gray-300">Favorite song: {item.title}</div>
                </div>
              ))}
            </div>
          </div>
        ));

      case "artist-listening-time":
        return renderQueryResult(artistListeningTimeQuery, (data) => (
          <div className="space-y-4">
            <h3 className="text-lg font-medium">Total Listening Time per Artist</h3>
            <div className="grid grid-cols-1 gap-2">
              {data.map((artist: any, i: number) => (
                <div key={i} className="flex justify-between items-center bg-gray-800 p-3 rounded">
                  <span className="font-medium">{artist.name}</span>
                  <span className="text-sm bg-blue-900 px-2 py-1 rounded">
                    {Math.floor(artist.totalListeningTime / 60)} min
                  </span>
                </div>
              ))}
            </div>
          </div>
        ));

      case "most-playlisted":
        return renderQueryResult(mostPlaylistedSongsQuery, (data) => (
          <div className="space-y-4">
            <h3 className="text-lg font-medium">Top 5 Songs in Most Playlists</h3>
            <div className="grid grid-cols-1 gap-2">
              {data.map((song: any, i: number) => (
                <div key={i} className="flex justify-between items-center bg-gray-800 p-3 rounded">
                  <span className="font-medium">{song.title}</span>
                  <span className="text-sm bg-indigo-900 px-2 py-1 rounded">
                    In {song.playlistCount} playlists
                  </span>
                </div>
              ))}
            </div>
          </div>
        ));

      default:
        return <div>Select a query to view data</div>;
    }
  };

  return (
    <div className="h-full bg-black rounded-lg p-4 md:p-8">
      <div className="flex flex-col gap-6">
        <div className="flex justify-between">
          <h1 className="text-2xl font-bold text-white">Analytics Dashboard</h1>
        </div>

        <Tabs defaultValue="top-songs" value={activeTab} onValueChange={setActiveTab} className="w-full">
          <ScrollArea className="w-full whitespace-nowrap mb-4">
            <TabsList className="inline-flex bg-neutral-900 p-1">
              <TabsTrigger value="top-songs" className="data-[state=active]:bg-green-900"><BarChart3 className="h-4 w-4 mr-2" />Top Songs</TabsTrigger>
              <TabsTrigger value="user-rankings" className="data-[state=active]:bg-green-900"><Users className="h-4 w-4 mr-2" />User Rankings</TabsTrigger>
              <TabsTrigger value="premium-users" className="data-[state=active]:bg-green-900"><Award className="h-4 w-4 mr-2" />Premium Users</TabsTrigger>
              <TabsTrigger value="top-albums" className="data-[state=active]:bg-green-900"><ListMusic className="h-4 w-4 mr-2" />Top Albums</TabsTrigger>
              <TabsTrigger value="playlist-songs" className="data-[state=active]:bg-green-900"><Music className="h-4 w-4 mr-2" />Playlist Songs</TabsTrigger>
              <TabsTrigger value="song-search" className="data-[state=active]:bg-green-900"><Music className="h-4 w-4 mr-2" />Search Songs</TabsTrigger>
              <TabsTrigger value="top-songs-by-genre" className="data-[state=active]:bg-green-900"><Tag className="h-4 w-4 mr-2" />By Genre</TabsTrigger>
              <TabsTrigger value="genres-by-listening" className="data-[state=active]:bg-green-900"><Tag className="h-4 w-4 mr-2" />Genres</TabsTrigger>
              <TabsTrigger value="artist-growth" className="data-[state=active]:bg-green-900"><TrendingUp className="h-4 w-4 mr-2" />Growth</TabsTrigger>
              <TabsTrigger value="recent-songs" className="data-[state=active]:bg-green-900"><Calendar className="h-4 w-4 mr-2" />Recent</TabsTrigger>
              <TabsTrigger value="user-top-songs" className="data-[state=active]:bg-green-900"><Users className="h-4 w-4 mr-2" />User Favorites</TabsTrigger>
              <TabsTrigger value="artist-listening-time" className="data-[state=active]:bg-green-900"><Clock className="h-4 w-4 mr-2" />Artist Time</TabsTrigger>
              <TabsTrigger value="most-playlisted" className="data-[state=active]:bg-green-900"><PieChart className="h-4 w-4 mr-2" />Most Playlisted</TabsTrigger>
            </TabsList>
          </ScrollArea>

          <Card className="bg-neutral-900 border-none shadow-none">
            <CardHeader className="bg-neutral-800 rounded-t-md">
              <CardTitle className="text-white flex items-center">
                {activeTab === "top-songs" && <BarChart3 className="h-5 w-5 mr-2 text-green-500" />}
                {activeTab === "user-rankings" && <Users className="h-5 w-5 mr-2 text-green-500" />}
                {activeTab === "premium-users" && <Award className="h-5 w-5 mr-2 text-green-500" />}
                {activeTab === "top-albums" && <ListMusic className="h-5 w-5 mr-2 text-green-500" />}
                {activeTab === "playlist-songs" && <Music className="h-5 w-5 mr-2 text-green-500" />}
                {activeTab === "song-search" && <Music className="h-5 w-5 mr-2 text-green-500" />}
                {activeTab === "top-songs-by-genre" && <Tag className="h-5 w-5 mr-2 text-green-500" />}
                {activeTab === "genres-by-listening" && <Tag className="h-5 w-5 mr-2 text-green-500" />}
                {activeTab === "artist-growth" && <TrendingUp className="h-5 w-5 mr-2 text-green-500" />}
                {activeTab === "recent-songs" && <Calendar className="h-5 w-5 mr-2 text-green-500" />}
                {activeTab === "user-top-songs" && <Users className="h-5 w-5 mr-2 text-green-500" />}
                {activeTab === "artist-listening-time" && <Clock className="h-5 w-5 mr-2 text-green-500" />}
                {activeTab === "most-playlisted" && <PieChart className="h-5 w-5 mr-2 text-green-500" />}
                {activeTab.replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase())}
              </CardTitle>
              <CardDescription className="text-neutral-400">
                {activeTab === "top-songs" && "Most played songs in the last 30 days"}
                {activeTab === "user-rankings" && "Users ranked by their total listening time"}
                {activeTab === "premium-users" && "Users with premium subscription"}
                {activeTab === "top-albums" && "Albums with the highest listening count"}
                {activeTab === "playlist-songs" && "Songs in a playlist, ordered alphabetically"}
                {activeTab === "song-search" && "Search for songs by title"}
                {activeTab === "top-songs-by-genre" && "Most played song for each genre"}
                {activeTab === "genres-by-listening" && "Genres sorted by total listening count"}
                {activeTab === "artist-growth" && "Artist with the most new followers in the last month"}
                {activeTab === "recent-songs" && "Songs released in the last 6 months"}
                {activeTab === "user-top-songs" && "Top song for each user in the last year"}
                {activeTab === "artist-listening-time" && "Total listening time per artist"}
                {activeTab === "most-playlisted" && "Top 5 songs included in the most playlists"}
              </CardDescription>
            </CardHeader>
            <Separator className="bg-neutral-800" />
            <CardContent className="p-6 bg-neutral-900 rounded-b-md">
              {renderTabContent()}
            </CardContent>
          </Card>
        </Tabs>
      </div>
    </div>
  );
}