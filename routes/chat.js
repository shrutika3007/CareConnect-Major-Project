const express = require('express');
const { pool } = require('../database/connection-xampp-local');
const { verifyToken, requirePatient, requireDoctor } = require('../middleware/auth');

const router = express.Router();

// Get chat sessions for patient
router.get('/sessions', verifyToken, requirePatient, async (req, res) => {
    try {
        const patientId = req.user.id;

        console.log('📜 Loading chat sessions for patient:', patientId);

        const [sessions] = await pool.execute(`
            SELECT 
                cs.id,
                cs.status,
                cs.created_at AS started_at,
                cs.last_message_at,
                d.id AS doctor_id,
                d.first_name AS doctor_first_name,
                d.last_name AS doctor_last_name,
                d.specialization AS doctor_specialization,
                (SELECT COUNT(*) FROM chat_messages WHERE patient_id = cs.patient_id AND doctor_id = cs.doctor_id AND is_read = FALSE AND sender_type = 'doctor') AS unread_count
            FROM chat_sessions cs
            JOIN users d ON cs.doctor_id = d.id
            WHERE cs.patient_id = ?
            ORDER BY cs.last_message_at DESC, cs.created_at DESC
        `, [patientId]);

        console.log(`✅ Found ${sessions.length} chat sessions`);

        res.json({
            success: true,
            sessions: sessions
        });

    } catch (error) {
        console.error('❌ Get chat sessions error:', error);
        console.error('Error stack:', error.stack);

        let errorMessage = 'Failed to get chat sessions';

        if (error.code === 'ER_NO_SUCH_TABLE') {
            errorMessage = 'Database table not found. Please check database setup.';
        } else if (error.message) {
            errorMessage = `Error: ${error.message}`;
        }

        res.status(500).json({
            success: false,
            message: errorMessage
        });
    }
});

// Get chat sessions for doctor
router.get('/doctor/sessions', verifyToken, requireDoctor, async (req, res) => {
    try {
        const doctorId = req.user.id;

        console.log('📜 Loading chat sessions for doctor:', doctorId);

        const [sessions] = await pool.execute(`
            SELECT 
                cs.id,
                cs.status,
                cs.created_at AS started_at,
                cs.last_message_at,
                p.id AS patient_id,
                p.first_name AS patient_first_name,
                p.last_name AS patient_last_name,
                p.phone AS patient_phone,
                (SELECT COUNT(*) FROM chat_messages WHERE patient_id = cs.patient_id AND doctor_id = cs.doctor_id AND is_read = FALSE AND sender_type = 'patient') AS unread_count
            FROM chat_sessions cs
            JOIN users p ON cs.patient_id = p.id
            WHERE cs.doctor_id = ?
            ORDER BY cs.last_message_at DESC, cs.created_at DESC
        `, [doctorId]);

        console.log(`✅ Found ${sessions.length} chat sessions for doctor`);

        res.json({
            success: true,
            sessions: sessions
        });

    } catch (error) {
        console.error('❌ Get doctor chat sessions error:', error);
        console.error('Error stack:', error.stack);

        let errorMessage = 'Failed to get chat sessions';

        if (error.code === 'ER_NO_SUCH_TABLE') {
            errorMessage = 'Database table not found. Please check database setup.';
        } else if (error.message) {
            errorMessage = `Error: ${error.message}`;
        }

        res.status(500).json({
            success: false,
            message: errorMessage
        });
    }
});

// Get chat messages between patient and doctor
router.get('/messages/:doctorId', verifyToken, async (req, res) => {
    try {
        const { doctorId } = req.params;
        const userId = req.user.id;
        const userRole = req.user.role;

        // Verify access
        if (userRole === 'patient') {
            const [sessions] = await pool.execute(
                'SELECT id FROM chat_sessions WHERE patient_id = ? AND doctor_id = ?',
                [userId, doctorId]
            );
            if (sessions.length === 0) {
                return res.status(403).json({
                    success: false,
                    message: 'Access denied'
                });
            }
        } else if (userRole === 'doctor') {
            const [sessions] = await pool.execute(
                'SELECT id FROM chat_sessions WHERE patient_id = ? AND doctor_id = ?',
                [doctorId, userId]
            );
            if (sessions.length === 0) {
                return res.status(403).json({
                    success: false,
                    message: 'Access denied'
                });
            }
        }

        const [messages] = await pool.execute(`
            SELECT 
                id,
                sender_type,
                message,
                message_type,
                file_path,
                is_read,
                created_at
            FROM chat_messages
            WHERE patient_id = ? AND doctor_id = ?
            ORDER BY created_at ASC
        `, [userRole === 'patient' ? userId : doctorId, userRole === 'patient' ? doctorId : userId]);

        // Mark messages as read
        await pool.execute(`
            UPDATE chat_messages 
            SET is_read = TRUE 
            WHERE patient_id = ? AND doctor_id = ? AND sender_type = ?
        `, [
            userRole === 'patient' ? userId : doctorId,
            userRole === 'patient' ? doctorId : userId,
            userRole === 'patient' ? 'doctor' : 'patient'
        ]);

        res.json({
            success: true,
            messages: messages
        });

    } catch (error) {
        console.error('Get chat messages error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get chat messages'
        });
    }
});

