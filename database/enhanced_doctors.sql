-- Enhanced Doctor Database with Real Medical Specialists
USE medical_portal;

-- Insert comprehensive list of doctors with real specializations
INSERT INTO users (email, password, first_name, last_name, phone, role, specialization, license_number, address, status) VALUES
-- Cardiology Specialists
('dr.johnson@medical.com', '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA', 'Dr. Michael', 'Johnson', '555-0101', 'doctor', 'Cardiology', 'CARD-001', '123 Heart Street, Medical District', 'approved'),
('dr.williams@medical.com', '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA', 'Dr. Sarah', 'Williams', '555-0102', 'doctor', 'Cardiology', 'CARD-002', '456 Cardiac Avenue, Health Center', 'approved'),
('dr.brown@medical.com', '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA', 'Dr. Robert', 'Brown', '555-0103', 'doctor', 'Cardiology', 'CARD-003', '789 Pulse Lane, Medical Plaza', 'approved'),

-- Neurology Specialists
('dr.davis@medical.com', '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA', 'Dr. Emily', 'Davis', '555-0201', 'doctor', 'Neurology', 'NEURO-001', '321 Brain Boulevard, Neuro Center', 'approved'),
('dr.miller@medical.com', '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA', 'Dr. David', 'Miller', '555-0202', 'doctor', 'Neurology', 'NEURO-002', '654 Nerve Street, Brain Institute', 'approved'),
('dr.wilson@medical.com', '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA', 'Dr. Lisa', 'Wilson', '555-0203', 'doctor', 'Neurology', 'NEURO-003', '987 Synapse Avenue, Medical Complex', 'approved'),

-- Dermatology Specialists
('dr.moore@medical.com', '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA', 'Dr. Jennifer', 'Moore', '555-0301', 'doctor', 'Dermatology', 'DERM-001', '147 Skin Street, Dermatology Center', 'approved'),
('dr.taylor@medical.com', '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA', 'Dr. Christopher', 'Taylor', '555-0302', 'doctor', 'Dermatology', 'DERM-002', '258 Derma Lane, Skin Clinic', 'approved'),
('dr.anderson@medical.com', '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA', 'Dr. Amanda', 'Anderson', '555-0303', 'doctor', 'Dermatology', 'DERM-003', '369 Epidermis Avenue, Medical Plaza', 'approved'),

-- Ophthalmology Specialists
('dr.thomas@medical.com', '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA', 'Dr. Matthew', 'Thomas', '555-0401', 'doctor', 'Ophthalmology', 'OPHTH-001', '741 Vision Street, Eye Center', 'approved'),
('dr.jackson@medical.com', '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA', 'Dr. Jessica', 'Jackson', '555-0402', 'doctor', 'Ophthalmology', 'OPHTH-002', '852 Retina Lane, Vision Institute', 'approved'),
('dr.white@medical.com', '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA', 'Dr. Daniel', 'White', '555-0403', 'doctor', 'Ophthalmology', 'OPHTH-003', '963 Cornea Avenue, Eye Clinic', 'approved'),

-- Orthopedics Specialists
('dr.harris@medical.com', '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA', 'Dr. Ashley', 'Harris', '555-0501', 'doctor', 'Orthopedics', 'ORTHO-001', '159 Bone Street, Orthopedic Center', 'approved'),
('dr.martin@medical.com', '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA', 'Dr. Kevin', 'Martin', '555-0502', 'doctor', 'Orthopedics', 'ORTHO-002', '357 Joint Lane, Bone Institute', 'approved'),
('dr.garcia@medical.com', '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA', 'Dr. Michelle', 'Garcia', '555-0503', 'doctor', 'Orthopedics', 'ORTHO-003', '468 Spine Avenue, Medical Complex', 'approved'),

