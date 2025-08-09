import { randomBytes, scrypt } from 'crypto';
import { promisify } from 'util';
import { neon } from '@neondatabase/serverless';
// import { randomBytes, scrypt } from 'crypto';

// Additional code for seeding goes here...
// Access environment variables
const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  throw new Error("DATABASE_URL environment variable is not defined");
}
seed.cjs
const scryptAsync = promisify(scrypt);

async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64));
  return `${buf.toString("hex")}.${salt}`;
}

async function main() {
  // Connect to database
  const client = neon(DATABASE_URL);
  console.log('Connected to database');

  try {
    // Create admin user
    const email = 'admin@example.com';
    const password = 'password123';
    const passwordHash = await hashPassword(password);
    
    // Check if user exists
    const userCheck = await client.query('SELECT * FROM "User" WHERE "Email" = $1', [email]);
    
    if (userCheck.rows.length === 0) {
      console.log('Creating admin user...');
      const userInsert = await client.query(
        'INSERT INTO "User" ("Email", "FirstName", "LastName", "prmuser") VALUES ($1, $2, $3, $4) RETURNING "UserID"',
        [email, 'Admin', 'User', true]
      );
      
      const userId = userInsert.rows[0].UserID;
      console.log(`Created user with ID: ${userId}`);
      
      // Insert password
      await client.query(
        'INSERT INTO "Password" ("UserID", "PasswordHash") VALUES ($1, $2)',
        [userId, passwordHash]
      );
      console.log('Added password for user');
      
      // Create artist
      const artistInsert = await client.query(
        'INSERT INTO "Artist" ("Name", "CountryFrom", "DebutYear") VALUES ($1, $2, $3) RETURNING "ArtistID"',
        ['The Weeknd', 'Canada', 2010]
      );
      const artistId = artistInsert.rows[0].ArtistID;
      console.log(`Created artist with ID: ${artistId}`);
      
      // Create album
      const albumInsert = await client.query(
        'INSERT INTO "Album" ("Title", "ReleaseYear", "ArtistID") VALUES ($1, $2, $3) RETURNING "AlbumID"',
        ['After Hours', 2020, artistId]
      );
      const albumId = albumInsert.rows[0].AlbumID;
      console.log(`Created album with ID: ${albumId}`);
      
      // Create songs
      const songs = [
        { title: 'Blinding Lights', duration: 200, genre: 'Pop', language: 'English' },
        { title: 'Save Your Tears', duration: 215, genre: 'Pop', language: 'English' },
        { title: 'In Your Eyes', duration: 237, genre: 'Pop', language: 'English' }
      ];
      
      for (const song of songs) {
        const songInsert = await client.query(
          'INSERT INTO "Song" ("Title", "Duration", "Genre", "Language") VALUES ($1, $2, $3, $4) RETURNING "SongID"',
          [song.title, song.duration, song.genre, song.language]
        );
        const songId = songInsert.rows[0].SongID;
        console.log(`Created song "${song.title}" with ID: ${songId}`);
        
        // Link song to album
        await client.query(
          'INSERT INTO "SongAlbum" ("SongID", "AlbumID") VALUES ($1, $2)',
          [songId, albumId]
        );
        
        // Link song to artist
        await client.query(
          'INSERT INTO "SongArtist" ("SongID", "ArtistID") VALUES ($1, $2)',
          [songId, artistId]
        );
      }
      
      console.log('Seed completed successfully!');
    } else {
      console.log('Admin user already exists, skipping seed.');
    }
  } catch (error) {
    console.error('Error during seeding:', error);
  }
}

main().catch(console.error);