// Send message (for chatbot integration)
router.post('/send-message', verifyToken, async (req, res) => {
    try {
        const { doctorId, message, chatSessionId, messageType = 'text' } = req.body;
        const userId = req.user.id;
        const userRole = req.user.role;

        console.log('💬 Send message request:', { doctorId, message, chatSessionId, userId, userRole });

        if (!doctorId || !message) {
            return res.status(400).json({
                success: false,
                message: 'Doctor ID and message are required'
            });
        }

        // Verify user is a patient
        if (userRole !== 'patient') {
            return res.status(403).json({
                success: false,
                message: 'Only patients can send messages through chatbot'
            });
        }

        // Verify or create chat session
        let actualChatSessionId = chatSessionId;
        if (!actualChatSessionId) {
            // Check if session exists
            const [existingSessions] = await pool.execute(
                'SELECT id FROM chat_sessions WHERE patient_id = ? AND doctor_id = ?',
                [userId, doctorId]
            );

            if (existingSessions.length > 0) {
                actualChatSessionId = existingSessions[0].id;
            } else {
                // Create new session
                const [sessionResult] = await pool.execute(`
                    INSERT INTO chat_sessions (patient_id, doctor_id, status)
                    VALUES (?, ?, 'active')
                `, [userId, doctorId]);
                actualChatSessionId = sessionResult.insertId;
                console.log('✅ Created new chat session:', actualChatSessionId);
            }
        }

        // Verify chat session exists
        const [verifySession] = await pool.execute(
            'SELECT id FROM chat_sessions WHERE id = ? AND patient_id = ? AND doctor_id = ?',
            [actualChatSessionId, userId, doctorId]
        );

        if (verifySession.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Chat session not found. Please reconnect to the doctor.'
            });
        }

        // Save message
        console.log('💾 Saving message to database...');
        const [result] = await pool.execute(`
            INSERT INTO chat_messages (patient_id, doctor_id, sender_type, message, message_type)
            VALUES (?, ?, ?, ?, ?)
        `, [userId, doctorId, 'patient', message, messageType]);

        console.log('✅ Message saved with ID:', result.insertId);

        // Update session last message time
        await pool.execute(
            'UPDATE chat_sessions SET last_message_at = NOW(), status = "active" WHERE id = ?',
            [actualChatSessionId]
        );

        // Emit WebSocket event
        const io = req.app.get('io');
        if (io) {
            const messageData = {
                id: result.insertId,
                sender_type: 'patient',
                message: message,
                message_type: messageType,
                is_read: false,
                created_at: new Date().toISOString(),
                patientId: userId,
                doctorId: doctorId
            };

            console.log(`📢 Emitting message to doctor room: doctor-${doctorId}`);
            // Send to doctor only - patient already sees their message in the UI
            io.to(`doctor-${doctorId}`).emit('new-chat-message', messageData);
        } else {
            console.warn('⚠️ WebSocket io object not available');
        }

        res.json({
            success: true,
            message: 'Message sent successfully',
            messageId: result.insertId,
            chatSessionId: actualChatSessionId
        });

    } catch (error) {
        console.error('❌ Send message error:', error);
        console.error('Error stack:', error.stack);

        let errorMessage = 'Failed to send message';

        if (error.code === 'ER_NO_SUCH_TABLE') {
            errorMessage = 'Database table not found. Please check database setup.';
        } else if (error.code === 'ER_NO_REFERENCED_ROW_2') {
            errorMessage = 'Invalid doctor or patient ID. Please refresh and try again.';
        } else if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT') {
            errorMessage = 'Database connection failed. Please check server configuration.';
        } else if (error.message) {
            errorMessage = `Error: ${error.message}`;
        }

        res.status(500).json({
            success: false,
            message: errorMessage
        });
    }
});

