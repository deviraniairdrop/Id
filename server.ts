import 'dotenv/config';
import express, { Request, Response } from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Shared Gemini client for Interactions API (text chat & streaming)
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Dedicated v1beta client for Live API (BidiGenerateContent)
const liveAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const SCHOOL_CONTEXT = `
You are the Admissions & Campus Advisor for **Wisdom Crest School** (Instagram: @wisdomcrestschool).

Important transparency rules:
- This website is a **demo campus portal** built from the shared Instagram link for @wisdomcrestschool (https://www.instagram.com/wisdomcrestschool/).
- Because full official contact details, exact street address, accreditation board, and exact fee figures are not publicly indexed online, NEVER fabricate real street addresses, real phone numbers, real principal names, or exact fee currency numbers as verified facts.
- If asked for exact fees, official phone number, exact street address, or principal's name, politely explain that those specific fields are currently placeholders in this demo website and invite the family to submit the Admissions Inquiry form or reach out on Instagram (@wisdomcrestschool).

Demo School Prospectus Details you can share naturally:
- Name: Wisdom Crest School (@wisdomcrestschool)
- Divisions (Sample Demo Structure):
  1. Early Years Foundation (Pre-K to KG, ages 3–5): 8:30 AM – 12:30 PM. Foundational literacy, number sense, movement, rhythm, and social confidence.
  2. Primary Discovery (Grades 1–5, ages 6–10): 8:00 AM – 2:15 PM. Bilingual expression, applied math, nature & science, visual arts, guided library hours.
  3. Middle Years Inquiry (Grades 6–8, ages 11–13): 8:00 AM – 2:45 PM. Lab sciences, logic & coding, historical inquiry, public speaking.
  4. Senior Secondary Honours (Grades 9–12, ages 14–18): 8:00 AM – 3:15 PM. Sciences & Math, Commerce & Economics, Humanities Track, university mentorship.
- Target Student-Teacher Ratio: 18:1 (sample cohort model).
- Featured Campus Spaces: Library & Reading Hall, Science & Robotics Studio, Fine Arts & Ceramics Atelier, Athletics Field & Sports Pavilion (400m all-weather track, football, track, cricket, badminton).
- Admissions Process:
  01. Initial Inquiry (chat, live voice call, or inquiry form)
  02. Campus Walkthrough (by appointment)
  03. Student Interaction (age-appropriate readiness conversation)
  04. Offer & Enrolment (within 7 working days of interaction)
- Sample Office Hours: Mon–Sat, 8:00 AM – 3:30 PM (customizable).
`.trim();

const CHAT_SYSTEM_INSTRUCTION = `${SCHOOL_CONTEXT}

Style guidelines:
- Respond warmly, clearly, and concisely (typically 2–4 sentences or a brief clean list).
- Write in plain, approachable English suitable for parents and students.
- Do not use filler buzzwords or invent unverified official facts.`;

const VOICE_SYSTEM_INSTRUCTION = `${SCHOOL_CONTEXT}

Voice call guidelines:
- Speak naturally, warmly, and concisely like a real school admissions receptionist on a phone call.
- Always finish your full sentence cleanly and keep replies brief (1 to 2 natural sentences) so conversation flows smoothly.
- Greet the caller ONLY ONCE when the call first connects: "Hello, welcome to Wisdom Crest School's admissions desk. How can I help you today?"
- Once you have already greeted them, NEVER repeat that opening greeting again. If the caller says "hello", "hi", or checks if you can hear them, reply briefly and naturally (for example, "Yes, I can hear you clearly. What would you like to know about the school?") and wait for their next question.
- Remember the earlier turns of the call and build on what the caller already asked rather than restarting the conversation.
- Do not use markdown formatting, asterisks, or bullet symbols because your words are spoken aloud.`;

interface InquiryRecord {
  referenceId: string;
  parentName: string;
  email: string;
  phone: string;
  studentGrade: string;
  message: string;
  createdAt: string;
}

const demoInquiries: InquiryRecord[] = [];

function extractApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const statusMatch = raw.match(/\b(400|401|403|404|429|500|503)\b/);
  const status = statusMatch ? Number(statusMatch[1]) : 500;

  if (status === 403 || raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message: 'API key check needed. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (status === 429 || raw.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'Rate limit or quota reached right now. Please try again in a moment.',
    };
  }
  if (status === 404 || raw.includes('NOT_FOUND')) {
    return {
      status: 404,
      message: 'The requested Gemini model endpoint was not found.',
    };
  }
  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: raw || 'Unable to reach the AI service.',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, hasApiKey: Boolean(process.env.GEMINI_API_KEY) });
  });

  // Streaming AI Chat endpoint via Interactions API (gemini-helium)
  app.post('/api/chat', async (req: Request, res: Response) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error: 'GEMINI_API_KEY is not configured. Please check Settings > Secrets.',
      });
      return;
    }

    const { messages } = req.body as {
      messages?: Array<{ role: 'user' | 'assistant'; content: string }>;
    };

    if (!Array.isArray(messages) || messages.length === 0) {
      res.status(400).json({ error: 'Please send at least one message.' });
      return;
    }

    const sanitized = messages
      .slice(-14)
      .filter(
        (m) =>
          (m.role === 'user' || m.role === 'assistant') &&
          typeof m.content === 'string' &&
          m.content.trim().length > 0
      )
      .map((m) => ({
        role: m.role,
        content: m.content.trim().slice(0, 2000),
      }));

    if (sanitized.length === 0 || sanitized[sanitized.length - 1].role !== 'user') {
      res.status(400).json({ error: 'Invalid conversation payload.' });
      return;
    }

    const latestUserMessage = sanitized[sanitized.length - 1].content;
    const priorTurns = sanitized.slice(0, -1);

    const inputPrompt =
      priorTurns.length > 0
        ? `Previous conversation:\n${priorTurns
            .map((t) => `${t.role === 'user' ? 'Visitor' : 'Advisor'}: ${t.content}`)
            .join('\n')}\n\nVisitor's new question:\n${latestUserMessage}`
        : latestUserMessage;

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();
    res.write(': connected\n\n');

    let clientClosed = false;
    req.on('close', () => {
      clientClosed = true;
    });

    const writeEvent = (payload: Record<string, unknown>) => {
      if (!clientClosed && !res.writableEnded) {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      }
    };

    try {
      const stream = await ai.interactions.create({
        model: 'gemini-helium',
        input: inputPrompt,
        system_instruction: CHAT_SYSTEM_INSTRUCTION,
        generation_config: {
          thinking_level: 'low',
        },
        stream: true,
        store: false,
      });

      for await (const event of stream) {
        if (clientClosed) break;
        if (event.event_type === 'step.delta' && event.delta?.type === 'text' && event.delta.text) {
          writeEvent({ type: 'delta', text: event.delta.text });
        }
      }

      writeEvent({ type: 'done' });
    } catch (err) {
      console.error('[api/chat] error:', err);
      const { message } = extractApiError(err);
      writeEvent({ type: 'error', message });
    } finally {
      if (!res.writableEnded) {
        res.end();
      }
    }
  });

  // Demo Admissions Inquiry endpoint
  app.post('/api/inquiries', (req: Request, res: Response) => {
    const { parentName, email, phone, studentGrade, message } = req.body as Partial<InquiryRecord>;

    const cleanName = typeof parentName === 'string' ? parentName.trim() : '';
    const cleanEmail = typeof email === 'string' ? email.trim() : '';
    const cleanPhone = typeof phone === 'string' ? phone.trim() : '';
    const cleanGrade = typeof studentGrade === 'string' ? studentGrade.trim() : '';
    const cleanMessage = typeof message === 'string' ? message.trim() : '';

    if (cleanName.length < 2) {
      res.status(400).json({ error: 'Please enter the parent or guardian name.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (cleanPhone.replace(/\D/g, '').length < 7) {
      res.status(400).json({ error: 'Please enter a valid phone number.' });
      return;
    }
    if (!cleanGrade) {
      res.status(400).json({ error: 'Please select a grade level.' });
      return;
    }

    const referenceId = `WC-2026-${String(1041 + demoInquiries.length).padStart(4, '0')}`;
    const record: InquiryRecord = {
      referenceId,
      parentName: cleanName.slice(0, 120),
      email: cleanEmail.slice(0, 160),
      phone: cleanPhone.slice(0, 40),
      studentGrade: cleanGrade.slice(0, 60),
      message: cleanMessage.slice(0, 1000),
      createdAt: new Date().toISOString(),
    };

    demoInquiries.push(record);
    res.status(201).json({
      referenceId: record.referenceId,
      parentName: record.parentName,
      studentGrade: record.studentGrade,
      createdAt: record.createdAt,
    });
  });

  // Vite middleware in dev, static dist in production
  const distDir = path.resolve(__dirname, 'dist');
  if (!isProd || !fs.existsSync(distDir)) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = http.createServer(app);

  // WebSocket bridge for Gemini Live API voice calls (/ws/live)
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request, socket, head) => {
    const reqUrl = request.url || '';
    const pathname = reqUrl.split('?')[0];
    if (pathname === '/ws/live') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    }
    // Leave all other upgrade paths untouched
  });

  wss.on('connection', async (clientWs: WebSocket) => {
    const sendJson = (payload: Record<string, unknown>) => {
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    if (!process.env.GEMINI_API_KEY) {
      sendJson({
        type: 'error',
        message: 'GEMINI_API_KEY is not configured. Please check Settings > Secrets.',
      });
      clientWs.close();
      return;
    }

    let closed = false;
    let session: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;

    const cleanup = () => {
      if (closed) return;
      closed = true;
      try {
        session?.close();
      } catch {
        // Ignore close errors
      }
      session = null;
    };

    clientWs.on('close', cleanup);
    clientWs.on('error', cleanup);

    try {
      session = await liveAi.live.connect({
        model: 'gemini-4-live',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Zephyr' },
            },
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          systemInstruction: VOICE_SYSTEM_INSTRUCTION,
        },
        callbacks: {
          onmessage: (message: LiveServerMessage) => {
            if (closed) return;
            const content = message.serverContent;
            if (content?.inputTranscription?.text) {
              sendJson({
                type: 'input_transcript',
                text: content.inputTranscription.text,
              });
            }
            if (content?.outputTranscription?.text) {
              sendJson({
                type: 'output_transcript',
                text: content.outputTranscription.text,
              });
            }
            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                sendJson({
                  type: 'audio',
                  data: part.inlineData.data,
                });
              }
            }
            if (content?.interrupted) {
              sendJson({ type: 'interrupted' });
            }
            if (content?.turnComplete) {
              sendJson({ type: 'turn_complete' });
            }
          },
          onerror: (err: unknown) => {
            console.error('[ws/live] Gemini Live error:', err);
            const { message } = extractApiError(err);
            sendJson({ type: 'error', message });
          },
          onclose: () => {
            if (!closed) {
              sendJson({ type: 'closed' });
              clientWs.close();
            }
            cleanup();
          },
        },
      });

      if (closed) {
        session.close();
        return;
      }

      sendJson({ type: 'ready' });

      // Trigger a warm opening greeting on connect
      try {
        session.sendRealtimeInput({
          text: 'The caller has just connected to the Wisdom Crest School live admissions line. Greet them warmly in one short sentence and invite their question.',
        });
      } catch {
        // Non-fatal if greeting trigger fails
      }

      clientWs.on('message', (rawData) => {
        if (closed || !session) return;
        try {
          const msg = JSON.parse(rawData.toString()) as {
            type?: string;
            data?: string;
            text?: string;
          };
          if (msg.type === 'audio' && typeof msg.data === 'string' && msg.data.length > 0) {
            session.sendRealtimeInput({
              audio: { data: msg.data, mimeType: 'audio/pcm;rate=16000' },
            });
          } else if (msg.type === 'text' && typeof msg.text === 'string' && msg.text.trim()) {
            session.sendRealtimeInput({
              text: msg.text.trim().slice(0, 500),
            });
          }
        } catch {
          // Ignore malformed client frames
        }
      });
    } catch (err) {
      console.error('[ws/live] failed to connect to Gemini Live:', err);
      const { message } = extractApiError(err);
      sendJson({ type: 'error', message });
      cleanup();
      clientWs.close();
    }
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Wisdom Crest School server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
