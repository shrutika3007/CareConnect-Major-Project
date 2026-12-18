const express = require('express');
const { pool } = require('../database/connection-xampp-local');
const { verifyToken, requireDoctor, requirePatient, requireDoctorOrAdmin } = require('../middleware/auth');

const router = express.Router();

// Apply authentication middleware to all routes
router.use(verifyToken);

// Get all patient records for a doctor
router.get('/doctor', requireDoctor, async (req, res) => {
    try {
        const doctorId = req.user.id;
        const { patientId } = req.query;

        let query = `
            SELECT pr.*, 
                   p.first_name as patient_first_name, 
                   p.last_name as patient_last_name,
                   p.email as patient_email,
                   p.phone as patient_phone,
                   a.appointment_date,
                   a.appointment_time
            FROM patient_records pr
            JOIN users p ON pr.patient_id = p.id
            LEFT JOIN appointments a ON pr.appointment_id = a.id
            WHERE pr.doctor_id = ?
        `;

        const params = [doctorId];

        if (patientId) {
            query += ' AND pr.patient_id = ?';
            params.push(patientId);
        }

        query += ' ORDER BY pr.created_at DESC';

        const [records] = await pool.execute(query, params);

        res.json({
            success: true,
            records: records.map(record => ({
                id: record.id,
                patientId: record.patient_id,
                patientName: `${record.patient_first_name} ${record.patient_last_name}`,
                patientEmail: record.patient_email,
                patientPhone: record.patient_phone,
                appointmentDate: record.appointment_date,
                appointmentTime: record.appointment_time,
                diagnosis: record.diagnosis,
                prescription: record.prescription,
                notes: record.notes,
                followUpDate: record.follow_up_date,
                createdAt: record.created_at,
                updatedAt: record.updated_at
            }))
        });

    } catch (error) {
        console.error('Get patient records error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Get patient's own records
router.get('/patient', requirePatient, async (req, res) => {
    try {
        const patientId = req.user.id;

        const [records] = await pool.execute(`
            SELECT pr.*, 
                   d.first_name as doctor_first_name, 
                   d.last_name as doctor_last_name,
                   d.specialization as doctor_specialization,
                   a.appointment_date,
                   a.appointment_time
            FROM patient_records pr
            JOIN users d ON pr.doctor_id = d.id
            LEFT JOIN appointments a ON pr.appointment_id = a.id
            WHERE pr.patient_id = ?
            ORDER BY pr.created_at DESC
        `, [patientId]);

        res.json({
            success: true,
            records: records.map(record => ({
                id: record.id,
                doctorName: `${record.doctor_first_name} ${record.doctor_last_name}`,
                doctorSpecialization: record.doctor_specialization,
                appointmentDate: record.appointment_date,
                appointmentTime: record.appointment_time,
                diagnosis: record.diagnosis,
                prescription: record.prescription,
                notes: record.notes,
                followUpDate: record.follow_up_date,
                createdAt: record.created_at,
                updatedAt: record.updated_at
            }))
        });

    } catch (error) {
        console.error('Get patient records error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Create new patient record (doctor only)
router.post('/create', requireDoctor, async (req, res) => {
    try {
        const { patientId, appointmentId, diagnosis, prescription, notes, followUpDate } = req.body;
        const doctorId = req.user.id;

        // Validation
        if (!patientId || !diagnosis) {
            return res.status(400).json({
                success: false,
                message: 'Patient ID and diagnosis are required'
            });
        }

        // Check if patient exists and is approved
        const [patients] = await pool.execute(
            'SELECT id, first_name, last_name FROM users WHERE id = ? AND role = ? AND status = ?',
            [patientId, 'patient', 'approved']
        );

        if (patients.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Patient not found or not approved'
            });
        }

        // If appointmentId is provided, verify it exists and belongs to this doctor and patient
        if (appointmentId) {
            const [appointments] = await pool.execute(
                'SELECT id FROM appointments WHERE id = ? AND doctor_id = ? AND patient_id = ?',
                [appointmentId, doctorId, patientId]
            );

            if (appointments.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Appointment not found or does not belong to this doctor and patient'
                });
            }
        }

        // Create patient record
        const [result] = await pool.execute(`
            INSERT INTO patient_records (patient_id, doctor_id, appointment_id, diagnosis, prescription, notes, follow_up_date)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `, [patientId, doctorId, appointmentId, diagnosis, prescription, notes, followUpDate]);

        res.status(201).json({
            success: true,
            message: 'Patient record created successfully',
            recordId: result.insertId
        });

    } catch (error) {
        console.error('Create patient record error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Update patient record (doctor only)
router.put('/:recordId', requireDoctor, async (req, res) => {
    try {
        const { recordId } = req.params;
        const { diagnosis, prescription, notes, followUpDate } = req.body;
        const doctorId = req.user.id;

        // Check if record exists and belongs to this doctor
        const [records] = await pool.execute(
            'SELECT id FROM patient_records WHERE id = ? AND doctor_id = ?',
            [recordId, doctorId]
        );

        if (records.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Patient record not found'
            });
        }

        // Update record
        await pool.execute(
            'UPDATE patient_records SET diagnosis = ?, prescription = ?, notes = ?, follow_up_date = ? WHERE id = ?',
            [diagnosis, prescription, notes, followUpDate, recordId]
        );

        res.json({
            success: true,
            message: 'Patient record updated successfully'
        });

    } catch (error) {
        console.error('Update patient record error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Get patients list for doctor
router.get('/doctor/patients', requireDoctor, async (req, res) => {
    try {
        const doctorId = req.user.id;

        const [patients] = await pool.execute(`
            SELECT DISTINCT u.id, u.first_name, u.last_name, u.email, u.phone,
                   COUNT(pr.id) as total_records,
                   MAX(pr.created_at) as last_visit
            FROM users u
            JOIN patient_records pr ON u.id = pr.patient_id
            WHERE pr.doctor_id = ? AND u.role = 'patient' AND u.status = 'approved'
            GROUP BY u.id, u.first_name, u.last_name, u.email, u.phone
            ORDER BY last_visit DESC
        `, [doctorId]);

        res.json({
            success: true,
            patients: patients.map(patient => ({
                id: patient.id,
                name: `${patient.first_name} ${patient.last_name}`,
                email: patient.email,
                phone: patient.phone,
                totalRecords: patient.total_records,
                lastVisit: patient.last_visit
            }))
        });

    } catch (error) {
        console.error('Get doctor patients error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Get patient details for doctor
router.get('/doctor/patient/:patientId', requireDoctor, async (req, res) => {
    try {
        const { patientId } = req.params;
        const doctorId = req.user.id;

        // Get patient basic info
        const [patients] = await pool.execute(
            'SELECT id, first_name, last_name, email, phone, created_at FROM users WHERE id = ? AND role = ? AND status = ?',
            [patientId, 'patient', 'approved']
        );

        if (patients.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Patient not found'
            });
        }

        const patient = patients[0];

        // Get patient's appointments with this doctor
        const [appointments] = await pool.execute(`
            SELECT id, appointment_date, appointment_time, status, reason, notes
            FROM appointments 
            WHERE patient_id = ? AND doctor_id = ?
            ORDER BY appointment_date DESC, appointment_time DESC
        `, [patientId, doctorId]);

        // Get patient's records with this doctor
        const [records] = await pool.execute(`
            SELECT id, diagnosis, prescription, notes, follow_up_date, created_at
            FROM patient_records 
            WHERE patient_id = ? AND doctor_id = ?
            ORDER BY created_at DESC
        `, [patientId, doctorId]);

        res.json({
            success: true,
            patient: {
                id: patient.id,
                name: `${patient.first_name} ${patient.last_name}`,
                email: patient.email,
                phone: patient.phone,
                memberSince: patient.created_at
            },
            appointments: appointments.map(apt => ({
                id: apt.id,
                date: apt.appointment_date,
                time: apt.appointment_time,
                status: apt.status,
                reason: apt.reason,
                notes: apt.notes
            })),
            records: records.map(record => ({
                id: record.id,
                diagnosis: record.diagnosis,
                prescription: record.prescription,
                notes: record.notes,
                followUpDate: record.follow_up_date,
                createdAt: record.created_at
            }))
        });

    } catch (error) {
        console.error('Get patient details error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

module.exports = router;
