require('dotenv').config();
const express = require('express');
const { pool } = require('../database/connection-xampp-local');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();

// ─── Blood group list ─────────────────────────────────────────────
const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];

// ─── Helper: require admin ────────────────────────────────────────
const requireAdmin = (req, res, next) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ success: false, message: 'Admin access required' });
    }
    next();
};

// ══════════════════════════════════════════════════════════════════════
// PUBLIC ROUTES
// ══════════════════════════════════════════════════════════════════════

// GET /api/blood-bank/all  — all banks with inventory (patients & public)
router.get('/all', async (req, res) => {
    try {
        const [banks] = await pool.execute(
            `SELECT id, name, address, phone, email, city, state, created_at
             FROM blood_banks ORDER BY name ASC`
        );

        // Attach inventory to each bank
        for (const bank of banks) {
            const [inv] = await pool.execute(
                `SELECT blood_group, quantity, is_available
                 FROM blood_bank_inventory
                 WHERE blood_bank_id = ?
                 ORDER BY FIELD(blood_group,'A+','A-','B+','B-','O+','O-','AB+','AB-')`,
                [bank.id]
            );
            bank.inventory = inv;
        }

        res.json({ success: true, banks });
    } catch (error) {
        console.error('Get blood banks error:', error);
        res.status(500).json({ success: false, message: 'Failed to load blood banks' });
    }
});

// ══════════════════════════════════════════════════════════════════════
// ADMIN ROUTES
// ══════════════════════════════════════════════════════════════════════

// POST /api/blood-bank/add  — create new blood bank
router.post('/add', verifyToken, requireAdmin, async (req, res) => {
    try {
        const { name, address, city, state, phone, email } = req.body;

        if (!name || !address || !phone) {
            return res.status(400).json({ success: false, message: 'Name, address, and phone are required' });
        }

        const [result] = await pool.execute(
            `INSERT INTO blood_banks (name, address, city, state, phone, email) VALUES (?, ?, ?, ?, ?, ?)`,
            [name, address, city || '', state || '', phone, email || '']
        );

        const bankId = result.insertId;

        // Initialize all blood groups with 0 quantity
        for (const group of BLOOD_GROUPS) {
            await pool.execute(
                `INSERT INTO blood_bank_inventory (blood_bank_id, blood_group, quantity, is_available) VALUES (?, ?, 0, 0)`,
                [bankId, group]
            );
        }

        res.json({ success: true, message: 'Blood bank added successfully', bankId });
    } catch (error) {
        console.error('Add blood bank error:', error);
        res.status(500).json({ success: false, message: 'Failed to add blood bank' });
    }
});

// PUT /api/blood-bank/:id  — update bank details
router.put('/:id', verifyToken, requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { name, address, city, state, phone, email } = req.body;

        if (!name || !address || !phone) {
            return res.status(400).json({ success: false, message: 'Name, address, and phone are required' });
        }

        await pool.execute(
            `UPDATE blood_banks SET name=?, address=?, city=?, state=?, phone=?, email=? WHERE id=?`,
            [name, address, city || '', state || '', phone, email || '', id]
        );

        res.json({ success: true, message: 'Blood bank updated successfully' });
    } catch (error) {
        console.error('Update blood bank error:', error);
        res.status(500).json({ success: false, message: 'Failed to update blood bank' });
    }
});

// DELETE /api/blood-bank/:id  — delete bank and its inventory
router.delete('/:id', verifyToken, requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        // Inventory cascades delete via FK
        await pool.execute(`DELETE FROM blood_banks WHERE id = ?`, [id]);
        res.json({ success: true, message: 'Blood bank deleted successfully' });
    } catch (error) {
        console.error('Delete blood bank error:', error);
        res.status(500).json({ success: false, message: 'Failed to delete blood bank' });
    }
});

// PUT /api/blood-bank/:id/inventory  — update blood group quantities
router.put('/:id/inventory', verifyToken, requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { inventory } = req.body;
        // inventory = [{ blood_group, quantity }]

        if (!inventory || !Array.isArray(inventory)) {
            return res.status(400).json({ success: false, message: 'Inventory array required' });
        }

        for (const item of inventory) {
            const qty = parseInt(item.quantity) || 0;
            const isAvailable = qty > 0 ? 1 : 0;
            await pool.execute(
                `UPDATE blood_bank_inventory SET quantity=?, is_available=? WHERE blood_bank_id=? AND blood_group=?`,
                [qty, isAvailable, id, item.blood_group]
            );
        }

        res.json({ success: true, message: 'Inventory updated successfully' });
    } catch (error) {
        console.error('Update inventory error:', error);
        res.status(500).json({ success: false, message: 'Failed to update inventory' });
    }
});

// GET /api/blood-bank/:id  — single bank with inventory (admin use)
router.get('/:id', verifyToken, requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const [banks] = await pool.execute(`SELECT * FROM blood_banks WHERE id = ?`, [id]);
        if (banks.length === 0) return res.status(404).json({ success: false, message: 'Bank not found' });

        const [inv] = await pool.execute(
            `SELECT blood_group, quantity, is_available FROM blood_bank_inventory WHERE blood_bank_id = ?
             ORDER BY FIELD(blood_group,'A+','A-','B+','B-','O+','O-','AB+','AB-')`,
            [id]
        );

        res.json({ success: true, bank: { ...banks[0], inventory: inv } });
    } catch (error) {
        console.error('Get bank error:', error);
        res.status(500).json({ success: false, message: 'Failed to load bank' });
    }
});

module.exports = router;
