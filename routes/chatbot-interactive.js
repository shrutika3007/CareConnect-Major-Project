const express = require('express');
const { pool } = require('../database/connection-cpanel');
const { verifyToken, requirePatient, requireDoctor } = require('../middleware/auth');

const router = express.Router();

// Enhanced AI-powered symptom analysis with interactive questioning
const analyzeSymptomsInteractive = async (symptoms, patientId, sessionId) => {
    try {
        console.log('🔍 Interactive symptom analysis:', symptoms);
        
        // Get existing conversation data
        const [existingData] = await pool.execute(`
            SELECT symptoms, suggested_doctors, status
            FROM chatbot_interactions
            WHERE session_id = ? AND patient_id = ?
            ORDER BY created_at DESC
            LIMIT 1
        `, [sessionId, patientId]);

        let conversationData = existingData.length > 0 ? JSON.parse(existingData[0].symptoms || '{}') : {};
        let suggestedDoctors = existingData.length > 0 ? JSON.parse(existingData[0].suggested_doctors || '[]') : [];
        
        const symptomsLower = symptoms.toLowerCase();
        
        // Enhanced keyword matching with better recognition
        const symptomKeywords = {
            'Cardiology': ['chest pain', 'heart pain', 'heart palpitations', 'shortness of breath', 'chest tightness', 'heart attack', 'cardiac', 'breathing problems', 'palpitation', 'heartbeat irregular', 'cardio', 'angina', 'chest pressure', 'heart problem', 'heart disease', 'cardiac arrest', 'heart failure', 'dizziness', 'fainting', 'swelling legs', 'high blood pressure', 'chest ache', 'heart ache'],
            'Neurology': ['headache', 'dizziness', 'seizures', 'memory loss', 'numbness', 'migraine', 'seizure', 'stroke', 'paralysis', 'brain', 'nerve pain', 'neurological', 'tremor', 'confusion', 'brain injury', 'epilepsy', 'parkinson', 'balance problems', 'tingling', 'double vision', 'head pain', 'head ache'],
            'Dermatology': ['rash', 'skin irritation', 'acne', 'moles', 'skin discoloration', 'dermatitis', 'eczema', 'psoriasis', 'skin infection', 'allergic reaction', 'hives', 'skin cancer', 'skin problem', 'dermatology', 'skin disease', 'itching', 'dry skin', 'swelling', 'skin bumps'],
            'Ophthalmology': ['eye pain', 'vision problems', 'eye irritation', 'blurred vision', 'retina', 'glaucoma', 'cataract', 'eye infection', 'dry eyes', 'vision loss', 'eye injury', 'eye problem', 'ophthalmology', 'eye disease', 'vision issue', 'eye specialist', 'eye redness', 'sensitivity light', 'double vision', 'eye discharge'],
            'Orthopedics': ['joint pain', 'bone pain', 'back pain', 'neck pain', 'muscle pain', 'arthritis', 'fracture', 'sprain', 'strain', 'osteoporosis', 'bone problem', 'joint problem', 'back problem', 'neck problem', 'muscle problem', 'orthopedic', 'stiffness', 'swelling joints', 'limited mobility', 'knee pain', 'hip pain', 'shoulder pain'],
            'Gastroenterology': ['stomach pain', 'abdominal pain', 'nausea', 'vomiting', 'diarrhea', 'constipation', 'digestive problems', 'stomach problem', 'belly pain', 'tummy ache', 'gastro', 'digestive', 'stomach ache', 'abdominal discomfort', 'digestive issue', 'bloating', 'heartburn', 'loss appetite', 'weight loss', 'weight gain'],
            'Pulmonology': ['cough', 'breathing problems', 'shortness of breath', 'wheezing', 'chest congestion', 'lung problem', 'respiratory', 'breathing issue', 'coughing', 'chest problem', 'lung issue', 'breathing difficulty', 'respiratory problem', 'rapid breathing', 'chest pain breathing', 'asthma', 'pneumonia'],
            'Endocrinology': ['diabetes', 'thyroid', 'hormone', 'blood sugar', 'insulin', 'thyroid problem', 'diabetic', 'hormone problem', 'endocrine', 'thyroid issue', 'blood sugar problem', 'diabetes problem', 'weight loss', 'weight gain', 'fatigue', 'mood changes'],
            'Urology': ['urinary problem', 'kidney problem', 'bladder problem', 'urination problem', 'kidney pain', 'bladder pain', 'urinary tract', 'kidney issue', 'bladder issue', 'urinary issue', 'urology', 'kidney stone', 'urinary infection'],
            'Gynecology': ['women health', 'gynecological', 'menstrual', 'pregnancy', 'reproductive', 'women problem', 'gynecology', 'menstrual problem', 'pregnancy issue', 'reproductive health', 'women issue', 'pelvic pain'],
            'Pediatrics': ['child', 'baby', 'infant', 'pediatric', 'children', 'kids', 'child health', 'baby problem', 'infant issue', 'children health', 'kids health', 'pediatric problem', 'fever child', 'cough child'],
            'Psychiatry': ['mental health', 'depression', 'anxiety', 'stress', 'mental problem', 'psychiatric', 'psychological', 'mental issue', 'depression problem', 'anxiety issue', 'stress problem', 'mental disorder', 'mood changes', 'sleep problems', 'panic attacks'],
            'Oncology': ['cancer', 'tumor', 'oncology', 'cancer treatment', 'tumor problem', 'cancer issue', 'oncology problem', 'cancer care', 'chemotherapy', 'radiation'],
            'Rheumatology': ['arthritis', 'joint inflammation', 'rheumatoid', 'joint problem', 'arthritis problem', 'joint inflammation', 'rheumatoid arthritis', 'rheumatology', 'lupus', 'fibromyalgia'],
            'Nephrology': ['kidney', 'nephrology', 'kidney problem', 'kidney issue', 'nephrology problem', 'kidney disease', 'kidney failure', 'dialysis'],
            'Hematology': ['blood', 'anemia', 'blood problem', 'blood issue', 'hematology', 'blood disorder', 'anemia problem', 'blood disease', 'bleeding', 'clotting'],
            'Infectious Disease': ['infection', 'fever', 'infectious', 'viral', 'bacterial', 'infection problem', 'fever problem', 'infectious disease', 'viral infection', 'bacterial infection', 'flu', 'cold'],
            'Emergency Medicine': ['emergency', 'urgent', 'critical', 'emergency care', 'urgent care', 'critical care', 'emergency problem', 'urgent issue', 'critical issue', 'trauma'],
            'General Medicine': ['general', 'primary care', 'family medicine', 'internal medicine', 'general practitioner', 'family doctor', 'primary care doctor', 'general doctor', 'checkup', 'routine care'],
            'ENT (Otolaryngology)': ['ear pain', 'hearing loss', 'throat pain', 'nasal congestion', 'sinus problems', 'ear infection', 'tonsillitis', 'voice problems', 'balance problems', 'ear discharge', 'ent', 'ear nose throat', 'hearing problem', 'throat problem', 'nose problem']
        };

        // Find matching specializations
        let matchedSpecializations = [];
        for (const [specialization, keywords] of Object.entries(symptomKeywords)) {
            for (const keyword of keywords) {
                if (symptomsLower.includes(keyword)) {
                    if (!matchedSpecializations.includes(specialization)) {
                        matchedSpecializations.push(specialization);
                    }
                }
            }
        }

        // Store the main symptom
        if (!conversationData.mainSymptom) {
            conversationData.mainSymptom = symptoms;
        }

        // Interactive questioning system
        let nextQuestion = '';
        let analysis = '';
        let isComplete = false;

        if (matchedSpecializations.length > 0) {
            // We found a potential specialization, now gather more details
            const primarySpecialization = matchedSpecializations[0];
            
            if (!conversationData.painType) {
                nextQuestion = `🏥 **${primarySpecialization} Assessment**\n\nI understand you're experiencing **${symptoms}**. This could be related to a ${primarySpecialization} condition.\n\n**Question 1 of 5:**\n\nWhat type of pain are you experiencing?\n\n• **Sharp/Stabbing** - Sudden, intense pain\n• **Dull/Aching** - Constant, mild to moderate pain\n• **Burning** - Hot, burning sensation\n• **Throbbing** - Pulsating pain\n• **Pressure/Squeezing** - Feeling of tightness\n• **Other** - Please describe\n\nPlease tell me which type best describes your pain.`;
                
            } else if (!conversationData.location) {
                nextQuestion = `**Question 2 of 5:**\n\nWhere exactly are you experiencing the pain?\n\n• **Center of chest**\n• **Left side of chest**\n• **Right side of chest**\n• **Entire chest area**\n• **Radiating to arm/shoulder**\n• **Radiating to jaw/neck**\n• **Other location** - Please specify\n\nPlease describe the exact location of your pain.`;
                
            } else if (!conversationData.duration) {
                nextQuestion = `**Question 3 of 5:**\n\nHow long have you been experiencing this pain?\n\n• **Just started** (less than 1 hour)\n• **Few hours** (1-6 hours)\n• **All day** (6-24 hours)\n• **Few days** (1-3 days)\n• **More than a week**\n• **Chronic** (ongoing for weeks/months)\n\nPlease tell me how long you've had this pain.`;
                
            } else if (!conversationData.severity) {
                nextQuestion = `**Question 4 of 5:**\n\nOn a scale of 1-10, how would you rate your pain?\n\n• **1-3** - Mild (noticeable but not interfering with daily activities)\n• **4-6** - Moderate (interfering with some activities)\n• **7-8** - Severe (significantly limiting activities)\n• **9-10** - Excruciating (unable to perform daily activities)\n\nPlease rate your pain level from 1 to 10.`;
                
            } else if (!conversationData.additionalSymptoms) {
                nextQuestion = `**Question 5 of 5:**\n\nAre you experiencing any additional symptoms?\n\n• **Shortness of breath**\n• **Nausea or vomiting**\n• **Dizziness or lightheadedness**\n• **Sweating**\n• **Fatigue or weakness**\n• **Rapid heartbeat**\n• **None of the above**\n\nPlease list any additional symptoms you're experiencing.`;
                
            } else {
                // All questions answered, provide analysis
                isComplete = true;
                analysis = generateFinalAnalysis(conversationData, matchedSpecializations);
                
                // Get doctors for the specialization
                const [doctors] = await pool.execute(`
                    SELECT id, first_name, last_name, specialization, phone, email
                    FROM users 
                    WHERE role = 'doctor' 
                    AND status = 'approved' 
                    AND specialization = ?
                    ORDER BY RAND()
                    LIMIT 5
                `, [primarySpecialization]);
                
                suggestedDoctors = doctors;
            }
        } else {
            // No specific specialization found, ask general questions
            if (!conversationData.generalDescription) {
                nextQuestion = `🏥 **Medical Assessment**\n\nI understand you're experiencing: **"${symptoms}"**\n\nTo help you find the right specialist, I need more information.\n\n**Please describe your symptoms in more detail:**\n\n• What exactly are you feeling?\n• When did it start?\n• How severe is it?\n• Any other symptoms?\n\nPlease provide as much detail as possible about your condition.`;
            } else {
                // Try to match again with more detailed information
                const detailedSymptoms = `${symptoms} ${conversationData.generalDescription}`;
                return await analyzeSymptomsInteractive(detailedSymptoms, patientId, sessionId);
            }
        }

        // Save conversation data
        await pool.execute(`
            UPDATE chatbot_interactions 
            SET symptoms = ?
            WHERE session_id = ? AND patient_id = ?
            ORDER BY created_at DESC
            LIMIT 1
        `, [JSON.stringify(conversationData), sessionId, patientId]);

        return {
            matchedSpecializations,
            suggestedDoctors,
            analysis: isComplete ? analysis : nextQuestion,
            isComplete,
            conversationData
        };

    } catch (error) {
        console.error('❌ Interactive symptom analysis error:', error);
        return {
            matchedSpecializations: ['General Medicine'],
            suggestedDoctors: [],
            analysis: 'I apologize, but I encountered an error while analyzing your symptoms. Please try again or contact our support team for assistance.',
            isComplete: false,
            conversationData: {}
        };
    }
};

