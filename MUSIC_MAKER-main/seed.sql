-- Create test admin user
INSERT INTO "User" (email, "firstName", "lastName", role, "lastUpdated") 
VALUES ('admin@example.com', 'Admin', 'User', 'admin', NOW())
ON CONFLICT (email) DO NOTHING;

-- Get the user ID
WITH user_id AS (
  SELECT id FROM "User" WHERE email = 'admin@example.com'
)
-- Create password (using a pre-hashed password for 'password123')
INSERT INTO "Password" ("userId", "passwordHash")
SELECT id, '745bed3bda5959cc84ce05e702077d350ad24fba9c2b82e671a3bcdadfe9d6d36e7bb7d0edea73e02be0e49bdd92cd7696debc03a8c324fe10247e0e97a8e7d5.27ec21b72f59e3d08b6d4d8c67129db7'
FROM user_id
ON CONFLICT ("userId") DO NOTHING;

-- Create a sample artist
INSERT INTO "Artist" (name, "imageUrl", bio)
VALUES ('Sample Artist', 'https://example.com/artist.jpg', 'This is a sample artist biography.')
ON CONFLICT (name) DO NOTHING;

-- Get the artist ID
WITH artist_id AS (
  SELECT id FROM "Artist" WHERE name = 'Sample Artist'
)
-- Create a sample album
INSERT INTO "Album" (title, "releaseDate", "coverUrl", "artistId")
SELECT 'Sample Album', '2023-01-01', 'https://example.com/album.jpg', id
FROM artist_id
ON CONFLICT DO NOTHING;

-- Get the album ID
WITH album_id AS (
  SELECT id FROM "Album" WHERE title = 'Sample Album'
)
-- Create a sample song
INSERT INTO "Song" (title, duration, "fileUrl", genre, "releaseDate")
SELECT 'Sample Song', 180, 'https://example.com/song.mp3', 'Pop', '2023-01-01'
FROM album_id
ON CONFLICT DO NOTHING;

-- Link the song to the album
WITH song_id AS (
  SELECT id FROM "Song" WHERE title = 'Sample Song'
),
album_id AS (
  SELECT id FROM "Album" WHERE title = 'Sample Album'
)
INSERT INTO "SongAlbum" ("songId", "albumId")
SELECT song_id.id, album_id.id
FROM song_id, album_id
ON CONFLICT DO NOTHING;

-- Link the song to the artist
WITH song_id AS (
  SELECT id FROM "Song" WHERE title = 'Sample Song'
),
artist_id AS (
  SELECT id FROM "Artist" WHERE name = 'Sample Artist'
)
INSERT INTO "SongArtist" ("songId", "artistId")
SELECT song_id.id, artist_id.id
FROM song_id, artist_id
ON CONFLICT DO NOTHING;

-- Create a sample playlist for the user
WITH user_id AS (
  SELECT id FROM "User" WHERE email = 'admin@example.com'
)
INSERT INTO "Playlist" (name, description, "creationDate", "userId", "imageUrl")
SELECT 'My Favorites', 'A collection of my favorite songs', NOW(), id, 'https://example.com/playlist.jpg'
FROM user_id
ON CONFLICT DO NOTHING;

-- Add the song to the playlist
WITH song_id AS (
  SELECT id FROM "Song" WHERE title = 'Sample Song'
),
playlist_id AS (
  SELECT id FROM "Playlist" WHERE name = 'My Favorites'
)
INSERT INTO "PlaylistSong" ("playlistId", "songId", "dateAdded")
SELECT playlist_id.id, song_id.id, NOW()
FROM playlist_id, song_id
ON CONFLICT DO NOTHING;