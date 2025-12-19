const sqlite3 = require('sqlite3').verbose();

// Create database connection
const db = new sqlite3.Database('./library.db', (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
  } else {
    console.log('Connected to SQLite database.');
    createTables(() => {
      insertInitialData();
    });
  }
});

// Create tables
function createTables(callback) {
  db.run(`
    CREATE TABLE IF NOT EXISTS books (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      issued BOOLEAN DEFAULT FALSE,
      issuedTo TEXT DEFAULT '',
      date TEXT DEFAULT ''
    )
  `, () => {
    db.run(`
      CREATE TABLE IF NOT EXISTS logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        action TEXT NOT NULL,
        bookId INTEGER,
        title TEXT,
        to_person TEXT,
        from_person TEXT,
        date TEXT NOT NULL
      )
    `, callback);
  });
}

// Insert initial data
function insertInitialData() {
  // Check if books table is empty
  db.get("SELECT COUNT(*) as count FROM books", [], (err, row) => {
    if (err) {
      console.error('Error checking books table:', err.message);
      return;
    }
    if (row.count === 0) {
      const initialBooks = [
        { title: 'The God of Small Things', issued: false, issuedTo: '', date: '' },
        { title: 'Midnight\'s Children', issued: false, issuedTo: '', date: '' },
        { title: 'The White Tiger', issued: false, issuedTo: '', date: '' },
      ];

      const stmt = db.prepare("INSERT INTO books (title, issued, issuedTo, date) VALUES (?, ?, ?, ?)");
      initialBooks.forEach(book => {
        stmt.run(book.title, book.issued, book.issuedTo, book.date);
      });
      stmt.finalize();
      console.log('Initial books inserted.');
    }
  });

  // Check if logs table is empty
  db.get("SELECT COUNT(*) as count FROM logs", [], (err, row) => {
    if (err) {
      console.error('Error checking logs table:', err.message);
      return;
    }
    if (row.count === 0) {
      const initialLogs = [
        { action: 'Issued', bookId: 1, title: 'The God of Small Things', to_person: 'Alice Johnson', date: '12/15/2025, 9:30:00 AM' },
        { action: 'Returned', bookId: 2, title: 'Midnight\'s Children', from_person: 'Bob Smith', date: '12/15/2025, 10:45:00 AM' },
        { action: 'Issued', bookId: 3, title: 'The White Tiger', to_person: 'Charlie Brown', date: '12/16/2025, 8:15:00 AM' },
        { action: 'Issued', bookId: 1, title: 'The God of Small Things', to_person: 'Diana Prince', date: '12/16/2025, 11:20:00 AM' },
      ];

      const stmt = db.prepare("INSERT INTO logs (action, bookId, title, to_person, from_person, date) VALUES (?, ?, ?, ?, ?, ?)");
      initialLogs.forEach(log => {
        stmt.run(log.action, log.bookId, log.title, log.to_person || null, log.from_person || null, log.date);
      });
      stmt.finalize();
      console.log('Initial logs inserted.');
    }
  });
}

module.exports = db;
