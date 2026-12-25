import crypto from 'node:crypto';
import nodemailer from 'nodemailer';

// ============================================================================
// ATRIA COMMUNITY 2.0 — Unified Backend Service Core
// Shared between Vite Dev Middleware and Vercel Serverless Functions (/api/*)
// Never imports client-side VITE_* secrets for private credentials.
// ============================================================================

const SERVER_STARTED_AT = Date.now();
const MAX_RATE_BUCKETS = 1200;
const rateLimitMap = new Map();

// In-memory runtime overrides for dev-session passkey rotation (optional)
let sessionMentorPasskey = '';
let sessionAdminPasskey = '';

export function getClientIp(req) {
  const fwd = req?.headers?.['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    // Only trust the first hop in dev/Vercel proxy chain
    return fwd.split(',')[0].trim();
  }
  return req?.socket?.remoteAddress || '127.0.0.1';
}

export function checkRateLimit(ip, bucket, maxRequests = 35, windowMs = 60_000) {
  const now = Date.now();
  if (rateLimitMap.size > MAX_RATE_BUCKETS) {
    for (const [k, list] of rateLimitMap.entries()) {
      const fresh = list.filter((ts) => now - ts < windowMs);
      if (fresh.length === 0) rateLimitMap.delete(k);
      else rateLimitMap.set(k, fresh);
    }
  }

  const key = `${ip}:${bucket}`;
  const timestamps = (rateLimitMap.get(key) || []).filter((ts) => now - ts < windowMs);
  if (timestamps.length >= maxRequests) {
    rateLimitMap.set(key, timestamps);
    return false;
  }
  timestamps.push(now);
  rateLimitMap.set(key, timestamps);
  return true;
}

