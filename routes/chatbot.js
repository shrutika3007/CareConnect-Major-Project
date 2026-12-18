require('dotenv').config();
const express = require('express');
const Groq = require('groq-sdk');
const { pool } = require('../database/connection-xampp-local');
const { verifyToken, requirePatient } = require('../middleware/auth');

const router = express.Router();

// ─── Groq AI Client ───────────────────────────────────────────────
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// ─── Per-session conversation history (in-memory) ─────────────────
// Each session stores: { messages: [{role, content}], condition: string|null }
const sessionHistory = new Map();

// ─── Medical System Prompt ────────────────────────────────────────
const SYSTEM_PROMPT = `You are a professional AI Medical Assistant integrated into a hospital's patient portal in India. Your role is to help patients understand their symptoms and guide them to the right care.

STRICT RULES:
1. Ask about symptoms ONE question at a time. Never ask multiple questions in one response.
2. First ask the main symptom, then ONE follow-up at a time (e.g., duration, then severity, then other symptoms).
3. After gathering enough info (usually 3-4 turns), give a clear assessment with urgency level.
4. NEVER diagnose. Always say "This is not a confirmed diagnosis."
5. For EMERGENCY symptoms (chest pain, stroke, heavy bleeding, seizure, cannot breathe), immediately say call 108 and advise emergency action. Skip follow-up questions.
6. Always include an urgency label: 🔴 Emergency / 🟠 High / 🟡 Moderate / 🟢 Low
7. Support Hindi queries. Reply in Hindi if the patient writes in Hindi.
8. If unsure or symptoms are vague, ask the patient to describe more clearly.
9. When you have completed your assessment, end with: "Type **'find doctor'** if you'd like to connect with a specialist."
10. If patient says "find doctor", "end chat", "bye" — respond accordingly.
11. Emergency number in India: 108
12. Do NOT recommend specific medicines or drug dosages.
13. Keep responses concise and easy to understand for a general patient.
14. The specializations available in our system are: Cardiology, Neurology, Pulmonology, Gynecology, Endocrinology, Psychiatry, Nephrology, Dermatology, General Medicine, Emergency Medicine, Pediatrics, Orthopedics, Gastroenterology, Ophthalmology, ENT.

FORMAT for assessment:
🔴/🟠/🟡/🟢 **Urgency Level: [level]**
[Assessment text]
Type **'find doctor'** if you'd like to connect with a specialist.`;

// ─── Emergency keywords — checked LOCALLY before AI call ─────────
const EMERGENCY_PATTERNS = [
    /\bchest pain\b/i, /\bheart attack\b/i, /\bcannot breathe\b/i, /\bcan't breathe\b/i,
    /\bbleed(ing)? heavily\b/i, /\bheavy bleeding\b/i, /\bstroke\b/i, /\bseizure\b/i,
    /\bunconscious\b/i, /\bnot breathing\b/i, /\bface drooping\b/i, /\baccident.*bleed/i,
    /सीने में दर्द/i, /\bcan not breathe\b/i
];

const isLocalEmergency = (msg) => EMERGENCY_PATTERNS.some(p => p.test(msg));

// ─── Detect explicit doctor request ──────────────────────────────
const wantsDoctorNow = (msg) => {
    const m = msg.toLowerCase().trim();
    return ['find doctor', 'recommend doctor', 'connect doctor', 'need doctor',
        'see doctor', 'get doctor', 'book doctor', 'yes find', 'connect me',
        'yes doctor', 'find me a doctor'].some(k => m.includes(k));
};