// Generate final analysis based on collected data
const generateFinalAnalysis = (data, specializations) => {
    const primarySpecialization = specializations[0];
    let analysis = `🏥 **Medical Analysis Report**\n\n`;
    
    analysis += `**Primary Symptom:** ${data.mainSymptom}\n`;
    analysis += `**Pain Type:** ${data.painType}\n`;
    analysis += `**Location:** ${data.location}\n`;
    analysis += `**Duration:** ${data.duration}\n`;
    analysis += `**Severity:** ${data.severity}/10\n`;
    analysis += `**Additional Symptoms:** ${data.additionalSymptoms}\n\n`;
    
    // Risk assessment
    const severity = parseInt(data.severity) || 0;
    const isAcute = data.duration && data.duration.includes('Just started');
    const hasCardiacSymptoms = data.additionalSymptoms && 
        (data.additionalSymptoms.includes('Shortness of breath') || 
         data.additionalSymptoms.includes('Nausea') || 
         data.additionalSymptoms.includes('Sweating'));
    
    if (primarySpecialization === 'Cardiology') {
        if (severity >= 7 && isAcute && hasCardiacSymptoms) {
            analysis += `🚨 **URGENT MEDICAL ATTENTION REQUIRED**\n\n`;
            analysis += `Your symptoms suggest a potentially serious cardiac condition that requires immediate medical attention.\n\n`;
            analysis += `**Immediate Actions:**\n`;
            analysis += `• Call emergency services (911) immediately\n`;
            analysis += `• Do not drive yourself to the hospital\n`;
            analysis += `• Stay calm and rest while waiting for help\n\n`;
        } else if (severity >= 5) {
            analysis += `⚠️ **Moderate to High Priority**\n\n`;
            analysis += `Your symptoms should be evaluated by a cardiologist within 24 hours.\n\n`;
        } else {
            analysis += `📋 **Routine Evaluation Recommended**\n\n`;
            analysis += `Your symptoms can be evaluated during regular office hours.\n\n`;
        }
    }
    
    analysis += `**Recommended Specialist:** ${primarySpecialization}\n\n`;
    analysis += `**Next Steps:**\n`;
    analysis += `• Review the recommended specialists below\n`;
    analysis += `• Connect with a qualified ${primarySpecialization} doctor\n`;
    analysis += `• Bring this information to your appointment\n\n`;
    analysis += `**Remember:** This is a preliminary assessment. Only a qualified doctor can provide a proper diagnosis.`;
    
    return analysis;
};

