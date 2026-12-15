/**
 * Migration script for SMART MongoDB schemas.
 * Uses the `migrate-mongo` package to version-controlled schema updates.
 *
 * Usage (via npm script):
 *   npx ts-node scripts/migrate-mongo.ts --help
 *
 * Or run a specific migration:
 *   npx migrate-mongo --config ./migrate-mongo.config.ts up
 */

import mongoose from "mongoose";
import { up as migrateUp, down as migrateDown } from "migrate-mongo";

// Define the current migration version.
// This should be bumped every time a new migration file is added.
// The initial value is 0 (no migrations applied yet).
const CURRENT_MIGRATION_VERSION = 0;

// Migration definitions.
// Each migration is a function that takes the mongoose connection and
// performs the schema change. The version number key indicates the order.
const migrations: Record<number, () => Promise<void>> = {
  // Migration 1: Add testWindow field to ForecastRun model
  1: async () => {
    // Note: In a real project, you would add the field to the schema definition
    // and then run this migration to backfill existing documents.
    // For this project, we document the intent.
    console.log("Migration 1: Document intent to add testWindow field to ForecastRun");
  },

  // Migration 2: Add sentimentCoverage field to ForecastRun model
  2: async () => {
    console.log("Migration 2: Document intent to add sentimentCoverage field to ForecastRun");
  },

  // Migration 3: Add selection field to ForecastRun model
  3: async () => {
    console.log("Migration 3: Document intent to add selection field to ForecastRun");
  },
};

// Run all up migrations that haven't been applied yet.
// In practice, migrate-mongo tracks which migrations have run in a collection.
async function runMigrations(connection: mongoose.Connection) {
  const db = connection.db;

  // Check which migrations have already been applied.
  // migrate-mongo uses a `migrations` collection to track this.
  const applied: number[] = await db
    .collection("migrations")
    .find()
    .sort({ version: 1 })
    .map((doc) => doc.version);

  console.log("Applied migrations:", applied);

  // Run any new migrations.
  for (let v = 1; v <= CURRENT_MIGRATION_VERSION; v++) {
    if (!applied.includes(v)) {
      console.log(`Running migration ${v}...`);
      await migrations[v]();
      // Record that this migration was applied.
      await db.collection("migrations").insertOne({ version: v, appliedAt: new Date() });
      console.log(`Migration ${v} completed.`);
    }
  }
}

// Export for use by migrate-mongo CLI or custom scripts.
export { runMigrations, CURRENT_MIGRATION_VERSION, migrations };

// If run directly, apply migrations.
if (require.main === module) {
  const uri = process.env.MONGODB_URI || "mongodb://localhost:27017/smart";
  mongoose
    .connect(uri)
    .then((conn) => runMigrations(conn))
      .then(() => {
        console.log("All migrations complete.");
        process.exit(0);
      })
      .catch((err) => {
        console.error("Migration failed:", err);
        process.exit(1);
      });
}
