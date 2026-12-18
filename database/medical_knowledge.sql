-- Comprehensive Medical Knowledge Database
USE medical_portal;

-- Medical specializations table
CREATE TABLE IF NOT EXISTS medical_specializations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Medical conditions table
CREATE TABLE IF NOT EXISTS medical_conditions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    specialization_id INT,
    description TEXT,
    severity ENUM('mild', 'moderate', 'severe', 'critical') DEFAULT 'moderate',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (specialization_id) REFERENCES medical_specializations(id) ON DELETE SET NULL
);

-- Symptoms table
CREATE TABLE IF NOT EXISTS symptoms (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    severity ENUM('mild', 'moderate', 'severe', 'critical') DEFAULT 'moderate',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Condition-Symptom mapping table
CREATE TABLE IF NOT EXISTS condition_symptoms (
    id INT AUTO_INCREMENT PRIMARY KEY,
    condition_id INT NOT NULL,
    symptom_id INT NOT NULL,
    frequency ENUM('common', 'uncommon', 'rare') DEFAULT 'common',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (condition_id) REFERENCES medical_conditions(id) ON DELETE CASCADE,
    FOREIGN KEY (symptom_id) REFERENCES symptoms(id) ON DELETE CASCADE,
    UNIQUE KEY unique_condition_symptom (condition_id, symptom_id)
);

-- Symptom keywords for better matching
CREATE TABLE IF NOT EXISTS symptom_keywords (
    id INT AUTO_INCREMENT PRIMARY KEY,
    symptom_id INT NOT NULL,
    keyword VARCHAR(100) NOT NULL,
    weight DECIMAL(3,2) DEFAULT 1.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (symptom_id) REFERENCES symptoms(id) ON DELETE CASCADE
);

-- Insert medical specializations
INSERT INTO medical_specializations (name, description) VALUES
('Cardiology', 'Heart and cardiovascular system specialist'),
('Neurology', 'Brain, spinal cord, and nervous system specialist'),
('Dermatology', 'Skin, hair, and nail specialist'),
('Ophthalmology', 'Eye and vision specialist'),
('Orthopedics', 'Bones, joints, and musculoskeletal system specialist'),
('Gastroenterology', 'Digestive system specialist'),
('Pulmonology', 'Lung and respiratory system specialist'),
('Endocrinology', 'Hormones and endocrine system specialist'),
('Urology', 'Urinary system and male reproductive specialist'),
('Gynecology', 'Female reproductive system specialist'),
('Pediatrics', 'Children and adolescent medicine specialist'),
('Psychiatry', 'Mental health and behavioral specialist'),
('Oncology', 'Cancer treatment specialist'),
('Rheumatology', 'Joint and autoimmune disease specialist'),
('Nephrology', 'Kidney specialist'),
('Hematology', 'Blood and blood disorders specialist'),
('Infectious Disease', 'Infections and communicable diseases specialist'),
('Emergency Medicine', 'Emergency and urgent care specialist'),
('General Medicine', 'General practitioner and internal medicine specialist'),
('ENT (Otolaryngology)', 'Ear, nose, and throat specialist'),
('Anesthesiology', 'Anesthesia and pain management specialist'),
('Radiology', 'Medical imaging specialist'),
('Pathology', 'Disease diagnosis specialist'),
('Physical Medicine', 'Physical therapy and rehabilitation specialist');

-- Insert common symptoms
INSERT INTO symptoms (name, description, severity) VALUES
-- Cardiovascular symptoms
('Chest pain', 'Pain or discomfort in the chest area', 'severe'),
('Heart palpitations', 'Irregular or rapid heartbeat', 'moderate'),
('Shortness of breath', 'Difficulty breathing or breathlessness', 'severe'),
('Chest tightness', 'Feeling of pressure or squeezing in chest', 'severe'),
('Dizziness', 'Feeling lightheaded or unsteady', 'moderate'),
('Fainting', 'Loss of consciousness', 'severe'),
('Swelling in legs', 'Fluid retention in lower extremities', 'moderate'),
('High blood pressure', 'Elevated blood pressure readings', 'moderate'),

-- Neurological symptoms
('Headache', 'Pain in the head or neck area', 'moderate'),
('Migraine', 'Severe headache with nausea and sensitivity', 'severe'),
('Seizures', 'Uncontrolled electrical activity in brain', 'critical'),
('Memory loss', 'Difficulty remembering recent or past events', 'moderate'),
('Numbness', 'Loss of sensation in body parts', 'moderate'),
('Tingling', 'Prickling or pins and needles sensation', 'moderate'),
('Paralysis', 'Loss of muscle function', 'critical'),
('Confusion', 'Mental disorientation or unclear thinking', 'severe'),
('Tremor', 'Involuntary shaking or trembling', 'moderate'),
('Balance problems', 'Difficulty maintaining balance', 'moderate'),

-- Respiratory symptoms
('Cough', 'Reflex to clear throat or airways', 'mild'),
('Wheezing', 'High-pitched whistling sound when breathing', 'moderate'),
('Chest congestion', 'Mucus buildup in chest', 'moderate'),
('Difficulty breathing', 'Labored or difficult breathing', 'severe'),
('Rapid breathing', 'Fast breathing rate', 'moderate'),
('Chest pain when breathing', 'Pain in chest during respiration', 'severe'),

-- Gastrointestinal symptoms
('Abdominal pain', 'Pain in the stomach or belly area', 'moderate'),
('Nausea', 'Feeling of sickness with urge to vomit', 'moderate'),
('Vomiting', 'Forceful expulsion of stomach contents', 'moderate'),
('Diarrhea', 'Frequent loose or watery bowel movements', 'moderate'),
('Constipation', 'Difficulty or infrequent bowel movements', 'mild'),
('Bloating', 'Feeling of fullness or swelling in abdomen', 'mild'),
('Heartburn', 'Burning sensation in chest or throat', 'mild'),
('Loss of appetite', 'Reduced desire to eat', 'moderate'),
('Weight loss', 'Unintentional reduction in body weight', 'moderate'),
('Weight gain', 'Unintentional increase in body weight', 'moderate'),

-- Skin symptoms
('Rash', 'Red, irritated, or bumpy skin', 'mild'),
('Itching', 'Uncomfortable sensation causing desire to scratch', 'mild'),
('Skin discoloration', 'Changes in skin color or pigmentation', 'mild'),
('Dry skin', 'Rough, flaky, or scaly skin', 'mild'),
('Acne', 'Pimples, blackheads, or whiteheads', 'mild'),
('Moles', 'Dark spots or growths on skin', 'mild'),
('Hives', 'Raised, itchy welts on skin', 'moderate'),
('Swelling', 'Enlargement or puffiness of body parts', 'moderate'),

-- Eye symptoms
('Eye pain', 'Pain or discomfort in the eye', 'moderate'),
('Blurred vision', 'Unclear or fuzzy vision', 'moderate'),
('Vision loss', 'Partial or complete loss of sight', 'critical'),
('Eye redness', 'Red or bloodshot appearance of eyes', 'mild'),
('Dry eyes', 'Insufficient tear production', 'mild'),
('Eye discharge', 'Fluid or pus coming from eyes', 'moderate'),
('Sensitivity to light', 'Discomfort when exposed to bright light', 'moderate'),
('Double vision', 'Seeing two images of single object', 'moderate'),

-- Musculoskeletal symptoms
('Joint pain', 'Pain in joints or areas where bones meet', 'moderate'),
('Muscle pain', 'Pain or soreness in muscles', 'moderate'),
('Back pain', 'Pain in the back region', 'moderate'),
('Neck pain', 'Pain in the neck area', 'moderate'),
('Stiffness', 'Reduced range of motion in joints', 'moderate'),
('Swelling in joints', 'Enlargement of joint areas', 'moderate'),
('Weakness', 'Reduced muscle strength', 'moderate'),
('Limited mobility', 'Difficulty moving body parts', 'moderate'),

-- General symptoms
('Fever', 'Elevated body temperature', 'moderate'),
('Fatigue', 'Extreme tiredness or lack of energy', 'moderate'),
('Weakness', 'Lack of physical or mental strength', 'moderate'),
('Sleep problems', 'Difficulty sleeping or staying asleep', 'mild'),
('Anxiety', 'Feeling of worry, nervousness, or unease', 'moderate'),
('Depression', 'Persistent feeling of sadness or hopelessness', 'moderate'),
('Mood changes', 'Significant changes in emotional state', 'moderate'),
('Loss of consciousness', 'Temporary loss of awareness', 'critical');

-- Insert symptom keywords for better matching
INSERT INTO symptom_keywords (symptom_id, keyword, weight) VALUES
-- Chest pain keywords
(1, 'chest pain', 1.0), (1, 'chest ache', 0.9), (1, 'chest discomfort', 0.8), (1, 'chest pressure', 0.9),
(1, 'heart pain', 0.9), (1, 'chest tightness', 0.8), (1, 'chest burning', 0.7),

-- Heart palpitations keywords
(2, 'heart palpitations', 1.0), (2, 'palpitations', 1.0), (2, 'irregular heartbeat', 0.9), (2, 'rapid heartbeat', 0.8),
(2, 'heart racing', 0.9), (2, 'heart pounding', 0.8), (2, 'heart fluttering', 0.8),

-- Shortness of breath keywords
(3, 'shortness of breath', 1.0), (3, 'breathlessness', 1.0), (3, 'difficulty breathing', 0.9), (3, 'can\'t breathe', 0.9),
(3, 'trouble breathing', 0.8), (3, 'breathing problems', 0.8), (3, 'out of breath', 0.7),

-- Headache keywords
(9, 'headache', 1.0), (9, 'head pain', 0.9), (9, 'head ache', 0.9), (9, 'migraine', 0.8),
(9, 'head throbbing', 0.7), (9, 'head pounding', 0.7),

-- Abdominal pain keywords
(27, 'abdominal pain', 1.0), (27, 'stomach pain', 1.0), (27, 'belly pain', 0.9), (27, 'tummy ache', 0.8),
(27, 'stomach ache', 0.9), (27, 'abdominal discomfort', 0.8),

-- Joint pain keywords
(47, 'joint pain', 1.0), (47, 'joint ache', 0.9), (47, 'arthritis', 0.8), (47, 'joint stiffness', 0.7),
(47, 'knee pain', 0.8), (47, 'elbow pain', 0.8), (47, 'shoulder pain', 0.8),

-- Back pain keywords
(49, 'back pain', 1.0), (49, 'back ache', 0.9), (49, 'lower back pain', 0.9), (49, 'upper back pain', 0.8),
(49, 'spine pain', 0.8), (49, 'back stiffness', 0.7),

-- Fever keywords
(55, 'fever', 1.0), (55, 'high temperature', 0.9), (55, 'hot', 0.7), (55, 'burning up', 0.7),
(55, 'temperature', 0.8), (55, 'chills', 0.6),

-- Fatigue keywords
(56, 'fatigue', 1.0), (56, 'tired', 0.9), (56, 'exhausted', 0.9), (56, 'weak', 0.8),
(56, 'no energy', 0.8), (56, 'lethargic', 0.7),

-- Rash keywords
(35, 'rash', 1.0), (35, 'skin rash', 0.9), (35, 'red spots', 0.7), (35, 'skin irritation', 0.8),
(35, 'bumps', 0.6), (35, 'skin problem', 0.7);

-- Insert medical conditions with their associated symptoms
INSERT INTO medical_conditions (name, specialization_id, description, severity) VALUES
-- Cardiovascular conditions
('Heart Attack', 1, 'Blockage of blood flow to the heart muscle', 'critical'),
('Angina', 1, 'Chest pain due to reduced blood flow to heart', 'severe'),
('Heart Failure', 1, 'Heart cannot pump blood effectively', 'severe'),
('Arrhythmia', 1, 'Irregular heart rhythm', 'moderate'),
('High Blood Pressure', 1, 'Elevated blood pressure in arteries', 'moderate'),
('Coronary Artery Disease', 1, 'Narrowing of heart arteries', 'severe'),

-- Neurological conditions
('Stroke', 2, 'Interruption of blood supply to brain', 'critical'),
('Migraine', 2, 'Severe headache with neurological symptoms', 'moderate'),
('Epilepsy', 2, 'Recurrent seizures', 'severe'),
('Parkinson\'s Disease', 2, 'Progressive nervous system disorder', 'severe'),
('Multiple Sclerosis', 2, 'Immune system attacks nerve coverings', 'severe'),
('Alzheimer\'s Disease', 2, 'Progressive brain disorder affecting memory', 'severe'),

-- Respiratory conditions
('Asthma', 7, 'Chronic inflammatory airway disease', 'moderate'),
('Pneumonia', 7, 'Infection causing inflammation in lungs', 'severe'),
('COPD', 7, 'Chronic obstructive pulmonary disease', 'severe'),
('Bronchitis', 7, 'Inflammation of bronchial tubes', 'moderate'),
('Lung Cancer', 7, 'Malignant tumor in lungs', 'critical'),

-- Gastrointestinal conditions
('Gastroenteritis', 6, 'Inflammation of stomach and intestines', 'moderate'),
('Irritable Bowel Syndrome', 6, 'Chronic digestive disorder', 'mild'),
('Crohn\'s Disease', 6, 'Chronic inflammatory bowel disease', 'severe'),
('Ulcerative Colitis', 6, 'Chronic inflammatory bowel disease', 'severe'),
('Stomach Ulcer', 6, 'Sore in stomach lining', 'moderate'),
('Gallstones', 6, 'Hardened deposits in gallbladder', 'moderate'),

-- Skin conditions
('Eczema', 3, 'Chronic skin inflammation', 'mild'),
('Psoriasis', 3, 'Autoimmune skin condition', 'moderate'),
('Acne', 3, 'Skin condition with pimples and blackheads', 'mild'),
('Dermatitis', 3, 'Skin inflammation', 'mild'),
('Skin Cancer', 3, 'Malignant growth on skin', 'critical'),

-- Eye conditions
('Glaucoma', 4, 'Increased pressure in eye damaging optic nerve', 'severe'),
('Cataracts', 4, 'Clouding of eye lens', 'moderate'),
('Macular Degeneration', 4, 'Deterioration of central vision', 'severe'),
('Conjunctivitis', 4, 'Inflammation of eye membrane', 'mild'),
('Diabetic Retinopathy', 4, 'Diabetes-related eye damage', 'severe'),

-- Musculoskeletal conditions
('Osteoarthritis', 5, 'Degenerative joint disease', 'moderate'),
('Rheumatoid Arthritis', 5, 'Autoimmune joint inflammation', 'severe'),
('Osteoporosis', 5, 'Weakening of bones', 'moderate'),
('Fibromyalgia', 5, 'Chronic pain condition', 'moderate'),
('Back Injury', 5, 'Damage to back muscles or spine', 'moderate'),

-- General conditions
('Diabetes', 8, 'High blood sugar levels', 'moderate'),
('Thyroid Disorder', 8, 'Abnormal thyroid function', 'moderate'),
('Anemia', 16, 'Low red blood cell count', 'moderate'),
('Depression', 12, 'Persistent feeling of sadness', 'moderate'),
('Anxiety Disorder', 12, 'Excessive worry and fear', 'moderate');

-- Create condition-symptom mappings
INSERT INTO condition_symptoms (condition_id, symptom_id, frequency) VALUES
-- Heart Attack symptoms
(1, 1, 'common'), (1, 3, 'common'), (1, 4, 'common'), (1, 5, 'common'), (1, 6, 'common'),

-- Angina symptoms
(2, 1, 'common'), (2, 4, 'common'), (2, 3, 'uncommon'),

-- Heart Failure symptoms
(3, 3, 'common'), (3, 7, 'common'), (3, 1, 'uncommon'),

-- Arrhythmia symptoms
(4, 2, 'common'), (4, 5, 'common'), (4, 6, 'uncommon'),

-- Stroke symptoms
(7, 9, 'common'), (7, 13, 'common'), (7, 14, 'common'), (7, 15, 'common'), (7, 17, 'common'),

-- Migraine symptoms
(8, 10, 'common'), (8, 28, 'common'), (8, 5, 'common'),

-- Asthma symptoms
(13, 19, 'common'), (13, 20, 'common'), (13, 3, 'common'), (13, 22, 'common'),

-- Pneumonia symptoms
(14, 19, 'common'), (14, 3, 'common'), (14, 55, 'common'), (14, 23, 'common'),

-- Gastroenteritis symptoms
(19, 27, 'common'), (19, 28, 'common'), (19, 29, 'common'), (19, 30, 'common'),

-- Eczema symptoms
(25, 35, 'common'), (25, 36, 'common'), (25, 37, 'common'),

-- Glaucoma symptoms
(31, 43, 'common'), (31, 44, 'common'), (31, 45, 'common'),

-- Osteoarthritis symptoms
(36, 47, 'common'), (36, 51, 'common'), (36, 52, 'common'),

-- Diabetes symptoms
(41, 56, 'common'), (41, 57, 'common'), (41, 33, 'common'), (41, 34, 'common');