-- Gastroenterology Specialists
('dr.martinez@medical.com', '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA', 'Dr. Ryan', 'Martinez', '555-0601', 'doctor', 'Gastroenterology', 'GASTRO-001', '579 Digestive Street, GI Center', 'approved'),
('dr.robinson@medical.com', '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA', 'Dr. Nicole', 'Robinson', '555-0602', 'doctor', 'Gastroenterology', 'GASTRO-002', '680 Stomach Lane, Digestive Institute', 'approved'),
('dr.clark@medical.com', '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA', 'Dr. Brandon', 'Clark', '555-0603', 'doctor', 'Gastroenterology', 'GASTRO-003', '791 Intestine Avenue, Medical Plaza', 'approved'),

-- Pulmonology Specialists
('dr.rodriguez@medical.com', '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA', 'Dr. Stephanie', 'Rodriguez', '555-0701', 'doctor', 'Pulmonology', 'PULM-001', '802 Lung Street, Respiratory Center', 'approved'),
('dr.lewis@medical.com', '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA', 'Dr. Tyler', 'Lewis', '555-0702', 'doctor', 'Pulmonology', 'PULM-002', '913 Breath Lane, Lung Institute', 'approved'),
('dr.lee@medical.com', '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA', 'Dr. Samantha', 'Lee', '555-0703', 'doctor', 'Pulmonology', 'PULM-003', '024 Airway Avenue, Medical Complex', 'approved'),

-- Endocrinology Specialists
('dr.walker@medical.com', '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA', 'Dr. Justin', 'Walker', '555-0801', 'doctor', 'Endocrinology', 'ENDO-001', '135 Hormone Street, Endocrine Center', 'approved'),
('dr.hall@medical.com', '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA', 'Dr. Rachel', 'Hall', '555-0802', 'doctor', 'Endocrinology', 'ENDO-002', '246 Thyroid Lane, Hormone Institute', 'approved'),
('dr.allen@medical.com', '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA', 'Dr. Nathan', 'Allen', '555-0803', 'doctor', 'Endocrinology', 'ENDO-003', '357 Insulin Avenue, Medical Plaza', 'approved'),

-- Urology Specialists
('dr.young@medical.com', '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA', 'Dr. Lauren', 'Young', '555-0901', 'doctor', 'Urology', 'URO-001', '468 Kidney Street, Urology Center', 'approved'),
('dr.king@medical.com', '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA', 'Dr. Jordan', 'King', '555-0902', 'doctor', 'Urology', 'URO-002', '579 Bladder Lane, Urinary Institute', 'approved'),
('dr.wright@medical.com', '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA', 'Dr. Megan', 'Wright', '555-0903', 'doctor', 'Urology', 'URO-003', '680 Prostate Avenue, Medical Complex', 'approved'),

-- Gynecology Specialists
('dr.lopez@medical.com', '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA', 'Dr. Alex', 'Lopez', '555-1001', 'doctor', 'Gynecology', 'GYN-001', '791 Women Street, Gynecology Center', 'approved'),
('dr.hill@medical.com', '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA', 'Dr. Brooke', 'Hill', '555-1002', 'doctor', 'Gynecology', 'GYN-002', '802 Reproductive Lane, Women\'s Institute', 'approved'),
('dr.scott@medical.com', '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA', 'Dr. Cameron', 'Scott', '555-1003', 'doctor', 'Gynecology', 'GYN-003', '913 Maternity Avenue, Medical Plaza', 'approved'),

-- Pediatrics Specialists
('dr.green@medical.com', '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA', 'Dr. Taylor', 'Green', '555-1101', 'doctor', 'Pediatrics', 'PED-001', '024 Child Street, Pediatric Center', 'approved'),
('dr.adams@medical.com', '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA', 'Dr. Morgan', 'Adams', '555-1102', 'doctor', 'Pediatrics', 'PED-002', '135 Kids Lane, Children\'s Institute', 'approved'),
('dr.baker@medical.com', '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA', 'Dr. Casey', 'Baker', '555-1103', 'doctor', 'Pediatrics', 'PED-003', '246 Infant Avenue, Medical Complex', 'approved'),

