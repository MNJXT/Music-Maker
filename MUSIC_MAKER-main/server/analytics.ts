import { db } from './db';
import { sql } from 'drizzle-orm';

// Analytics functions that implement the 13 queries
export const analytics = {
  // 1. Most played songs in the last 30 days
  async getMostPlayedSongsLastMonth() {
    return await db.execute(sql`
      SELECT 
        s."SongID" as "songId",
        s."Title" as "title",
        SUM(la."Count") AS "totalPlays"
      FROM "ListeningActivity" la
      JOIN "Song" s ON la."SongID" = s."SongID"
      WHERE la."ActivityDate" >= current_date - interval '30 days'
        AND la."ActivityDate" < current_date
      GROUP BY s."SongID", s."Title"
      ORDER BY "totalPlays" DESC
    `);
  },

  // 2. User rankings by listening time
  async getUserRankingsByListeningTime() {
    return await db.execute(sql`
      SELECT 
        u."UserID" as "userId",
        u."FirstName" as "firstName",
        u."LastName" as "lastName",
        SUM(s."Duration" * la."Count") AS "totalListeningTime",
        RANK() OVER (ORDER BY SUM(s."Duration" * la."Count") DESC) AS "listeningRank"
      FROM "ListeningActivity" la
      JOIN "User" u ON la."UserID" = u."UserID"
      JOIN "Song" s ON la."SongID" = s."SongID"
      GROUP BY u."UserID", u."FirstName", u."LastName"
      ORDER BY "listeningRank"
    `);
  },

  // 3. List premium users
  async getPremiumUsers() {
    return await db.execute(sql`
      SELECT 
        "UserID" as "userId",
        "FirstName" as "firstName",
        "LastName" as "lastName",
        "Email" as "email"
      FROM "User"
      WHERE "prmuser" = TRUE
    `);
  },

  // 4. Albums with highest listening count
  async getTopAlbums() {
    return await db.execute(sql`
      WITH AlbumListenCount AS (
        SELECT 
          a."AlbumID" AS "albumId",
          a."Title" AS "albumTitle",
          SUM(la."Count") AS "totalPlays"
        FROM "Album" a
        JOIN "SongAlbum" sa ON a."AlbumID" = sa."AlbumID"
        JOIN "ListeningActivity" la ON sa."SongID" = la."SongID"
        GROUP BY a."AlbumID", a."Title"
      )
      SELECT 
        alc."albumId",
        alc."albumTitle",
        alc."totalPlays"
      FROM AlbumListenCount alc
      ORDER BY alc."totalPlays" DESC
      LIMIT 3
    `);
  },

  // 5. Get songs in playlist alphabetically
  async getSongsInPlaylistAlphabetically(playlistId: number) {
    return await db.execute(sql`
      SELECT s."SongID" as "songId", s."Title" as "title"
      FROM "PlaylistSong" ps
      JOIN "Song" s ON ps."SongID" = s."SongID"
      WHERE ps."PlaylistID" = ${playlistId}
      ORDER BY s."Title" ASC
    `);
  },

  // 6. Search songs by partial name
  async searchSongsByPartialName(searchTerm: string) {
    return await db.execute(sql`
      SELECT 
        "SongID" as "songId", 
        "Title" as "title", 
        "Genre" as "genre", 
        "Language" as "language"
      FROM "Song"
      WHERE "Title" ILIKE ${`%${searchTerm}%`}
    `);
  },

  // 7. Most played songs per genre
  async getMostPlayedSongsByGenre() {
    return await db.execute(sql`
      WITH GenrePlayCount AS (
        SELECT 
          s."Genre" as "genre",
          s."Title" as "title",
          SUM(l."Count") AS "playCount"
        FROM "Song" s
        JOIN "ListeningActivity" l ON s."SongID" = l."SongID"
        GROUP BY s."Genre", s."Title"
      ),
      RankedSongs AS (
        SELECT 
          *,
          ROW_NUMBER() OVER (PARTITION BY "genre" ORDER BY "playCount" DESC) AS rnk
        FROM GenrePlayCount
      )
      SELECT "genre", "title", "playCount"
      FROM RankedSongs
      WHERE rnk = 1
    `);
  },

  // 8. Genres sorted by listening count
  async getGenresByListeningCount() {
    return await db.execute(sql`
      SELECT s."Genre" as "genre", SUM(l."Count") AS "totalListens"
      FROM "ListeningActivity" l
      JOIN "Song" s ON l."SongID" = s."SongID"
      GROUP BY s."Genre"
      ORDER BY "totalListens" DESC
    `);
  },

  // 9. Artist with maximum increase in followers last month
  async getArtistWithMaxFollowersIncrease() {
    return await db.execute(sql`
      WITH LastMonthFollows AS (
        SELECT
          "ArtistID",
          COUNT(*) AS "newFollows"
        FROM "Follows"
        WHERE
          "FollowDate" >= date_trunc('month', current_date)               -- 2025-04-01
          AND "FollowDate" <  date_trunc('month', current_date + interval '1 month')  -- 2025-05-01
        GROUP BY "ArtistID"
      )
      SELECT
        a."ArtistID"   AS "artistId",
        a."Name"       AS "name",
        COALESCE(lmf."newFollows", 0) AS "newFollows"
      FROM "Artist" a
      LEFT JOIN LastMonthFollows lmf
        ON a."ArtistID" = lmf."ArtistID"
      ORDER BY lmf."newFollows" DESC NULLS LAST
      LIMIT 1;

    `);
  },

  // 10. List all songs released in last 6 months
  async getRecentReleasedSongs() {
    return await db.execute(sql`
      SELECT 
        "SongID" as "songId", 
        "Title" as "title", 
        "ReleaseDate" as "releaseDate", 
        "Genre" as "genre", 
        "Language" as "language"
      FROM "Song"
      WHERE "ReleaseDate" >= CURRENT_DATE - INTERVAL '6 months'
      ORDER BY "ReleaseDate" DESC
    `);
  },

  // 11. Top played songs of each user in last 1 year
  async getUserTopSongsLastYear() {
    return await db.execute(sql`
      WITH UserSongPlays AS (
        SELECT 
          la."UserID" as "userId",
          la."SongID" as "songId",
          SUM(la."Count") AS "totalListens"
        FROM "ListeningActivity" la
        WHERE la."ActivityDate" >= current_date - interval '1 year'
        GROUP BY la."UserID", la."SongID"
      ),
      RankedUserSongPlays AS (
        SELECT 
          usp.*,
          DENSE_RANK() OVER (
            PARTITION BY usp."userId" 
            ORDER BY usp."totalListens" DESC
          ) AS rn
        FROM UserSongPlays usp
      )
      SELECT 
        u."UserID" as "userId", 
        u."FirstName" as "firstName", 
        u."LastName" as "lastName", 
        s."SongID" as "songId", 
        s."Title" as "title", 
        rup."totalListens"
      FROM RankedUserSongPlays rup
      JOIN "User" u ON rup."userId" = u."UserID"
      JOIN "Song" s ON rup."songId" = s."SongID"
      WHERE rup.rn = 1
      ORDER BY u."UserID", "totalListens" DESC
    `);
  },

  // 12. Total listening time per artist
  async getArtistListeningTimes() {
    return await db.execute(sql`
      SELECT 
        a."ArtistID" as "artistId",
        a."Name" as "name",
        COALESCE(SUM(s."Duration" * la."Count"), 0) AS "totalListeningTime"
      FROM "Artist" a
      LEFT JOIN "SongArtist" sa ON a."ArtistID" = sa."ArtistID"
      LEFT JOIN "Song" s ON sa."SongID" = s."SongID"
      LEFT JOIN "ListeningActivity" la ON s."SongID" = la."SongID"
      GROUP BY a."ArtistID", a."Name"
      ORDER BY "totalListeningTime" DESC
    `);
  },

  // 13. Top 5 songs in most playlists
  async getMostPlaylistedSongs() {
    return await db.execute(sql`
      SELECT 
        s."SongID" as "songId", 
        s."Title" as "title", 
        COUNT(ps."PlaylistID") AS "playlistCount"
      FROM "Song" s
      JOIN "PlaylistSong" ps ON s."SongID" = ps."SongID"
      GROUP BY s."SongID", s."Title"
      ORDER BY "playlistCount" DESC
      LIMIT 5
    `);
  }
};