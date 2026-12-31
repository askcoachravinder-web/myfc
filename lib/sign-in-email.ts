/** The sign-in email, in the homepage look. Tables and inline styles, because mail apps ignore most CSS. */
export function signInEmail(url: string) {
  const href = url.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
  const font = "font-family:Sora,Inter,'Segoe UI',Helvetica,Arial,sans-serif";
  return {
    subject: "Your MyFC sign-in link",
    html: `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Your MyFC sign-in link</title></head>
<body style="margin:0;padding:0;background:#EEF1F7">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#EEF1F7"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#FFFFFF" style="max-width:480px;border-radius:16px"><tr><td style="padding:36px 32px;${font};color:#181C30">
<h1 style="margin:0 0 12px;font-size:26px;line-height:1.2;color:#181C30">Welcome to MyFC</h1>
<p style="margin:0 0 24px;font-size:16px;line-height:1.55;color:#4A4F66">Use this button to sign in. It works once and expires in 15 minutes.</p>
<table role="presentation" cellpadding="0" cellspacing="0"><tr><td bgcolor="#6D28D9" style="border-radius:12px"><a href="${href}" style="display:inline-block;padding:15px 28px;font-size:16px;font-weight:600;line-height:1.2;color:#FFFFFF;text-decoration:none;border-radius:12px">Sign in to MyFC</a></td></tr></table>
<p style="margin:28px 0 0;font-size:14px;line-height:1.55;color:#4A4F66">Button not working? Paste this link into your browser:<br><a href="${href}" style="color:#5B21B6;word-break:break-all">${href}</a></p>
<p style="margin:20px 0 0;font-size:14px;line-height:1.55;color:#4A4F66">If you didn’t ask for this, you can ignore this email.</p>
</td></tr></table>
</td></tr></table>
</body></html>`,
    text: `Sign in to MyFC. This link works once and expires in 15 minutes:\n\n${url}\n\nIf you didn’t ask for this, you can ignore this email.`,
  };
}
