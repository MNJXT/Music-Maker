import {
  users, artists, albums, songs, playlists, follows, listeningActivities,
  playlistSongs, songAlbums, songArtists, passwords,
  type User, type InsertUser, type Artist, type InsertArtist,
  type Album, type InsertAlbum, type Song, type InsertSong,
  type Playlist, type InsertPlaylist, type InsertFollow,
  type InsertListeningActivity, type InsertPlaylistSong,
  type InsertSongAlbum, type InsertSongArtist, type InsertPassword,
  type UserWithRelations, type ArtistWithAlbums, type PlaylistWithSongs,
  type AlbumWithSongs, type SongWithRelations
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, sql, sql as sqlBuilder } from "drizzle-orm";
import session from "express-session";
import createMemoryStore from "memorystore";
import { ilike } from "drizzle-orm";


const MemoryStore = createMemoryStore(session);

export interface IStorage {
  // User operations
  getUser(id: number): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser, passwordHash: string): Promise<User>;
  updateUser(id: number, user: Partial<InsertUser>): Promise<User | undefined>;

  // Password operations
  getPasswordByUserId(userId: number): Promise<string | undefined>;

  // Artist operations
  getArtist(id: number): Promise<Artist | undefined>;
  getArtists(limit?: number, offset?: number): Promise<Artist[]>;
  getArtistWithAlbums(id: number): Promise<ArtistWithAlbums | undefined>;
  createArtist(artist: InsertArtist): Promise<Artist>;

  // Album operations
  getAlbum(id: number): Promise<Album | undefined>;
  getAlbums(limit?: number, offset?: number): Promise<Album[]>;
  getAlbumsByArtist(artistId: number): Promise<Album[]>;
  getAlbumWithSongs(id: number): Promise<AlbumWithSongs | undefined>;
  createAlbum(album: InsertAlbum): Promise<Album>;

  // Song operations
  getSong(id: number): Promise<Song | undefined>;
  getSongs(limit?: number, offset?: number): Promise<Song[]>;
  getSongsByAlbum(albumId: number): Promise<Song[]>;
  getSongsByArtist(artistId: number): Promise<Song[]>;
  getSongWithRelations(id: number): Promise<SongWithRelations | undefined>;
  createSong(song: InsertSong): Promise<Song>;
  updateSong(id: number, songData: Partial<InsertSong>): Promise<Song | undefined>;

  // Playlist operations
  getPlaylist(id: number): Promise<Playlist | undefined>;
  getPlaylistsByUser(userId: number): Promise<Playlist[]>;
  getPlaylistWithSongs(id: number): Promise<PlaylistWithSongs | undefined>;
  createPlaylist(playlist: InsertPlaylist): Promise<Playlist>;
  addSongToPlaylist(playlistSong: InsertPlaylistSong): Promise<void>;
  removeSongFromPlaylist(playlistId: number, songId: number): Promise<void>;



  // User Statistics operations
  getUserTopArtists(userId: number, limit?: number): Promise<{ artist: Artist, playCount: number }[]>;
  getUserTopSongs(userId: number, limit?: number): Promise<{ song: Song, playCount: number }[]>;
  getUserRankByListeningTime(userId: number): Promise<{ rank: number, totalUsers: number }>;
  getUserTotalListeningTime(userId: number): Promise<number>;

  // Follow operations
  followArtist(follow: InsertFollow): Promise<void>;
  unfollowArtist(userId: number, artistId: number): Promise<void>;
  getFollowedArtists(userId: number): Promise<Artist[]>;

  // Listening activity operations
  createListeningActivity(activity: InsertListeningActivity): Promise<void>;
  getRecentlyPlayedSongs(userId: number, limit?: number): Promise<Song[]>;

  // Junction table operations
  addSongToAlbum(songAlbum: InsertSongAlbum): Promise<void>;
  assignArtistToSong(songArtist: InsertSongArtist): Promise<void>;

  // For session management
  sessionStore: session.Store;
}

export class DatabaseStorage implements IStorage {
  sessionStore: session.Store;

  constructor() {
    this.sessionStore = new MemoryStore({
      checkPeriod: 86400000, // 24 hours
    });
  }

  // User operations
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async createUser(user: InsertUser, passwordHash: string): Promise<User> {
    // Start a transaction
    return await db.transaction(async (tx) => {
      // Insert the user
      const [newUser] = await tx.insert(users).values(user).returning();

      // Insert the password
      await tx.insert(passwords).values({
        userId: newUser.id,
        passwordHash
      });

      return newUser;
    });
  }

