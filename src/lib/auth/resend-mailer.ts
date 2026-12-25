export interface ActivationEmailResult {
  readonly sent: boolean;
  readonly reason?: string;
}

/**
 * Sends an account activation email via Resend REST API.
 */
export async function sendActivationEmail(params: {
  readonly toEmail: string;
  readonly name: string;
  readonly rawToken: string;
}): Promise<ActivationEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail =
    process.env.RESEND_FROM_EMAIL?.trim() ||
    "Kanza Collection <onboarding@resend.dev>";
  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";
  const verifyUrl = `${appUrl}/api/auth/verify?token=${encodeURIComponent(
    params.rawToken
  )}`;

  if (!apiKey) {
    return { sent: false, reason: "RESEND_API_KEY belum dikonfigurasi." };
  }

  const html = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 520px; margin: 0 auto; background: #F5F3EE; padding: 28px; border-radius: 16px; color: #1A2233;">
      <div style="background: #24354F; color: #F7D3B5; padding: 18px 24px; border-radius: 12px; text-align: center;">
        <h1 style="margin: 0; font-size: 20px; letter-spacing: -0.02em;">Kanza Collection</h1>
        <p style="margin: 4px 0 0; font-size: 12px; color: #E5E0D5;">Aktivasi Akun Gmail Anda</p>
      </div>
      <div style="background: #ffffff; padding: 24px; border-radius: 12px; margin-top: 16px;">
        <p style="margin-top: 0;">Halo <strong>${escapeHtml(params.name)}</strong>,</p>
        <p style="font-size: 14px; line-height: 1.6; color: #4B5563;">
          Terima kasih telah mendaftar di Kanza Collection. Klik tombol di bawah ini untuk mengaktifkan akun Anda dan melengkapi profil belanja Anda:
        </p>
        <div style="text-align: center; margin: 24px 0;">
          <a href="${verifyUrl}" style="display: inline-block; background: #24354F; color: #ffffff; text-decoration: none; font-weight: bold; font-size: 14px; padding: 12px 28px; border-radius: 999px;">
            Aktivasi Akun Sekarang
          </a>
        </div>
        <p style="font-size: 12px; color: #6B7280; line-height: 1.5;">
          Tautan ini berlaku selama 24 jam. Jika Anda tidak merasa mendaftar, abaikan email ini.
        </p>
      </div>
    </div>
  `;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [params.toEmail],
        subject: "Aktivasi Akun Kanza Collection",
        html,
      }),
    });

    if (!res.ok) {
      return { sent: false, reason: `Resend HTTP ${res.status}` };
    }

    return { sent: true };
  } catch {
    return { sent: false, reason: "Gagal menghubungi layanan Resend." };
  }
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
