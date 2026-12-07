const { MongoClient } = require('mongodb');

const client = new MongoClient(process.env.MONGODB_URI);
let db;

async function connectMongo() {
    await client.connect();
    db = client.db(process.env.MONGODB_DB || 'gymflow');
    console.log('✅ MongoDB Atlas conectado');
    return db;
}

function getDb() {
    if (!db) throw new Error('MongoDB no está conectado');
    return db;
}

module.exports = { connectMongo, getDb };