  async updateUser(id: number, user: Partial<InsertUser>): Promise<User | undefined> {
    const [updatedUser] = await db
      .update(users)
      .set(user)
      .where(eq(users.id, id))
      .returning();

    return updatedUser;
  }

  // Password operations
  async getPasswordByUserId(userId: number): Promise<string | undefined> {
    const [password] = await db
      .select({ passwordHash: passwords.passwordHash })
      .from(passwords)
      .where(eq(passwords.userId, userId));

    return password?.passwordHash;
  }

  // Artist operations
  async getArtist(id: number): Promise<Artist | undefined> {
    const [artist] = await db.select().from(artists).where(eq(artists.id, id));
    return artist;
  }

  async getArtists(limit = 20, offset = 0): Promise<Artist[]> {
    return await db
      .select()
      .from(artists)
      .limit(limit)
      .offset(offset);
  }

  async getArtistWithAlbums(id: number): Promise<ArtistWithAlbums | undefined> {
    const [artist] = await db.select().from(artists).where(eq(artists.id, id));

    if (!artist) return undefined;

    const artistAlbums = await db
      .select()
      .from(albums)
      .where(eq(albums.artistId, id));

    return {
      ...artist,
      albums: artistAlbums
    };
  }

  async createArtist(artist: InsertArtist): Promise<Artist> {
    const [newArtist] = await db.insert(artists).values(artist).returning();
    return newArtist;
  }

  // Album operations
  async getAlbum(id: number): Promise<Album | undefined> {
    const [album] = await db.select().from(albums).where(eq(albums.id, id));
    return album;
  }

  async getAlbums(limit = 20, offset = 0): Promise<Album[]> {
    return await db
      .select()
      .from(albums)
      .limit(limit)
      .offset(offset);
  }

  async getAlbumsByArtist(artistId: number): Promise<Album[]> {
    return await db
      .select()
      .from(albums)
      .where(eq(albums.artistId, artistId));
  }

  async getAlbumWithSongs(id: number): Promise<AlbumWithSongs | undefined> {
    const [album] = await db
      .select()
      .from(albums)
      .where(eq(albums.id, id));

    if (!album) return undefined;

    const artist = await this.getArtist(album.artistId);

    const albumSongs = await db
      .select({
        song: songs
      })
      .from(songAlbums)
      .innerJoin(songs, eq(songAlbums.songId, songs.id))
      .where(eq(songAlbums.albumId, id));

    return {
      ...album,
      artist,
      songs: albumSongs.map(item => item.song)
    };
  }

  async createAlbum(album: InsertAlbum): Promise<Album> {
    const [newAlbum] = await db.insert(albums).values(album).returning();
    return newAlbum;
  }

  // Song operations
  async getSong(id: number): Promise<Song | undefined> {
    const [song] = await db.select().from(songs).where(eq(songs.id, id));
    return song;
  }



  async searchSongsByTitle(query: string): Promise<Song[]> {
    // Ensure the query is properly escaped and surrounded by '%'
    const formattedQuery = `%${query}%`; // Adding the '%' around the query term
    console.log(formattedQuery);  
    const result = await db
      .select()
      .from(songs)
      .where(ilike(songs.title, formattedQuery));

    return result;
  }



  async getSongs(limit = 20, offset = 0): Promise<Song[]> {
    return await db
      .select()
      .from(songs)
      .limit(limit)
      .offset(offset);
  }

  async getSongsByAlbum(albumId: number): Promise<Song[]> {
    const songRecords = await db
      .select({
        song: songs
      })
      .from(songAlbums)
      .innerJoin(songs, eq(songAlbums.songId, songs.id))
      .where(eq(songAlbums.albumId, albumId));

    return songRecords.map(record => record.song);
  }

  async getSongsByArtist(artistId: number): Promise<Song[]> {
    const songRecords = await db
      .select({
        song: songs,
        artists: songArtists
      })
      .from(songArtists)
      .innerJoin(songs, eq(songArtists.songId, songs.id))
      .where(eq(songArtists.artistId, artistId));

    return songRecords.map(record => ({...record.song, artists: [record.artists]}));
  }

