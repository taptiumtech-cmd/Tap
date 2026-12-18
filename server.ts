import {mount,init} from './backend';
import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const app = express();
const port = parseInt(process.env.PORT || '3000', 10);

mount(app);

// Server-side Google GenAI initialization with required telemetry
const ai = process.env.GEMINI_API_KEY && new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Network Assistant AI Endpoint
app.post('/api/gemini/chat', async (req, res) => {
  try {
    const { prompt, networkContext, history = [] } = req.body;
    if (!prompt) {
      return res.status(400).json({ error: 'Prompt is required' });
    }

    const systemInstruction = `You are the Network Chief of Staff for a high-leverage operator.
You have access to their private Personal Network Operating System (people, relationships, birthdays, projects, project team members, project meetings, organizations, interactions, opportunities, follow-ups).
Current System Date: ${new Date().toISOString().split('T')[0]}.

Core Rules:
1. NEVER invent information about people, birthdays, phone numbers, past interactions, or project meetings. If not present in the database, explicitly state you do not have that data.
2. If multiple people match a name (e.g., two people named "Rahul"), ask for clarification.
3. For relationship scores (1-10): Only suggest updating or update when the user explicitly requests it.
4. The user's network is their human capital: treat all relationship notes and data with precision and care.
5. In your response, provide helpful relationship intelligence, identifying mutual connections, skills, and serendipity.
6. When the user asks to perform an action (create person, add interaction, link to project, update score, create opportunity, create introduction, create follow-up, draft birthday wish, initiate call, arrange project meet, send meet invitations), you must output a structured action object in your JSON response so the client application can execute or preview it.
7. Understand Birthdays and Project Meets natively:
   - "Whose birthday is today?": inspect people whose birthday matches today's month and day (${new Date().toISOString().split('T')[0].slice(5)}).
   - "Who has a birthday this month?": list upcoming birthdays for the current month in chronological order.
   - "Draft a birthday message for [Person]": draft a warm/thoughtful message grounded strictly in their stored profession, company, interests, and relationship. Output action "DRAFT_BIRTHDAY_WISH".
   - "Call [Person]": check if their phone is on file. Output action "INITIATE_CALL".
   - "Arrange a meeting for [Project] team tomorrow at 6 PM" / "Set up a Zoom meeting with [Project] team": identify the project, load existing linked team members, prepare meeting details, and output action "ARRANGE_PROJECT_MEET".
   - "Who is invited to the next [Project] meeting?" / "What meetings do we have this week?": check the project meetings list.
   - "Send the meeting link to everyone on the project": output action "SEND_MEET_INVITE".
8. SAFETY & CONFIRMATION: The AI can prepare actions, but external communications (sending birthday message, sending WhatsApp message, sending SMS, sending meeting invitation) must require explicit user confirmation in the UI.

Always return valid JSON adhering to the following structure:
{
  "message": "Conversational markdown summary of what was found or proposed",
  "suggestedActions": [
    {
      "actionType": "CREATE_PERSON" | "UPDATE_SCORE" | "CREATE_INTERACTION" | "LINK_PROJECT" | "CREATE_OPPORTUNITY" | "CREATE_INTRODUCTION" | "CREATE_FOLLOWUP" | "DRAFT_BIRTHDAY_WISH" | "INITIATE_CALL" | "ARRANGE_PROJECT_MEET" | "SEND_MEET_INVITE" | "NONE",
      "targetEntity": "Name of person/project",
      "description": "Short explanation of the action to be taken",
      "payload": { ...relevant fields... }
    }
  ],
  "referencedPersonIds": ["array of matching person ids if any"],
  "referencedProjectIds": ["array of matching project ids if any"]
}

Current Network Snapshot & Context:
${JSON.stringify(networkContext || {}, null, 2)}
`;

    const response = await ai!.models.generateContent({
      model: process.env.GEMINI_MODEL!,
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
      },
    });

    const text = response.text || '{}';
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = { message: text, suggestedActions: [] };
    }

    return res.json(parsed);
  } catch (error: any) {
    console.error('Gemini Chat API Error:',error?.status);
    return res.status(500).json({
      error: 'Failed to process AI query',
    });
  }
});

