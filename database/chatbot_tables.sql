-- Chatbot interactions table
CREATE TABLE IF NOT EXISTS chatbot_interactions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    patient_id INT NOT NULL,
    session_id VARCHAR(100) NOT NULL,
    message_type ENUM('user', 'bot', 'system') NOT NULL,
    message TEXT NOT NULL,
    symptoms TEXT,
    suggested_doctors TEXT,
    recommended_doctor_id INT,
    status ENUM('active', 'completed', 'escalated') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (patient_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (recommended_doctor_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Chat messages table for patient-doctor communication
CREATE TABLE IF NOT EXISTS chat_messages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    patient_id INT NOT NULL,
    doctor_id INT NOT NULL,
    sender_type ENUM('patient', 'doctor') NOT NULL,
    message TEXT NOT NULL,
    message_type ENUM('text', 'image', 'file') DEFAULT 'text',
    file_path VARCHAR(500),
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (patient_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (doctor_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Chat sessions table
CREATE TABLE IF NOT EXISTS chat_sessions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    patient_id INT NOT NULL,
    doctor_id INT NOT NULL,
    status ENUM('active', 'closed', 'waiting') DEFAULT 'waiting',
    started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    closed_at TIMESTAMP NULL,
    last_message_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (patient_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (doctor_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Create indexes for chatbot and chat tables
CREATE INDEX IF NOT EXISTS idx_chatbot_patient ON chatbot_interactions(patient_id);
CREATE INDEX IF NOT EXISTS idx_chatbot_session ON chatbot_interactions(session_id);
CREATE INDEX IF NOT EXISTS idx_chatbot_status ON chatbot_interactions(status);
CREATE INDEX IF NOT EXISTS idx_chat_patient ON chat_messages(patient_id);
CREATE INDEX IF NOT EXISTS idx_chat_doctor ON chat_messages(doctor_id);
CREATE INDEX IF NOT EXISTS idx_chat_read ON chat_messages(is_read);
CREATE INDEX IF NOT EXISTS idx_chat_session_patient ON chat_sessions(patient_id);
CREATE INDEX IF NOT EXISTS idx_chat_session_doctor ON chat_sessions(doctor_id);
CREATE INDEX IF NOT EXISTS idx_chat_session_status ON chat_sessions(status);
