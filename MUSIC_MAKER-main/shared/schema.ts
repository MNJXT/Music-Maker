import { pgTable, serial, varchar, date, timestamp, boolean, integer, text, primaryKey, foreignKey } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// User table
export const users = pgTable("User", {
  id: serial("UserID").primaryKey(),
  email: varchar("Email", { length: 100 }).notNull().unique(),
  firstName: varchar("FirstName", { length: 50 }).notNull(),
  lastName: varchar("LastName", { length: 50 }).notNull(),
  dob: date("DOB"),
  lastUpdated: timestamp("LastUpdated").defaultNow(),
  isPremium: boolean("prmuser").notNull().default(false)
});

export const usersRelations = relations(users, ({ many }) => ({
  passwords: many(passwords),
  playlists: many(playlists),
  followings: many(follows),
  listeningActivities: many(listeningActivities)
}));

export const insertUserSchema = createInsertSchema(users).omit({ id: true, lastUpdated: true });
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// Password table
export const passwords = pgTable("Password", {
  userId: integer("UserID").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  passwordHash: varchar("PasswordHash", { length: 255 }).notNull(),
  lastUpdated: timestamp("LastUpdated").defaultNow()
});

export const passwordsRelations = relations(passwords, ({ one }) => ({
  user: one(users, {
    fields: [passwords.userId],
    references: [users.id]
  })
}));

export const insertPasswordSchema = createInsertSchema(passwords);
export type InsertPassword = z.infer<typeof insertPasswordSchema>;
export type Password = typeof passwords.$inferSelect;

// Artist table
export const artists = pgTable("Artist", {
  id: serial("ArtistID").primaryKey(),
  name: varchar("Name", { length: 100 }).notNull(),
  countryFrom: varchar("CountryFrom", { length: 50 }),
  debutYear: integer("DebutYear")
});

export const artistsRelations = relations(artists, ({ many }) => ({
  albums: many(albums),
  songs: many(songArtists),
  followers: many(follows)
}));

export const insertArtistSchema = createInsertSchema(artists).omit({ id: true });
export type InsertArtist = z.infer<typeof insertArtistSchema>;
export type Artist = typeof artists.$inferSelect;

// Album table
export const albums = pgTable("Album", {
  id: serial("AlbumID").primaryKey(),
  title: varchar("Title", { length: 100 }).notNull(),
  releaseYear: integer("ReleaseYear"),
  artistId: integer("ArtistID").notNull().references(() => artists.id)
});

export const albumsRelations = relations(albums, ({ one, many }) => ({
  artist: one(artists, {
    fields: [albums.artistId],
    references: [artists.id]
  }),
  songs: many(songAlbums)
}));

export const insertAlbumSchema = createInsertSchema(albums).omit({ id: true });
export type InsertAlbum = z.infer<typeof insertAlbumSchema>;
export type Album = typeof albums.$inferSelect;

// Song table
export const songs = pgTable("Song", {
  id: serial("SongID").primaryKey(),
  title: varchar("Title", { length: 100 }).notNull(),
  duration: integer("Duration"),
  releaseDate: date("ReleaseDate"),
  genre: varchar("Genre", { length: 50 }),
  language: varchar("Language", { length: 50 }),
  audioFile: varchar("AudioFile", { length: 255 })
});

export const songsRelations = relations(songs, ({ many }) => ({
  albums: many(songAlbums),
  artists: many(songArtists),
  playlists: many(playlistSongs),
  listeningActivities: many(listeningActivities)
}));

export const insertSongSchema = createInsertSchema(songs).omit({ id: true });
export type InsertSong = z.infer<typeof insertSongSchema>;
export type Song = typeof songs.$inferSelect;

// SongAlbum junction table
export const songAlbums = pgTable("SongAlbum", {
  songId: integer("SongID").notNull().references(() => songs.id),
  albumId: integer("AlbumID").notNull().references(() => albums.id)
}, (table) => {
  return {
    pk: primaryKey(table.songId, table.albumId)
  };
});

export const songAlbumsRelations = relations(songAlbums, ({ one }) => ({
  song: one(songs, {
    fields: [songAlbums.songId],
    references: [songs.id]
  }),
  album: one(albums, {
    fields: [songAlbums.albumId],
    references: [albums.id]
  })
}));

export const insertSongAlbumSchema = createInsertSchema(songAlbums);
export type InsertSongAlbum = z.infer<typeof insertSongAlbumSchema>;
export type SongAlbum = typeof songAlbums.$inferSelect;

// Playlist table
export const playlists = pgTable("Playlist", {
  id: serial("PlaylistID").primaryKey(),
  userId: integer("UserID").notNull().references(() => users.id),
  title: varchar("Title", { length: 100 }).notNull(),
  creationDate: date("CreationDate").notNull().defaultNow()
});

