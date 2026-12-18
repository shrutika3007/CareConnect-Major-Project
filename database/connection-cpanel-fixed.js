const mysql = require('mysql2/promise');
const path = require('path');
const { dbConfig } = require(path.resolve(__dirname, '../config-cpanel-fixed'));

// Create connection pool for cPanel
const pool = mysql.createPool(dbConfig);

// Test database connection
const testConnection = async () => {
    try {
        console.log('🔍 Attempting cPanel database connection:');
        console.log(`   Host: ${dbConfig.host}:${dbConfig.port}`);
        console.log(`   Database: ${dbConfig.database}`);
        console.log(`   User: ${dbConfig.user}`);
        
        const connection = await pool.getConnection();
        console.log('✅ cPanel Database connected successfully');
        console.log(`   Host: ${dbConfig.host}:${dbConfig.port}`);
        console.log(`   Database: ${dbConfig.database}`);
        console.log(`   User: ${dbConfig.user}`);
        connection.release();
        return true;
    } catch (error) {
        console.error('❌ cPanel Database connection failed:', error.message);
        console.error('   Error code:', error.code);
        console.error('   Error errno:', error.errno);
        
        console.log('\n🔧 cPanel troubleshooting tips:');
        console.log('   1. Verify database credentials in phpMyAdmin');
        console.log('   2. Check if the database user has proper permissions');
        console.log('   3. Ensure the database exists');
        console.log('   4. Check cPanel MySQL user access');
        console.log('   5. Verify host is 127.0.0.1 (not localhost)');
        
        return false;
    }
};

// Initialize database tables
const initializeDatabase = async () => {
    try {
        const connection = await pool.getConnection();
        
        // Create all necessary tables...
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

        // Add address column if it doesn't exist
        try {
            await connection.execute('ALTER TABLE users ADD COLUMN address TEXT');
            console.log('✅ Address column added to users table');
        } catch (error) {
            if (error.code === 'ER_DUP_FIELDNAME') {
                console.log('✅ Address column already exists');
            }
        }

        // Create appointments table
        await connection.execute(`
            CREATE TABLE IF NOT EXISTS appointments (
                id INT AUTO_INCREMENT PRIMARY KEY,
                patient_id INT NOT NULL,
                doctor_id INT NOT NULL,
                appointment_date DATE NOT NULL,
                appointment_time TIME NOT NULL,
                appointment_type ENUM('consultation', 'follow-up', 'emergency', 'routine') DEFAULT 'consultation',
                status ENUM('scheduled', 'confirmed', 'completed', 'cancelled') DEFAULT 'scheduled',
                reason TEXT,
                notes TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (patient_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (doctor_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `);
        
        // Add appointment_type column if it doesn't exist (for existing tables)
        try {
            await connection.execute(`
                ALTER TABLE appointments 
                ADD COLUMN appointment_type ENUM('consultation', 'follow-up', 'emergency', 'routine') DEFAULT 'consultation'
            `);
            console.log('✅ appointment_type column added to appointments table');
        } catch (error) {
            if (error.code === 'ER_DUP_FIELDNAME') {
                console.log('✅ appointment_type column already exists');
            } else {
                console.log('⚠️ Could not add appointment_type column:', error.message);
            }
        }

        // Create appointment files table
        await connection.execute(`
            CREATE TABLE IF NOT EXISTS appointment_files (
                id INT AUTO_INCREMENT PRIMARY KEY,
                appointment_id INT NOT NULL,
                original_name VARCHAR(255) NOT NULL,
                file_path VARCHAR(500) NOT NULL,
                file_type VARCHAR(100) NOT NULL,
                file_size INT NOT NULL,
                uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE CASCADE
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
                message_type ENUM('text', 'file', 'image') DEFAULT 'text',
                file_path VARCHAR(500),
                is_read BOOLEAN DEFAULT FALSE,
                timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (patient_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (doctor_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `);
        
        // Add message_type column if it doesn't exist (for existing tables)
        try {
            await connection.execute(`
                ALTER TABLE chat_messages 
                ADD COLUMN message_type ENUM('text', 'file', 'image') DEFAULT 'text'
            `);
            console.log('✅ message_type column added to chat_messages table');
        } catch (error) {
            if (error.code === 'ER_DUP_FIELDNAME') {
                console.log('✅ message_type column already exists in chat_messages table');
            } else {
                console.log('⚠️ Could not add message_type column:', error.message);
            }
        }
        
        // Add file_path column if it doesn't exist (for existing tables)
        try {
            await connection.execute(`
                ALTER TABLE chat_messages 
                ADD COLUMN file_path VARCHAR(500)
            `);
            console.log('✅ file_path column added to chat_messages table');
        } catch (error) {
            if (error.code === 'ER_DUP_FIELDNAME') {
                console.log('✅ file_path column already exists in chat_messages table');
            } else {
                console.log('⚠️ Could not add file_path column:', error.message);
            }
        }
        
        // Add is_read column if it doesn't exist (for existing tables)
        try {
            await connection.execute(`
                ALTER TABLE chat_messages 
                ADD COLUMN is_read BOOLEAN DEFAULT FALSE
            `);
            console.log('✅ is_read column added to chat_messages table');
        } catch (error) {
            if (error.code === 'ER_DUP_FIELDNAME') {
                console.log('✅ is_read column already exists in chat_messages table');
            } else {
                console.log('⚠️ Could not add is_read column:', error.message);
            }
        }

        // Create chatbot interactions table
        await connection.execute(`
            CREATE TABLE IF NOT EXISTS chatbot_interactions (
                id INT AUTO_INCREMENT PRIMARY KEY,
                patient_id INT NOT NULL,
                session_id VARCHAR(100) NOT NULL,
                message_type ENUM('user', 'bot', 'system') NOT NULL,
                message TEXT NOT NULL,
                symptoms TEXT,
                suggested_doctors JSON,
                recommended_doctor_id INT,
                status ENUM('active', 'escalated', 'closed') DEFAULT 'active',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (patient_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (recommended_doctor_id) REFERENCES users(id) ON DELETE SET NULL
            )
        `);

        // Create chat sessions table
        await connection.execute(`
            CREATE TABLE IF NOT EXISTS chat_sessions (
                id INT AUTO_INCREMENT PRIMARY KEY,
                patient_id INT NOT NULL,
                doctor_id INT NOT NULL,
                status ENUM('waiting', 'active', 'closed') DEFAULT 'waiting',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                last_message_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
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
            
            console.log('✅ Admin user created');
        }

        connection.release();
        console.log('✅ cPanel Database tables initialized');
        return true;
    } catch (error) {
        console.error('❌ cPanel Database initialization failed:', error.message);
        return false;
    }
};

module.exports = {
    pool,
    testConnection,
    initializeDatabase
};
