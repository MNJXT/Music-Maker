import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "@shared/schema";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL environment variable is not defined");
}

// Create postgres client
const queryClient = postgres(process.env.DATABASE_URL);

// Create drizzle database instance
export const db = drizzle(queryClient, { schema });