// Start chatbot conversation
router.post('/start', verifyToken, requirePatient, async (req, res) => {
    try {
        const patientId = req.user.id;
        const sessionId = `chat_${patientId}_${Date.now()}`;

        const initialMessage = `🏥 **Welcome to Interactive Medical Assistant**\n\nHello! I'm your AI-powered medical assistant that will guide you through a systematic assessment of your symptoms.\n\n**How this works:**\n• I'll ask you questions one by one\n• Each answer helps me understand your condition better\n• I'll recommend the right specialist based on your responses\n• You can connect directly with recommended doctors\n\n**To get started, please describe your main symptom or health concern.**\n\nFor example:\n• "I have chest pain"\n• "I've been having headaches"\n• "My knee hurts"\n• "I have a rash"\n\nWhat symptoms are you experiencing today?`;

        await pool.execute(`
            INSERT INTO chatbot_interactions (patient_id, session_id, message_type, message, status)
            VALUES (?, ?, 'bot', ?, 'active')
        `, [patientId, sessionId, initialMessage]);

        res.json({
            success: true,
            sessionId: sessionId,
            message: initialMessage
        });

    } catch (error) {
        console.error('Start chatbot error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to start chatbot conversation'
        });
    }
});

// Send message to chatbot
router.post('/message', verifyToken, requirePatient, async (req, res) => {
    try {
        const { sessionId, message } = req.body;
        const patientId = req.user.id;

        if (!sessionId || !message) {
            return res.status(400).json({
                success: false,
                message: 'Session ID and message are required'
            });
        }

        // Save user message
        await pool.execute(`
            INSERT INTO chatbot_interactions (patient_id, session_id, message_type, message, status)
            VALUES (?, ?, 'user', ?, 'active')
        `, [patientId, sessionId, message]);

        // Enhanced greeting detection
        const messageLower = message.toLowerCase().trim();
        const greetings = ['hello', 'hey', 'good morning', 'good afternoon', 'good evening', 'how are you', 'hi there', 'greetings'];
        const isGreeting = greetings.some(greeting => messageLower.includes(greeting));
        
        let botResponse;
        let suggestedDoctors = [];
        let matchedSpecializations = [];
        let isComplete = false;

        if (isGreeting || (message.length < 5 && !messageLower.includes('pain') && !messageLower.includes('symptom'))) {
            botResponse = `👋 **Hello! I'm your Interactive Medical Assistant**\n\nI'm here to help you find the right healthcare specialist through a systematic assessment.\n\n**Please describe your main symptom or health concern to begin the assessment.**\n\nExamples:\n• "I have chest pain"\n• "I've been having headaches"\n• "My knee hurts"\n• "I have a rash"\n\nWhat symptoms are you experiencing today?`;
        } else {
            // Interactive symptom analysis
            const analysis = await analyzeSymptomsInteractive(message, patientId, sessionId);
            suggestedDoctors = analysis.suggestedDoctors;
            matchedSpecializations = analysis.matchedSpecializations;
            botResponse = analysis.analysis;
            isComplete = analysis.isComplete;
        }

        // Save bot response
        await pool.execute(`
            INSERT INTO chatbot_interactions (patient_id, session_id, message_type, message, symptoms, suggested_doctors, status)
            VALUES (?, ?, 'bot', ?, ?, ?, 'active')
        `, [
            patientId, 
            sessionId, 
            botResponse, 
            message, 
            JSON.stringify({}),
            JSON.stringify(suggestedDoctors)
        ]);

        console.log('📤 Sending interactive response:', {
            success: true,
            message: botResponse,
            suggestedDoctors: suggestedDoctors.length,
            matchedSpecializations: matchedSpecializations,
            isComplete: isComplete
        });

        res.json({
            success: true,
            message: botResponse,
            suggestedDoctors: suggestedDoctors,
            matchedSpecializations: matchedSpecializations,
            isComplete: isComplete
        });

    } catch (error) {
        console.error('❌ Interactive chatbot message error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to process message. Please try again.'
        });
    }
});