export function safeEqual(a, b) {
  if (!a || !b) return false;
  const bufA = Buffer.from(String(a), 'utf8');
  const bufB = Buffer.from(String(b), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function stripHtmlTags(str) {
  return String(str || '').replace(/<[^>]*>?/gm, '');
}

export function getConfig(env = process.env) {
  const supabaseUrl = env.SUPABASE_URL || env.VITE_SUPABASE_URL || '';
  const supabaseAnonKey = env.VITE_SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_ANON_KEY || '';
  const mentorPasskey = sessionMentorPasskey || env.MENTOR_PASSKEY || '';
  const adminPasskey = sessionAdminPasskey || env.ADMIN_PASSKEY || '';

  return {
    supabaseUrl,
    supabaseAnonKey,
    supabaseConfigured: Boolean(
      supabaseUrl &&
      supabaseAnonKey &&
      supabaseUrl.includes('.supabase.co') &&
      !supabaseUrl.includes('your-project-id')
    ),
    resendApiKey: env.RESEND_API_KEY || '',
    fromEmail: env.RESEND_FROM_EMAIL || 'onboarding@resend.dev',
    gmailUser: env.GMAIL_USER || '',
    gmailAppPass: env.GMAIL_APP_PASS || '',
    geminiApiKey: env.GEMINI_API_KEY || '',
    geminiModel: env.GEMINI_MODEL || 'gemini-2.5-flash',
    openaiApiKey: env.OPENAI_API_KEY || '',
    openaiModel: env.OPENAI_MODEL || 'gpt-4o-mini',
    mentorPasskey,
    adminPasskey,
  };
}

/**
 * Verifies a Supabase Auth Bearer JWT via Supabase Auth /user endpoint
 * and optionally inspects the caller's role in public.profiles.
 */
export async function verifySupabaseJwt(authHeader, cfg, options = {}) {
  const { includeProfile = true } = options;
  if (!authHeader || !authHeader.startsWith('Bearer ') || !cfg.supabaseConfigured) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  if (!token) return null;

  try {
    const userRes = await fetch(`${cfg.supabaseUrl}/auth/v1/user`, {
      headers: {
        apikey: cfg.supabaseAnonKey,
        Authorization: `Bearer ${token}`,
      },
      signal: AbortSignal.timeout(5500),
    });
    if (!userRes.ok) return null;
    const authUser = await userRes.json();
    if (!authUser?.id) return null;

    let profileRole = null;
    if (includeProfile) {
      try {
        const profRes = await fetch(
          `${cfg.supabaseUrl}/rest/v1/profiles?id=eq.${encodeURIComponent(authUser.id)}&select=id,role,account_status`,
          {
            headers: {
              apikey: cfg.supabaseAnonKey,
              Authorization: `Bearer ${token}`,
            },
            signal: AbortSignal.timeout(5500),
          }
        );
        if (profRes.ok) {
          const rows = await profRes.json();
          profileRole = rows?.[0]?.role || null;
        }
      } catch {
        // ignore profile lookup issue
      }
    }

    return {
      userId: authUser.id,
      email: authUser.email,
      role: profileRole,
      token,
    };
  } catch {
    return null;
  }
}

export function getHealthPayload(env = process.env) {
  const cfg = getConfig(env);
  return {
    status: 'operational',
    uptimeSeconds: Math.floor((Date.now() - SERVER_STARTED_AT) / 1000),
    version: '2.0.0-atria',
    environment: env.VERCEL_ENV || env.NODE_ENV || 'development',
    services: {
      supabaseDb: cfg.supabaseConfigured ? 'configured' : 'unconfigured',
      emailDispatcher:
        cfg.gmailUser && cfg.gmailAppPass
          ? 'gmail-smtp-configured'
          : cfg.resendApiKey
          ? 'resend-configured'
          : 'unconfigured',
      openaiEngine: cfg.openaiApiKey ? 'configured' : 'unconfigured',
      openaiModel: cfg.openaiModel,
      geminiEngine: cfg.geminiApiKey ? 'configured' : 'unconfigured',
      atsResumeAnalyzer: 'ready',
      interviewEvaluator: 'ready',
      portalPasskeys: {
        mentorConfigured: Boolean(cfg.mentorPasskey),
        adminConfigured: Boolean(cfg.adminPasskey),
      },
    },
    timestamp: new Date().toISOString(),
  };
}

export async function handleVerifyPortalPasskey(req, body, env = process.env) {
  const cfg = getConfig(env);
  const requestedRole = String(body?.role || '').toLowerCase();
  const suppliedKey = String(body?.passkey || '').trim();

  if (requestedRole !== 'mentor' && requestedRole !== 'admin') {
    return { status: 400, data: { verified: false, error: 'Unsupported portal role requested.' } };
  }

  // If authenticated via Supabase JWT with matching institutional role, verify against role
  const jwtUser = await verifySupabaseJwt(req?.headers?.authorization, cfg);
  if (jwtUser && jwtUser.role === 'admin') {
    return { status: 200, data: { verified: true, role: requestedRole, authMethod: 'supabase-jwt' } };
  }

  const expectedKey = requestedRole === 'admin' ? cfg.adminPasskey : cfg.mentorPasskey;
  if (!expectedKey) {
    return {
      status: 503,
      data: {
        verified: false,
        error: `${requestedRole === 'admin' ? 'ADMIN_PASSKEY' : 'MENTOR_PASSKEY'} is not configured on the server. Set it in your deployment environment variables.`,
      },
    };
  }

  if (!safeEqual(suppliedKey, expectedKey)) {
    return {
      status: 403,
      data: {
        verified: false,
        error: `Invalid ${requestedRole === 'admin' ? 'Administrator' : 'Alumni Mentor'} passkey. Access denied.`,
      },
    };
  }

  return { status: 200, data: { verified: true, role: requestedRole, authMethod: 'server-passkey' } };
}

export async function handleUpdatePortalCredentials(req, body, env = process.env) {
  const cfg = getConfig(env);
  const jwtUser = await verifySupabaseJwt(req?.headers?.authorization, cfg);
  const currentKey = String(body?.currentAdminPasskey || '').trim();

  const isAuthorizedByJwt = Boolean(jwtUser && jwtUser.role === 'admin');
  const isAuthorizedByPasskey = Boolean(cfg.adminPasskey && safeEqual(currentKey, cfg.adminPasskey));

  if (!isAuthorizedByJwt && !isAuthorizedByPasskey) {
    return {
      status: 403,
      data: {
        success: false,
        error: 'Administrator authentication or valid current ADMIN_PASSKEY is required.',
      },
    };
  }

  const nextMentor = String(body?.newMentorPasskey || '').trim();
  const nextAdmin = String(body?.newAdminPasskey || '').trim();
  if ((nextMentor && nextMentor.length < 8) || (nextAdmin && nextAdmin.length < 8)) {
    return {
      status: 400,
      data: { success: false, error: 'New passkeys must be at least 8 characters long.' },
    };
  }

  if (nextMentor) sessionMentorPasskey = nextMentor;
  if (nextAdmin) sessionAdminPasskey = nextAdmin;

  return {
    status: 200,
    data: {
      success: true,
      message:
        'Session passkeys updated. For permanent multi-instance persistence in Vercel production, also update MENTOR_PASSKEY / ADMIN_PASSKEY in Vercel Project Settings.',
    },
  };
}

async function dispatchEmailMessage(cfg, { to, subject, html }) {
  // 1) Try Direct Gmail SMTP via Nodemailer when credentials exist (TLS 465 for fast serverless execution)
  if (cfg.gmailUser && cfg.gmailAppPass) {
    try {
      const cleanUser = cfg.gmailUser.trim();
      const cleanPass = cfg.gmailAppPass.replace(/\s+/g, '');
      const transporter = nodemailer.createTransport({
        host: 'smtp.gmail.com',
        port: 465,
        secure: true,
        auth: { user: cleanUser, pass: cleanPass },
        connectionTimeout: 5500,
        greetingTimeout: 5500,
        socketTimeout: 6500,
      });

      const info = await transporter.sendMail({
        from: `"DreamConnect" <${cleanUser}>`,
        to,
        subject,
        html,
      });

      return {
        status: 200,
        data: { id: info.messageId, deliveredTo: to, provider: 'gmail-smtp' },
      };
    } catch (smtpErr) {
      console.warn('[Mailer] Gmail SMTP failed:', smtpErr?.message || smtpErr);
      if (!cfg.resendApiKey) {
        return {
          status: 502,
          data: { error: 'Gmail SMTP delivery failed. Verify GMAIL_USER and GMAIL_APP_PASS configuration.' },
        };
      }
    }
  }

  // 2) Try Resend API when configured
  if (cfg.resendApiKey) {
    try {
      const resendRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${cfg.resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: cfg.fromEmail,
          to,
          subject,
          html,
        }),
        signal: AbortSignal.timeout(12_000),
      });

      const data = await resendRes.json().catch(() => ({}));
      if (resendRes.status === 403 && String(data?.message || '').includes('own email address')) {
        return {
          status: 403,
          data: {
            error:
              'Resend sandbox mode cannot deliver to external student/mentor addresses. Configure GMAIL_USER + GMAIL_APP_PASS or verify a sending domain at resend.com/domains.',
          },
        };
      }
      return {
        status: resendRes.status,
        data: { ...data, deliveredTo: resendRes.ok ? to : undefined, provider: 'resend' },
      };
    } catch (err) {
      return {
        status: 502,
        data: { error: err?.message || 'Resend API request failed.' },
      };
    }
  }

  return {
    status: 503,
    data: {
      error:
        'No server email provider configured. Set GMAIL_USER + GMAIL_APP_PASS or RESEND_API_KEY in server environment variables.',
    },
  };
}

