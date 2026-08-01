const { Client } = require('pg');

async function checkAndCreateDb() {
  const client = new Client({
    connectionString: 'postgresql://postgres:appa%40220873@localhost:5432/postgres'
  });

  try {
    await client.connect();
    const res = await client.query("SELECT 1 FROM pg_database WHERE datname = 'franchiseAIDB'");
    if (res.rowCount === 0) {
      console.log('Creating database franchiseAIDB...');
      await client.query('CREATE DATABASE "franchiseAIDB"');
      console.log('Database franchiseAIDB created successfully!');
    } else {
      console.log('Database franchiseAIDB already exists!');
    }
  } catch (err) {
    console.error('Error creating database:', err);
  } finally {
    await client.end();
  }
}

checkAndCreateDb();