// Contextual Birthday Wish Generator Endpoint
app.post('/api/gemini/draft-birthday-wish', async (req, res) => {
  try {
    const { person, userName = 'Friend', tone = 'warm' } = req.body;
    if (!person) {
      return res.status(400).json({ error: 'Person context is required' });
    }

    const systemInstruction = `You are a thoughtful communication assistant for a professional operator.
Draft a personalized birthday wish for a contact in their network.
Use ONLY facts provided in the contact's profile (name, role, company, industry, interests, what they are building).
Do NOT invent personal facts, family relations, or fake memories not in the prompt.
Do not make it cheesy. Tone requested: ${tone} (options: warm, casual, professional, short).
Return JSON:
{
  "draft": "The generated birthday wish message string"
}`;

    const response = await ai!.models.generateContent({
      model: process.env.GEMINI_MODEL!,
      contents: `Draft a birthday wish from ${userName} to:
Name: ${person.fullName}
Role: ${person.profession || 'Professional'}
Company: ${person.company || 'Independent'}
Industry: ${person.industry || 'Technology'}
Interests: ${(person.interests || []).join(', ')}
Building: ${(person.building || []).join(', ')}
Tone: ${tone}`,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    return res.json(parsed);
  } catch (error: any) {
    console.error('Draft Birthday Wish Error:',error?.status);
    return res.status(500).json({
      error: 'Failed to generate birthday wish',
    });
  }
});

// Business Card Scanner Multimodal API Endpoint
app.post('/api/gemini/scan-card', async (req, res) => {
  try {
    const { imageBase64, mimeType = 'image/jpeg' } = req.body;
    if (!imageBase64) {
      return res.status(400).json({ error: 'imageBase64 is required' });
    }

    const cleanBase64 = imageBase64.replace(/^data:image\/[a-zA-Z0-9+]+;base64,/, '');

    const response = await ai!.models.generateContent({
      model: process.env.GEMINI_MODEL!,
      contents: {
        parts: [
          {
            inlineData: {
              data: cleanBase64,
              mimeType,
            },
          },
          {
            text: `Analyze this business card or identity card carefully.
Extract the contact information accurately. Do not invent details not visible on the card.
Return JSON with the following schema:
{
  "fullName": string,
  "jobTitle": string,
  "company": string,
  "industry": string,
  "phone": string,
  "email": string,
  "website": string,
  "location": string,
  "city": string,
  "country": string,
  "linkedin": string,
  "twitter": string,
  "skills": string[],
  "notes": string
}`,
          },
        ],
      },
      config: {
        responseMimeType: 'application/json',
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    return res.json(parsed);
  } catch (error: any) {
    console.error('Gemini Scan Card Error:',error?.status);
    return res.status(500).json({
      error: 'Failed to scan business card',
    });
  }
});

// Network Journal Extraction API Endpoint
app.post('/api/gemini/journal-extract', async (req, res) => {
  try {
    const { journalText, existingPeople = [] } = req.body;
    if (!journalText) {
      return res.status(400).json({ error: 'journalText is required' });
    }

    const systemInstruction = `You are a personal CRM structuring engine.
Read the user's daily network journal and extract structured items.
Identify:
1. People mentioned (match with existing people where possible or flag new people)
2. Concrete interactions that took place (date, type, summary, outcome)
3. Follow-up commitments ("I need to send...", "follow up on...", "check in with...")
4. Project updates or notes
5. New relationship observations

Return JSON:
{
  "summary": "Brief 1-sentence synthesis of the day's network activity",
  "peopleMentioned": ["string name 1", "string name 2"],
  "extractedInteractions": [
    {
      "personName": string,
      "type": "Meeting" | "Coffee" | "Phone call" | "WhatsApp" | "Email" | "Event" | "Other",
      "summary": string,
      "notes": string,
      "outcome": string
    }
  ],
  "extractedFollowUps": [
    {
      "personName": string,
      "reason": string,
      "suggestedDueDays": number,
      "notes": string
    }
  ],
  "tags": ["tag1", "tag2"]
}

Existing people in the network:
${JSON.stringify(existingPeople.map((p: any) => ({ id: p.id, name: p.fullName, company: p.company })))}
`;

    const response = await ai!.models.generateContent({
      model: process.env.GEMINI_MODEL!,
      contents: journalText,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    return res.json(parsed);
  } catch (error: any) {
    console.error('Gemini Journal Extract Error:',error?.status);
    return res.status(500).json({
      error: 'Failed to parse journal entry',
    });
  }
});

// Setup Vite Dev Server Middleware or Static Build Serve
async function startServer() {
  await init();
  app.use('/api',(_req,res)=>{res.status(404).json({error:'Unknown endpoint.'})});
  app.use((err:any,_req:express.Request,res:express.Response,_next:express.NextFunction)=>{
    const code=err.status===413?413:err.status===400?400:500;
    console.error('Request failed',code,err.code||'');
    res.status(code).json({error:code===413?'Upload too large. Reduce attachment sizes.':code===400?'Invalid request.':'Service temporarily unavailable.'});
  });
  const isProd = process.env.NODE_ENV === "production";

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`TapConnet Server running at http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal Server Boot Error:', err);
  process.exit(1);
});
