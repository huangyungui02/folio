const SIGN_IN_FROM = {
	email: 'login@folio.echoversa.com',
	name: 'Folio'
};

export async function sendSignInCode(emailBinding: SendEmail, to: string, code: string) {
	await emailBinding.send({
		to,
		from: SIGN_IN_FROM,
		subject: `${code} — Your Folio sign-in code`,
		text: [
			'Your Folio sign-in code',
			'',
			code,
			'',
			'This code expires in 5 minutes. If you did not request it, you can ignore this email.'
		].join('\n'),
		html: `<!doctype html>
<html lang="en">
<body style="margin:0;background:#f5f3ef;color:#262421;font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif">
  <div style="max-width:560px;margin:0 auto;padding:48px 24px">
    <div style="background:#fff;border:1px solid #e8e3db;border-radius:18px;padding:40px 36px;box-shadow:0 8px 28px rgba(38,36,33,.05)">
      <p style="margin:0 0 28px;font-family:Georgia,serif;font-size:25px;letter-spacing:-.02em">Folio</p>
      <p style="margin:0 0 10px;font-size:14px;line-height:1.6;color:#6c6862">Your sign-in code</p>
      <p style="margin:0 0 26px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:34px;font-weight:600;letter-spacing:.18em;color:#262421">${code}</p>
      <p style="margin:0;font-size:13px;line-height:1.8;color:#77716a">This code expires in 5 minutes. If you did not request it, you can ignore this email.</p>
    </div>
  </div>
</body>
</html>`
	});
}
