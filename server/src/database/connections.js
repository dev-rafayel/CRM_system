import mongoose, { mongo } from 'mongoose';
import { dbConfig } from '../config/server.js';

export async function connectToDatabase() {
  try {
    await mongoose.connect(dbConfig.uri);
    console.log('Connected to MongoDB');
  } catch (error) {
    console.error('Failed to connect to MongoDB', error);
    throw error;
  }
}

export async function disconnectFromDatabase() {
  try {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  } catch (error) {
    console.error('Failed to disconnect from MongoDB', error);
    throw error;
  }
}

export async function connectWithRetry() {
  let retries = 5;
  while (retries !== 0) {
    try {
      await connectToDatabase();
      return;
    } catch (error) {
      console.error('Retrying conneciton to MongoDB...');

      retries -= 1;
      if (retries === 0) throw error;

      await new Promise((resolve) => setTimeout(resolve, 5000));
    }
  }
}

export async function checkDatabaseConnection() {
  try {
    const connectionState = mongoose.connection.readyState;
    if (connectionState === 1) {
      console.log('MongoDB is connected');
    } else {
      console.log('MongoDB is not connected');
    }
  } catch (error) {
    console.error('Failed to check MongoDB connection', error);
    throw error;
  }
}