-- Psychiatry Specialists
('dr.gonzalez@medical.com', '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA', 'Dr. Riley', 'Gonzalez', '555-1201', 'doctor', 'Psychiatry', 'PSYCH-001', '357 Mind Street, Mental Health Center', 'approved'),
('dr.nelson@medical.com', '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA', 'Dr. Avery', 'Nelson', '555-1202', 'doctor', 'Psychiatry', 'PSYCH-002', '468 Therapy Lane, Psychology Institute', 'approved'),
('dr.carter@medical.com', '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA', 'Dr. Jordan', 'Carter', '555-1203', 'doctor', 'Psychiatry', 'PSYCH-003', '579 Wellness Avenue, Medical Plaza', 'approved'),

-- General Medicine Specialists
('dr.mitchell@medical.com', '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA', 'Dr. Parker', 'Mitchell', '555-1301', 'doctor', 'General Medicine', 'GP-001', '680 General Street, Family Medicine Center', 'approved'),
('dr.perez@medical.com', '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA', 'Dr. Quinn', 'Perez', '555-1302', 'doctor', 'General Medicine', 'GP-002', '791 Primary Lane, Internal Medicine Institute', 'approved'),
('dr.roberts@medical.com', '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA', 'Dr. Sage', 'Roberts', '555-1303', 'doctor', 'General Medicine', 'GP-003', '802 Family Avenue, Medical Complex', 'approved'),

-- Emergency Medicine Specialists
('dr.turner@medical.com', '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA', 'Dr. Drew', 'Turner', '555-1401', 'doctor', 'Emergency Medicine', 'ER-001', '913 Emergency Street, ER Center', 'approved'),
('dr.phillips@medical.com', '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA', 'Dr. Blake', 'Phillips', '555-1402', 'doctor', 'Emergency Medicine', 'ER-002', '024 Urgent Lane, Trauma Institute', 'approved'),
('dr.campbell@medical.com', '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA', 'Dr. Skylar', 'Campbell', '555-1403', 'doctor', 'Emergency Medicine', 'ER-003', '135 Critical Avenue, Medical Plaza', 'approved'),

-- ENT Specialists
('dr.parker@medical.com', '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA', 'Dr. Finley', 'Parker', '555-1501', 'doctor', 'ENT (Otolaryngology)', 'ENT-001', '246 Ear Street, ENT Center', 'approved'),
('dr.evans@medical.com', '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA', 'Dr. River', 'Evans', '555-1502', 'doctor', 'ENT (Otolaryngology)', 'ENT-002', '357 Nose Lane, Throat Institute', 'approved'),
('dr.edwards@medical.com', '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA', 'Dr. Phoenix', 'Edwards', '555-1503', 'doctor', 'ENT (Otolaryngology)', 'ENT-003', '468 Hearing Avenue, Medical Complex', 'approved'),

-- Sample patients for testing
('patient1@medical.com', '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA', 'John', 'Patient', '555-2001', 'patient', NULL, NULL, '123 Patient Street, Health District', 'approved'),
('patient2@medical.com', '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA', 'Jane', 'Doe', '555-2002', 'patient', NULL, NULL, '456 Health Avenue, Wellness Center', 'approved'),
('patient3@medical.com', '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA', 'Bob', 'Smith', '555-2003', 'patient', NULL, NULL, '789 Care Lane, Medical District', 'approved');

-- Update existing admin user
UPDATE users SET 
    email = 'admin@medical.com',
    password = '$2b$10$rQZ8K9mN2pL1sT3uV5wXeO7yA9bC2dE4fG6hI8jK0lM1nO3pQ5rS7tU9vW1xY3zA',
    first_name = 'Admin',
    last_name = 'User',
    role = 'admin',
    status = 'approved'
WHERE role = 'admin' LIMIT 1;
