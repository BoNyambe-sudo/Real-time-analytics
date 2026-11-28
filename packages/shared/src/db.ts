import mongoose from 'mongoose';

let cachedConnection: typeof mongoose | null = null;
let cachedClient: any = null;

export async function getMongoConnection(): Promise<typeof mongoose> {
  if (cachedConnection) {
    return cachedConnection;
  }

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not defined in environment variables');
  }

  const conn = await mongoose.connect(uri);
  console.log('MongoDB connected (shared)');
  cachedConnection = conn;
  return conn;
}

export async function getMongoClient(): Promise<any> {
  if (cachedClient) {
    return cachedClient;
  }
  const conn = await getMongoConnection();
  cachedClient = conn.connection.getClient();
  return cachedClient;
}