// Connect to doctor from chatbot
router.post('/connect-doctor', verifyToken, requirePatient, async (req, res) => {
    try {
        console.log('🔗 Connect doctor request received:', req.body);
        const { doctorId, sessionId } = req.body;
        const patientId = req.user.id;

        if (!doctorId || !sessionId) {
            return res.status(400).json({
                success: false,
                message: 'Doctor ID and session ID are required'
            });
        }

        // Get doctor information
        const [doctors] = await pool.execute(
            'SELECT id, first_name, last_name, specialization FROM users WHERE id = ? AND role = ? AND status = ?',
            [doctorId, 'doctor', 'approved']
        );

        if (doctors.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Doctor not found or not available'
            });
        }

        const doctor = doctors[0];

        // Create or update chat session
        const [existingSessions] = await pool.execute(
            'SELECT id FROM chat_sessions WHERE patient_id = ? AND doctor_id = ? AND status = "waiting"',
            [patientId, doctorId]
        );

        let chatSessionId;
        if (existingSessions.length > 0) {
            chatSessionId = existingSessions[0].id;
            await pool.execute(
                'UPDATE chat_sessions SET status = "active", last_message_at = NOW() WHERE id = ?',
                [chatSessionId]
            );
        } else {
            const [result] = await pool.execute(`
                INSERT INTO chat_sessions (patient_id, doctor_id, status)
                VALUES (?, ?, 'active')
            `, [patientId, doctorId]);
            chatSessionId = result.insertId;
        }

        // Update chatbot interaction
        await pool.execute(`
            UPDATE chatbot_interactions 
            SET recommended_doctor_id = ?, status = 'escalated'
            WHERE session_id = ? AND patient_id = ?
        `, [doctorId, sessionId, patientId]);

        // Save system message
        const systemMessage = `✅ **Connection Established**\n\nYou are now connected to **Dr. ${doctor.first_name} ${doctor.last_name}** (${doctor.specialization}).\n\nYou can now chat directly with the doctor about your symptoms and receive professional medical advice.\n\n**Next Steps:**\n• The doctor will be notified of your connection request\n• You can start chatting immediately\n• The doctor will respond as soon as they're available\n\n**Remember:** This is for medical consultation only. For emergencies, call emergency services immediately.`;
        
        await pool.execute(`
            INSERT INTO chatbot_interactions (patient_id, session_id, message_type, message, status)
            VALUES (?, ?, 'system', ?, 'escalated')
        `, [patientId, sessionId, systemMessage]);

        // Emit WebSocket notification to doctor
        const io = req.app.get('io');
        if (io) {
            const [patientInfo] = await pool.execute(
                'SELECT first_name, last_name FROM users WHERE id = ?',
                [patientId]
            );
            
            const patientName = patientInfo.length > 0 ? 
                `${patientInfo[0].first_name} ${patientInfo[0].last_name}` : 'Unknown Patient';
            
            io.to(`doctor-${doctorId}`).emit('chatbot-connection-request', {
                patientId: patientId,
                patientName: patientName,
                sessionId: sessionId,
                chatSessionId: chatSessionId,
                message: `🏥 **New Patient Connection Request**\n\n${patientName} wants to chat with you through our medical assistant.\n\n**Specialization Match:** ${doctor.specialization}\n**Connection Time:** ${new Date().toLocaleString()}`,
                timestamp: new Date().toISOString()
            });
        }

        res.json({
            success: true,
            message: systemMessage,
            doctor: doctor,
            chatSessionId: chatSessionId
        });

    } catch (error) {
        console.error('❌ Connect doctor error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to connect to doctor. Please try again.'
        });
    }
});

// Get chatbot conversation history
router.get('/history/:sessionId', verifyToken, requirePatient, async (req, res) => {
    try {
        const { sessionId } = req.params;
        const patientId = req.user.id;

        const [messages] = await pool.execute(`
            SELECT message_type, message, symptoms, suggested_doctors, created_at
            FROM chatbot_interactions
            WHERE session_id = ? AND patient_id = ?
            ORDER BY created_at ASC
        `, [sessionId, patientId]);

        res.json({
            success: true,
            messages: messages
        });

    } catch (error) {
        console.error('❌ Get chatbot history error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get conversation history'
        });
    }
});

module.exports = router;
