const mongoose = require('mongoose');
const env = require('./env');

let cached = globalThis._gramaConnectMongoose;
if (!cached) {
  cached = globalThis._gramaConnectMongoose = { conn: null, promise: null };
}

function hasDatabaseInUri(uri) {
  try {
    const withoutQuery = uri.split('?')[0];
    const schemeEnd = withoutQuery.indexOf('://');
    if (schemeEnd === -1) return false;
    const afterHostSlash = withoutQuery.indexOf('/', schemeEnd + 3);
    if (afterHostSlash === -1) return false;
    return withoutQuery.slice(afterHostSlash + 1).trim().length > 0;
  } catch {
    return false;
  }
}

function resolveConnectionTarget(uriOverride) {
  const explicitUri = (
    uriOverride ||
    process.env.MONGODB_URL ||
    process.env.MONGO_URI ||
    env.MONGODB_URL ||
    ''
  ).trim();

  const dbName = (
    process.env.DATABASE_NAME ||
    process.env.MONGO_DB ||
    env.DATABASE_NAME ||
    'CivicLink'
  ).trim();

  if (explicitUri) {
    const options = {};
    if (!hasDatabaseInUri(explicitUri) && dbName) {
      options.dbName = dbName;
    }
    if (explicitUri.startsWith('mongodb+srv://')) {
      options.serverApi = {
        version: '1',
        strict: false,
        deprecationErrors: true,
      };
    }
    return {
      target: explicitUri,
      options,
    };
  }

  const hasStructuredHost = Boolean((process.env.MONGO_HOST || '').trim());
  if (env.isProduction && !hasStructuredHost) {
    const err = new Error(
      'Database configuration missing in production. Set MONGODB_URL (or MONGO_URI) and DATABASE_NAME.'
    );
    err.statusCode = 500;
    throw err;
  }

  const host = (process.env.MONGO_HOST || env.MONGO_HOST || '127.0.0.1').trim();
  const port = Number(process.env.MONGO_PORT || env.MONGO_PORT) || 27017;
  const user = (process.env.MONGO_USER || env.MONGO_USER || '').trim();
  const pass = process.env.MONGO_PASSWORD || env.MONGO_PASSWORD || '';
  const authSource = (process.env.MONGO_AUTH_SOURCE || env.MONGO_AUTH_SOURCE || 'admin').trim();

  const options = { dbName };
  if (user) {
    options.user = user;
    options.pass = pass;
    options.authSource = authSource;
  }

  return {
    target: `mongodb://${host}:${port}`,
    options,
  };
}

async function connectDB(uriOverride) {
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  const { target, options } = resolveConnectionTarget(uriOverride);

  if (!cached.promise) {
    mongoose.set('strictQuery', true);
    cached.promise = mongoose
      .connect(target, {
        bufferCommands: false,
        serverSelectionTimeoutMS: 10000,
        maxPoolSize: 10,
        ...options,
      })
      .then((mongooseInstance) => mongooseInstance)
      .catch((err) => {
        cached.promise = null;
        throw err;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}

module.exports = connectDB;
