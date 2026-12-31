/** The sign-in email, in the homepage look. Tables and inline styles, because mail apps ignore most CSS. */
export function signInEmail(code: string) {
  const font = "font-family:Sora,Inter,'Segoe UI',Helvetica,Arial,sans-serif";
  return {
    // Code first, so it can be read from the notification without opening the email.
    subject: `${code} is your MyFC sign-in code`,
    html: `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Your MyFC sign-in code</title></head>
<body style="margin:0;padding:0;background:#EEF1F7">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#EEF1F7"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#FFFFFF" style="max-width:480px;border-radius:16px"><tr><td style="padding:36px 32px;${font};color:#181C30">
<h1 style="margin:0 0 12px;font-size:26px;line-height:1.2;color:#181C30">Welcome to MyFC</h1>
<p style="margin:0 0 20px;font-size:16px;line-height:1.55;color:#4A4F66">Enter this code on the MyFC sign-in screen:</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" bgcolor="#F1ECFE" style="padding:18px 8px;border-radius:12px;${font};font-size:34px;font-weight:700;line-height:1.2;letter-spacing:6px;color:#5B21B6">${code}</td></tr></table>
<p style="margin:20px 0 0;font-size:16px;line-height:1.55;color:#4A4F66">It works once and expires in 15 minutes.</p>
<p style="margin:20px 0 0;font-size:14px;line-height:1.55;color:#4A4F66">If you didn’t ask for this, you can ignore this email. Don’t share the code with anyone.</p>
</td></tr></table>
</td></tr></table>
</body></html>`,
    text: `${code} is your MyFC sign-in code.\n\nEnter it on the MyFC sign-in screen. It works once and expires in 15 minutes.\n\nIf you didn’t ask for this, you can ignore this email. Don’t share the code with anyone.`,
  };
}
