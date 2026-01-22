const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mysql = require('mysql2/promise');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'your_secret_key_change_in_production';

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Serve static files (HTML, CSS, JS)
app.use(express.static(__dirname));

// MySQL Connection Pool (initially without database)
let pool;

// Initialize Database
async function initializeDatabase() {
    try {
        // Create temporary connection to MySQL without specifying database
        const tempConn = await mysql.createConnection({
            host: process.env.DB_HOST || 'localhost',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || ''
        });
        
        // Create database if not exists
        await tempConn.execute(`CREATE DATABASE IF NOT EXISTS login_db`);
        console.log('Database login_db created or already exists');
        
        // Close temporary connection
        await tempConn.end();
        
        // Now create the pool with the database
        pool = mysql.createPool({
            host: process.env.DB_HOST || 'localhost',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || '',
            database: process.env.DB_NAME || 'login_db',
            waitForConnections: true,
            connectionLimit: 10,
            queueLimit: 0
        });
        
        // Create users table
        const conn = await pool.getConnection();
        await conn.execute(`
            CREATE TABLE IF NOT EXISTS users (
                id INT PRIMARY KEY AUTO_INCREMENT,
                email VARCHAR(255) NOT NULL UNIQUE,
                password VARCHAR(255) NOT NULL,
                firstName VARCHAR(100),
                lastName VARCHAR(100),
                createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            )
        `);
        conn.release();
        
        console.log('Database initialized successfully');
    } catch (error) {
        console.error('Database initialization error:', error);
        process.exit(1);
    }
}

// Routes

// Serve Home page
app.get('/', (req, res) => {
    res.sendFile(__dirname + '/Home.html');
});

// Serve Login page
app.get('/login', (req, res) => {
    res.sendFile(__dirname + '/Login.html');
});

// Serve Signup page
app.get('/signup', (req, res) => {
    res.sendFile(__dirname + '/Signup.html');
});

// Serve Offline page
app.get('/offline', (req, res) => {
    res.sendFile(__dirname + '/Offline.html');
});

// Register Route
app.post('/api/register', async (req, res) => {
    try {
        const { email, password, firstName, lastName } = req.body;

        // Validation
        if (!email || !password) {
            return res.status(400).json({ message: 'Email and password are required' });
        }

        if (password.length < 6) {
            return res.status(400).json({ message: 'Password must be at least 6 characters' });
        }

        const connection = await pool.getConnection();

        // Check if user exists
        const [existingUser] = await connection.query(
            'SELECT * FROM login_db.users WHERE email = ?',
            [email]
        );

        if (existingUser.length > 0) {
            connection.release();
            return res.status(400).json({ message: 'User already exists' });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Insert user
        await connection.query(
            'INSERT INTO login_db.users (email, password, firstName, lastName) VALUES (?, ?, ?, ?)',
            [email, hashedPassword, firstName || '', lastName || '']
        );

        connection.release();

        res.status(201).json({ message: 'User registered successfully' });
    } catch (error) {
        console.error('Register error:', error);
        res.status(500).json({ message: 'Server error during registration' });
    }
});

// Login Route
app.post('/api/login', async (req, res) => {
    try {
        const { email, password, rememberMe } = req.body;

        // Validation
        if (!email || !password) {
            return res.status(400).json({ message: 'Email and password are required' });
        }

        const connection = await pool.getConnection();

        // Find user
        const [users] = await connection.query(
            'SELECT * FROM login_db.users WHERE email = ?',
            [email]
        );

        if (users.length === 0) {
            connection.release();
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        const user = users[0];

        // Compare passwords
        const passwordMatch = await bcrypt.compare(password, user.password);

        if (!passwordMatch) {
            connection.release();
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        connection.release();

        // Generate JWT Token
        const token = jwt.sign(
            { 
                userId: user.id, 
                email: user.email,
                firstName: user.firstName,
                lastName: user.lastName
            },
            JWT_SECRET,
            { expiresIn: rememberMe ? '30d' : '7d' }
        );

        res.status(200).json({
            message: 'Login successful',
            token: token,
            user: {
                id: user.id,
                email: user.email,
                firstName: user.firstName,
                lastName: user.lastName
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ message: 'Server error during login' });
    }
});

// Verify Token Route
app.get('/api/verify', (req, res) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];

        if (!token) {
            return res.status(401).json({ message: 'No token provided' });
        }

        const decoded = jwt.verify(token, JWT_SECRET);
        res.status(200).json({ message: 'Token valid', user: decoded });
    } catch (error) {
        res.status(401).json({ message: 'Invalid token' });
    }
});

// Health Check
app.get('/api/health', (req, res) => {
    res.status(200).json({ message: 'Server is running' });
});

// Start Server
app.listen(PORT, async () => {
    console.log(`Server running on http://localhost:${PORT}`);
    await initializeDatabase();
});
