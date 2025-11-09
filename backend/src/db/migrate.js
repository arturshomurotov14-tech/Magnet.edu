const fs = require('fs');
const path = require('path');
const db = require('./index');

async function migrate() {
  try {
    console.log('🚀 Database migration boshlandi...');
    
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');
    
    await db.query(schema);
    
    console.log('✅ Database migration muvaffaqiyatli yakunlandi!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Migration xatosi:', error);
    process.exit(1);
  }
}

migrate();
