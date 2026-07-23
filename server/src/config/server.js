export const port = process.env.PORT || 3001;

export const dbConfig = {
  uri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/web-crm',
  options: {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  },
}
