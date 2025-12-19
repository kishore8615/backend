const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./database');

const app = express();
const PORT = 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Routes

// Get all books
app.get('/api/books', (req, res) => {
  db.all("SELECT * FROM books", [], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

// Add a new book
app.post('/api/books', (req, res) => {
  const { title } = req.body;
  if (!title) {
    return res.status(400).json({ error: 'Title is required' });
  }
  db.run("INSERT INTO books (title, issued, issuedTo, date) VALUES (?, FALSE, '', '')", [title], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ id: this.lastID, title, issued: false, issuedTo: '', date: '' });
  });
});

// Update a book (for editing title)
app.put('/api/books/:id', (req, res) => {
  const { id } = req.params;
  const { title } = req.body;
  if (!title) {
    return res.status(400).json({ error: 'Title is required' });
  }
  db.run("UPDATE books SET title = ? WHERE id = ?", [title, id], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Book not found' });
    }
    res.json({ message: 'Book updated successfully' });
  });
});

// Delete a book
app.delete('/api/books/:id', (req, res) => {
  const { id } = req.params;
  db.run("DELETE FROM books WHERE id = ?", [id], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Book not found' });
    }
    res.json({ message: 'Book deleted successfully' });
  });
});

// Issue a book
app.post('/api/books/:id/issue', (req, res) => {
  const { id } = req.params;
  const { name } = req.body;
  if (!name) {
    return res.status(400).json({ error: 'Name is required' });
  }
  const now = new Date().toLocaleString();
  db.run("UPDATE books SET issued = TRUE, issuedTo = ?, date = ? WHERE id = ?", [name, now, id], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Book not found' });
    }
    // Get book title for log
    db.get("SELECT title FROM books WHERE id = ?", [id], (err, row) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      // Add log entry
      db.run("INSERT INTO logs (action, bookId, title, to_person, date) VALUES (?, ?, ?, ?, ?)", ['Issued', id, row.title, name, now], function(err) {
        if (err) {
          return res.status(500).json({ error: err.message });
        }
        res.json({ message: 'Book issued successfully' });
      });
    });
  });
});

// Return a book
app.post('/api/books/:id/return', (req, res) => {
  const { id } = req.params;
  const now = new Date().toLocaleString();
  // Get current book info
  db.get("SELECT title, issuedTo FROM books WHERE id = ?", [id], (err, row) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (!row) {
      return res.status(404).json({ error: 'Book not found' });
    }
    if (!row.issuedTo) {
      return res.status(400).json({ error: 'Book is not issued' });
    }
    // Update book
    db.run("UPDATE books SET issued = FALSE, issuedTo = '', date = '' WHERE id = ?", [id], function(err) {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      // Add log entry
      db.run("INSERT INTO logs (action, bookId, title, from_person, date) VALUES (?, ?, ?, ?, ?)", ['Returned', id, row.title, row.issuedTo, now], function(err) {
        if (err) {
          return res.status(500).json({ error: err.message });
        }
        res.json({ message: 'Book returned successfully' });
      });
    });
  });
});

// Get all logs
app.get('/api/logs', (req, res) => {
  db.all("SELECT * FROM logs ORDER BY date DESC", [], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

// Clear all logs
app.delete('/api/logs', (req, res) => {
  db.run("DELETE FROM logs", [], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ message: 'All logs cleared successfully' });
  });
});

// Clear all books and logs
app.delete('/api/books', (req, res) => {
  db.run("DELETE FROM logs", [], (err) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    db.run("DELETE FROM books", [], function(err) {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      res.json({ message: 'All books and logs cleared successfully' });
    });
  });
});

// API-only server, no catch-all for frontend

// Start server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
