// ============================================================================
// AlumniConnect – Real Email Dispatcher via Resend API
// Server-side calls go through /api/send-email (Vite proxy plugin) so the
// Resend secret key is NEVER exposed in the browser bundle.
// Falls back gracefully to simulated in-memory mode if the API is not configured.
// ============================================================================

export interface DispatchedEmail {
  id: string;
  to: string;
  subject: string;
  code: string;
  purpose: 'verification' | 'password_reset' | 'two_factor';
  sentAt: string;
  expiresAt: string;
  realEmailSent?: boolean;
  forwardedTo?: string;
}

type DispatchListener = (email: DispatchedEmail) => void;

// ============================================================================
// Branded HTML OTP Email Template
// ============================================================================
function buildOtpEmailHtml(params: {
  code: string;
  purpose: 'verification' | 'password_reset' | 'two_factor';
  recipientEmail: string;
}): string {
  const { code, purpose, recipientEmail } = params;

  const titles = {
    verification: 'Email Verification',
    password_reset: 'Password Reset',
    two_factor: 'Two-Factor Authentication',
  };

  const subtitles = {
    verification: 'Please verify your email address to activate your DreamConnect account.',
    password_reset: 'You requested a password reset. Use the code below to proceed.',
    two_factor: 'Your 2FA login code for DreamConnect is below.',
  };

  const icons = {
    verification: '🎓',
    password_reset: '🔑',
    two_factor: '🛡️',
  };

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>DreamConnect Security Code</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f1f5f9;padding:40px 16px;">
    <tr>
      <td align="center">
        <table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background-color:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);border:1px solid #e2e8f0;">

          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#07110b 0%,#103c24 60%,#22c55e 100%);padding:32px 32px 28px;text-align:center;">
              <div style="display:inline-flex;align-items:center;gap:10px;margin-bottom:4px;">
                <span style="font-size:28px;">${icons[purpose]}</span>
                <span style="color:#ffffff;font-size:22px;font-weight:800;letter-spacing:-0.5px;">DreamConnect</span>
              </div>
              <p style="color:#c7d2fe;margin:4px 0 0 0;font-size:12px;text-transform:uppercase;letter-spacing:1.5px;font-weight:600;">
                Atria Institute of Technology
              </p>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:36px 32px;">
              <h1 style="margin:0 0 8px;color:#0f172a;font-size:22px;font-weight:800;letter-spacing:-0.5px;">
                ${titles[purpose]}
              </h1>
              <p style="margin:0 0 28px;color:#64748b;font-size:14px;line-height:1.65;">
                Hello, <strong style="color:#1e293b;">${recipientEmail}</strong>!<br/>
                ${subtitles[purpose]}
              </p>

              <!-- OTP Code Box -->
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center">
                    <div style="background:linear-gradient(135deg,#eef2ff,#f0fdf4);border:2px solid #c7d2fe;border-radius:16px;padding:28px 24px;text-align:center;margin-bottom:28px;">
                      <p style="margin:0 0 8px;font-size:11px;text-transform:uppercase;letter-spacing:2px;font-weight:700;color:#4338ca;">
                        Your Security Code
                      </p>
                      <p style="margin:0;font-family:'Courier New',Courier,monospace;font-size:40px;font-weight:900;letter-spacing:12px;color:#1e1b4b;line-height:1;">
                        ${code}
                      </p>
                      <p style="margin:12px 0 0;font-size:12px;color:#94a3b8;">
                        Valid for <strong style="color:#ef4444;">5 minutes</strong> only
                      </p>
                    </div>
                  </td>
                </tr>
              </table>

              <!-- Instructions -->
              <div style="background:#fafafa;border:1px solid #f1f5f9;border-radius:10px;padding:16px 20px;margin-bottom:24px;">
                <p style="margin:0;font-size:13px;color:#475569;line-height:1.6;">
                  <strong style="color:#0f172a;">📋 How to use:</strong> Enter this 6-digit code in the DreamConnect app to ${
                    purpose === 'verification' ? 'verify your email and activate your account' :
                    purpose === 'password_reset' ? 'reset your password' :
                    'confirm your identity and log in'
                  }.
                </p>
              </div>

              <p style="margin:0;font-size:12px;color:#94a3b8;line-height:1.6;">
                If you did not request this code, please ignore this email. Your account remains secure.
                Do not share this code with anyone.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:20px 32px;text-align:center;">
              <p style="margin:0;font-size:11px;color:#94a3b8;line-height:1.6;">
                This is an automated security message from <strong style="color:#64748b;">DreamConnect</strong> — the official ASIP platform of Atria Institute of Technology.<br/>
                © 2026 Atria Institute of Technology · <a href="#" style="color:#6366f1;text-decoration:none;">Privacy Policy</a>
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}

// ============================================================================
// Dispatcher Service
// ============================================================================
class MailDispatcherService {
  private history: DispatchedEmail[] = [];
  private listeners: DispatchListener[] = [];
  private latestEmail: DispatchedEmail | null = null;

  public async dispatchOtp(
    to: string,
    code: string,
    purpose: 'verification' | 'password_reset' | 'two_factor' = 'verification'
  ): Promise<DispatchedEmail> {
    const subjectMap = {
      verification: `${code} – Verify your DreamConnect email`,
      password_reset: `${code} – DreamConnect password reset code`,
      two_factor: `${code} – DreamConnect 2FA login code`,
    };

    const dispatched: DispatchedEmail = {
      id: 'mail-' + Date.now(),
      to,
      subject: subjectMap[purpose],
      code,
      purpose,
      sentAt: new Date().toLocaleTimeString(),
      expiresAt: new Date(Date.now() + 5 * 60 * 1000).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
      realEmailSent: false,
    };

    // Log dispatch status without exposing OTP in browser console
    console.log(`[DreamConnect Mailer] Dispatching ${purpose} email to ${to}...`);

    // Attempt to send via Gmail SMTP / Resend API through the server-side proxy
    try {
      const res = await fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to,
          subject: subjectMap[purpose],
          html: buildOtpEmailHtml({ code, purpose, recipientEmail: to }),
        }),
      });

      if (res.ok) {
        const data = await res.json() as any;
        dispatched.realEmailSent = true;
        dispatched.forwardedTo = data.forwardedToTestInbox;
        console.log(
          `[DreamConnect Mailer] Email delivered via ${data.provider || 'smtp'} to ${to} (ID: ${data.id})`
        );
      } else {
        const err = await res.json() as any;
        console.warn(
          `[DreamConnect Mailer] Email API returned ${res.status}: ${err?.error || err?.message || 'Unknown error'}`
        );
      }
    } catch (err: any) {
      console.warn(
        `[DreamConnect Mailer] Could not reach /api/send-email (${err.message}). Ensure Vite dev server is running.`
      );
    }

    this.history.unshift(dispatched);
    this.latestEmail = dispatched;
    this.listeners.forEach((fn) => fn(dispatched));
    return dispatched;
  }

  public subscribe(fn: DispatchListener): () => void {
    this.listeners.push(fn);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== fn);
    };
  }

  public getLatest(): DispatchedEmail | null {
    return this.latestEmail;
  }

  public clearLatest() {
    this.latestEmail = null;
  }

  public getHistory(): DispatchedEmail[] {
    return this.history;
  }
}

export const mailDispatcher = new MailDispatcherService();
