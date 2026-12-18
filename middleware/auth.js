const jwt = require('jsonwebtoken');
const path = require('path');
const { jwtConfig } = require(path.resolve(__dirname, '../config-xampp-local'));
const { pool } = require('../database/connection-xampp-local');

// Verify JWT token
const verifyToken = async (req, res, next) => {
    try {
        const token = req.header('Authorization')?.replace('Bearer ', '') || req.session.token;

        if (!token) {
            return res.status(401).json({
                success: false,
                message: 'Access denied. No token provided.'
            });
        }

        const decoded = jwt.verify(token, jwtConfig.secret);

        // Get user from database
        const [users] = await pool.execute(
            'SELECT id, username, email, role, status, first_name, last_name FROM users WHERE id = ?',
            [decoded.userId]
        );

        if (users.length === 0) {
            return res.status(401).json({
                success: false,
                message: 'Invalid token. User not found.'
            });
        }

        const user = users[0];

        // Check if user is approved (except admin)
        if (user.role !== 'admin' && user.status !== 'approved') {
            return res.status(403).json({
                success: false,
                message: 'Account pending approval. Please wait for admin approval.'
            });
        }

        req.user = user;
        next();
    } catch (error) {
        console.error('Token verification error:', error);
        return res.status(401).json({
            success: false,
            message: 'Invalid token.'
        });
    }
};

// Check if user is admin
const requireAdmin = (req, res, next) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({
            success: false,
            message: 'Access denied. Admin privileges required.'
        });
    }
    next();
};

// Check if user is doctor
const requireDoctor = (req, res, next) => {
    if (req.user.role !== 'doctor') {
        return res.status(403).json({
            success: false,
            message: 'Access denied. Doctor privileges required.'
        });
    }
    next();
};

// Check if user is patient
const requirePatient = (req, res, next) => {
    if (req.user.role !== 'patient') {
        return res.status(403).json({
            success: false,
            message: 'Access denied. Patient privileges required.'
        });
    }
    next();
};

// Check if user is doctor or admin
const requireDoctorOrAdmin = (req, res, next) => {
    if (req.user.role !== 'doctor' && req.user.role !== 'admin') {
        return res.status(403).json({
            success: false,
            message: 'Access denied. Doctor or Admin privileges required.'
        });
    }
    next();
};

// Generate JWT token
const generateToken = (userId) => {
    return jwt.sign({ userId }, jwtConfig.secret, { expiresIn: jwtConfig.expiresIn });
};

module.exports = {
    verifyToken,
    requireAdmin,
    requireDoctor,
    requirePatient,
    requireDoctorOrAdmin,
    generateToken
};
