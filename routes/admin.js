const express = require('express');
const { pool } = require('../database/connection-xampp-local');
const { verifyToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Apply authentication middleware to all admin routes
router.use(verifyToken);
router.use(requireAdmin);

// Get all pending users
router.get('/pending-users', async (req, res) => {
    try {
        const [users] = await pool.execute(`
            SELECT id, username, email, role, status, first_name, last_name, phone, 
                   specialization, license_number, created_at
            FROM users 
            WHERE status = 'pending' AND role != 'admin'
            ORDER BY created_at DESC
        `);

        res.json({
            success: true,
            users: users.map(user => ({
                id: user.id,
                username: user.username,
                email: user.email,
                role: user.role,
                status: user.status,
                firstName: user.first_name,
                lastName: user.last_name,
                phone: user.phone,
                specialization: user.specialization,
                licenseNumber: user.license_number,
                createdAt: user.created_at
            }))
        });

    } catch (error) {
        console.error('Get pending users error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Get all users (approved and rejected)
router.get('/all-users', async (req, res) => {
    try {
        const [users] = await pool.execute(`
            SELECT id, username, email, role, status, first_name, last_name, phone, 
                   specialization, license_number, created_at, updated_at
            FROM users 
            WHERE role != 'admin'
            ORDER BY created_at DESC
        `);

        res.json({
            success: true,
            users: users.map(user => ({
                id: user.id,
                username: user.username,
                email: user.email,
                role: user.role,
                status: user.status,
                firstName: user.first_name,
                lastName: user.last_name,
                phone: user.phone,
                specialization: user.specialization,
                licenseNumber: user.license_number,
                createdAt: user.created_at,
                updatedAt: user.updated_at
            }))
        });

    } catch (error) {
        console.error('Get all users error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Approve user
router.put('/approve-user/:userId', async (req, res) => {
    try {
        const { userId } = req.params;

        // Check if user exists
        const [users] = await pool.execute(
            'SELECT id, username, role FROM users WHERE id = ? AND role != ?',
            [userId, 'admin']
        );

        if (users.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Update user status
        await pool.execute(
            'UPDATE users SET status = ? WHERE id = ?',
            ['approved', userId]
        );

        res.json({
            success: true,
            message: `User ${users[0].username} has been approved successfully`
        });

    } catch (error) {
        console.error('Approve user error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Reject user
router.put('/reject-user/:userId', async (req, res) => {
    try {
        const { userId } = req.params;

        // Check if user exists
        const [users] = await pool.execute(
            'SELECT id, username, role FROM users WHERE id = ? AND role != ?',
            [userId, 'admin']
        );

        if (users.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Update user status
        await pool.execute(
            'UPDATE users SET status = ? WHERE id = ?',
            ['rejected', userId]
        );

        res.json({
            success: true,
            message: `User ${users[0].username} has been rejected`
        });

    } catch (error) {
        console.error('Reject user error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Delete user
router.delete('/delete-user/:userId', async (req, res) => {
    try {
        const { userId } = req.params;

        // Check if user exists and is not admin
        const [users] = await pool.execute(
            'SELECT id, username, role FROM users WHERE id = ? AND role != ?',
            [userId, 'admin']
        );

        if (users.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Delete user
        await pool.execute('DELETE FROM users WHERE id = ?', [userId]);

        res.json({
            success: true,
            message: `User ${users[0].username} has been deleted successfully`
        });

    } catch (error) {
        console.error('Delete user error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Get dashboard statistics
router.get('/dashboard-stats', async (req, res) => {
    try {
        // Get counts for different user types and statuses
        const [pendingCount] = await pool.execute(
            'SELECT COUNT(*) as count FROM users WHERE status = ? AND role != ?',
            ['pending', 'admin']
        );

        const [approvedDoctors] = await pool.execute(
            'SELECT COUNT(*) as count FROM users WHERE role = ? AND status = ?',
            ['doctor', 'approved']
        );

        const [approvedPatients] = await pool.execute(
            'SELECT COUNT(*) as count FROM users WHERE role = ? AND status = ?',
            ['patient', 'approved']
        );

        const [rejectedCount] = await pool.execute(
            'SELECT COUNT(*) as count FROM users WHERE status = ? AND role != ?',
            ['rejected', 'admin']
        );

        res.json({
            success: true,
            stats: {
                pendingUsers: pendingCount[0].count,
                approvedDoctors: approvedDoctors[0].count,
                approvedPatients: approvedPatients[0].count,
                rejectedUsers: rejectedCount[0].count
            }
        });

    } catch (error) {
        console.error('Dashboard stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Bulk approve users
router.put('/bulk-approve', async (req, res) => {
    try {
        const { userIds } = req.body;

        if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'User IDs array is required'
            });
        }

        // Update multiple users
        const placeholders = userIds.map(() => '?').join(',');
        await pool.execute(
            `UPDATE users SET status = 'approved' WHERE id IN (${placeholders}) AND role != 'admin'`,
            userIds
        );

        res.json({
            success: true,
            message: `${userIds.length} users have been approved successfully`
        });

    } catch (error) {
        console.error('Bulk approve error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Bulk reject users
router.put('/bulk-reject', async (req, res) => {
    try {
        const { userIds } = req.body;

        if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'User IDs array is required'
            });
        }

        // Update multiple users
        const placeholders = userIds.map(() => '?').join(',');
        await pool.execute(
            `UPDATE users SET status = 'rejected' WHERE id IN (${placeholders}) AND role != 'admin'`,
            userIds
        );

        res.json({
            success: true,
            message: `${userIds.length} users have been rejected`
        });

    } catch (error) {
        console.error('Bulk reject error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

module.exports = router;