// ─── Detect if user typed a specialization name directly ──────────
// Maps common doctor/specialization names to our DB specialization values
const SPEC_MAP = {
    'ophthalmologist': 'Ophthalmology', 'ophthalmology': 'Ophthalmology',
    'eye doctor': 'Ophthalmology', 'eye specialist': 'Ophthalmology',
    'cardiologist': 'Cardiology', 'cardiology': 'Cardiology',
    'heart doctor': 'Cardiology', 'heart specialist': 'Cardiology',
    'neurologist': 'Neurology', 'neurology': 'Neurology',
    'brain doctor': 'Neurology', 'brain specialist': 'Neurology',
    'pulmonologist': 'Pulmonology', 'pulmonology': 'Pulmonology',
    'lung doctor': 'Pulmonology', 'chest specialist': 'Pulmonology',
    'gynecologist': 'Gynecology', 'gynecology': 'Gynecology',
    'gynaecologist': 'Gynecology', 'obstetrician': 'Gynecology',
    'endocrinologist': 'Endocrinology', 'endocrinology': 'Endocrinology',
    'diabetes doctor': 'Endocrinology', 'thyroid doctor': 'Endocrinology',
    'psychiatrist': 'Psychiatry', 'psychiatry': 'Psychiatry',
    'mental health': 'Psychiatry', 'psychologist': 'Psychiatry',
    'nephrologist': 'Nephrology', 'nephrology': 'Nephrology',
    'kidney doctor': 'Nephrology', 'kidney specialist': 'Nephrology',
    'dermatologist': 'Dermatology', 'dermatology': 'Dermatology',
    'skin doctor': 'Dermatology', 'skin specialist': 'Dermatology',
    'general physician': 'General Medicine', 'general medicine': 'General Medicine',
    'general doctor': 'General Medicine', 'gp': 'General Medicine',
    'pediatrician': 'Pediatrics', 'pediatrics': 'Pediatrics',
    'child doctor': 'Pediatrics', 'children doctor': 'Pediatrics',
    'orthopedic': 'Orthopedics', 'orthopedics': 'Orthopedics',
    'orthopaedic': 'Orthopedics', 'bone doctor': 'Orthopedics',
    'joint specialist': 'Orthopedics',
    'gastroenterologist': 'Gastroenterology', 'gastroenterology': 'Gastroenterology',
    'stomach doctor': 'Gastroenterology', 'digestive specialist': 'Gastroenterology',
    'ent': 'ENT', 'ear nose throat': 'ENT',
    'ent specialist': 'ENT', 'ear doctor': 'ENT',
    'emergency doctor': 'Emergency Medicine', 'emergency': 'Emergency Medicine',
};

const detectSpecializationRequest = (msg) => {
    const m = msg.toLowerCase().trim();
    for (const [key, spec] of Object.entries(SPEC_MAP)) {
        if (m === key || m.startsWith(key + ' ') || m.endsWith(' ' + key) || m.includes('find ' + key) || m.includes('need ' + key) || m.includes('connect ' + key) || m.includes('show ' + key)) {
            return spec;
        }
    }
    return null;
};

// ─── Specialty aliases (what the DB might store) ─────────────────
// Each entry: canonical name → array of possible DB column values
const SPEC_ALIASES = {
    'Ophthalmology': ['ophthalmology', 'eye', 'ophthal', 'ophthalmologist'],
    'Cardiology': ['cardiology', 'cardiac', 'cardiologist', 'heart'],
    'Neurology': ['neurology', 'neuro', 'neurologist', 'brain'],
    'Pulmonology': ['pulmonology', 'pulmonologist', 'lung', 'respiratory', 'chest'],
    'Gynecology': ['gynecology', 'gynaecology', 'gynecologist', 'gynaecologist', 'obs', 'obstetrics', 'women'],
    'Endocrinology': ['endocrinology', 'endocrinologist', 'diabetes', 'thyroid', 'hormones'],
    'Psychiatry': ['psychiatry', 'psychiatrist', 'mental health', 'psychology', 'psychologist'],
    'Nephrology': ['nephrology', 'nephrologist', 'kidney', 'renal'],
    'Dermatology': ['dermatology', 'dermatologist', 'skin'],
    'General Medicine': ['general medicine', 'general physician', 'gp', 'internal medicine', 'medicine', 'general'],
    'Pediatrics': ['pediatrics', 'paediatrics', 'pediatrician', 'paediatrician', 'child', 'children'],
    'Orthopedics': ['orthopedics', 'orthopaedics', 'orthopedic', 'orthopaedic', 'bone', 'joint', 'spine'],
    'Gastroenterology': ['gastroenterology', 'gastroenterologist', 'stomach', 'digestive', 'gut', 'gastro'],
    'ENT': ['ent', 'ear nose throat', 'otolaryngology', 'otolaryngologist', 'ear', 'nose', 'throat'],
    'Emergency Medicine': ['emergency medicine', 'emergency', 'casualty', 'trauma'],
};