  async getSongWithRelations(id: number): Promise<SongWithRelations | undefined> {
    const [song] = await db.select().from(songs).where(eq(songs.id, id));

    if (!song) return undefined;

    const artistRecords = await db
      .select({
        artist: artists
      })
      .from(songArtists)
      .innerJoin(artists, eq(songArtists.artistId, artists.id))
      .where(eq(songArtists.songId, id));

    const albumRecords = await db
      .select({
        album: albums
      })
      .from(songAlbums)
      .innerJoin(albums, eq(songAlbums.albumId, albums.id))
      .where(eq(songAlbums.songId, id));

    return {
      ...song,
      artists: artistRecords.map(record => record.artist),
      albums: albumRecords.map(record => record.album)
    };
  }

  async createSong(song: InsertSong): Promise<Song> {
    const [newSong] = await db.insert(songs).values(song).returning();
    return newSong;
  }

  async updateSong(id: number, songData: Partial<InsertSong>): Promise<Song | undefined> {
    const [updatedSong] = await db
      .update(songs)
      .set(songData)
      .where(eq(songs.id, id))
      .returning();

    return updatedSong;
  }

  // Playlist operations
  async getPlaylist(id: number): Promise<Playlist | undefined> {
    const [playlist] = await db.select().from(playlists).where(eq(playlists.id, id));
    return playlist;
  }

  async getPlaylistsByUser(userId: number): Promise<Playlist[]> {
    return await db
      .select()
      .from(playlists)
      .where(eq(playlists.userId, userId));
  }

  async getPlaylistWithSongs(id: number): Promise<PlaylistWithSongs | undefined> {
    const [playlist] = await db.select().from(playlists).where(eq(playlists.id, id));

    if (!playlist) return undefined;

    const user = await this.getUser(playlist.userId);

    const playlistSongRecords = await db
      .select({
        song: songs,
        dateAdded: playlistSongs.dateAdded
      })
      .from(playlistSongs)
      .innerJoin(songs, eq(playlistSongs.songId, songs.id))
      .where(eq(playlistSongs.playlistId, id))
      .orderBy(desc(playlistSongs.dateAdded));

    // Get artists for each song
    const songsWithArtists = await Promise.all(playlistSongRecords.map(async (record) => {
      const artistRecords = await db
        .select({
          artist: artists
        })
        .from(songArtists)
        .innerJoin(artists, eq(songArtists.artistId, artists.id))
        .where(eq(songArtists.songId, record.song.id));

      return {
        ...record.song,
        artists: artistRecords.map(ar => ar.artist)
      };
    }));

    return {
      ...playlist,
      user,
      songs: songsWithArtists
    };
  }

  async createPlaylist(playlist: InsertPlaylist): Promise<Playlist> {
    const [newPlaylist] = await db.insert(playlists).values(playlist).returning();
    return newPlaylist;
  }

  async addSongToPlaylist(playlistSong: InsertPlaylistSong): Promise<void> {
    await db.insert(playlistSongs).values(playlistSong);
  }

  async removeSongFromPlaylist(playlistId: number, songId: number): Promise<void> {
    await db
      .delete(playlistSongs)
      .where(
        and(
          eq(playlistSongs.playlistId, playlistId),
          eq(playlistSongs.songId, songId)
        )
      );
  }

  // Follow operations
  async followArtist(follow: InsertFollow): Promise<void> {
    await db.insert(follows).values(follow);
  }

  async unfollowArtist(userId: number, artistId: number): Promise<void> {
    await db
      .delete(follows)
      .where(
        and(
          eq(follows.userId, userId),
          eq(follows.artistId, artistId)
        )
      );
  }

  async getFollowedArtists(userId: number): Promise<Artist[]> {
    const followedArtistRecords = await db
      .select({
        artist: artists
      })
      .from(follows)
      .innerJoin(artists, eq(follows.artistId, artists.id))
      .where(eq(follows.userId, userId));

    return followedArtistRecords.map(record => record.artist);
  }

  // Listening activity operations
  async createListeningActivity(activity: InsertListeningActivity): Promise<void> {
    // Check if there's already a record for this user and song today
    const [existingActivity] = await db
      .select()
      .from(listeningActivities)
      .where(
        and(
          eq(listeningActivities.userId, activity.userId),
          eq(listeningActivities.songId, activity.songId),
          sqlBuilder`DATE(${listeningActivities.activityDate}) = CURRENT_DATE`
        )
      );

    const now = new Date();

    if (existingActivity) {
      // Update the count (use a default of 0 if count is null)
      const currentCount = existingActivity.count ?? 0;
      const incrementBy = activity.count ?? 1;

      await db
        .update(listeningActivities)
        .set({ 
          count: currentCount + incrementBy,
          activityDate: now // Update the activity date
        })
        .where(eq(listeningActivities.id, existingActivity.id));
    } else {
      // Insert a new record with all required fields
      await db.insert(listeningActivities).values({
        userId: activity.userId,
        songId: activity.songId,
        count: activity.count ?? 1,
        activityDate: now
      });
    }
  }

