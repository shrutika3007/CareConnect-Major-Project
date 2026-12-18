const express = require('express');
const bcrypt = require('bcryptjs');
const { pool } = require('../database/connection-xampp-local');
const path = require('path');
const { generateToken, verifyToken } = require('../middleware/auth');
const { adminConfig } = require(path.resolve(__dirname, '../config-xampp-local'));

const router = express.Router();

// User Registration
router.post('/signup', async (req, res) => {
    try {
        const {
            username,
            email,
            password,
            role,
            firstName,
            lastName,
            phone,
            specialization,
            licenseNumber,
            address
        } = req.body;

        // Validation
        if (!username || !email || !password || !role || !firstName || !lastName) {
            return res.status(400).json({
                success: false,
                message: 'All required fields must be provided'
            });
        }

        // Validate role
        if (!['doctor', 'patient'].includes(role)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid role. Must be doctor or patient'
            });
        }

        // Check if username or email already exists
        const [existingUsers] = await pool.execute(
            'SELECT id FROM users WHERE username = ? OR email = ?',
            [username, email]
        );

        if (existingUsers.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Username or email already exists'
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Insert new user
        const [result] = await pool.execute(`
            INSERT INTO users (username, email, password, role, first_name, last_name, phone, specialization, license_number, address, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')
        `, [username, email, hashedPassword, role, firstName, lastName, phone, specialization, licenseNumber, address]);

        res.status(201).json({
            success: true,
            message: 'Registration successful. Please wait for admin approval.',
            userId: result.insertId
        });

    } catch (error) {
        console.error('Signup error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error during registration'
        });
    }
});

// User Login
router.post('/signin', async (req, res) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({
                success: false,
                message: 'Username and password are required'
            });
        }

        // Check for admin login
        if (username === adminConfig.username && password === adminConfig.password) {
            // Get admin user from database
            const [adminUsers] = await pool.execute(
                'SELECT id, username, email, role, status, first_name, last_name FROM users WHERE username = ? AND role = ?',
                ['admin', 'admin']
            );

            if (adminUsers.length > 0) {
                const admin = adminUsers[0];
                const token = generateToken(admin.id);

                // Set session
                req.session.userId = admin.id;
                req.session.token = token;
                req.session.role = admin.role;

                return res.json({
                    success: true,
                    message: 'Admin login successful',
                    token,
                    user: {
                        id: admin.id,
                        username: admin.username,
                        email: admin.email,
                        role: admin.role,
                        firstName: admin.first_name,
                        lastName: admin.last_name
                    }
                });
            }
        }

        // Regular user login
        const [users] = await pool.execute(
            'SELECT id, username, email, password, role, status, first_name, last_name FROM users WHERE username = ?',
            [username]
        );

        if (users.length === 0) {
            return res.status(401).json({
                success: false,
                message: 'Invalid username or password'
            });
        }

        const user = users[0];

        // Check password
        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: 'Invalid username or password'
            });
        }

        // Check if user is approved
        if (user.status !== 'approved') {
            return res.status(403).json({
                success: false,
                message: 'Account pending approval. Please wait for admin approval.'
            });
        }

        // Generate token
        const token = generateToken(user.id);

        // Set session
        req.session.userId = user.id;
        req.session.token = token;
        req.session.role = user.role;

        res.json({
            success: true,
            message: 'Login successful',
            token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                role: user.role,
                firstName: user.first_name,
                lastName: user.last_name
            }
        });

    } catch (error) {
        console.error('Signin error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error during login'
        });
    }
});

// User Logout
router.post('/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            return res.status(500).json({
                success: false,
                message: 'Error during logout'
            });
        }
        res.json({
            success: true,
            message: 'Logout successful'
        });
    });
});

// Get current user profile
router.get('/profile', verifyToken, async (req, res) => {
    try {
        const [users] = await pool.execute(
            'SELECT id, username, email, role, status, first_name, last_name, phone, specialization, license_number, address, created_at FROM users WHERE id = ?',
            [req.user.id]
        );

        if (users.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const user = users[0];
        res.json({
            success: true,
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                role: user.role,
                status: user.status,
                firstName: user.first_name,
                lastName: user.last_name,
                phone: user.phone,
                address: user.address,
                specialization: user.specialization,
                licenseNumber: user.license_number,
                createdAt: user.created_at
            }
        });

    } catch (error) {
        console.error('Profile error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Update user profile
router.put('/update-profile', verifyToken, async (req, res) => {
    try {
        const { firstName, lastName, phone, specialization, licenseNumber, address } = req.body;
        const userId = req.user.id;

        // Validate required fields
        if (!firstName || !lastName) {
            return res.status(400).json({
                success: false,
                message: 'First name and last name are required'
            });
        }

        // Update user profile
        await pool.execute(`
            UPDATE users 
            SET first_name = ?, last_name = ?, phone = ?, specialization = ?, license_number = ?, address = ?
            WHERE id = ?
        `, [firstName, lastName, phone || null, specialization || null, licenseNumber || null, address || null, userId]);

        res.json({
            success: true,
            message: 'Profile updated successfully'
        });

    } catch (error) {
        console.error('Update profile error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

module.exports = router;
