import { randomBytes, scrypt } from 'crypto';
import { promisify } from 'util';
import { Pool } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import ws from 'ws';

// Access environment variables
const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  throw new Error("DATABASE_URL environment variable is not defined");
}

const scryptAsync = promisify(scrypt);

async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64));
  return `${buf.toString("hex")}.${salt}`;
}

async function main() {
  // Configure Neon client
  const pool = new Pool({ connectionString: DATABASE_URL });
  // Create a client
  const client = await pool.connect();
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
        { title: 'Blinding Lights', duration: 200, genre: 'Pop', language: 'English', audioFile: '/uploads/sample1.mp3' },
        { title: 'Save Your Tears', duration: 215, genre: 'Pop', language: 'English', audioFile: '/uploads/sample2.mp3' },
        { title: 'In Your Eyes', duration: 237, genre: 'Pop', language: 'English', audioFile: '/uploads/sample3.mp3' }
      ];
      
      // Create another artist
      const artistInsert2 = await client.query(
        'INSERT INTO "Artist" ("Name", "CountryFrom", "DebutYear") VALUES ($1, $2, $3) RETURNING "ArtistID"',
        ['Diljeet Dosanjh', 'India', 2005]
      );
      const artistId2 = artistInsert2.rows[0].ArtistID;
      console.log(`Created artist with ID: ${artistId2}`);
      
      // Create album for second artist
      const albumInsert2 = await client.query(
        'INSERT INTO "Album" ("Title", "ReleaseYear", "ArtistID") VALUES ($1, $2, $3) RETURNING "AlbumID"',
        ['G.O.A.T', 2020, artistId2]
      );
      const albumId2 = albumInsert2.rows[0].AlbumID;
      console.log(`Created album with ID: ${albumId2}`);
      
      // Create some songs for the second artist
      const songs2 = [
        { title: 'Born to Shine', duration: 180, genre: 'Hip-Hop', language: 'Punjabi', audioFile: '/uploads/sample4.mp3' },
        { title: 'G.O.A.T', duration: 195, genre: 'Hip-Hop', language: 'Punjabi', audioFile: '/uploads/sample5.mp3' },
        { title: 'Clash', duration: 210, genre: 'Hip-Hop', language: 'Punjabi', audioFile: '/uploads/sample6.mp3' }
      ];
      
      for (const song of songs) {
        const songInsert = await client.query(
          'INSERT INTO "Song" ("Title", "Duration", "Genre", "Language", "AudioFile") VALUES ($1, $2, $3, $4, $5) RETURNING "SongID"',
          [song.title, song.duration, song.genre, song.language, song.audioFile]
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
      
      // Add songs for the second artist
      for (const song of songs2) {
        const songInsert = await client.query(
          'INSERT INTO "Song" ("Title", "Duration", "Genre", "Language", "AudioFile") VALUES ($1, $2, $3, $4, $5) RETURNING "SongID"',
          [song.title, song.duration, song.genre, song.language, song.audioFile]
        );
        const songId = songInsert.rows[0].SongID;
        console.log(`Created song "${song.title}" with ID: ${songId}`);
        
        // Link song to album
        await client.query(
          'INSERT INTO "SongAlbum" ("SongID", "AlbumID") VALUES ($1, $2)',
          [songId, albumId2]
        );
        
        // Link song to artist
        await client.query(
          'INSERT INTO "SongArtist" ("SongID", "ArtistID") VALUES ($1, $2)',
          [songId, artistId2]
        );
      }

      
      // Create a regular user
      const normalEmail = 'user@example.com';
      const normalPassword = 'password123';
      const normalPasswordHash = await hashPassword(normalPassword);
      
      const normalUserInsert = await client.query(
        'INSERT INTO "User" ("Email", "FirstName", "LastName", "prmuser") VALUES ($1, $2, $3, $4) RETURNING "UserID"',
        [normalEmail, 'Normal', 'User', false]
      );
      
      const normalUserId = normalUserInsert.rows[0].UserID;
      console.log(`Created normal user with ID: ${normalUserId}`);
      
      // Insert password for normal user
      await client.query(
        'INSERT INTO "Password" ("UserID", "PasswordHash") VALUES ($1, $2)',
        [normalUserId, normalPasswordHash]
      );
      console.log('Added password for normal user');

      
      // Create test student account (from logs)
      const studentEmail = 'parv23374@iiitd.ac.in';
      const studentPassword = 'qwertyuiop';
      const studentPasswordHash = await hashPassword(studentPassword);
      
      const studentUserInsert = await client.query(
        'INSERT INTO "User" ("Email", "FirstName", "LastName", "prmuser") VALUES ($1, $2, $3, $4) RETURNING "UserID"',
        [studentEmail, 'Parv', 'Student', false]
      );
      
      const studentUserId = studentUserInsert.rows[0].UserID;
      console.log(`Created student user with ID: ${studentUserId}`);
      
      // Insert password for student user
      await client.query(
        'INSERT INTO "Password" ("UserID", "PasswordHash") VALUES ($1, $2)',
        [studentUserId, studentPasswordHash]
      );
      console.log('Added password for student user');
      
      
      console.log('Seed completed successfully!');
    } else {
      console.log('Admin user already exists, skipping seed.');
    }
  } catch (error) {
    console.error('Error during seeding:', error);
  } finally {
    // Release the client back to the pool
    client.release();
  }
}

main().catch(console.error);