export async function handleSendEmail(req, body, env = process.env) {
  const cfg = getConfig(env);
  const to = String(body?.to || '').trim().toLowerCase();
  const subject = stripHtmlTags(String(body?.subject || '').trim()).slice(0, 180);
  const html = String(body?.html || '').trim();

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(to)) {
    return { status: 400, data: { error: 'Valid recipient email address is required.' } };
  }
  if (!subject || !html) {
    return { status: 400, data: { error: 'Email subject and HTML content are required.' } };
  }
  if (html.length > 65_000) {
    return { status: 413, data: { error: 'Email body exceeds maximum permitted size.' } };
  }

  // Optional JWT verification when present; prevents cross-tenant abuse when Supabase is active
  const authHeader = req?.headers?.authorization;
  if (authHeader && cfg.supabaseConfigured) {
    const verified = await verifySupabaseJwt(authHeader, cfg, { includeProfile: false });
    if (!verified) {
      return { status: 401, data: { error: 'Invalid authentication token.' } };
    }
  }

  return dispatchEmailMessage(cfg, { to, subject, html });
}

// ============================================================================
// AI HELPERS (Gemini + OpenAI + Transparent Deterministic Fallbacks)
// ============================================================================

async function callGeminiText(systemInstruction, contents, cfg, jsonMode = false) {
  if (!cfg.geminiApiKey) return null;
  const geminiModels = Array.from(
    new Set([
      cfg.geminiModel || 'gemini-2.5-flash',
      'gemini-flash-lite-latest',
      'gemini-2.0-flash',
    ])
  );

  for (const model of geminiModels) {
    const isGemma = model.startsWith('gemma');
    try {
      const preparedContents = isGemma
        ? [
            {
              role: 'user',
              parts: [
                {
                  text: `[System Instructions]\n${systemInstruction}\n\n[User Request]\n${
                    contents[0]?.parts?.[0]?.text || ''
                  }`,
                },
              ],
            },
            ...contents.slice(1),
          ]
        : contents;

      const payload = {
        contents: preparedContents,
        generationConfig: {
          temperature: jsonMode ? 0.3 : 0.65,
          ...(jsonMode && !isGemma ? { responseMimeType: 'application/json' } : {}),
        },
      };
      if (!isGemma && systemInstruction) {
        payload.system_instruction = { parts: [{ text: systemInstruction }] };
      }

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': cfg.geminiApiKey,
          },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(15_000),
        }
      );

      if (res.ok) {
        const data = await res.json();
        const parts = data?.candidates?.[0]?.content?.parts || [];
        const text =
          parts
            .filter((p) => !p.thought && typeof p.text === 'string' && p.text.trim())
            .map((p) => p.text.trim())
            .join('\n\n') ||
          parts
            .filter((p) => typeof p.text === 'string' && p.text.trim())
            .map((p) => p.text.trim())
            .pop() ||
          '';
        if (text) return { text, model };
      }
    } catch {
      // try next configured model
    }
  }
  return null;
}