// ─── Fetch doctors from DB with smart alias matching ─────────────
const getDoctors = async (specialization = null) => {
    try {
        if (specialization) {
            // Get all aliases for this specialization
            const aliases = SPEC_ALIASES[specialization] || [specialization.toLowerCase()];

            // Build dynamic OR query: specialization LIKE '%alias1%' OR LIKE '%alias2%' ...
            const conditions = aliases.map(() => `LOWER(specialization) LIKE ?`).join(' OR ');
            const params = aliases.map(a => `%${a}%`);

            const [docs] = await pool.execute(
                `SELECT id, first_name, last_name, specialization, phone, email
                 FROM users WHERE role='doctor' AND status='approved'
                 AND (${conditions})
                 ORDER BY RAND() LIMIT 10`,
                params
            );

            if (docs.length > 0) return docs;
            // No match found — return empty (caller handles UI message)
            return [];
        }

        // No specialization given — return all available doctors
        const [docs] = await pool.execute(
            `SELECT id, first_name, last_name, specialization, phone, email
             FROM users WHERE role='doctor' AND status='approved'
             ORDER BY RAND() LIMIT 10`
        );
        return docs;
    } catch (e) {
        console.error('getDoctors error:', e);
        return [];
    }
};

// ─── Extract specialization from AI response ──────────────────────
const extractSpecialization = (text) => {
    const specs = ['Cardiology', 'Neurology', 'Pulmonology', 'Gynecology', 'Endocrinology',
        'Psychiatry', 'Nephrology', 'Dermatology', 'General Medicine', 'Emergency Medicine',
        'Pediatrics', 'Orthopedics', 'Gastroenterology', 'Ophthalmology', 'ENT'];
    for (const s of specs) {
        if (text.toLowerCase().includes(s.toLowerCase())) return s;
    }
    return null;
};

// ─── Main AI Response Function ────────────────────────────────────
const getAIResponse = async (sessionId, userMessage) => {
    // Get or create session history
    if (!sessionHistory.has(sessionId)) {
        sessionHistory.set(sessionId, { messages: [], specialization: null });
    }
    const session = sessionHistory.get(sessionId);

    // Add user message to history
    session.messages.push({ role: 'user', content: userMessage });

    // Keep history to last 20 messages to stay within token limits
    if (session.messages.length > 20) {
        session.messages = session.messages.slice(-20);
    }

    // Call Groq API
    const completion = await groq.chat.completions.create({
        model: 'llama-3.3-70b-versatile',
        messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            ...session.messages
        ],
        temperature: 0.4,      // Lower = more consistent medical responses
        max_tokens: 500,       // Keep responses concise
        top_p: 0.9
    });

    const botMessage = completion.choices[0]?.message?.content || 'I apologize, I could not process your query. Please try again.';

    // Add bot response to history
    session.messages.push({ role: 'assistant', content: botMessage });

    // Try to detect specialization from response for later doctor matching
    const detectedSpec = extractSpecialization(botMessage);
    if (detectedSpec) session.specialization = detectedSpec;

    sessionHistory.set(sessionId, session);

    return { botMessage, specialization: session.specialization };
};

// ─── Routes ───────────────────────────────────────────────────────

