-- Migration script to add address column to users table
-- Run this in phpMyAdmin if the address column doesn't exist

USE medical_portal;

-- Add address column if it doesn't exist
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS address TEXT AFTER license_number;

-- Verify the column was added
DESCRIBE users;
