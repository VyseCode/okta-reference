import mongoose from "mongoose";

const defaultMongoUri = "mongodb://127.0.0.1:27017/okta_ref";

type MongooseCache = {
  connection: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

declare global {
  // eslint-disable-next-line no-var
  var mongooseCache: MongooseCache | undefined;
}

const cached = globalThis.mongooseCache ?? {
  connection: null,
  promise: null,
};

globalThis.mongooseCache = cached;

export async function connectDb() {
  if (cached.connection) return cached.connection;

  if (!cached.promise) {
    const uri = process.env.MONGODB_URI || defaultMongoUri;
    cached.promise = mongoose
      .connect(uri, { serverSelectionTimeoutMS: 5000 })
      .catch((error: unknown) => {
        cached.promise = null;
        throw error;
      });
  }

  cached.connection = await cached.promise;
  return cached.connection;
}

export function getMongoUri() {
  return process.env.MONGODB_URI || defaultMongoUri;
}
