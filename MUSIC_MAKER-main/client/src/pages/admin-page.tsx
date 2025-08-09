import { useState, useRef, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Sidebar } from "@/components/layout/sidebar";
import { TopBar } from "@/components/layout/top-bar";
import { Player } from "@/components/layout/player";
import { MobileNavbar } from "@/components/layout/mobile-navbar";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ButtonSpotify } from "@/components/ui/button-spotify";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { PlayerProvider } from "@/lib/use-player";
import { FileUpload } from "@/components/ui/file-upload";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

const artistSchema = z.object({
  name: z.string().min(1, "Artist name is required"),
  countryFrom: z.string().optional(),
  debutYear: z.coerce.number().optional()
});

const albumSchema = z.object({
  title: z.string().min(1, "Album title is required"),
  releaseYear: z.coerce.number().optional(),
  artistId: z.coerce.number().min(1, "Please select an artist")
});

const songSchema = z.object({
  title: z.string().min(1, "Song title is required"),
  duration: z.coerce.number().optional(),
  genre: z.string().optional(),
  language: z.string().optional(),
  releaseDate: z.string().optional(),
  artistIds: z.array(z.coerce.number()).min(1, "Please select at least one artist"),
  albumId: z.coerce.number().optional()
});

type ArtistFormValues = z.infer<typeof artistSchema>;
type AlbumFormValues = z.infer<typeof albumSchema>;
type SongFormValues = z.infer<typeof songSchema>;

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState("artists");
  const [selectedAudioFile, setSelectedAudioFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [createdSongId, setCreatedSongId] = useState<number | null>(null);
  const { user } = useAuth();
  const { toast } = useToast();
  
  // Define artist and album interfaces for dropdown items
  interface ArtistDropdown {
    id: number;
    name: string;
  }
  
  interface AlbumDropdown {
    id: number;
    title: string;
  }
  
  // Load artists for dropdown menus
  const { data: artists = [] } = useQuery<ArtistDropdown[]>({
    queryKey: ['/api/artists'],
    enabled: !!user
  });
  
  // Load albums for dropdown menus
  const { data: albums = [] } = useQuery<AlbumDropdown[]>({
    queryKey: ['/api/albums'],
    enabled: !!user
  });
  
  // Artist form
  const artistForm = useForm<ArtistFormValues>({
    resolver: zodResolver(artistSchema),
    defaultValues: {
      name: "",
      countryFrom: "",
    }
  });
  
  // Album form
  const albumForm = useForm<AlbumFormValues>({
    resolver: zodResolver(albumSchema),
    defaultValues: {
      title: "",
    }
  });
  
  // Song form
  const songForm = useForm<SongFormValues>({
    resolver: zodResolver(songSchema),
    defaultValues: {
      title: "",
      genre: "",
      language: "",
      artistIds: [],
    }
  });
  
  // Create artist mutation
  const createArtistMutation = useMutation({
    mutationFn: async (data: ArtistFormValues) => {
      const res = await apiRequest("POST", "/api/artists", data);
      return await res.json();
    },
    onSuccess: () => {
      toast({
        title: "Artist created",
        description: "The artist has been added successfully",
      });
      artistForm.reset();
      queryClient.invalidateQueries({ queryKey: ['/api/artists'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to create artist",
        description: error.message,
        variant: "destructive",
      });
    }
  });
  
  // Create album mutation
  const createAlbumMutation = useMutation({
    mutationFn: async (data: AlbumFormValues) => {
      const res = await apiRequest("POST", "/api/albums", data);
      return await res.json();
    },
    onSuccess: () => {
      toast({
        title: "Album created",
        description: "The album has been added successfully",
      });
      albumForm.reset();
      queryClient.invalidateQueries({ queryKey: ['/api/albums'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to create album",
        description: error.message,
        variant: "destructive",
      });
    }
  });
  
  // Create song mutation
  const createSongMutation = useMutation({
    mutationFn: async (data: SongFormValues) => {
      const songData = {
        song: {
          title: data.title,
          duration: data.duration,
          genre: data.genre,
          language: data.language,
          releaseDate: data.releaseDate ? new Date(data.releaseDate) : undefined,
        },
        artistIds: data.artistIds,
        albumId: data.albumId
      };
      
      const res = await apiRequest("POST", "/api/songs", songData);
      return await res.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Song created",
        description: "The song has been added successfully",
      });
      
      // Store the created song ID for audio upload
      setCreatedSongId(data.id);
      
      // If there's a selected audio file, we'll handle the upload after
      // Otherwise, just reset the form
      if (!selectedAudioFile) {
        songForm.reset();
        queryClient.invalidateQueries({ queryKey: ['/api/songs'] });
      }
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to create song",
        description: error.message,
        variant: "destructive",
      });
    }
  });
  
  // Audio file upload mutation
  const uploadAudioMutation = useMutation({
    mutationFn: async ({ songId, file }: { songId: number, file: File }) => {
      setIsUploading(true);
      setUploadProgress(0);
      
      const formData = new FormData();
      formData.append("audioFile", file);
      
      const xhr = new XMLHttpRequest();
      
      return new Promise<any>((resolve, reject) => {
        xhr.upload.addEventListener("progress", (event) => {
          if (event.lengthComputable) {
            const percentComplete = Math.round((event.loaded / event.total) * 100);
            setUploadProgress(percentComplete);
          }
        });
        
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve(JSON.parse(xhr.responseText));
          } else {
            reject(new Error(`Upload failed with status ${xhr.status}: ${xhr.statusText}`));
          }
        };
        
        xhr.onerror = () => {
          reject(new Error("Network error occurred during upload"));
        };
        
        xhr.open("POST", `/api/songs/${songId}/audio`);
        xhr.send(formData);
      });
    },
    onSuccess: () => {
      toast({
        title: "Audio uploaded",
        description: "The audio file has been successfully uploaded",
      });
      setSelectedAudioFile(null);
      setIsUploading(false);
      setUploadProgress(0);
      setCreatedSongId(null);
      songForm.reset();
      queryClient.invalidateQueries({ queryKey: ['/api/songs'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to upload audio",
        description: error.message,
        variant: "destructive",
      });
      setIsUploading(false);
    }
  });
  
  function onArtistSubmit(data: ArtistFormValues) {
    createArtistMutation.mutate(data);
  }
  
  function onAlbumSubmit(data: AlbumFormValues) {
    createAlbumMutation.mutate(data);
  }
  
  // Effect to automatically trigger the audio upload when a song is created
  // and a file has been selected
  useEffect(() => {
    if (createdSongId && selectedAudioFile && !isUploading) {
      uploadAudioMutation.mutate({ songId: createdSongId, file: selectedAudioFile });
    }
  }, [createdSongId, selectedAudioFile, isUploading, uploadAudioMutation]);
  
  function onSongSubmit(data: SongFormValues) {
    createSongMutation.mutate(data);
  }
  
  return (
    <PlayerProvider>
      <div className="flex flex-col h-screen bg-spotify-dark text-white">
        <div className="flex flex-1 h-[calc(100vh-90px)]">
          <Sidebar />
          
          <div className="main-content flex-1 h-full overflow-y-auto hide-scrollbar bg-gradient-to-b from-[#3b3b3b] to-spotify-dark to-15%">
            <TopBar />
            
            <div className="p-8">
              <h1 className="text-3xl font-bold mb-6">Music Management</h1>
              
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full mb-10">
                <TabsList className="grid grid-cols-3 mb-6">
                  <TabsTrigger value="artists">Artists</TabsTrigger>
                  <TabsTrigger value="albums">Albums</TabsTrigger>
                  <TabsTrigger value="songs">Songs</TabsTrigger>
                </TabsList>
                
                {/* Artists Tab */}
                <TabsContent value="artists">
                  <Card className="border-none bg-[#121212] text-white">
                    <CardHeader>
                      <CardTitle className="text-xl">Add New Artist</CardTitle>
                      <CardDescription className="text-gray-400">
                        Create a new artist in the database
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Form {...artistForm}>
                        <form onSubmit={artistForm.handleSubmit(onArtistSubmit)} className="space-y-4">
                          <FormField
                            control={artistForm.control}
                            name="name"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Artist Name</FormLabel>
                                <FormControl>
                                  <Input
                                    {...field}
                                    placeholder="e.g. Taylor Swift"
                                    className="bg-[#282828] border-0 focus-visible:ring-spotify-green"
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          
                          <FormField
                            control={artistForm.control}
                            name="countryFrom"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Country</FormLabel>
                                <FormControl>
                                  <Input
                                    {...field}
                                    placeholder="e.g. United States"
                                    className="bg-[#282828] border-0 focus-visible:ring-spotify-green"
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          
                          <FormField
                            control={artistForm.control}
                            name="debutYear"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Debut Year</FormLabel>
                                <FormControl>
                                  <Input
                                    {...field}
                                    type="number"
                                    placeholder="e.g. 2006"
                                    className="bg-[#282828] border-0 focus-visible:ring-spotify-green"
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          
                          <ButtonSpotify 
                            type="submit" 
                            className="w-full mt-6" 
                            size="lg"
                            disabled={createArtistMutation.isPending}
                          >
                            {createArtistMutation.isPending ? "Creating..." : "Create Artist"}
                          </ButtonSpotify>
                        </form>
                      </Form>
                    </CardContent>
                  </Card>
                </TabsContent>
                
                {/* Albums Tab */}
                <TabsContent value="albums">
                  <Card className="border-none bg-[#121212] text-white">
                    <CardHeader>
                      <CardTitle className="text-xl">Add New Album</CardTitle>
                      <CardDescription className="text-gray-400">
                        Create a new album in the database
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Form {...albumForm}>
                        <form onSubmit={albumForm.handleSubmit(onAlbumSubmit)} className="space-y-4">
                          <FormField
                            control={albumForm.control}
                            name="title"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Album Title</FormLabel>
                                <FormControl>
                                  <Input
                                    {...field}
                                    placeholder="e.g. 1989"
                                    className="bg-[#282828] border-0 focus-visible:ring-spotify-green"
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          
                          <FormField
                            control={albumForm.control}
                            name="releaseYear"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Release Year</FormLabel>
                                <FormControl>
                                  <Input
                                    {...field}
                                    type="number"
                                    placeholder="e.g. 2014"
                                    className="bg-[#282828] border-0 focus-visible:ring-spotify-green"
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          
                          <FormField
                            control={albumForm.control}
                            name="artistId"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Artist</FormLabel>
                                <Select
                                  onValueChange={field.onChange}
                                  defaultValue={field.value?.toString()}
                                >
                                  <FormControl>
                                    <SelectTrigger className="bg-[#282828] border-0 focus:ring-spotify-green">
                                      <SelectValue placeholder="Select an artist" />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent className="bg-[#282828] border-[#333] text-white">
                                    {artists?.map(artist => (
                                      <SelectItem key={artist.id} value={artist.id.toString()}>
                                        {artist.name}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          
                          <ButtonSpotify 
                            type="submit" 
                            className="w-full mt-6" 
                            size="lg"
                            disabled={createAlbumMutation.isPending}
                          >
                            {createAlbumMutation.isPending ? "Creating..." : "Create Album"}
                          </ButtonSpotify>
                        </form>
                      </Form>
                    </CardContent>
                  </Card>
                </TabsContent>
                
                {/* Songs Tab */}
                <TabsContent value="songs">
                  <Card className="border-none bg-[#121212] text-white">
                    <CardHeader>
                      <CardTitle className="text-xl">Add New Song</CardTitle>
                      <CardDescription className="text-gray-400">
                        Create a new song in the database
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Form {...songForm}>
                        <form onSubmit={songForm.handleSubmit(onSongSubmit)} className="space-y-4">
                          <FormField
                            control={songForm.control}
                            name="title"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Song Title</FormLabel>
                                <FormControl>
                                  <Input
                                    {...field}
                                    placeholder="e.g. Blank Space"
                                    className="bg-[#282828] border-0 focus-visible:ring-spotify-green"
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FormField
                              control={songForm.control}
                              name="duration"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Duration (seconds)</FormLabel>
                                  <FormControl>
                                    <Input
                                      {...field}
                                      type="number"
                                      placeholder="e.g. 231"
                                      className="bg-[#282828] border-0 focus-visible:ring-spotify-green"
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            
                            <FormField
                              control={songForm.control}
                              name="releaseDate"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Release Date</FormLabel>
                                  <FormControl>
                                    <Input
                                      {...field}
                                      type="date"
                                      className="bg-[#282828] border-0 focus-visible:ring-spotify-green"
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </div>
                          
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FormField
                              control={songForm.control}
                              name="genre"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Genre</FormLabel>
                                  <FormControl>
                                    <Input
                                      {...field}
                                      placeholder="e.g. Pop"
                                      className="bg-[#282828] border-0 focus-visible:ring-spotify-green"
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            
                            <FormField
                              control={songForm.control}
                              name="language"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Language</FormLabel>
                                  <FormControl>
                                    <Input
                                      {...field}
                                      placeholder="e.g. English"
                                      className="bg-[#282828] border-0 focus-visible:ring-spotify-green"
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </div>
                          
                          <FormField
                            control={songForm.control}
                            name="artistIds"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Artists</FormLabel>
                                {/* Note: Multi-select would be better here, but for simplicity using single select */}
                                <Select
                                  onValueChange={(value) => field.onChange([parseInt(value)])}
                                  defaultValue={field.value?.[0]?.toString()}
                                >
                                  <FormControl>
                                    <SelectTrigger className="bg-[#282828] border-0 focus:ring-spotify-green">
                                      <SelectValue placeholder="Select an artist" />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent className="bg-[#282828] border-[#333] text-white">
                                    {artists?.map(artist => (
                                      <SelectItem key={artist.id} value={artist.id.toString()}>
                                        {artist.name}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                                <FormDescription className="text-gray-400">
                                  The primary artist for this song
                                </FormDescription>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          
                          <FormField
                            control={songForm.control}
                            name="albumId"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Album</FormLabel>
                                <Select
                                  onValueChange={field.onChange}
                                  defaultValue={field.value?.toString()}
                                >
                                  <FormControl>
                                    <SelectTrigger className="bg-[#282828] border-0 focus:ring-spotify-green">
                                      <SelectValue placeholder="Select an album (optional)" />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent className="bg-[#282828] border-[#333] text-white">
                                    {albums?.map(album => (
                                      <SelectItem key={album.id} value={album.id.toString()}>
                                        {album.title}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          
                          <div className="mt-6 mb-4">
                            <FormLabel className="mb-2 block">Audio File</FormLabel>
                            <FileUpload
                              onFileSelect={(file) => setSelectedAudioFile(file)}
                              onClear={() => setSelectedAudioFile(null)}
                              selectedFile={selectedAudioFile}
                              isUploading={isUploading}
                              progress={uploadProgress}
                              className="border-[#333] bg-[#282828]"
                            />
                            <p className="text-xs text-gray-400 mt-2">
                              Upload an audio file for this song (MP3, WAV, OGG, M4A, WEBM)
                            </p>
                          </div>
                          
                          {createdSongId && selectedAudioFile && (
                            <ButtonSpotify
                              type="button"
                              className="w-full mt-2 mb-4"
                              size="lg"
                              disabled={isUploading || uploadAudioMutation.isPending}
                              onClick={() => uploadAudioMutation.mutate({ songId: createdSongId, file: selectedAudioFile })}
                            >
                              {isUploading ? `Uploading... ${uploadProgress}%` : "Upload Audio File"}
                            </ButtonSpotify>
                          )}
                          
                          <ButtonSpotify 
                            type="submit" 
                            className="w-full mt-2" 
                            size="lg"
                            disabled={createSongMutation.isPending}
                          >
                            {createSongMutation.isPending ? "Creating..." : "Create Song"}
                          </ButtonSpotify>
                        </form>
                      </Form>
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            </div>
          </div>
        </div>
        
        <Player />
        <MobileNavbar />
      </div>
    </PlayerProvider>
  );
}