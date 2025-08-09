import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { Home, Search, Library, PlusSquare, Heart, Settings, User } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { SpotifyLogo } from "@/assets/logo";
import { useQuery } from "@tanstack/react-query";
import { Playlist } from "@shared/schema";
import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

// Form schema for creating a playlist
const createPlaylistSchema = z.object({
  title: z.string().min(1, "Title is required").max(100),
  isPublic: z.boolean().default(false)
});

type CreatePlaylistForm = z.infer<typeof createPlaylistSchema>;

export function Sidebar() {
  const [location] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const [createPlaylistOpen, setCreatePlaylistOpen] = useState(false);

  const { data: playlists } = useQuery<Playlist[]>({
    queryKey: ['/api/playlists'],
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

  return (
    <div className="bg-black w-64 flex-shrink-0 h-full hidden md:flex flex-col">
      <div className="p-6">
        <div className="mb-8">
          <SpotifyLogo className="w-32 text-white" />
        </div>

        <nav>
          <ul className="space-y-4">
            <li>
              <Link href="/">
                <button className={`flex items-center gap-4 font-semibold w-full text-left ${location === '/' ? 'text-white' : 'text-gray-400 hover:text-white transition-colors'}`}>
                  <Home size={24} />
                  <span>Home</span>
                </button>
              </Link>
            </li>
            <li>
              <Link href="/search">
                <button className={`flex items-center gap-4 font-semibold w-full text-left ${location === '/search' ? 'text-white' : 'text-gray-400 hover:text-white transition-colors'}`}>
                  <Search size={24} />
                  <span>Search</span>
                </button>
              </Link>
            </li>
            <li>
              <Link href="/library">
                <button className={`flex items-center gap-4 font-semibold w-full text-left ${location.startsWith('/library') ? 'text-white' : 'text-gray-400 hover:text-white transition-colors'}`}>
                  <Library size={24} />
                  <span>Your Library</span>
                </button>
              </Link>
            </li>
            {user && (
              <>
                <li>
                  <Link href="/profile">
                    <button className={`flex items-center gap-4 font-semibold w-full text-left ${location.startsWith('/profile') ? 'text-white' : 'text-gray-400 hover:text-white transition-colors'}`}>
                      <User size={24} />
                      <span>Profile</span>
                    </button>
                  </Link>
                </li>
                <li>
                  <Link href="/admin">
                    <button className={`flex items-center gap-4 font-semibold w-full text-left ${location.startsWith('/admin') ? 'text-white' : 'text-gray-400 hover:text-white transition-colors'}`}>
                      <Settings size={24} />
                      <span>Manage Music</span>
                    </button>
                  </Link>
                </li>
              </>
            )}
          </ul>

          <div className="mt-8 space-y-4">
            <button 
              onClick={() => setCreatePlaylistOpen(true)}
              className="hover:text-white text-gray-400 transition-colors flex items-center gap-4 font-semibold w-full"
            >
              <div className="w-7 h-7 flex items-center justify-center bg-white bg-opacity-10 rounded-sm">
                <PlusSquare size={18} />
              </div>
              <span>Create Playlist</span>
            </button>
            <Link href="/playlist/1">
              <button className="hover:text-white text-gray-400 transition-colors flex items-center gap-4 font-semibold w-full">
                <div className="w-7 h-7 flex items-center justify-center bg-gradient-to-br from-purple-700 to-blue-300 rounded-sm">
                  <Heart size={18} className="text-white" />
                </div>
                <span>Liked Songs</span>
              </button>
            </Link>
          </div>
          
          {/* Create Playlist Dialog */}
          <Dialog open={createPlaylistOpen} onOpenChange={setCreatePlaylistOpen}>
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
        </nav>

        <Separator className="my-6 bg-gray-800" />

        <div className="overflow-y-auto max-h-[calc(100vh-380px)]">
          <ul className="space-y-2 text-sm">
            {playlists && playlists.map((playlist) => (
              <li key={playlist.id}>
                <Link href={`/playlist/${playlist.id}`}>
                  <button className={`block py-1 truncate w-full text-left ${location === `/playlist/${playlist.id}` ? 'text-white' : 'text-gray-400 hover:text-white transition-colors'}`}>
                    {playlist.title}
                  </button>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6">
          <Button
            variant="outline"
            size="sm"
            className="text-xs border border-white text-white rounded-full py-1 px-3 flex items-center gap-1 hover:scale-105 transition-transform"
          >
            <span>English</span>
          </Button>
        </div>
      </div>
    </div>
  );
}