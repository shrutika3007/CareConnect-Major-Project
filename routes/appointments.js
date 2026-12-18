const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const { pool } = require('../database/connection-xampp-local');
const { verifyToken, requireDoctor, requirePatient, requireDoctorOrAdmin } = require('../middleware/auth');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: async (req, file, cb) => {
        const uploadDir = path.join(__dirname, '../uploads/appointments');
        try {
            await fs.mkdir(uploadDir, { recursive: true });
            cb(null, uploadDir);
        } catch (error) {
            cb(error);
        }
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, `appointment-${uniqueSuffix}${path.extname(file.originalname)}`);
    }
});

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 10 * 1024 * 1024, // 10MB limit
        files: 5 // Maximum 5 files
    },
    fileFilter: (req, file, cb) => {
        const allowedTypes = ['.pdf', '.jpg', '.jpeg', '.png', '.doc', '.docx'];
        const fileExtension = path.extname(file.originalname).toLowerCase();

        if (allowedTypes.includes(fileExtension)) {
            cb(null, true);
        } else {
            cb(new Error('Invalid file type. Only PDF, JPG, PNG, DOC, DOCX files are allowed.'));
        }
    }
});

// Get available doctors for appointment booking (no auth required)
router.get('/available-doctors', async (req, res) => {
    try {
        const [doctors] = await pool.execute(`
            SELECT id, first_name, last_name, specialization, email, phone, address
            FROM users 
            WHERE role = 'doctor' AND status = 'approved'
            ORDER BY first_name, last_name
        `);

        res.json({
            success: true,
            doctors: doctors.map(doctor => ({
                id: doctor.id,
                name: `${doctor.first_name} ${doctor.last_name}`,
                specialization: doctor.specialization,
                email: doctor.email,
                phone: doctor.phone,
                address: doctor.address
            }))
        });

    } catch (error) {
        console.error('Get available doctors error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Apply authentication middleware to all routes
router.use(verifyToken);

// Get all appointments for a doctor
router.get('/doctor', requireDoctor, async (req, res) => {
    try {
        const doctorId = req.user.id;
        const { status, date } = req.query;


        let query = `
            SELECT a.*, 
                   p.first_name as patient_first_name, 
                   p.last_name as patient_last_name,
                   p.email as patient_email,
                   p.phone as patient_phone
            FROM appointments a
            JOIN users p ON a.patient_id = p.id
            WHERE a.doctor_id = ?
        `;

        const params = [doctorId];

        if (status) {
            query += ' AND a.status = ?';
            params.push(status);
        }

        if (date) {
            query += ' AND a.appointment_date = ?';
            params.push(date);
        }

        query += ' ORDER BY a.appointment_date DESC, a.appointment_time DESC';

        const [appointments] = await pool.execute(query, params);

        // Get files for each appointment
        const appointmentsWithFiles = await Promise.all(appointments.map(async (apt) => {
            const [files] = await pool.execute(
                'SELECT id, original_name, file_type, file_size, uploaded_at FROM appointment_files WHERE appointment_id = ?',
                [apt.id]
            );

            return {
                id: apt.id,
                patientId: apt.patient_id,
                patientName: `${apt.patient_first_name} ${apt.patient_last_name}`,
                patientEmail: apt.patient_email,
                patientPhone: apt.patient_phone,
                appointmentDate: apt.appointment_date,
                appointmentTime: apt.appointment_time,
                appointmentType: apt.appointment_type,
                status: apt.status,
                reason: apt.reason,
                notes: apt.notes,
                createdAt: apt.created_at,
                updatedAt: apt.updated_at,
                files: files
            };
        }));

        res.json({
            success: true,
            appointments: appointmentsWithFiles
        });

    } catch (error) {
        console.error('Get doctor appointments error:', error);

        // If it's a database connection error, provide helpful message
        if (error.code === 'ECONNREFUSED' || error.code === 'ER_ACCESS_DENIED_ERROR') {
            return res.status(500).json({
                success: false,
                message: 'Database connection error. Please run "npm start" instead of "npm run dev-no-db" to use full functionality.'
            });
        }

        res.status(500).json({
            success: false,
            message: 'Internal server error: ' + error.message
        });
    }
});

// Get all appointments for a patient
router.get('/patient', requirePatient, async (req, res) => {
    try {
        const patientId = req.user.id;
        const { status } = req.query;

        let query = `
            SELECT a.*, 
                   d.first_name as doctor_first_name, 
                   d.last_name as doctor_last_name,
                   d.specialization as doctor_specialization
            FROM appointments a
            JOIN users d ON a.doctor_id = d.id
            WHERE a.patient_id = ?
        `;

        const params = [patientId];

        if (status) {
            query += ' AND a.status = ?';
            params.push(status);
        }

        query += ' ORDER BY a.appointment_date DESC, a.appointment_time DESC';

        const [appointments] = await pool.execute(query, params);

        // Get files for each appointment
        const appointmentsWithFiles = await Promise.all(appointments.map(async (apt) => {
            const [files] = await pool.execute(
                'SELECT id, original_name, file_type, file_size, uploaded_at FROM appointment_files WHERE appointment_id = ?',
                [apt.id]
            );

            return {
                id: apt.id,
                doctorId: apt.doctor_id,
                doctorName: `${apt.doctor_first_name} ${apt.doctor_last_name}`,
                doctorSpecialization: apt.doctor_specialization,
                appointmentDate: apt.appointment_date,
                appointmentTime: apt.appointment_time,
                appointmentType: apt.appointment_type,
                status: apt.status,
                reason: apt.reason,
                notes: apt.notes,
                createdAt: apt.created_at,
                updatedAt: apt.updated_at,
                files: files
            };
        }));

        res.json({
            success: true,
            appointments: appointmentsWithFiles
        });

    } catch (error) {
        console.error('❌ Get patient appointments error:', error);
        console.error('Error stack:', error.stack);
        console.error('Error code:', error.code);

        let errorMessage = 'Failed to load appointments';

        if (error.code === 'ER_NO_SUCH_TABLE') {
            errorMessage = 'Database table not found. Please check database setup.';
        } else if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT') {
            errorMessage = 'Database connection failed. Please check server configuration.';
        } else if (error.message) {
            errorMessage = `Error: ${error.message}`;
        }

        res.status(500).json({
            success: false,
            message: errorMessage,
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// Book a new appointment (patient only)
router.post('/book', requirePatient, upload.array('files', 5), async (req, res) => {
    try {
        console.log('📅 Appointment booking request received');
        console.log('Request body:', req.body);
        console.log('Request files:', req.files ? req.files.length : 0);

        // Handle both JSON string and regular form data
        let appointmentData;
        if (req.body.appointmentData) {
            try {
                appointmentData = typeof req.body.appointmentData === 'string'
                    ? JSON.parse(req.body.appointmentData)
                    : req.body.appointmentData;
            } catch (parseError) {
                console.error('Error parsing appointmentData:', parseError);
                // Try direct access
                appointmentData = req.body;
            }
        } else {
            // Use direct form fields
            appointmentData = {
                doctorId: req.body.doctorId || req.body.doctor_id,
                appointmentDate: req.body.appointmentDate || req.body.appointment_date,
                appointmentTime: req.body.appointmentTime || req.body.appointment_time,
                appointmentType: req.body.appointmentType || req.body.appointment_type || 'consultation',
                reason: req.body.reason || req.body.appointmentReason
            };
        }

        const { doctorId, appointmentDate, appointmentTime, appointmentType, reason } = appointmentData;
        const patientId = req.user.id;
        const uploadedFiles = req.files || [];

        console.log('Parsed appointment data:', { doctorId, appointmentDate, appointmentTime, appointmentType, reason, patientId });

        // Validation with detailed error messages
        if (!doctorId) {
            return res.status(400).json({
                success: false,
                message: 'Please select a doctor'
            });
        }

        if (!appointmentDate) {
            return res.status(400).json({
                success: false,
                message: 'Please select an appointment date'
            });
        }

        if (!appointmentTime) {
            return res.status(400).json({
                success: false,
                message: 'Please select an appointment time'
            });
        }

        // Check if doctor exists and is approved
        const [doctors] = await pool.execute(
            'SELECT id, first_name, last_name FROM users WHERE id = ? AND role = ? AND status = ?',
            [doctorId, 'doctor', 'approved']
        );

        if (doctors.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Doctor not found or not approved'
            });
        }

        // Check if appointment slot is available
        const [existingAppointments] = await pool.execute(
            'SELECT id FROM appointments WHERE doctor_id = ? AND appointment_date = ? AND appointment_time = ? AND status != ?',
            [doctorId, appointmentDate, appointmentTime, 'cancelled']
        );

        if (existingAppointments.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'This appointment slot is already booked'
            });
        }

        // Create appointment
        const [result] = await pool.execute(`
            INSERT INTO appointments (patient_id, doctor_id, appointment_date, appointment_time, appointment_type, reason, status)
            VALUES (?, ?, ?, ?, ?, ?, 'scheduled')
        `, [patientId, doctorId, appointmentDate, appointmentTime, appointmentType || 'consultation', reason]);

        const appointmentId = result.insertId;

        // Handle file uploads
        if (uploadedFiles.length > 0) {
            for (const file of uploadedFiles) {
                await pool.execute(`
                    INSERT INTO appointment_files (appointment_id, original_name, file_path, file_type, file_size)
                    VALUES (?, ?, ?, ?, ?)
                `, [appointmentId, file.originalname, file.path, file.mimetype, file.size]);
            }
        }

        // Emit WebSocket event for new appointment booking
        const io = req.app.get('io');
        console.log('🔍 WebSocket io object:', !!io);
        if (io) {
            // Get patient info for notification
            const [patientInfo] = await pool.execute(
                'SELECT first_name, last_name FROM users WHERE id = ?',
                [patientId]
            );

            const patientName = patientInfo.length > 0 ?
                `${patientInfo[0].first_name} ${patientInfo[0].last_name}` : 'Unknown Patient';

            const notificationData = {
                appointmentId: appointmentId,
                patientId: patientId,
                patientName: patientName,
                appointmentDate: appointmentDate,
                appointmentTime: appointmentTime,
                appointmentType: appointmentType || 'consultation',
                reason: reason,
                filesCount: uploadedFiles.length,
                timestamp: new Date().toISOString()
            };

            console.log('📢 WebSocket: Sending notification data:', notificationData);
            console.log('📢 WebSocket: Target room:', `doctor-${doctorId}`);

            // Notify doctor about new appointment
            io.to(`doctor-${doctorId}`).emit('new-appointment-booking', notificationData);

            // Also emit a general notification to all doctors
            io.emit('new-appointment-booking', notificationData);

            console.log(`📢 WebSocket: New appointment booking notification sent to doctor ${doctorId}`);
        } else {
            console.log('❌ WebSocket: io object not found!');
        }

        res.status(201).json({
            success: true,
            message: 'Appointment booked successfully with files',
            appointmentId: appointmentId,
            filesUploaded: uploadedFiles.length
        });

    } catch (error) {
        console.error('❌ Book appointment error:', error);
        console.error('Error stack:', error.stack);

        // Clean up uploaded files if there was an error
        if (req.files) {
            for (const file of req.files) {
                try {
                    await fs.unlink(file.path);
                } catch (unlinkError) {
                    console.error('Error cleaning up file:', unlinkError);
                }
            }
        }

        // Provide more detailed error messages
        let errorMessage = 'Failed to book appointment';

        if (error.code === 'ER_NO_SUCH_TABLE') {
            errorMessage = 'Database table not found. Please run database initialization.';
        } else if (error.code === 'ER_DUP_ENTRY') {
            errorMessage = 'This appointment already exists. Please choose a different time.';
        } else if (error.code === 'ER_NO_REFERENCED_ROW_2') {
            errorMessage = 'Invalid doctor or patient ID. Please refresh and try again.';
        } else if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT') {
            errorMessage = 'Database connection failed. Please check server configuration.';
        } else if (error.message) {
            errorMessage = `Error: ${error.message}`;
        }

        res.status(500).json({
            success: false,
            message: errorMessage,
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// Update appointment status (doctor only)
router.put('/:appointmentId/status', requireDoctor, async (req, res) => {
    try {
        const { appointmentId } = req.params;
        const { status, notes } = req.body;
        const doctorId = req.user.id;

        if (!status) {
            return res.status(400).json({
                success: false,
                message: 'Status is required'
            });
        }


        // Check if appointment exists and belongs to this doctor
        const [appointments] = await pool.execute(
            'SELECT id FROM appointments WHERE id = ? AND doctor_id = ?',
            [appointmentId, doctorId]
        );

        if (appointments.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Appointment not found'
            });
        }

        // Get patient ID for WebSocket notification
        const [appointmentData] = await pool.execute(
            'SELECT patient_id FROM appointments WHERE id = ?',
            [appointmentId]
        );

        // Update appointment
        await pool.execute(
            'UPDATE appointments SET status = ?, notes = ? WHERE id = ?',
            [status, notes || null, appointmentId]
        );

        // Emit WebSocket event for real-time updates
        const io = req.app.get('io');
        if (io && appointmentData.length > 0) {
            const patientId = appointmentData[0].patient_id;

            // Get doctor info for patient notification
            const [doctorInfo] = await pool.execute(
                'SELECT first_name, last_name FROM users WHERE id = ?',
                [doctorId]
            );

            const doctorName = doctorInfo.length > 0 ?
                `Dr. ${doctorInfo[0].first_name} ${doctorInfo[0].last_name}` : 'Doctor';

            // Notify patient about status change
            io.to(`patient-${patientId}`).emit('appointment-status-updated', {
                appointmentId: parseInt(appointmentId),
                newStatus: status,
                doctorId: doctorId,
                doctorName: doctorName,
                timestamp: new Date().toISOString()
            });

            // Also emit general appointment update for doctor dashboard
            io.emit('appointment-updated', {
                appointmentId: parseInt(appointmentId),
                newStatus: status,
                doctorId: doctorId,
                patientId: patientId,
                timestamp: new Date().toISOString()
            });

            console.log(`📢 WebSocket: Appointment ${appointmentId} status updated to ${status} - notifications sent`);
        }

        res.json({
            success: true,
            message: 'Appointment status updated successfully'
        });

    } catch (error) {
        console.error('Update appointment status error:', error);

        // If it's a database connection error, provide helpful message
        if (error.code === 'ECONNREFUSED' || error.code === 'ER_ACCESS_DENIED_ERROR') {
            return res.status(500).json({
                success: false,
                message: 'Database connection error. Please run "npm start" instead of "npm run dev-no-db" to use full functionality.'
            });
        }

        res.status(500).json({
            success: false,
            message: 'Internal server error: ' + error.message
        });
    }
});

// Cancel appointment (patient or doctor)
router.put('/:appointmentId/cancel', async (req, res) => {
    try {
        const { appointmentId } = req.params;
        const userId = req.user.id;
        const userRole = req.user.role;

        // Check if appointment exists and user has permission
        let query = 'SELECT id FROM appointments WHERE id = ? AND (patient_id = ? OR doctor_id = ?)';
        const [appointments] = await pool.execute(query, [appointmentId, userId, userId]);

        if (appointments.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Appointment not found or you do not have permission to cancel it'
            });
        }

        // Update appointment status
        await pool.execute(
            'UPDATE appointments SET status = ? WHERE id = ?',
            ['cancelled', appointmentId]
        );

        res.json({
            success: true,
            message: 'Appointment cancelled successfully'
        });

    } catch (error) {
        console.error('Cancel appointment error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});


// Get appointment statistics for doctor
router.get('/doctor/stats', requireDoctor, async (req, res) => {
    try {
        const doctorId = req.user.id;

        const [stats] = await pool.execute(`
            SELECT 
                COUNT(*) as total_appointments,
                SUM(CASE WHEN status = 'scheduled' THEN 1 ELSE 0 END) as scheduled,
                SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) as confirmed,
                SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed,
                SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled
            FROM appointments 
            WHERE doctor_id = ?
        `, [doctorId]);

        res.json({
            success: true,
            stats: stats[0]
        });

    } catch (error) {
        console.error('Get appointment stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Get appointment files
router.get('/:appointmentId/files', verifyToken, async (req, res) => {
    try {
        const { appointmentId } = req.params;
        const userId = req.user.id;
        const userRole = req.user.role;

        // Verify user has access to this appointment (doctor or patient)
        let query, params;
        if (userRole === 'doctor') {
            query = 'SELECT id FROM appointments WHERE id = ? AND doctor_id = ?';
            params = [appointmentId, userId];
        } else if (userRole === 'patient') {
            query = 'SELECT id FROM appointments WHERE id = ? AND patient_id = ?';
            params = [appointmentId, userId];
        } else {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }

        const [appointments] = await pool.execute(query, params);

        if (appointments.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Appointment not found or access denied'
            });
        }

        const [files] = await pool.execute(
            'SELECT id, original_name, file_type, file_size, uploaded_at FROM appointment_files WHERE appointment_id = ?',
            [appointmentId]
        );

        res.json({
            success: true,
            files: files
        });

    } catch (error) {
        console.error('Get appointment files error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Download appointment file
router.get('/files/:fileId/download', verifyToken, async (req, res) => {
    try {
        const { fileId } = req.params;
        const doctorId = req.user.id;

        console.log(`🔍 Download request - File ID: ${fileId}, Doctor ID: ${doctorId}`);

        // Get file info and verify access
        const [files] = await pool.execute(`
            SELECT af.*, a.doctor_id 
            FROM appointment_files af
            JOIN appointments a ON af.appointment_id = a.id
            WHERE af.id = ? AND a.doctor_id = ?
        `, [fileId, doctorId]);

        console.log(`📁 Files found: ${files.length}`);

        if (files.length === 0) {
            console.log('❌ No files found or access denied');
            return res.status(404).json({
                success: false,
                message: 'File not found or access denied'
            });
        }

        const file = files[0];
        console.log(`📄 File info:`, {
            id: file.id,
            original_name: file.original_name,
            file_path: file.file_path,
            file_size: file.file_size,
            file_type: file.file_type
        });

        // Check if file_path is already absolute or relative
        let filePath;
        if (path.isAbsolute(file.file_path)) {
            // Already absolute path, use as is
            filePath = file.file_path;
        } else {
            // Relative path, join with project root
            filePath = path.join(__dirname, '../', file.file_path);
        }
        console.log(`📂 Full file path: ${filePath}`);

        // Check if file exists
        try {
            await fs.access(filePath);
            console.log('✅ File exists on server');
        } catch (error) {
            console.log('❌ File not found on server:', error.message);
            return res.status(404).json({
                success: false,
                message: 'File not found on server'
            });
        }

        // Set headers for file download
        res.setHeader('Content-Type', file.file_type);
        res.setHeader('Content-Disposition', `attachment; filename="${file.original_name}"`);
        res.setHeader('Content-Length', file.file_size);

        console.log('📤 Starting file download...');

        // Stream the file
        const fileStream = require('fs').createReadStream(filePath);

        fileStream.on('error', (error) => {
            console.error('❌ File stream error:', error);
            if (!res.headersSent) {
                res.status(500).json({
                    success: false,
                    message: 'Error reading file'
                });
            }
        });

        fileStream.pipe(res);

    } catch (error) {
        console.error('❌ Download file error:', error);
        if (!res.headersSent) {
            res.status(500).json({
                success: false,
                message: 'Internal server error'
            });
        }
    }
});

// Download appointment file for patients
router.get('/patient/files/:fileId/download', verifyToken, async (req, res) => {
    try {
        const { fileId } = req.params;
        const patientId = req.user.id;

        console.log(`🔍 Patient download request - File ID: ${fileId}, Patient ID: ${patientId}`);

        // Get file info and verify access for patient
        const [files] = await pool.execute(`
            SELECT af.*, a.patient_id 
            FROM appointment_files af
            JOIN appointments a ON af.appointment_id = a.id
            WHERE af.id = ? AND a.patient_id = ?
        `, [fileId, patientId]);

        console.log(`📁 Patient files found: ${files.length}`);

        if (files.length === 0) {
            console.log('❌ No files found or access denied for patient');
            return res.status(404).json({
                success: false,
                message: 'File not found or access denied'
            });
        }

        const file = files[0];
        console.log(`📄 Patient file info:`, {
            id: file.id,
            original_name: file.original_name,
            file_path: file.file_path,
            file_size: file.file_size,
            file_type: file.file_type
        });

        // Check if file_path is already absolute or relative
        let filePath;
        if (path.isAbsolute(file.file_path)) {
            // Already absolute path, use as is
            filePath = file.file_path;
        } else {
            // Relative path, join with project root
            filePath = path.join(__dirname, '../', file.file_path);
        }
        console.log(`📂 Patient full file path: ${filePath}`);

        // Check if file exists
        try {
            await fs.access(filePath);
            console.log('✅ Patient file exists on server');
        } catch (error) {
            console.log('❌ Patient file not found on server:', error.message);
            return res.status(404).json({
                success: false,
                message: 'File not found on server'
            });
        }

        // Set headers for file download
        res.setHeader('Content-Type', file.file_type);
        res.setHeader('Content-Disposition', `attachment; filename="${file.original_name}"`);
        res.setHeader('Content-Length', file.file_size);

        console.log('📤 Starting patient file download...');

        // Stream the file
        const fileStream = require('fs').createReadStream(filePath);

        fileStream.on('error', (error) => {
            console.error('❌ Patient file stream error:', error);
            if (!res.headersSent) {
                res.status(500).json({
                    success: false,
                    message: 'Error reading file'
                });
            }
        });

        fileStream.pipe(res);

    } catch (error) {
        console.error('❌ Patient download file error:', error);
        if (!res.headersSent) {
            res.status(500).json({
                success: false,
                message: 'Internal server error'
            });
        }
    }
});


module.exports = router;