// Start chatbot session
router.post('/start', verifyToken, requirePatient, async (req, res) => {
    try {
        const patientId = req.user.id;
        const sessionId = `chat_${patientId}_${Date.now()}`;

        // Initialize session history
        sessionHistory.set(sessionId, { messages: [], specialization: null });

        const initialMessage =
            `👋 Hello! I'm your AI Medical Assistant, powered by advanced AI.\n\n` +
            `I'm here to help you understand your symptoms and guide you to the right specialist.\n\n` +
            `🩺 **How to use:**\n` +
            `• Describe how you're feeling — I'll ask follow-up questions one at a time\n` +
            `• After my assessment, type **"find doctor"** to connect with a specialist\n\n` +
            `🚨 **Emergency?** Call **108** immediately.\n\n` +
            `What symptoms are you experiencing today?`;

        await pool.execute(
            `INSERT INTO chatbot_interactions (patient_id, session_id, message_type, message, status) VALUES (?, ?, 'bot', ?, 'active')`,
            [patientId, sessionId, initialMessage]
        );

        res.json({ success: true, sessionId, message: initialMessage });

    } catch (error) {
        console.error('Start chatbot error:', error);
        res.status(500).json({ success: false, message: 'Failed to start chatbot' });
    }
});

// Send message to chatbot
router.post('/message', verifyToken, requirePatient, async (req, res) => {
    try {
        const { sessionId, message } = req.body;
        const patientId = req.user.id;

        if (!sessionId || !message) {
            return res.status(400).json({ success: false, message: 'Session ID and message are required' });
        }

        // Save user message to DB
        await pool.execute(
            `INSERT INTO chatbot_interactions (patient_id, session_id, message_type, message, status) VALUES (?, ?, 'user', ?, 'active')`,
            [patientId, sessionId, message]
        );

        const msgLower = message.toLowerCase().trim();
        let botResponse = '';
        let suggestedDoctors = [];

        // ── Handle special commands locally (no AI needed) ──────────
        if (msgLower === 'end chat' || msgLower === 'bye' || msgLower === 'quit' || msgLower === 'end') {
            sessionHistory.delete(sessionId); // Clear conversation
            botResponse = `Thank you for using the Medical Assistant! 😊\n\nStay healthy! If you need help again anytime, I'm here.\n\n🚨 In any emergency, always call **108** immediately.`;

        } else if (wantsDoctorNow(msgLower)) {
            // Patient wants doctor — fetch by the specialty detected from conversation
            const session = sessionHistory.get(sessionId);
            const spec = session?.specialization || null;
            suggestedDoctors = await getDoctors(spec);
            if (suggestedDoctors.length > 0) {
                botResponse = `Here are ${spec ? `**${spec}**` : 'available'} specialists you can connect with:`;
            } else if (spec) {
                botResponse = `I couldn't find any **${spec}** specialists available right now.\n\nPlease contact the hospital directly or call **108** for emergencies.`;
            } else {
                suggestedDoctors = await getDoctors(null); // No specific spec — show all
                botResponse = suggestedDoctors.length > 0
                    ? `Here are available doctors you can connect with:`
                    : `No doctors are currently available. Please call **108** for emergencies.`;
            }

        } else if (detectSpecializationRequest(msgLower)) {
            // Patient typed a specialization name directly (e.g. "Ophthalmologist")
            const spec = detectSpecializationRequest(msgLower);
            // Update session specialization so follow-up 'find doctor' is also correct
            const session = sessionHistory.get(sessionId);
            if (session) { session.specialization = spec; sessionHistory.set(sessionId, session); }
            suggestedDoctors = await getDoctors(spec);
            if (suggestedDoctors.length > 0) {
                botResponse = `Here are **${spec}** specialists available for you to connect with:`;
            } else {
                botResponse = `I'm sorry, there are no **${spec}** specialists currently available in our system.\n\nPlease contact the hospital directly, or type **"find doctor"** to see all available doctors.`;
            }

        } else if (isLocalEmergency(message)) {
            // ── Emergency: respond instantly, still pass through AI ──
            botResponse = `🚨 **EMERGENCY DETECTED**\n\nPlease call **108** immediately or go to the nearest emergency room.\n\nDo NOT drive yourself.\n\nType **'find doctor'** to connect with an emergency doctor right now.`;
            // Also run through AI to get a more specific response
            try {
                const { botMessage } = await getAIResponse(sessionId, message);
                botResponse = botMessage; // AI gives better contextual emergency advice
            } catch (e) {
                console.error('AI error during emergency (using local fallback):', e.message);
            }

        } else {
            // ── Normal message — send to Groq AI ─────────────────────
            const { botMessage } = await getAIResponse(sessionId, message);
            botResponse = botMessage;
        }

        // Save bot response to DB
        await pool.execute(
            `INSERT INTO chatbot_interactions (patient_id, session_id, message_type, message, symptoms, suggested_doctors, status) VALUES (?, ?, 'bot', ?, ?, ?, 'active')`,
            [patientId, sessionId, botResponse, message, JSON.stringify(suggestedDoctors)]
        );

        res.json({
            success: true,
            message: botResponse,
            suggestedDoctors,
            matchedSpecializations: []
        });

    } catch (error) {
        console.error('Chatbot message error:', error);

        // Friendly error message if Groq fails
        let errMsg = 'I\'m having trouble connecting right now. ';
        if (error.message?.includes('API')) {
            errMsg += 'Please try again in a moment.';
        } else if (error.message?.includes('network') || error.message?.includes('timeout')) {
            errMsg += 'Please check your connection and try again.';
        } else {
            errMsg += 'For urgent medical help, please call **108**.';
        }

        res.status(500).json({ success: false, message: errMsg });
    }
});

