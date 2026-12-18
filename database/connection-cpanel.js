const mysql = require('mysql2/promise');
const path = require('path');
const { dbConfig } = require(path.resolve(__dirname, '../config'));

// Create connection pool with IPv4 enforcement
const pool = mysql.createPool({
    ...dbConfig,
    host: '127.0.0.1', // Force IPv4
    // family: 4 // Force IPv4
});

// Test database connection
const testConnection = async () => {
    try {
        console.log('🔍 Attempting database connection with:');
        console.log(`   Host: 127.0.0.1:3306 (IPv4)`);
        console.log(`   Database: ${dbConfig.database}`);
        console.log(`   User: ${dbConfig.user}`);

        const connection = await pool.getConnection();
        console.log('✅ Database connected successfully');
        console.log(`   Host: 127.0.0.1:${dbConfig.port}`);
        console.log(`   Database: ${dbConfig.database}`);
        console.log(`   User: ${dbConfig.user}`);
        connection.release();
        return true;
    } catch (error) {
        console.error('❌ Database connection failed:', error.message);
        console.error('   Error code:', error.code);
        console.error('   Error errno:', error.errno);
        console.error('   Error syscall:', error.syscall);
        console.error('   Error address:', error.address);
        console.error('   Error port:', error.port);

        // Provide helpful debugging information
        console.log('\n🔧 Troubleshooting tips:');
        console.log('   1. Check if MySQL server is running');
        console.log('   2. Verify database credentials in config-cpanel.js');
        console.log('   3. Ensure database exists in cPanel');
        console.log('   4. Check database user permissions');
        console.log('   5. For cPanel hosting, use localhost as host');
        console.log('   6. Database name format: username_dbname');
        console.log('   7. User name format: username_dbuser');

        return false;
    }
};

// Initialize database tables
const initializeDatabase = async () => {
    try {
        const connection = await pool.getConnection();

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

        // Add address column if it doesn't exist (for existing tables)
        try {
            await connection.execute('ALTER TABLE users ADD COLUMN address TEXT');
            console.log('✅ Address column added to users table');
        } catch (error) {
            if (error.code === 'ER_DUP_FIELDNAME') {
                console.log('✅ Address column already exists');
            } else {
                console.log('⚠️ Could not add address column:', error.message);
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

            console.log('✅ Admin user created successfully');
            console.log('   Username: admin');
            console.log('   Password: 12345678');
            console.log('   ⚠️  Please change the password after first login!');
        }

        // Create blood banks table
        await connection.execute(`
            CREATE TABLE IF NOT EXISTS blood_banks (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(150) NOT NULL,
                address TEXT NOT NULL,
                city VARCHAR(100),
                state VARCHAR(100),
                phone VARCHAR(20) NOT NULL,
                email VARCHAR(100),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            )
        `);

        // Create blood bank inventory table
        await connection.execute(`
            CREATE TABLE IF NOT EXISTS blood_bank_inventory (
                id INT AUTO_INCREMENT PRIMARY KEY,
                blood_bank_id INT NOT NULL,
                blood_group ENUM('A+','A-','B+','B-','O+','O-','AB+','AB-') NOT NULL,
                quantity INT DEFAULT 0,
                is_available BOOLEAN DEFAULT FALSE,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                UNIQUE KEY unique_bank_group (blood_bank_id, blood_group),
                FOREIGN KEY (blood_bank_id) REFERENCES blood_banks(id) ON DELETE CASCADE
            )
        `);

        // Seed 5 blood banks if empty
        const [bbRows] = await connection.execute('SELECT COUNT(*) as cnt FROM blood_banks');
        if (bbRows[0].cnt === 0) {
            const banks = [
                { name: 'City Blood Bank', address: '12, MG Road, Near Civil Hospital', city: 'Mumbai', state: 'Maharashtra', phone: '022-23456789', email: 'cityblood@gmail.com' },
                { name: 'LifeLine Blood Center', address: '45, Nehru Nagar, Sector 5', city: 'Pune', state: 'Maharashtra', phone: '020-34567890', email: 'lifeline@blood.in' },
                { name: 'RedCross Blood Bank', address: '78, Gandhi Road, Near Railway St', city: 'Nagpur', state: 'Maharashtra', phone: '0712-4567890', email: 'redcross.ngp@gmail.com' },
                { name: 'Jeevan Dhara Blood Bank', address: '23, Tilak Marg, Old City Area', city: 'Nashik', state: 'Maharashtra', phone: '0253-2345678', email: 'jeevandhara@blood.in' },
                { name: 'Sahyadri Blood Centre', address: '56, Station Road, Camp Area', city: 'Aurangabad', state: 'Maharashtra', phone: '0240-3456789', email: 'sahyadri.bb@gmail.com' }
            ];
            const inv = { 'A+': 45, 'A-': 12, 'B+': 38, 'B-': 8, 'O+': 60, 'O-': 15, 'AB+': 22, 'AB-': 5 };
            for (const b of banks) {
                const [r] = await connection.execute(
                    'INSERT INTO blood_banks (name,address,city,state,phone,email) VALUES (?,?,?,?,?,?)',
                    [b.name, b.address, b.city, b.state, b.phone, b.email]
                );
                for (const [grp, qty] of Object.entries(inv)) {
                    await connection.execute(
                        'INSERT INTO blood_bank_inventory (blood_bank_id,blood_group,quantity,is_available) VALUES (?,?,?,?)',
                        [r.insertId, grp, qty, qty > 0 ? 1 : 0]
                    );
                }
            }
            console.log('✅ 5 blood banks seeded successfully');
        }

        connection.release();
        console.log('✅ Database tables initialized successfully');
        return true;
    } catch (error) {
        console.error('❌ Database initialization failed:', error.message);
        return false;
    }
};

module.exports = {
    pool,
    testConnection,
    initializeDatabase
};