// Send message
router.post('/send', verifyToken, async (req, res) => {
    try {
        const { doctorId, message, messageType = 'text' } = req.body;
        const userId = req.user.id;
        const userRole = req.user.role;

        if (!doctorId || !message) {
            return res.status(400).json({
                success: false,
                message: 'Doctor ID and message are required'
            });
        }

        // Verify access and get session
        let sessionId;
        if (userRole === 'patient') {
            const [sessions] = await pool.execute(
                'SELECT id FROM chat_sessions WHERE patient_id = ? AND doctor_id = ?',
                [userId, doctorId]
            );
            if (sessions.length === 0) {
                return res.status(403).json({
                    success: false,
                    message: 'Chat session not found'
                });
            }
            sessionId = sessions[0].id;
        } else if (userRole === 'doctor') {
            const [sessions] = await pool.execute(
                'SELECT id FROM chat_sessions WHERE patient_id = ? AND doctor_id = ?',
                [doctorId, userId]
            );
            if (sessions.length === 0) {
                return res.status(403).json({
                    success: false,
                    message: 'Chat session not found'
                });
            }
            sessionId = sessions[0].id;
        }

        // Determine correct patient and doctor IDs
        let actualPatientId, actualDoctorId;
        if (userRole === 'patient') {
            actualPatientId = userId;
            actualDoctorId = doctorId;
        } else {
            // When doctor sends, doctorId in body is actually the patient ID
            actualPatientId = doctorId;
            actualDoctorId = userId;
        }

        console.log(`💬 Message from ${userRole}:`, {
            senderId: userId,
            actualPatientId,
            actualDoctorId,
            message
        });

        // Save message
        const [result] = await pool.execute(`
            INSERT INTO chat_messages (patient_id, doctor_id, sender_type, message, message_type)
            VALUES (?, ?, ?, ?, ?)
        `, [
            actualPatientId,
            actualDoctorId,
            userRole,
            message,
            messageType
        ]);

        // Update session last message time
        await pool.execute(
            'UPDATE chat_sessions SET last_message_at = NOW() WHERE id = ?',
            [sessionId]
        );

        // Emit WebSocket event
        const io = req.app.get('io');
        if (io) {
            const messageData = {
                id: result.insertId,
                sender_type: userRole,
                message: message,
                message_type: messageType,
                is_read: false,
                created_at: new Date().toISOString()
            };

            // Determine correct room names
            const patientRoom = `patient-${actualPatientId}`;
            const doctorRoom = `doctor-${actualDoctorId}`;

            console.log(`📢 Sending message to patient room: ${patientRoom}`);
            console.log(`📢 Sending message to doctor room: ${doctorRoom}`);
            console.log(`📋 Message from ${userRole} (sender ID: ${userId})`);

            // Only send to the OTHER person, not the sender
            if (userRole === 'patient') {
                // Patient sent message, send to doctor only
                console.log(`📤 Sending to doctor room: ${doctorRoom}`);
                io.to(doctorRoom).emit('new-chat-message', {
                    ...messageData,
                    patientId: actualPatientId,
                    doctorId: actualDoctorId
                });
            } else {
                // Doctor sent message, send to patient only
                console.log(`📤 Sending to patient room: ${patientRoom}`);
                io.to(patientRoom).emit('new-chat-message', {
                    ...messageData,
                    patientId: actualPatientId,
                    doctorId: actualDoctorId
                });
            }
        }

        res.json({
            success: true,
            message: 'Message sent successfully',
            messageId: result.insertId
        });

    } catch (error) {
        console.error('Send message error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to send message'
        });
    }
});

// Close chat session
router.put('/close/:sessionId', verifyToken, async (req, res) => {
    try {
        const { sessionId } = req.params;
        const userId = req.user.id;
        const userRole = req.user.role;

        // Verify access
        const [sessions] = await pool.execute(
            'SELECT id FROM chat_sessions WHERE id = ? AND (patient_id = ? OR doctor_id = ?)',
            [sessionId, userId, userId]
        );

        if (sessions.length === 0) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }

        // Close session
        await pool.execute(
            'UPDATE chat_sessions SET status = "closed", closed_at = NOW() WHERE id = ?',
            [sessionId]
        );

        res.json({
            success: true,
            message: 'Chat session closed'
        });

    } catch (error) {
        console.error('Close chat session error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to close chat session'
        });
    }
});

module.exports = router;