export const playlistsRelations = relations(playlists, ({ one, many }) => ({
  user: one(users, {
    fields: [playlists.userId],
    references: [users.id]
  }),
  songs: many(playlistSongs)
}));

export const insertPlaylistSchema = createInsertSchema(playlists).omit({ id: true, creationDate: true });
export type InsertPlaylist = z.infer<typeof insertPlaylistSchema>;
export type Playlist = typeof playlists.$inferSelect;

// ListeningActivity table
export const listeningActivities = pgTable("ListeningActivity", {
  id: serial("ActivityID").primaryKey(),
  userId: integer("UserID").notNull().references(() => users.id),
  songId: integer("SongID").notNull().references(() => songs.id),
  activityDate: timestamp("ActivityDate").notNull().defaultNow(),
  count: integer("Count").default(1)
});

export const listeningActivitiesRelations = relations(listeningActivities, ({ one }) => ({
  user: one(users, {
    fields: [listeningActivities.userId],
    references: [users.id]
  }),
  song: one(songs, {
    fields: [listeningActivities.songId],
    references: [songs.id]
  })
}));

export const insertListeningActivitySchema = createInsertSchema(listeningActivities).omit({ id: true, activityDate: true });
export type InsertListeningActivity = z.infer<typeof insertListeningActivitySchema>;
export type ListeningActivity = typeof listeningActivities.$inferSelect;

// Follows table
export const follows = pgTable("Follows", {
  userId: integer("UserID").notNull().references(() => users.id),
  artistId: integer("ArtistID").notNull().references(() => artists.id),
  followDate: date("FollowDate").notNull().defaultNow()
}, (table) => {
  return {
    pk: primaryKey(table.userId, table.artistId)
  };
});

export const followsRelations = relations(follows, ({ one }) => ({
  user: one(users, {
    fields: [follows.userId],
    references: [users.id]
  }),
  artist: one(artists, {
    fields: [follows.artistId],
    references: [artists.id]
  })
}));

export const insertFollowSchema = createInsertSchema(follows).omit({ followDate: true });
export type InsertFollow = z.infer<typeof insertFollowSchema>;
export type Follow = typeof follows.$inferSelect;

// PlaylistSong junction table
export const playlistSongs = pgTable("PlaylistSong", {
  playlistId: integer("PlaylistID").notNull().references(() => playlists.id),
  songId: integer("SongID").notNull().references(() => songs.id),
  dateAdded: date("DateAdded").notNull().defaultNow()
}, (table) => {
  return {
    pk: primaryKey(table.playlistId, table.songId)
  };
});

export const playlistSongsRelations = relations(playlistSongs, ({ one }) => ({
  playlist: one(playlists, {
    fields: [playlistSongs.playlistId],
    references: [playlists.id]
  }),
  song: one(songs, {
    fields: [playlistSongs.songId],
    references: [songs.id]
  })
}));

export const insertPlaylistSongSchema = createInsertSchema(playlistSongs).omit({ dateAdded: true });
export type InsertPlaylistSong = z.infer<typeof insertPlaylistSongSchema>;
export type PlaylistSong = typeof playlistSongs.$inferSelect;

// SongArtist junction table
export const songArtists = pgTable("SongArtist", {
  songId: integer("SongID").notNull().references(() => songs.id),
  artistId: integer("ArtistID").notNull().references(() => artists.id)
}, (table) => {
  return {
    pk: primaryKey(table.songId, table.artistId)
  };
});

export const songArtistsRelations = relations(songArtists, ({ one }) => ({
  song: one(songs, {
    fields: [songArtists.songId],
    references: [songs.id]
  }),
  artist: one(artists, {
    fields: [songArtists.artistId],
    references: [artists.id]
  })
}));

export const insertSongArtistSchema = createInsertSchema(songArtists);
export type InsertSongArtist = z.infer<typeof insertSongArtistSchema>;
export type SongArtist = typeof songArtists.$inferSelect;

// Login and register schemas
export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6)
});

export type LoginData = z.infer<typeof loginSchema>;

export const registerSchema = insertUserSchema.extend({
  password: z.string().min(6),
  confirmPassword: z.string()
}).refine(data => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"]
});

export type RegisterData = z.infer<typeof registerSchema>;

// Extended types for fetching with relations
export type UserWithRelations = User & {
  playlists?: Playlist[];
  followings?: Follow[];
  listeningActivity?: ListeningActivity[];
};

export type ArtistWithAlbums = Artist & {
  albums?: Album[];
};

export type PlaylistWithSongs = Playlist & {
  songs?: (Song & { artists?: Artist[] })[];
  user?: User;
};

export type AlbumWithSongs = Album & {
  songs?: Song[];
  artist?: Artist;
};

export type SongWithRelations = Song & {
  artists?: Artist[];
  albums?: Album[];
};
