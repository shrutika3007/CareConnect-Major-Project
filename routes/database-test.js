// Database Test API Routes for cPanel Web Interface
const express = require('express');
const mysql = require('mysql2/promise');
const router = express.Router();

// Test database connection
router.post('/test-db-connection', async (req, res) => {
    try {
        const { host, user, password, database, port } = req.body;
        
        console.log('Testing database connection with:', { host, user, database, port });
        
        const connection = await mysql.createConnection({
            host: host || '127.0.0.1',
            user: user || 'uvmtgikg_doctoruser',
            password: password || 'Doctor@7020',
            database: database || 'uvmtgikg_doctordb',
            port: port || 3306,
            family: 4 // Force IPv4
        });
        
        await connection.end();
        
        res.json({
            success: true,
            message: 'Database connection successful',
            config: { host, user, database, port }
        });
        
    } catch (error) {
        console.error('Database connection test failed:', error);
        res.json({
            success: false,
            message: error.message,
            code: error.code,
            errno: error.errno
        });
    }
});

// Check if tables exist
router.get('/check-tables', async (req, res) => {
    try {
        const connection = await mysql.createConnection({
            host: '127.0.0.1',
            user: 'uvmtgikg_doctoruser',
            password: 'Doctor@7020',
            database: 'uvmtgikg_doctordb',
            port: 3306,
            family: 4
        });
        
        const [tables] = await connection.execute('SHOW TABLES');
        const tableNames = tables.map(table => Object.values(table)[0]);
        
        const requiredTables = ['users', 'appointments', 'patient_records', 'patient_files', 'chat_messages'];
        const missingTables = requiredTables.filter(table => !tableNames.includes(table));
        
        await connection.end();
        
        if (missingTables.length === 0) {
            res.json({
                success: true,
                message: 'All required tables exist',
                tables: tableNames
            });
        } else {
            res.json({
                success: false,
                message: `Missing tables: ${missingTables.join(', ')}`,
                tables: tableNames,
                missing: missingTables
            });
        }
        
    } catch (error) {
        console.error('Table check failed:', error);
        res.json({
            success: false,
            message: error.message,
            code: error.code
        });
    }
});

// Check if admin user exists
router.get('/check-admin', async (req, res) => {
    try {
        const connection = await mysql.createConnection({
            host: '127.0.0.1',
            user: 'uvmtgikg_doctoruser',
            password: 'Doctor@7020',
            database: 'uvmtgikg_doctordb',
            port: 3306,
            family: 4
        });
        
        const [adminUsers] = await connection.execute(
            'SELECT id, username, email, role, status FROM users WHERE role = ?',
            ['admin']
        );
        
        await connection.end();
        
        if (adminUsers.length > 0) {
            res.json({
                success: true,
                message: 'Admin user exists',
                admin: adminUsers[0]
            });
        } else {
            res.json({
                success: false,
                message: 'No admin user found'
            });
        }
        
    } catch (error) {
        console.error('Admin check failed:', error);
        res.json({
            success: false,
            message: error.message,
            code: error.code
        });
    }
});

// Create database tables (if they don't exist)
router.post('/create-tables', async (req, res) => {
    try {
        const connection = await mysql.createConnection({
            host: '127.0.0.1',
            user: 'uvmtgikg_doctoruser',
            password: 'Doctor@7020',
            database: 'uvmtgikg_doctordb',
            port: 3306,
            family: 4
        });
        
        // Create users table
        await connection.execute(`
            CREATE TABLE IF NOT EXISTS users (
                id INT AUTO_INCREMENT PRIMARY KEY,
                username VARCHAR(50) UNIQUE NOT NULL,
                email VARCHAR(100) UNIQUE NOT NULL,
                password VARCHAR(255) NOT NULL,
                role ENUM('admin', 'doctor', 'patient') NOT NULL,
                status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
                first_name VARCHAR(50) NOT NULL,
                last_name VARCHAR(50) NOT NULL,
                phone VARCHAR(20),
                specialization VARCHAR(100),
                license_number VARCHAR(50),
                address TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            )
        `);

        // Create appointments table
        await connection.execute(`
            CREATE TABLE IF NOT EXISTS appointments (
                id INT AUTO_INCREMENT PRIMARY KEY,
                patient_id INT NOT NULL,
                doctor_id INT NOT NULL,
                appointment_date DATE NOT NULL,
                appointment_time TIME NOT NULL,
                status ENUM('scheduled', 'confirmed', 'completed', 'cancelled') DEFAULT 'scheduled',
                reason TEXT,
                notes TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (patient_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (doctor_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `);

        // Create patient records table
        await connection.execute(`
            CREATE TABLE IF NOT EXISTS patient_records (
                id INT AUTO_INCREMENT PRIMARY KEY,
                patient_id INT NOT NULL,
                doctor_id INT NOT NULL,
                appointment_id INT,
                diagnosis TEXT,
                prescription TEXT,
                notes TEXT,
                follow_up_date DATE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (patient_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (doctor_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE SET NULL
            )
        `);

        // Create patient files table
        await connection.execute(`
            CREATE TABLE IF NOT EXISTS patient_files (
                id INT AUTO_INCREMENT PRIMARY KEY,
                patient_id INT NOT NULL,
                doctor_id INT,
                appointment_id INT,
                file_name VARCHAR(255) NOT NULL,
                original_name VARCHAR(255) NOT NULL,
                file_path VARCHAR(500) NOT NULL,
                file_type VARCHAR(100) NOT NULL,
                file_size INT NOT NULL,
                description TEXT,
                category ENUM('blood_report', 'xray', 'scan', 'prescription', 'other') DEFAULT 'other',
                uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (patient_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (doctor_id) REFERENCES users(id) ON DELETE SET NULL,
                FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE SET NULL
            )
        `);

        // Create chat messages table
        await connection.execute(`
            CREATE TABLE IF NOT EXISTS chat_messages (
                id INT AUTO_INCREMENT PRIMARY KEY,
                patient_id INT NOT NULL,
                doctor_id INT NOT NULL,
                sender_type ENUM('patient', 'doctor', 'chatbot') NOT NULL,
                message TEXT NOT NULL,
                timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (patient_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (doctor_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `);

        // Create admin user if not exists
        const [adminExists] = await connection.execute(
            'SELECT id FROM users WHERE username = ? AND role = ?',
            ['admin', 'admin']
        );

        if (adminExists.length === 0) {
            const bcrypt = require('bcryptjs');
            const hashedPassword = await bcrypt.hash('12345678', 10);
            
            await connection.execute(`
                INSERT INTO users (username, email, password, role, status, first_name, last_name)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            `, ['admin', 'admin@botdoctor.aimtechs.in', hashedPassword, 'admin', 'approved', 'System', 'Administrator']);
        }

        await connection.end();
        
        res.json({
            success: true,
            message: 'Database tables created successfully',
            tables: ['users', 'appointments', 'patient_records', 'patient_files', 'chat_messages']
        });
        
    } catch (error) {
        console.error('Table creation failed:', error);
        res.json({
            success: false,
            message: error.message,
            code: error.code
        });
    }
});

module.exports = router;
