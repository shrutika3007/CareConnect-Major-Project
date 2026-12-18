const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { pool } = require('../database/connection-xampp-local');
const { verifyToken, requireDoctor, requirePatient, requireDoctorOrAdmin } = require('../middleware/auth');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const uploadDir = path.join(__dirname, '../uploads/patient-files');
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const fileFilter = (req, file, cb) => {
    // Allow images and PDFs
    const allowedTypes = /jpeg|jpg|png|gif|pdf|doc|docx/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
        return cb(null, true);
    } else {
        cb(new Error('Only images and PDF files are allowed!'));
    }
};

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 10 * 1024 * 1024 // 10MB limit
    },
    fileFilter: fileFilter
});

// Apply authentication middleware to all routes
router.use(verifyToken);

// Upload patient file
router.post('/upload', requirePatient, upload.single('file'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'No file uploaded'
            });
        }

        const { description, category, doctorId, appointmentId } = req.body;
        const patientId = req.user.id;

        // Validate category
        const validCategories = ['blood_report', 'xray', 'scan', 'prescription', 'other'];
        const fileCategory = validCategories.includes(category) ? category : 'other';

        // Insert file record into database
        const [result] = await pool.execute(`
            INSERT INTO patient_files (patient_id, doctor_id, appointment_id, file_name, original_name, file_path, file_type, file_size, description, category)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
            patientId,
            doctorId || null,
            appointmentId || null,
            req.file.filename,
            req.file.originalname,
            req.file.path,
            req.file.mimetype,
            req.file.size,
            description || null,
            fileCategory
        ]);

        res.status(201).json({
            success: true,
            message: 'File uploaded successfully',
            fileId: result.insertId,
            file: {
                id: result.insertId,
                originalName: req.file.originalname,
                fileName: req.file.filename,
                fileType: req.file.mimetype,
                fileSize: req.file.size,
                category: fileCategory,
                description: description,
                uploadedAt: new Date().toISOString()
            }
        });

    } catch (error) {
        console.error('File upload error:', error);

        // Delete uploaded file if database insert fails
        if (req.file && fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
        }

        res.status(500).json({
            success: false,
            message: 'File upload failed: ' + error.message
        });
    }
});

// Get patient's own files
router.get('/patient', requirePatient, async (req, res) => {
    try {
        const patientId = req.user.id;
        const { category } = req.query;

        let query = `
            SELECT pf.*, 
                   d.first_name as doctor_first_name, 
                   d.last_name as doctor_last_name,
                   d.specialization as doctor_specialization
            FROM patient_files pf
            LEFT JOIN users d ON pf.doctor_id = d.id
            WHERE pf.patient_id = ?
        `;

        const params = [patientId];

        if (category) {
            query += ' AND pf.category = ?';
            params.push(category);
        }

        query += ' ORDER BY pf.uploaded_at DESC';

        const [files] = await pool.execute(query, params);

        res.json({
            success: true,
            files: files.map(file => ({
                id: file.id,
                originalName: file.original_name,
                fileName: file.file_name,
                fileType: file.file_type,
                fileSize: file.file_size,
                category: file.category,
                description: file.description,
                doctorName: file.doctor_first_name && file.doctor_last_name ?
                    `${file.doctor_first_name} ${file.doctor_last_name}` : null,
                doctorSpecialization: file.doctor_specialization,
                uploadedAt: file.uploaded_at
            }))
        });

    } catch (error) {
        console.error('Get patient files error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Get files for a specific patient (doctor view)
router.get('/doctor/patient/:patientId', requireDoctor, async (req, res) => {
    try {
        const { patientId } = req.params;
        const doctorId = req.user.id;
        const { category } = req.query;

        // Verify patient exists and is approved
        const [patients] = await pool.execute(
            'SELECT id, first_name, last_name FROM users WHERE id = ? AND role = ? AND status = ?',
            [patientId, 'patient', 'approved']
        );

        if (patients.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Patient not found'
            });
        }

        let query = `
            SELECT pf.*, 
                   p.first_name as patient_first_name, 
                   p.last_name as patient_last_name
            FROM patient_files pf
            JOIN users p ON pf.patient_id = p.id
            WHERE pf.patient_id = ?
        `;

        const params = [patientId];

        if (category) {
            query += ' AND pf.category = ?';
            params.push(category);
        }

        query += ' ORDER BY pf.uploaded_at DESC';

        const [files] = await pool.execute(query, params);

        res.json({
            success: true,
            patient: {
                id: patients[0].id,
                name: `${patients[0].first_name} ${patients[0].last_name}`
            },
            files: files.map(file => ({
                id: file.id,
                originalName: file.original_name,
                fileName: file.file_name,
                fileType: file.file_type,
                fileSize: file.file_size,
                category: file.category,
                description: file.description,
                uploadedAt: file.uploaded_at
            }))
        });

    } catch (error) {
        console.error('Get patient files for doctor error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Download/view file
router.get('/download/:fileId', async (req, res) => {
    try {
        const { fileId } = req.params;
        const userId = req.user.id;
        const userRole = req.user.role;

        // Get file information
        const [files] = await pool.execute(
            'SELECT * FROM patient_files WHERE id = ?',
            [fileId]
        );

        if (files.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'File not found'
            });
        }

        const file = files[0];

        // Check permissions
        if (userRole === 'patient' && file.patient_id !== userId) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }

        if (userRole === 'doctor' && file.doctor_id !== userId && file.patient_id !== userId) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }

        // Check if file exists
        if (!fs.existsSync(file.file_path)) {
            return res.status(404).json({
                success: false,
                message: 'File not found on server'
            });
        }

        // Set appropriate headers
        res.setHeader('Content-Disposition', `inline; filename="${file.original_name}"`);
        res.setHeader('Content-Type', file.file_type);

        // Send file
        res.sendFile(path.resolve(file.file_path));

    } catch (error) {
        console.error('File download error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Delete file
router.delete('/:fileId', async (req, res) => {
    try {
        const { fileId } = req.params;
        const userId = req.user.id;
        const userRole = req.user.role;

        // Get file information
        const [files] = await pool.execute(
            'SELECT * FROM patient_files WHERE id = ?',
            [fileId]
        );

        if (files.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'File not found'
            });
        }

        const file = files[0];

        // Check permissions (only patient can delete their own files)
        if (userRole !== 'patient' || file.patient_id !== userId) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }

        // Delete file from filesystem
        if (fs.existsSync(file.file_path)) {
            fs.unlinkSync(file.file_path);
        }

        // Delete file record from database
        await pool.execute('DELETE FROM patient_files WHERE id = ?', [fileId]);

        res.json({
            success: true,
            message: 'File deleted successfully'
        });

    } catch (error) {
        console.error('File delete error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Get file categories
router.get('/categories', (req, res) => {
    res.json({
        success: true,
        categories: [
            { value: 'blood_report', label: 'Blood Report' },
            { value: 'xray', label: 'X-Ray' },
            { value: 'scan', label: 'Scan (CT, MRI, etc.)' },
            { value: 'prescription', label: 'Prescription' },
            { value: 'other', label: 'Other' }
        ]
    });
});

module.exports = router;