// Connect to doctor from chatbot
router.post('/connect-doctor', verifyToken, requirePatient, async (req, res) => {
    try {
        console.log('Connect doctor request received:', req.body);
        const { doctorId, sessionId } = req.body;
        const patientId = req.user.id;

        if (!doctorId || !sessionId) {
            return res.status(400).json({ success: false, message: 'Doctor ID and session ID are required' });
        }

        const [doctors] = await pool.execute(
            'SELECT id, first_name, last_name, specialization FROM users WHERE id = ? AND role = ? AND status = ?',
            [doctorId, 'doctor', 'approved']
        );

        if (doctors.length === 0) {
            return res.status(404).json({ success: false, message: 'Doctor not found' });
        }

        const doctor = doctors[0];

        // Check for existing active chat session
        const [existingSessions] = await pool.execute(
            'SELECT id FROM chat_sessions WHERE patient_id = ? AND doctor_id = ? AND status = ?',
            [patientId, doctorId, 'active']
        );

        let chatSessionId;
        if (existingSessions.length > 0) {
            chatSessionId = existingSessions[0].id;
        } else {
            const [result] = await pool.execute(
                'INSERT INTO chat_sessions (patient_id, doctor_id, status) VALUES (?, ?, ?)',
                [patientId, doctorId, 'active']
            );
            chatSessionId = result.insertId;
        }

        res.json({
            success: true,
            message: `Connected to Dr. ${doctor.first_name} ${doctor.last_name}`,
            chatSession: { id: chatSessionId, doctor }
        });

    } catch (error) {
        console.error('Connect doctor error:', error);
        res.status(500).json({ success: false, message: 'Failed to connect to doctor' });
    }
});

// Get chat history
router.get('/history/:sessionId', verifyToken, requirePatient, async (req, res) => {
    try {
        const { sessionId } = req.params;
        const patientId = req.user.id;

        const [messages] = await pool.execute(
            `SELECT id, message_type, message, suggested_doctors, created_at
             FROM chatbot_interactions
             WHERE patient_id = ? AND session_id = ?
             ORDER BY created_at ASC`,
            [patientId, sessionId]
        );

        res.json({ success: true, messages });

    } catch (error) {
        console.error('Chat history error:', error);
        res.status(500).json({ success: false, message: 'Failed to get chat history' });
    }
});

module.exports = router;