async function callOpenAIJson(systemPrompt, userPrompt, cfg) {
  if (!cfg.openaiApiKey) return null;
  try {
    const openAiRes = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.openaiApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: cfg.openaiModel,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.35,
      }),
      signal: AbortSignal.timeout(15_000),
    });
    if (openAiRes.ok) {
      const oData = await openAiRes.json();
      return JSON.parse(oData.choices[0].message.content);
    }
  } catch {
    // fallback handled by caller
  }
  return null;
}

async function callSmartJson(systemPrompt, userPrompt, cfg) {
  const gem = await callGeminiText(
    systemPrompt,
    [{ role: 'user', parts: [{ text: userPrompt }] }],
    cfg,
    true
  );
  if (gem) {
    try {
      const cleaned = gem.text.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
      return { data: JSON.parse(cleaned), source: gem.model };
    } catch {
      // fall through to OpenAI JSON
    }
  }
  const oai = await callOpenAIJson(systemPrompt, userPrompt, cfg);
  if (oai) return { data: oai, source: `openai-${cfg.openaiModel}` };
  return null;
}

export async function handleAiTask(task, body, env = process.env) {
  const cfg = getConfig(env);
  const cleanTask = String(task || '').toLowerCase();

  if (cleanTask === 'match') {
    const candidateSkills = Array.isArray(body?.candidateSkills)
      ? body.candidateSkills.map((s) => String(s).trim()).filter(Boolean)
      : [];
    const targetSkills = Array.isArray(body?.targetSkills)
      ? body.targetSkills.map((s) => String(s).trim()).filter(Boolean)
      : [];
    if (targetSkills.length === 0) {
      return { status: 400, data: { error: 'targetSkills array is required.' } };
    }
    const candLower = candidateSkills.map((s) => s.toLowerCase());
    const matchingSkills = targetSkills.filter((ts) =>
      candLower.some((cs) => ts.toLowerCase().includes(cs) || cs.includes(ts.toLowerCase()))
    );
    const missingSkills = targetSkills.filter((ts) => !matchingSkills.includes(ts));
    const ratio = matchingSkills.length / Math.max(1, targetSkills.length);
    const score = Math.min(98, Math.max(20, Math.round(ratio * 75 + 20)));

    return {
      status: 200,
      data: {
        score,
        matchingSkills,
        missingSkills,
        recommendationLevel:
          score >= 80 ? 'Strong Match' : score >= 55 ? 'Moderate Match' : 'Upskill Recommended',
        source: 'deterministic-skill-matcher',
        generatedAt: new Date().toISOString(),
      },
    };
  }

  if (cleanTask === 'resume-score') {
    const targetRole = String(body?.targetRole || 'Software Engineer').slice(0, 120);
    const rawResume = String(body?.resumeText || '').trim().slice(0, 12_000);
    if (rawResume.length < 25) {
      return { status: 400, data: { error: 'Please provide at least 25 characters of resume text.' } };
    }

    const smartAts = await callSmartJson(
      `You are an expert ATS evaluator for university engineering students. Evaluate the resume against target role "${targetRole}". Return strict JSON: { "overallAts": integer (0-100), "foundKeywords": string[], "missingKeywords": string[], "rubric": { "impactMetrics": 1-5, "formattingClarity": 1-5, "technicalDepth": 1-5, "roleRelevance": 1-5 }, "actionItems": string[] }.`,
      rawResume,
      cfg
    );
    if (smartAts) {
      return {
        status: 200,
        data: { ...smartAts.data, source: smartAts.source, evaluatedAt: new Date().toISOString() },
      };
    }

    const lower = rawResume.toLowerCase();
    const keyRoleKeywords = {
      software: ['typescript', 'react', 'node', 'sql', 'api', 'docker', 'git', 'testing', 'ci/cd'],
      frontend: ['react', 'typescript', 'tailwind', 'accessibility', 'performance', 'css', 'vite'],
      backend: ['postgresql', 'python', 'node', 'redis', 'rest', 'docker', 'kubernetes', 'indexing'],
      ai: ['python', 'pytorch', 'transformers', 'evaluation', 'rag', 'sql', 'pandas', 'llm'],
      data: ['sql', 'python', 'tableau', 'etl', 'statistics', 'pandas', 'a/b testing'],
    };
    const cat = Object.keys(keyRoleKeywords).find((k) => targetRole.toLowerCase().includes(k)) || 'software';
    const reqKws = keyRoleKeywords[cat];
    const foundKeywords = reqKws.filter((kw) => lower.includes(kw));
    const missingKeywords = reqKws.filter((kw) => !lower.includes(kw));
    const hasNumbers = /\d+%|\d+x|\$\d+|\d+\s*(users|ms|requests)/i.test(rawResume);

    const impactMetrics = hasNumbers ? 4 : 2;
    const formattingClarity = rawResume.length > 350 ? 4 : 3;
    const technicalDepth = Math.min(5, Math.max(2, Math.round((foundKeywords.length / reqKws.length) * 5)));
    const roleRelevance = Math.min(5, Math.max(2, Math.round((foundKeywords.length / reqKws.length) * 4) + 1));
    const overallAts = Math.round(((impactMetrics + formattingClarity + technicalDepth + roleRelevance) / 20) * 100);

    return {
      status: 200,
      data: {
        overallAts,
        foundKeywords,
        missingKeywords,
        rubric: { impactMetrics, formattingClarity, technicalDepth, roleRelevance },
        actionItems: [
          ...(hasNumbers ? [] : ['Quantify at least 2 project bullets with latency, accuracy, or adoption percentages.']),
          ...missingKeywords.slice(0, 3).map((kw) => `Incorporate demonstrable evidence of ${kw} in project bullets.`),
        ],
        source: 'deterministic-ats-fallback',
        evaluatedAt: new Date().toISOString(),
      },
    };
  }

  if (cleanTask === 'rewrite-bullet') {
    const bullet = String(body?.bullet || '').trim().slice(0, 800);
    const targetRole = String(body?.targetRole || 'Software Engineer').slice(0, 120);
    if (bullet.length < 6) {
      return { status: 400, data: { error: 'Enter a resume bullet point to transform.' } };
    }

    const aiRewrite = await callSmartJson(
      `Rewrite the student's resume bullet for a ${targetRole} role using Google's XYZ formula ("Accomplished [X] as measured by [Y], by doing [Z]"). Do NOT invent fake companies. Keep numbers as "[X%]" placeholders only if the student didn't supply metrics. Return JSON: { "rewritten": string, "tip": string }.`,
      bullet,
      cfg
    );
    if (aiRewrite?.data?.rewritten) {
      return {
        status: 200,
        data: { ...aiRewrite.data, source: aiRewrite.source },
      };
    }

    const trimmed = bullet.replace(/^(built|made|worked on|created|did)\s+/i, '').trim();
    const hasMetric = /\d+/.test(trimmed);
    return {
      status: 200,
      data: {
        rewritten: hasMetric
          ? `Engineered ${trimmed}, improving measurable reliability and workflow execution for ${targetRole} deliverables.`
          : `Engineered ${trimmed}, reducing execution latency by [X%] as measured by end-to-end benchmarks across [N] test runs.`,
        tip: 'Replace bracketed placeholders with your exact measured latency, user count, or coverage percentage.',
        source: 'structured-xyz-fallback',
      },
    };
  }

  if (cleanTask === 'interview-feedback') {
    if (!body || typeof body.solutionNotes !== 'string' || body.solutionNotes.trim().length < 5) {
      return { status: 400, data: { error: 'Please provide an interview response to evaluate.' } };
    }
    const questionTitle = String(body.questionTitle || 'Technical / HR Question').slice(0, 240);
    const interviewType = body.interviewType === 'hr' ? 'HR & Behavioral (STAR)' : 'Technical & System Design';
    const solutionNotes = String(body.solutionNotes).trim().slice(0, 5000);
    const wordCount = solutionNotes.split(/\s+/).length;

    const aiEval = await callSmartJson(
      `You are a Principal Engineering Interviewer evaluating a DreamConnect student in a ${interviewType} round. Return JSON: { "overallScore": 1-100, "rating": 1-5, "communicationScore": string, "technicalDepthScore": 1-100, "problemSolvingScore": 1-100, "strengths": string[], "areasForImprovement": string[], "summaryFeedback": string }.`,
      `Question: ${questionTitle}\nCandidate Answer:\n${solutionNotes}`,
      cfg
    );
    if (aiEval && typeof aiEval.data?.rating === 'number') {
      return {
        status: 200,
        data: { questionTitle, wordCount, ...aiEval.data, source: aiEval.source, analyzedAt: new Date().toISOString() },
      };
    }

    const hasComplexity = /o\(|latency|cache|index|tradeoff|scale|edge case/i.test(solutionNotes);
    const rating = wordCount > 75 && hasComplexity ? 5 : wordCount > 40 ? 4 : wordCount > 15 ? 3 : 2;
    return {
      status: 200,
      data: {
        questionTitle,
        wordCount,
        overallScore: Math.min(92, 52 + Math.min(28, Math.round(wordCount * 0.35)) + (hasComplexity ? 10 : 0)),
        rating,
        communicationScore: rating >= 4 ? 'Structured Response' : 'Needs Clearer Structure',
        technicalDepthScore: Math.min(90, 55 + (hasComplexity ? 22 : 8)),
        problemSolvingScore: Math.min(90, 54 + Math.min(25, Math.round(wordCount * 0.3))),
        strengths: [
          'Addresses the core prompt directly',
          hasComplexity ? 'References complexity, scale, or architectural tradeoffs' : 'Provides a foundational walkthrough',
        ],
        areasForImprovement: [
          'State explicit time/space complexity and failure-mode tradeoffs',
          'Include a concrete metric or STAR Situation-Task-Action-Result outcome',
        ],
        summaryFeedback: 'Structured non-AI rubric evaluation completed. Configure Gemini/OpenAI key for deep conversational critique.',
        source: 'deterministic-rubric-fallback',
        analyzedAt: new Date().toISOString(),
      },
    };
  }

  if (cleanTask === 'roadmap') {
    const targetCareer = String(body?.targetCareer || '').trim().slice(0, 120);
    if (!targetCareer) {
      return { status: 400, data: { error: 'Target career is required.' } };
    }
    const skills = Array.isArray(body.currentSkills) ? body.currentSkills.slice(0, 15).join(', ') : '';
    const dreamCompanies = Array.isArray(body.dreamCompanies) ? body.dreamCompanies.slice(0, 8).join(', ') : '';

    const aiRoadmap = await callSmartJson(
      `Generate a 4-milestone career roadmap as JSON: { "estimatedDurationMonths": integer, "milestones": [ { "id": string, "title": string, "description": string, "duration_weeks": integer, "required_skills": string[], "practical_projects": string[], "recommended_resources": string[], "status": "in_progress" | "locked" } ] }. First milestone must be "in_progress".`,
      `Target Career: ${targetCareer}\nCurrent Skills: ${skills || 'Foundations'}\nTarget Employers: ${dreamCompanies || 'Engineering Firms'}`,
      cfg
    );
    if (aiRoadmap && Array.isArray(aiRoadmap.data?.milestones)) {
      return { status: 200, data: { ...aiRoadmap.data, source: aiRoadmap.source } };
    }

    return {
      status: 200,
      data: {
        estimatedDurationMonths: 5,
        source: 'deterministic-curriculum-fallback',
        milestones: [
          {
            id: 'ms-' + Date.now() + '-1',
            title: `Core Foundations for ${targetCareer}`,
            description: `Build strong problem-solving fundamentals and baseline competencies required for ${targetCareer}.`,
            duration_weeks: 5,
            required_skills: ['Data Structures', 'Algorithms', 'Git & GitHub'],
            practical_projects: [`Build a tested ${targetCareer} starter repository`],
            recommended_resources: ['Atria Mentorship Sessions', 'Official Documentation'],
            status: 'in_progress',
          },
          {
            id: 'ms-' + Date.now() + '-2',
            title: 'Production Architecture & Testing',
            description: 'Ship a database-backed project with schema constraints, RLS/auth, and automated unit tests.',
            duration_weeks: 6,
            required_skills: ['SQL & PostgreSQL', 'API Design', 'Automated Testing'],
            practical_projects: ['Deploy full-stack capstone to Atria Collaboration Showcase'],
            recommended_resources: ['Designing Data-Intensive Applications'],
            status: 'locked',
          },
          {
            id: 'ms-' + Date.now() + '-3',
            title: 'Alumni Mock Reviews & Applications',
            description: 'Complete resume review + 2 mentor mock interviews before submitting targeted applications.',
            duration_weeks: 4,
            required_skills: ['STAR Communication', 'ATS Resume Polish'],
            practical_projects: ['Apply to curated verified opportunities in Career Growth Hub'],
            recommended_resources: ['Atria Alumni Mentor Network'],
            status: 'locked',
          },
        ],
      },
    };
  }

  if (cleanTask === 'meeting-summary') {
    if (!body || body.mentorConsent !== true || body.studentConsent !== true) {
      return {
        status: 403,
        data: { error: 'Both Mentor and Student consent must be explicitly granted before summarizing.' },
      };
    }
    const notes = String(body.notes || '').trim().slice(0, 8000);
    if (notes.length < 15) {
      return { status: 400, data: { error: 'Enter consultation notes before generating a summary.' } };
    }

    const aiSummary = await callSmartJson(
      `Summarize these consented 1:1 mentorship consultation notes clearly. Return JSON: { "summaryMarkdown": string, "actionItems": string[] }.`,
      notes,
      cfg
    );
    if (aiSummary?.data?.summaryMarkdown) {
      return {
        status: 200,
        data: { ...aiSummary.data, source: aiSummary.source, generatedAt: new Date().toISOString() },
      };
    }

    const lines = notes
      .split(/\r?\n|\.\s+/)
      .map((l) => l.trim())
      .filter((l) => l.length > 8)
      .slice(0, 4);
    return {
      status: 200,
      data: {
        summaryMarkdown: `### Consented Consultation Summary\n${lines.map((l) => `- ${l}`).join('\n')}`,
        actionItems: lines.slice(0, 3).map((l) => `Follow up: ${l.slice(0, 90)}`),
        source: 'structured-notes-fallback',
        generatedAt: new Date().toISOString(),
      },
    };
  }

  if (cleanTask === 'copilot') {
    const prompt = String(body?.prompt || '').trim().slice(0, 4000);
    const mode = String(body?.mode || 'career');
    const language = String(body?.language || 'English').slice(0, 40);
    const history = Array.isArray(body?.history) ? body.history : [];
    const profile = body?.profile || {};
    const workspaceContext = body?.workspaceContext || {};
    const preferredProvider = String(body?.provider || 'gemini');

    if (!prompt) {
      return { status: 400, data: { error: 'Prompt cannot be empty.' } };
    }

    const langNote =
      language !== 'English'
        ? ` Respond fluently in ${language} while preserving English technical terms and code blocks.`
        : '';

    const ctxSummary = [
      profile.role ? `Role: ${profile.role}` : '',
      workspaceContext.openTasksCount !== undefined
        ? `Open Tasks (${workspaceContext.openTasksCount}): ${(workspaceContext.openTasks || []).slice(0, 5).join(' | ')}`
        : '',
      workspaceContext.goalsCount !== undefined
        ? `Goals (${workspaceContext.goalsCount}): ${(workspaceContext.goals || []).slice(0, 4).join(' | ')}`
        : '',
      workspaceContext.upcomingSession ? `Next Session: ${workspaceContext.upcomingSession}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const sys = `You are the DreamConnect Career & Engineering Copilot. Provide concise, truthful, practical advice based only on the user's real workspace context and question.${langNote}${
      ctxSummary ? `\n\n[Workspace Context]\n${ctxSummary}` : ''
    }\nActive Mode: ${mode}`;

    if (cfg.geminiApiKey && preferredProvider !== 'openai') {
      const contents = history
        .slice(-6)
        .filter((h) => h?.sender && h?.text)
        .map((h) => ({
          role: h.sender === 'user' ? 'user' : 'model',
          parts: [{ text: String(h.text).slice(0, 2000) }],
        }));
      contents.push({ role: 'user', parts: [{ text: prompt }] });

      const gem = await callGeminiText(sys, contents, cfg, false);
      if (gem) {
        return {
          status: 200,
          data: { reply: gem.text, source: gem.model, model: gem.model, provider: 'gemini' },
        };
      }
    }

    if (cfg.openaiApiKey) {
      try {
        const msgs = [{ role: 'system', content: sys }];
        history.slice(-6).forEach((h) => {
          if (h?.sender && h?.text) {
            msgs.push({ role: h.sender === 'user' ? 'user' : 'assistant', content: String(h.text).slice(0, 2000) });
          }
        });
        msgs.push({ role: 'user', content: prompt });

        const openAiRes = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${cfg.openaiApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ model: cfg.openaiModel, messages: msgs, temperature: 0.6 }),
          signal: AbortSignal.timeout(15_000),
        });
        if (openAiRes.ok) {
          const oData = await openAiRes.json();
          const replyText = oData?.choices?.[0]?.message?.content;
          if (replyText) {
            return {
              status: 200,
              data: {
                reply: replyText,
                source: `openai-${cfg.openaiModel}`,
                model: cfg.openaiModel,
                provider: 'openai',
              },
            };
          }
        }
      } catch {
        // fall through
      }
    }

    // No external PII relay (Pollinations removed); return explicit non-AI guidance if keys absent
    return {
      status: 503,
      data: {
        error:
          'No live AI provider is currently available (configure GEMINI_API_KEY or OPENAI_API_KEY in server environment variables). Deterministic Mentor Matching, Skill-Gap Analysis, and Roadmap tools remain fully operational.',
      },
    };
  }

  return { status: 400, data: { error: `Unknown AI task "${cleanTask}".` } };
}

// ============================================================================
// TWO-FACTOR / EMAIL 6-DIGIT OTP CHALLENGE (STATELESS HMAC + GMAIL/RESEND SMTP)
// ============================================================================
const spentOtpChallenges = new Map();
const otpAttemptCounts = new Map();

function getOtpSigningKey(cfg) {
  const material = [
    cfg.gmailAppPass,
    cfg.resendApiKey,
    cfg.adminPasskey,
    cfg.mentorPasskey,
    cfg.supabaseAnonKey,
    'atria-community-v2-otp',
  ]
    .filter(Boolean)
    .join('|');
  return crypto.createHash('sha256').update(material).digest();
}

function signOtpChallenge(email, purpose, expiresAt, code, key) {
  return crypto
    .createHmac('sha256', key)
    .update(`${email}|${purpose}|${expiresAt}|${code}`)
    .digest('hex');
}

export async function handleSend2faOtp(req, body, env = process.env) {
  const cfg = getConfig(env);
  const cleanEmail = String(body?.email || '').trim().toLowerCase();
  const purpose = String(body?.purpose || 'login').toLowerCase() === 'signup' ? 'signup' : 'login';

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { status: 400, data: { sent: false, error: 'Valid email address is required.' } };
  }

  // When Supabase Auth is active, require a valid caller JWT matching the requested email
  if (cfg.supabaseConfigured) {
    const authHeader = req?.headers?.authorization;
    const jwtUser = await verifySupabaseJwt(authHeader, cfg, { includeProfile: false });
    if (!jwtUser) {
      return { status: 401, data: { sent: false, error: 'Authenticated session required for OTP dispatch.' } };
    }
    if (String(jwtUser.email || '').toLowerCase() !== cleanEmail) {
      return { status: 403, data: { sent: false, error: 'OTP email mismatch with authenticated user.' } };
    }
  }

  const code = String(crypto.randomInt(100000, 1000000));
  const expiresAt = Date.now() + 10 * 60 * 1000;
  const key = getOtpSigningKey(cfg);
  const sig = signOtpChallenge(cleanEmail, purpose, expiresAt, code, key);
  const challengeToken = `${expiresAt}.${sig}`;

  const actionLabel =
    purpose === 'signup'
      ? 'Verify your email address & activate your account'
      : 'Complete your 2FA sign-in verification';
  const subject = `${code} — DreamConnect Verification Code`;
  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:540px;margin:0 auto;padding:24px;background:#09090B;color:#F5F5F5;border:1px solid #27272A;border-radius:14px;">
      <h2 style="color:#a5f3a8;margin:0 0 8px;">DreamConnect</h2>
      <p style="color:#A1A1AA;font-size:14px;margin:0 0 18px;">${actionLabel} using the 6-digit security code below (valid for 10 minutes):</p>
      <div style="background:#141414;border:1px solid #C7FF4A;border-radius:12px;padding:18px;text-align:center;margin:0 0 18px;">
        <span style="font-family:'Courier New',monospace;font-size:32px;font-weight:800;letter-spacing:10px;color:#C7FF4A;">${code}</span>
      </div>
      <p style="color:#71717A;font-size:12px;margin:0;">If you did not request this code, ignore this message. Do not share this code with anyone.</p>
    </div>
  `;

  const mailRes = await dispatchEmailMessage(cfg, { to: cleanEmail, subject, html });
  if (mailRes.status !== 200) {
    return {
      status: mailRes.status,
      data: {
        sent: false,
        error: mailRes.data?.error || 'Could not dispatch 6-digit verification email.',
      },
    };
  }

  return {
    status: 200,
    data: {
      sent: true,
      challengeToken,
      expiresAt,
      provider: mailRes.data?.provider,
    },
  };
}

export async function handleVerify2faOtp(req, body, env = process.env) {
  const cfg = getConfig(env);
  const cleanEmail = String(body?.email || '').trim().toLowerCase();
  const otp = String(body?.otp || '').trim();
  const challengeToken = String(body?.challengeToken || '').trim();
  const purpose = String(body?.purpose || 'login').toLowerCase() === 'signup' ? 'signup' : 'login';

  if (!cleanEmail || !/^\d{6}$/.test(otp) || !challengeToken.includes('.')) {
    return { status: 400, data: { verified: false, error: 'Valid email, 6-digit code, and challenge token are required.' } };
  }

  if (spentOtpChallenges.size > 1000) {
    const now = Date.now();
    for (const [tok, exp] of spentOtpChallenges.entries()) {
      if (exp < now) spentOtpChallenges.delete(tok);
    }
  }
  if (spentOtpChallenges.has(challengeToken)) {
    return { status: 403, data: { verified: false, error: 'This verification code has already been used.' } };
  }

  const [expStr, suppliedSig] = challengeToken.split('.', 2);
  const expiresAt = Number(expStr);
  if (!Number.isFinite(expiresAt) || Date.now() > expiresAt) {
    return { status: 403, data: { verified: false, error: 'Verification code has expired. Please request a new code.' } };
  }

  const attempts = otpAttemptCounts.get(challengeToken) || 0;
  if (attempts >= 5) {
    return { status: 429, data: { verified: false, error: 'Too many failed verification attempts. Request a new code.' } };
  }

  const key = getOtpSigningKey(cfg);
  const expectedSig = signOtpChallenge(cleanEmail, purpose, expiresAt, otp, key);
  if (!safeEqual(expectedSig, suppliedSig)) {
    otpAttemptCounts.set(challengeToken, attempts + 1);
    return { status: 403, data: { verified: false, error: 'Invalid 6-digit verification code. Please try again.' } };
  }

  otpAttemptCounts.delete(challengeToken);
  spentOtpChallenges.set(challengeToken, expiresAt);
  return { status: 200, data: { verified: true, email: cleanEmail, purpose } };
}
