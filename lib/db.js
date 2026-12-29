import mongoose from 'mongoose';

// Reuse the connection across warm serverless invocations.
// Without this, every request opens a new connection and you'll
// hit Atlas's connection limit fast.
let cached = global.__nexthopMongoose;
if (!cached) {
  cached = global.__nexthopMongoose = { conn: null, promise: null };
}

export async function connectDB() {
  if (cached.conn) return cached.conn;

  if (!cached.promise) {
    const uri = process.env.MONGODB_URI;
    console.log('Connecting to MongoDB with URI:', uri);
    if (!uri) {
      throw new Error('MONGODB_URI is not set. Add it to .env (local) or Vercel env vars.');
    }
    cached.promise = mongoose.connect(uri, {
      bufferCommands: false,
      serverSelectionTimeoutMS: 5000,
    });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}
