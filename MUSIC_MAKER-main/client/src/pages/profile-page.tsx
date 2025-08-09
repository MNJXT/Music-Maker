import { useAuth } from "@/hooks/use-auth";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Loader2, Music, Clock, Trophy, Star, Plus } from "lucide-react";
import { formatDuration } from "@/lib/utils";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useState } from "react";
import type { PlaylistWithSongs, Song, Artist, Playlist } from "@shared/schema";
import { SongRow } from "@/components/song-row";

// Define types for the API responses
interface UserStats {
  userRank: {
    rank: number;
    totalUsers: number;
  };
  totalListeningTime: number;
  topArtists: Array<{
    artist: Artist;
    playCount: number;
  }>;
  topSongs: Array<{
    song: Song;
    playCount: number;
  }>;
}

// Add name property to user type for display purposes
interface UserWithName {
  id: number;
  email: string;
  name?: string;
}

// Form schema for creating a playlist
const createPlaylistSchema = z.object({
  title: z.string().min(1, "Title is required").max(100),
  isPublic: z.boolean().default(false)
});

type CreatePlaylistForm = z.infer<typeof createPlaylistSchema>;

export default function ProfilePage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [createPlaylistOpen, setCreatePlaylistOpen] = useState(false);

  // Cast the user to our UserWithName interface
  const userWithName = user as unknown as UserWithName;

  // Query user stats
  const { data: stats, isLoading: isLoadingStats } = useQuery<UserStats>({
    queryKey: ["/api/me/stats"],
    enabled: !!user
  });


  // Query user playlists
  const { data: playlists, isLoading: isLoadingPlaylists } = useQuery<Playlist[]>({
    queryKey: ["/api/playlists"],
    enabled: !!user
  });

  // Create playlist form
  const form = useForm<CreatePlaylistForm>({
    resolver: zodResolver(createPlaylistSchema),
    defaultValues: {
      title: "",
      isPublic: false
    }
  });

  // Create playlist function
  const onCreatePlaylist = async (data: CreatePlaylistForm) => {
    try {
      console.log ("playlist data", data);
      await apiRequest("POST", "/api/playlists", data);
      
      toast({
        title: "Success",
        description: "Playlist created successfully"
      });
      
      // Close dialog and reset form
      setCreatePlaylistOpen(false);
      form.reset();
      
      // Invalidate playlists query to refresh the list
      queryClient.invalidateQueries({ queryKey: ["/api/playlists"] });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create playlist",
        variant: "destructive"
      });
    }
  };

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p>Please log in to view your profile</p>
      </div>
    );
  }

  return (
    <div className="container py-8 space-y-8">
      {/* User Profile Header */}
      <div className="flex items-center gap-4">
        <Avatar className="h-24 w-24">
          <AvatarFallback className="text-2xl">{userWithName.name?.charAt(0) || userWithName.email.charAt(0)}</AvatarFallback>
        </Avatar>
        
        <div>
          <h1 className="text-3xl font-bold">{userWithName.name || userWithName.email}</h1>
          <p className="text-muted-foreground">{userWithName.email}</p>
        </div>
      </div>

      {/* User Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {isLoadingStats ? (
          <div className="col-span-4 flex justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : stats ? (
          <>
            {/* User Rank */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2">
                  <Trophy className="h-5 w-5 text-yellow-500" />
                  Rank
                </CardTitle>
                <CardDescription>Among all users</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-4xl font-bold">#{stats.userRank.rank}</p>
                <p className="text-sm text-muted-foreground">of {stats.userRank.totalUsers} users</p>
              </CardContent>
            </Card>

            {/* Total Listening Time */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5 text-blue-500" />
                  Listening Time
                </CardTitle>
                <CardDescription>Total time spent listening</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-4xl font-bold">{formatDuration(stats.totalListeningTime)}</p>
                <p className="text-sm text-muted-foreground">hours of music</p>
              </CardContent>
            </Card>

            {/* Top Artists */}
            <Card className="col-span-1 lg:col-span-2">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2">
                  <Star className="h-5 w-5 text-purple-500" />
                  Top Artists
                </CardTitle>
                <CardDescription>Your most listened artists</CardDescription>
              </CardHeader>
              <CardContent>
                {stats.topArtists.length > 0 ? (
                  <ul className="space-y-2">
                    {stats.topArtists.map((item) => (
                      <li key={item.artist.id} className="flex justify-between items-center">
                        <span className="font-medium">{item.artist.name}</span>
                        <span className="text-sm text-muted-foreground">{item.playCount} plays</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-center text-muted-foreground py-2">No listening history yet</p>
                )}
              </CardContent>
            </Card>
          </>
        ) : (
          <div className="col-span-4 text-center py-8">
            <p>Failed to load user statistics</p>
          </div>
        )}
      </div>

      {/* Top Songs */}
      <div>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Music className="h-5 w-5 text-green-500" />
              Top Songs
            </CardTitle>
            <CardDescription>Your most played tracks</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoadingStats ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : stats?.topSongs && stats.topSongs.length > 0 ? (
              <div className="space-y-4">
                {stats.topSongs.map((item) => (
                  <div key={item.song.id} className="flex justify-between items-center border-b pb-2">
                    <div>
                      <p className="font-medium">{item.song.title}</p>
                      <p className="text-sm text-muted-foreground">
                        {formatDuration(item.song.duration || 0)}
                      </p>
                    </div>
                    <span className="text-sm text-muted-foreground">{item.playCount} plays</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-4">No listening history yet</p>
            )}
          </CardContent>
        </Card>
      </div>

      
      {/* Your Playlists */}
      <div>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold">Your Playlists</h2>
          <Dialog open={createPlaylistOpen} onOpenChange={setCreatePlaylistOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" /> Create Playlist
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create New Playlist</DialogTitle>
                <DialogDescription>
                  Give your playlist a name to get started.
                </DialogDescription>
              </DialogHeader>
              
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onCreatePlaylist)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="title"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Title</FormLabel>
                        <FormControl>
                          <Input placeholder="My Awesome Playlist" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <DialogFooter>
                    <Button type="submit" disabled={form.formState.isSubmitting}>
                      {form.formState.isSubmitting && (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      )}
                      Create Playlist
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
        
        {isLoadingPlaylists ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : playlists && playlists.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {playlists
              .map((playlist) => (
                <Card key={playlist.id} className="hover:bg-accent/50 transition-colors">
                  <CardHeader>
                    <CardTitle>{playlist.title}</CardTitle>
                    <CardDescription>
                      {playlist.description || `Created on ${new Date(playlist.creationDate).toLocaleDateString()}`}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Button variant="outline" className="w-full" onClick={() => window.location.href = `/playlist/${playlist.id}`}>
                      View Playlist
                    </Button>
                  </CardContent>
                </Card>
              ))}
          </div>
        ) : (
          <p className="text-center text-muted-foreground py-4">
            You don't have any playlists yet
          </p>
        )}
      </div>
    </div>
  );
}