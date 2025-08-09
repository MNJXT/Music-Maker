import type { Express, Request } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth } from "./auth";
import { analytics } from "./analytics";
import { z } from "zod";
import multer from "multer";
import path from "path";
import fs from "fs";
import { insertPlaylistSchema, insertListeningActivitySchema, insertSongSchema, insertArtistSchema, insertAlbumSchema, insertSongArtistSchema, insertSongAlbumSchema } from "@shared/schema";

// Configure storage for song audio files
const audioStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    // Ensure the uploads directory exists
    const uploadDir = "./client/public/uploads";
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Create a unique filename
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, "song-" + uniqueSuffix + ext);
  }
});

// File filter to only accept audio files
const audioFileFilter = (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  // Accept only specific audio file types
  const allowedMimes = [
    "audio/mpeg",        // .mp3
    "audio/wav",         // .wav
    "audio/ogg",         // .ogg
    "audio/x-m4a",       // .m4a
    "audio/webm"         // .webm
  ];
  
  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Invalid file type. Only audio files are allowed."));
  }
}

// Set up multer upload middleware
const upload = multer({ 
  storage: audioStorage,
  fileFilter: audioFileFilter,
  limits: {
    fileSize: 20 * 1024 * 1024 // 20MB limit
  }
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Set up authentication routes
  setupAuth(app);
  
  // Artists routes
  app.get("/api/artists", async (req, res, next) => {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;
      const offset = req.query.offset ? parseInt(req.query.offset as string) : 0;
      
      const artists = await storage.getArtists(limit, offset);
      res.json(artists);
    } catch (error) {
      next(error);
    }
  });
  
  app.get("/api/artists/:id", async (req, res, next) => {
    try {
      const id = parseInt(req.params.id);
      const artist = await storage.getArtistWithAlbums(id);
      
      if (!artist) {
        return res.status(404).json({ message: "Artist not found" });
      }
      
      res.json(artist);
    } catch (error) {
      next(error);
    }
  });
  
  // Get songs by artist
  app.get("/api/artists/:id/songs", async (req, res, next) => {
    try {
      const id = parseInt(req.params.id);
      const songs = await storage.getSongsByArtist(id);
      res.json(songs);
    } catch (error) {
      next(error);
    }
  });
  
  // Albums routes
  app.get("/api/albums", async (req, res, next) => {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;
      const offset = req.query.offset ? parseInt(req.query.offset as string) : 0;
      
      const albums = await storage.getAlbums(limit, offset);
      res.json(albums);
    } catch (error) {
      next(error);
    }
  });
  
  app.get("/api/albums/:id", async (req, res, next) => {
    try {
      const id = parseInt(req.params.id);
      const album = await storage.getAlbumWithSongs(id);
      
      if (!album) {
        return res.status(404).json({ message: "Album not found" });
      }
      
      res.json(album);
    } catch (error) {
      next(error);
    }
  });
  
  // Songs routes
  app.get("/api/songs", async (req, res, next) => {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;
      const offset = req.query.offset ? parseInt(req.query.offset as string) : 0;
      
      const songs = await storage.getSongs(limit, offset);
      res.json(songs);
    } catch (error) {
      next(error);
    }
  });
  
  app.get("/api/songs/:id", async (req, res, next) => {
    try {
      const id = parseInt(req.params.id);
      const song = await storage.getSongWithRelations(id);
      
      if (!song) {
        return res.status(404).json({ message: "Song not found" });
      }
      
      res.json(song);
    } catch (error) {
      next(error);
    }
  });
  
  // API endpoints already defined below, removed duplicates

  // Playlist routes (require authentication)
  app.get("/api/playlists", async (req, res, next) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      const playlists = await storage.getPlaylistsByUser(req.user.id);
      res.json(playlists);
    } catch (error) {
      next(error);
    }
  });
  
  app.get("/api/playlists/:id", async (req, res, next) => {
    try {
      const id = parseInt(req.params.id);
      const playlist = await storage.getPlaylistWithSongs(id);
      
      if (!playlist) {
        return res.status(404).json({ message: "Playlist not found" });
      }
      
      // Check if the user is authorized to view this playlist
      if (req.isAuthenticated() && req.user.id !== playlist.userId) {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      res.json(playlist);
    } catch (error) {
      next(error);
    }
  });
  
  app.post("/api/playlists", async (req, res, next) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const { title } = req.body;

      // Create playlist using provided function
      const newPlaylist = await storage.createPlaylist({
        userId: req.user.id,
        title
        // description
      });

      res.status(201).json(newPlaylist);
    } catch (error) {
      next(error);
    }
  });

  
  app.post("/api/playlists/:id/songs", async (req, res, next) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      const playlistId = parseInt(req.params.id);
      const songId = req.body.songId;
      
      // Validate songId
      if (!songId || isNaN(parseInt(songId))) {
        return res.status(400).json({ message: "Invalid songId" });
      }
      
      // Check if playlist exists and belongs to user
      const playlist = await storage.getPlaylist(playlistId);
      if (!playlist) {
        return res.status(404).json({ message: "Playlist not found" });
      }
      
      if (playlist.userId !== req.user.id) {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      // Add song to playlist
      await storage.addSongToPlaylist({
        playlistId,
        songId: parseInt(songId)
      });
      
      res.status(201).json({ message: "Song added to playlist" });
    } catch (error) {
      next(error);
    }
  });
  
  app.delete("/api/playlists/:playlistId/songs/:songId", async (req, res, next) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      const playlistId = parseInt(req.params.playlistId);
      const songId = parseInt(req.params.songId);
      
      // Check if playlist exists and belongs to user
      const playlist = await storage.getPlaylist(playlistId);
      if (!playlist) {
        return res.status(404).json({ message: "Playlist not found" });
      }
      
      if (playlist.userId !== req.user.id) {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      // Remove song from playlist
      await storage.removeSongFromPlaylist(playlistId, songId);
      
      res.status(200).json({ message: "Song removed from playlist" });
    } catch (error) {
      next(error);
    }
  });
  
  // Follow routes
  app.post("/api/artists/:id/follow", async (req, res, next) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      const artistId = parseInt(req.params.id);
      
      // Check if artist exists
      const artist = await storage.getArtist(artistId);
      if (!artist) {
        return res.status(404).json({ message: "Artist not found" });
      }
      
      // Follow artist
      await storage.followArtist({
        userId: req.user.id,
        artistId
      });
      
      res.status(201).json({ message: "Artist followed successfully" });
    } catch (error) {
      next(error);
    }
  });
  
  app.delete("/api/artists/:id/follow", async (req, res, next) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      const artistId = parseInt(req.params.id);
      
      // Unfollow artist
      await storage.unfollowArtist(req.user.id, artistId);
      
      res.status(200).json({ message: "Artist unfollowed successfully" });
    } catch (error) {
      next(error);
    }
  });
  
  app.get("/api/me/following", async (req, res, next) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      const followedArtists = await storage.getFollowedArtists(req.user.id);
      res.json(followedArtists);
    } catch (error) {
      next(error);
    }
  });
  
  // Listening activity
  app.post("/api/me/listening-history", async (req, res, next) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      const validationSchema = insertListeningActivitySchema.extend({
        songId: z.number()
      });
      
      const validationResult = validationSchema.safeParse(req.body);
      if (!validationResult.success) {
        return res.status(400).json({ message: "Invalid activity data", errors: validationResult.error.format() });
      }
      
      // Override userId with authenticated user's id
      await storage.createListeningActivity({
        ...validationResult.data,
        userId: req.user.id
      });
      
      res.status(201).json({ message: "Listening activity recorded" });
    } catch (error) {
      next(error);
    }
  });
  
  app.get("/api/me/recently-played", async (req, res, next) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;
      const recentlyPlayed = await storage.getRecentlyPlayedSongs(req.user.id, limit);
      
      res.json(recentlyPlayed);
    } catch (error) {
      next(error);
    }
  });
  
  // User profile statistics
  app.post("/api/me/upgrade", async (req, res, next) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      // Update user's premium status
      await storage.updateUser(req.user.id, { isPremium: true });
      
      res.json({ message: "Successfully upgraded to premium" });
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/me/stats", async (req, res, next) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      // Get top artists
      const topArtists = await storage.getUserTopArtists(req.user.id, 5);
      
      // Get top songs
      const topSongs = await storage.getUserTopSongs(req.user.id, 5);
      
      // Get user rank
      const userRank = await storage.getUserRankByListeningTime(req.user.id);
      
      // Get total listening time (in seconds)
      const totalListeningTime = await storage.getUserTotalListeningTime(req.user.id);
      
      res.json({
        topArtists,
        topSongs,
        userRank,
        totalListeningTime
      });
    } catch (error) {
      next(error);
    }
  });
  
  // Liked Songs endpoints
  // app.get("/api/me/liked-songs", async (req, res, next) => {
  //   try {
  //     if (!req.isAuthenticated()) {
  //       return res.status(401).json({ message: "Unauthorized" });
  //     }
      
  //     // Get or create the user's Liked Songs playlist
  //     const likedSongsPlaylist = await storage.getUserLikedSongsPlaylist(req.user.id);
      
  //     // Get the songs in the playlist
  //     const playlistWithSongs = await storage.getPlaylistWithSongs(likedSongsPlaylist.id);
      
  //     res.json(playlistWithSongs);
  //   } catch (error) {
  //     next(error);
  //   }
  // });
  
  // app.post("/api/me/liked-songs", async (req, res, next) => {
  //   try {
  //     if (!req.isAuthenticated()) {
  //       return res.status(401).json({ message: "Unauthorized" });
  //     }
      
  //     const songId = req.body.songId;
      
  //     if (!songId || isNaN(parseInt(songId))) {
  //       return res.status(400).json({ message: "Invalid songId" });
  //     }
      
  //     // Get or create the Liked Songs playlist
  //     const likedSongsPlaylist = await storage.getUserLikedSongsPlaylist(req.user.id);
      
  //     // Check if song already exists in the playlist
  //     const playlistWithSongs = await storage.getPlaylistWithSongs(likedSongsPlaylist.id);
  //     const songExists = playlistWithSongs?.songs?.some(song => song.id === parseInt(songId)) || false;
      
  //     if (songExists) {
  //       return res.status(409).json({ message: "Song already in Liked Songs" });
  //     }
      
  //     // Add song to the Liked Songs playlist
  //     await storage.addSongToPlaylist({
  //       playlistId: likedSongsPlaylist.id,
  //       songId: parseInt(songId)
  //     });
      
  //     res.status(201).json({ message: "Song added to Liked Songs" });
  //   } catch (error) {
  //     next(error);
  //   }
  // });
  
  // app.delete("/api/me/liked-songs/:songId", async (req, res, next) => {
  //   try {
  //     if (!req.isAuthenticated()) {
  //       return res.status(401).json({ message: "Unauthorized" });
  //     }
      
  //     const songId = parseInt(req.params.songId);
      
  //     // Get the Liked Songs playlist
  //     const likedSongsPlaylist = await storage.getUserLikedSongsPlaylist(req.user.id);
      
  //     // Remove song from the playlist
  //     await storage.removeSongFromPlaylist(likedSongsPlaylist.id, songId);
      
  //     res.status(200).json({ message: "Song removed from Liked Songs" });
  //   } catch (error) {
  //     next(error);
  //   }
  // });
  
  // // Check if a song is in the user's Liked Songs
  // app.get("/api/me/liked-songs/:songId", async (req, res, next) => {
  //   try {
  //     if (!req.isAuthenticated()) {
  //       return res.status(401).json({ message: "Unauthorized" });
  //     }
      
  //     const songId = parseInt(req.params.songId);
      
  //     // Get the Liked Songs playlist
  //     const likedSongsPlaylist = await storage.getUserLikedSongsPlaylist(req.user.id);
      
  //     // Check if song exists in the playlist
  //     const playlistWithSongs = await storage.getPlaylistWithSongs(likedSongsPlaylist.id);
  //     const isLiked = playlistWithSongs?.songs?.some(song => song.id === songId) || false;
      
  //     res.json({ isLiked });
  //   } catch (error) {
  //     next(error);
  //   }
  // });
  
  // Endpoints for adding music to the platform
  // These would typically be admin-only in a real app
  // or have special authorization
  
  // Create a new artist
  app.post("/api/artists", async (req, res, next) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      const validationResult = insertArtistSchema.safeParse(req.body);
      if (!validationResult.success) {
        return res.status(400).json({ message: "Invalid artist data", errors: validationResult.error.format() });
      }
      
      const newArtist = await storage.createArtist(validationResult.data);
      res.status(201).json(newArtist);
    } catch (error) {
      next(error);
    }
  });
  
  // Create a new album for an artist
  app.post("/api/albums", async (req, res, next) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      const validationResult = insertAlbumSchema.safeParse(req.body);
      if (!validationResult.success) {
        return res.status(400).json({ message: "Invalid album data", errors: validationResult.error.format() });
      }
      
      // Check if artist exists
      const artist = await storage.getArtist(validationResult.data.artistId);
      if (!artist) {
        return res.status(404).json({ message: "Artist not found" });
      }
      
      const newAlbum = await storage.createAlbum(validationResult.data);
      res.status(201).json(newAlbum);
    } catch (error) {
      next(error);
    }
  });
  
  // Create a new song
  app.post("/api/songs", async (req, res, next) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      // Validate the song data
      const songValidation = insertSongSchema.safeParse(req.body.song);
      if (!songValidation.success) {
        return res.status(400).json({ 
          message: "Invalid song data", 
          errors: songValidation.error.format() 
        });
      }
      
      // Create the song
      const song = await storage.createSong(songValidation.data);
      
      // Link to artist(s) if provided
      if (req.body.artistIds && Array.isArray(req.body.artistIds)) {
        for (const artistId of req.body.artistIds) {
          // Validate artist exists
          const artist = await storage.getArtist(artistId);
          if (!artist) {
            return res.status(404).json({ message: `Artist with ID ${artistId} not found` });
          }
          
          // Link song to artist
          await storage.assignArtistToSong({
            songId: song.id,
            artistId
          });
        }
      }
      
      // Link to album if provided
      if (req.body.albumId) {
        // Validate album exists
        const album = await storage.getAlbum(req.body.albumId);
        if (!album) {
          return res.status(404).json({ message: "Album not found" });
        }
        
        // Link song to album
        await storage.addSongToAlbum({
          songId: song.id,
          albumId: req.body.albumId
        });
      }
      
      res.status(201).json(song);
    } catch (error) {
      next(error);
    }
  });

  // routes/songs.ts
  app.get("/api/songs/search", async (req, res, next) => {
    try {
      const { query } = req.query;
      console.log("Received query:", query); // Log the query to verify it

      if (!query || typeof query !== "string") {
        return res.status(400).json({ message: "Query is required and must be a string" });
      }

      const results = await storage.searchSongsByTitle(query);
      console.log("Query results:", results); // Log the query results

      res.json(results);
    } catch (error) {
      console.error("Error during search:", error); // Log the error
      next(error);
    }
  });




  
  // Upload an audio file for a song
  app.post("/api/songs/:id/audio", upload.single("audioFile"), async (req, res, next) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      const songId = parseInt(req.params.id);
      
      // Check if song exists
      const song = await storage.getSong(songId);
      if (!song) {
        return res.status(404).json({ message: "Song not found" });
      }
      
      // Check if file was uploaded
      if (!req.file) {
        return res.status(400).json({ message: "No audio file uploaded" });
      }
      
      // Get the relative path to the file
      const audioFilePath = `/uploads/${path.basename(req.file.path)}`;
      
      // Update the song record with the audio file path
      const updatedSong = await storage.updateSong(songId, {
        audioFile: audioFilePath
      });
      
      res.status(200).json(updatedSong);
    } catch (error) {
      // If there's an error, cleanup any uploaded file
      if (req.file && req.file.path) {
        fs.unlinkSync(req.file.path);
      }
      next(error);
    }
  });
  
  // Analytics endpoints
  // 1. Most played songs in last 30 days
  app.get("/api/analytics/top-songs", async (req, res, next) => {
    try {
      const result = await analytics.getMostPlayedSongsLastMonth();
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  // 2. User rankings by listening time
  app.get("/api/analytics/user-rankings", async (req, res, next) => {
    try {
      const result = await analytics.getUserRankingsByListeningTime();
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  // 3. List premium users
  app.get("/api/analytics/premium-users", async (req, res, next) => {
    try {
      const result = await analytics.getPremiumUsers();
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  // 4. Albums with highest listening count
  app.get("/api/analytics/top-albums", async (req, res, next) => {
    try {
      const result = await analytics.getTopAlbums();
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  // 5. Songs in playlist alphabetically
  app.get("/api/analytics/playlist/:id", async (req, res, next) => {
    try {
      const playlistId = parseInt(req.params.id);
      const result = await analytics.getSongsInPlaylistAlphabetically(playlistId);
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  // 6. Search songs by partial name
  app.get("/api/analytics/songs/search", async (req, res, next) => {
    try {
      const searchTerm = req.query.q as string;
      if (!searchTerm) {
        return res.status(400).json({ message: "Search term is required" });
      }
      const result = await analytics.searchSongsByPartialName(searchTerm);
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  // 7. Most played songs per genre
  app.get("/api/analytics/genres/top-songs", async (req, res, next) => {
    try {
      const result = await analytics.getMostPlayedSongsByGenre();
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  // 8. Genres sorted by listening count
  app.get("/api/analytics/genres/listening-count", async (req, res, next) => {
    try {
      const result = await analytics.getGenresByListeningCount();
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  // 9. Artist with maximum increase in followers last month
  app.get("/api/analytics/artists/top-growth", async (req, res, next) => {
    try {
      const result = await analytics.getArtistWithMaxFollowersIncrease();
      console.log("res:  ", result);
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  // 10. List all songs released in last 6 months
  app.get("/api/analytics/songs/recent", async (req, res, next) => {
    try {
      const result = await analytics.getRecentReleasedSongs();
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  // 11. Top played songs of each user in last 1 year
  app.get("/api/analytics/users/top-songs", async (req, res, next) => {
    try {
      const result = await analytics.getUserTopSongsLastYear();
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  // 12. Total listening time per artist
  app.get("/api/analytics/artists/listening-time", async (req, res, next) => {
    try {
      const result = await analytics.getArtistListeningTimes();
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  // 13. Top 5 songs in most playlists
  app.get("/api/analytics/songs/most-playlisted", async (req, res, next) => {
    try {
      const result = await analytics.getMostPlaylistedSongs();
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