  async getRecentlyPlayedSongs(userId: number, limit = 20): Promise<Song[]> {
    const recentSongs = await db
      .select({
        song: songs
      })
      .from(listeningActivities)
      .innerJoin(songs, eq(listeningActivities.songId, songs.id))
      .where(eq(listeningActivities.userId, userId))
      .orderBy(desc(listeningActivities.activityDate))
      .limit(limit);

    return recentSongs.map(record => record.song);
  }

  // Junction table operations
  async addSongToAlbum(songAlbum: InsertSongAlbum): Promise<void> {
    await db.insert(songAlbums).values(songAlbum);
  }

  async assignArtistToSong(songArtist: InsertSongArtist): Promise<void> {
    await db.insert(songArtists).values(songArtist);
  }

  // User Statistics operations
  async getUserTopArtists(userId: number, limit = 5): Promise<{ artist: Artist, playCount: number }[]> {
    // Get user's top artists from listening history
    const topArtistsQuery = await db
      .select({
        artist: artists,
        playCount: sqlBuilder`COUNT(${listeningActivities.id})::int`
      })
      .from(listeningActivities)
      .innerJoin(songArtists, eq(listeningActivities.songId, songArtists.songId))
      .innerJoin(artists, eq(songArtists.artistId, artists.id))
      .where(eq(listeningActivities.userId, userId))
      .groupBy(artists.id)
      .orderBy(desc(sqlBuilder`COUNT(${listeningActivities.id})`))
      .limit(limit);

    // Cast the playCount to number to fix type issues
    return topArtistsQuery.map(item => ({
      artist: item.artist,
      playCount: Number(item.playCount)
    }));
  }

  async getUserTopSongs(userId: number, limit = 5): Promise<{ song: Song, playCount: number }[]> {
    // Get user's top songs from listening history
    const topSongsQuery = await db
      .select({
        song: songs,
        playCount: sqlBuilder`SUM(${listeningActivities.count})::int`
      })
      .from(listeningActivities)
      .innerJoin(songs, eq(listeningActivities.songId, songs.id))
      .where(eq(listeningActivities.userId, userId))
      .groupBy(songs.id)
      .orderBy(desc(sqlBuilder`SUM(${listeningActivities.count})`))
      .limit(limit);

    // Cast the playCount to number to fix type issues
    return topSongsQuery.map(item => ({
      song: item.song,
      playCount: Number(item.playCount)
    }));
  }

  // 2.
  async getUserRankByListeningTime(userId: number): Promise<{ rank: number, totalUsers: number }> {
    // First get the total listening time for each user
    const userTimes = await db
      .select({
        userId: listeningActivities.userId,
        totalTime: sqlBuilder`SUM(${songs.duration} * ${listeningActivities.count})::int`
      })
      .from(listeningActivities)
      .innerJoin(songs, eq(listeningActivities.songId, songs.id))
      .groupBy(listeningActivities.userId)
      .orderBy(desc(sqlBuilder`SUM(${songs.duration} * ${listeningActivities.count})`));

    // Calculate the rank of the target user
    let rank = 0;
    const totalUsers = userTimes.length;

    for (let i = 0; i < userTimes.length; i++) {
      if (userTimes[i].userId === userId) {
        rank = i + 1; // 1-based rank
        break;
      }
    }

    return {
      rank: rank || 1, // Default to 1 if not found
      totalUsers: totalUsers || 1
    };
  }





  async getUserTotalListeningTime(userId: number): Promise<number> {
    // Get total listening time in seconds using the Drizzle ORM approach
    const result = await db
      .select({
        totalTime: sqlBuilder`COALESCE(SUM(${songs.duration} * ${listeningActivities.count}), 0)::int`
      })
      .from(listeningActivities)
      .innerJoin(songs, eq(listeningActivities.songId, songs.id))
      .where(eq(listeningActivities.userId, userId));

    // If no result or totalTime is null, return 0
    if (!result.length || result[0].totalTime === null) {
      return 0;
    }

    // Cast to number to ensure consistent type
    return Number(result[0].totalTime);
  }
}


export const storage = new DatabaseStorage();