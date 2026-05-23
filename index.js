const path = require('path')
const fs = require('fs')

let db = null

function getDb() {
  if (db) return db
  
  try {
    const Database = require('better-sqlite3')
    const dbPath = path.join(process.cwd(), 'vat_records.db')
    db = new Database(dbPath)
    
    db.exec(`
      CREATE TABLE IF NOT EXISTS vat_records (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        quarter TEXT NOT NULL,
        year INTEGER NOT NULL,
        total_sales REAL NOT NULL,
        total_purchases REAL NOT NULL,
        output_vat REAL NOT NULL,
        input_vat REAL NOT NULL,
        net_vat REAL NOT NULL,
        created_at TEXT DEFAULT (datetime('now'))
      )
    `)
    
    return db
  } catch (err) {
    console.warn('SQLite not available, using in-memory storage:', err.message)
    return null
  }
}

// In-memory fallback
const memoryStore = []

function saveRecord(record) {
  const database = getDb()
  if (database) {
    const stmt = database.prepare(`
      INSERT INTO vat_records (quarter, year, total_sales, total_purchases, output_vat, input_vat, net_vat)
      VALUES (@quarter, @year, @total_sales, @total_purchases, @output_vat, @input_vat, @net_vat)
    `)
    const result = stmt.run(record)
    return { id: result.lastInsertRowid, ...record }
  } else {
    const entry = { id: Date.now(), ...record, created_at: new Date().toISOString() }
    memoryStore.push(entry)
    return entry
  }
}

function getRecords() {
  const database = getDb()
  if (database) {
    return database.prepare('SELECT * FROM vat_records ORDER BY created_at DESC LIMIT 50').all()
  }
  return memoryStore.slice().reverse()
}

module.exports = { saveRecord, getRecords }
