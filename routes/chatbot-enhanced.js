const express = require('express');
const { pool } = require('../database/connection-cpanel');
const { verifyToken, requirePatient, requireDoctor } = require('../middleware/auth');

const router = express.Router();

// Enhanced AI-powered symptom analysis with medical database
const analyzeSymptoms = async (symptoms, patientId) => {
    try {
        console.log('🔍 Analyzing symptoms:', symptoms);
        
        const symptomsLower = symptoms.toLowerCase();
        
        // First, try to find matching symptoms in our medical database
        const [symptomMatches] = await pool.execute(`
            SELECT DISTINCT s.id, s.name, s.severity, sk.keyword, sk.weight
            FROM symptoms s
            LEFT JOIN symptom_keywords sk ON s.id = sk.symptom_id
            WHERE sk.keyword IS NOT NULL 
            AND (LOWER(s.name) LIKE ? OR LOWER(sk.keyword) LIKE ?)
            ORDER BY sk.weight DESC, s.severity DESC
        `, [`%${symptomsLower}%`, `%${symptomsLower}%`]);

        console.log('📊 Symptom matches found:', symptomMatches.length);

        let matchedSpecializations = [];
        let suggestedDoctors = [];
        let analysis = '';

        if (symptomMatches.length > 0) {
            // Get the top matching symptoms
            const topSymptoms = symptomMatches.slice(0, 5);
            console.log('🎯 Top symptoms:', topSymptoms);

            // Find conditions associated with these symptoms
            const symptomIds = topSymptoms.map(s => s.id);
            const [conditionMatches] = await pool.execute(`
                SELECT DISTINCT c.id, c.name, c.severity, c.specialization_id, ms.name as specialization_name
                FROM medical_conditions c
                JOIN condition_symptoms cs ON c.id = cs.condition_id
                JOIN medical_specializations ms ON c.specialization_id = ms.id
                WHERE cs.symptom_id IN (${symptomIds.map(() => '?').join(',')})
                ORDER BY c.severity DESC, cs.frequency DESC
            `, symptomIds);

            console.log('🏥 Condition matches:', conditionMatches.length);

            if (conditionMatches.length > 0) {
                // Get unique specializations
                const specializations = [...new Set(conditionMatches.map(c => c.specialization_name))];
                matchedSpecializations = specializations.slice(0, 3); // Top 3 specializations

                console.log('👨‍⚕️ Matched specializations:', matchedSpecializations);

                // Find doctors for these specializations
                if (matchedSpecializations.length > 0) {
                    const [doctors] = await pool.execute(`
                        SELECT id, first_name, last_name, specialization, phone, email
                        FROM users 
                        WHERE role = 'doctor' 
                        AND status = 'approved' 
                        AND specialization IN (${matchedSpecializations.map(() => '?').join(',')})
                        ORDER BY RAND()
                        LIMIT 5
                    `, matchedSpecializations);
                    
                    suggestedDoctors = doctors;
                    console.log('👩‍⚕️ Found doctors:', suggestedDoctors.length);
                }
            }
        }

        // Fallback to enhanced keyword matching if no database matches
        if (matchedSpecializations.length === 0) {
            console.log('🔄 Using enhanced keyword matching');
            
            const symptomKeywords = {
                'Cardiology': ['chest pain', 'heart pain', 'heart palpitations', 'shortness of breath', 'chest tightness', 'heart attack', 'cardiac', 'breathing problems', 'palpitation', 'heartbeat irregular', 'cardio', 'angina', 'chest pressure', 'heart problem', 'heart disease', 'cardiac arrest', 'heart failure', 'dizziness', 'fainting', 'swelling legs', 'high blood pressure'],
                'Neurology': ['headache', 'dizziness', 'seizures', 'memory loss', 'numbness', 'migraine', 'seizure', 'stroke', 'paralysis', 'brain', 'nerve pain', 'neurological', 'tremor', 'confusion', 'brain injury', 'epilepsy', 'parkinson', 'balance problems', 'tingling', 'double vision'],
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

            for (const [specialization, keywords] of Object.entries(symptomKeywords)) {
                for (const keyword of keywords) {
                    if (symptomsLower.includes(keyword)) {
                        if (!matchedSpecializations.includes(specialization)) {
                            matchedSpecializations.push(specialization);
                        }
                    }
                }
            }

            // Get doctors for matched specializations
            if (matchedSpecializations.length > 0) {
                const [doctors] = await pool.execute(`
                    SELECT id, first_name, last_name, specialization, phone, email
                    FROM users 
                    WHERE role = 'doctor' 
                    AND status = 'approved' 
                    AND specialization IN (${matchedSpecializations.map(() => '?').join(',')})
                    ORDER BY RAND()
                    LIMIT 5
                `, matchedSpecializations);
                
                suggestedDoctors = doctors;
            }
        }

        // Generate comprehensive analysis based on findings
        if (matchedSpecializations.length > 0 && suggestedDoctors.length > 0) {
            const primarySpecialization = matchedSpecializations[0];
            const conditionSeverity = symptomMatches.length > 0 ? symptomMatches[0].severity : 'moderate';
            
            analysis = `🏥 **Medical Analysis Report**\n\n`;
            analysis += `**Symptoms Reported:** "${symptoms}"\n\n`;
            analysis += `**Recommended Specialization:** ${primarySpecialization}\n\n`;
            
            if (conditionSeverity === 'critical' || conditionSeverity === 'severe') {
                analysis += `⚠️ **URGENT ATTENTION REQUIRED**\n`;
                analysis += `Your symptoms suggest a potentially serious condition that requires immediate medical attention. Please seek emergency care if symptoms worsen.\n\n`;
            } else if (conditionSeverity === 'moderate') {
                analysis += `📋 **Moderate Priority**\n`;
                analysis += `Your symptoms should be evaluated by a specialist within 24-48 hours.\n\n`;
            } else {
                analysis += `✅ **Routine Care**\n`;
                analysis += `Your symptoms can be addressed during regular office hours.\n\n`;
            }
            
            analysis += `**Available Specialists:** I found ${suggestedDoctors.length} qualified ${primarySpecialization} specialist(s) in our system:\n\n`;
            
            if (matchedSpecializations.length > 1) {
                analysis += `**Alternative Specializations:** You may also consider consulting with ${matchedSpecializations.slice(1).join(' or ')} specialists.\n\n`;
            }
            
            analysis += `**Next Steps:** Please review the recommended doctors below and connect with one who can provide expert care for your condition.`;
            
        } else if (matchedSpecializations.length > 0 && suggestedDoctors.length === 0) {
            analysis = `🏥 **Medical Analysis Report**\n\n`;
            analysis += `**Symptoms Reported:** "${symptoms}"\n\n`;
            analysis += `**Recommended Specialization:** ${matchedSpecializations[0]}\n\n`;
            analysis += `⚠️ **Specialist Availability:** I don't see any ${matchedSpecializations[0]} specialists available in our system right now.\n\n`;
            analysis += `**Alternative:** You can book an appointment with a General Medicine doctor who can refer you to the right specialist or provide initial evaluation.\n\n`;
            analysis += `**Recommendation:** Consider contacting your local hospital or medical center for immediate specialist care.`;
            
        } else {
            analysis = `🏥 **Medical Assessment**\n\n`;
            analysis += `**Symptoms Reported:** "${symptoms}"\n\n`;
            analysis += `I understand you're experiencing discomfort. To provide you with the most accurate medical guidance, I need more specific information about your symptoms.\n\n`;
            analysis += `**Please provide details about:**\n`;
            analysis += `• **Type of pain/discomfort:** Sharp, dull, burning, throbbing?\n`;
            analysis += `• **Location:** Where exactly are you experiencing symptoms?\n`;
            analysis += `• **Duration:** How long have you had these symptoms?\n`;
            analysis += `• **Severity:** Rate your pain/discomfort from 1-10\n`;
            analysis += `• **Triggers:** What makes symptoms better or worse?\n`;
            analysis += `• **Additional symptoms:** Any other symptoms you've noticed?\n\n`;
            analysis += `**General Recommendation:** For now, I recommend consulting with a General Medicine doctor for proper evaluation and initial assessment.`;
        }

        console.log('📋 Final analysis:', analysis);
        console.log('👩‍⚕️ Suggested doctors:', suggestedDoctors.length);

        return {
            matchedSpecializations,
            suggestedDoctors,
            analysis
        };

    } catch (error) {
        console.error('❌ Symptom analysis error:', error);
        return {
            matchedSpecializations: ['General Medicine'],
            suggestedDoctors: [],
            analysis: 'I apologize, but I encountered an error while analyzing your symptoms. Please try again or contact our support team for assistance. For immediate medical concerns, please visit your nearest emergency room.'
        };
    }
};

// Start chatbot conversation
router.post('/start', verifyToken, requirePatient, async (req, res) => {
    try {
        const patientId = req.user.id;
        const sessionId = `chat_${patientId}_${Date.now()}`;

        // Enhanced initial message
        const initialMessage = `🏥 **Welcome to Medical Assistant**\n\nHello! I'm your AI-powered medical assistant, designed to help you find the right healthcare specialist for your needs.\n\n**How I can help you:**\n• Analyze your symptoms and recommend appropriate specialists\n• Connect you with qualified doctors in our network\n• Provide initial medical guidance and triage\n\n**To get started, please describe:**\n• Your current symptoms or health concerns\n• Any pain, discomfort, or unusual sensations\n• Duration and severity of your symptoms\n\n**Important:** I'm here to assist with finding the right doctor, but I cannot replace professional medical diagnosis or treatment.\n\nWhat symptoms or health concerns can I help you with today?`;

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

        if (isGreeting || (message.length < 5 && !messageLower.includes('pain') && !messageLower.includes('symptom') && !messageLower.includes('heart') && !messageLower.includes('problem'))) {
            // Enhanced greeting response
            botResponse = `👋 **Hello! I'm your Medical Assistant**\n\nI'm here to help you find the right healthcare specialist for your needs.\n\n**To provide the best assistance, please tell me about:**\n\n🔍 **Your Symptoms:**\n• What specific symptoms are you experiencing?\n• Where is the pain or discomfort located?\n• How long have you had these symptoms?\n\n📊 **Symptom Details:**\n• Rate your pain/discomfort (1-10 scale)\n• What makes it better or worse?\n• Any other symptoms you've noticed?\n\n🏥 **Examples of what to tell me:**\n• "I have chest pain and shortness of breath"\n• "I've been having headaches for 3 days"\n• "My knee hurts when I walk"\n• "I have a rash on my arm"\n\n**What symptoms or health concerns can I help you with today?**`;
        } else {
            // Analyze symptoms and get doctor recommendations
            const analysis = await analyzeSymptoms(message, patientId);
            suggestedDoctors = analysis.suggestedDoctors;
            matchedSpecializations = analysis.matchedSpecializations;
            botResponse = analysis.analysis;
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
            JSON.stringify(suggestedDoctors)
        ]);

        console.log('📤 Sending enhanced response:', {
            success: true,
            message: botResponse,
            suggestedDoctors: suggestedDoctors.length,
            matchedSpecializations: matchedSpecializations
        });

        res.json({
            success: true,
            message: botResponse,
            suggestedDoctors: suggestedDoctors,
            matchedSpecializations: matchedSpecializations
        });

    } catch (error) {
        console.error('❌ Chatbot message error:', error);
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
