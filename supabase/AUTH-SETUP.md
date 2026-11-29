# Student Marketplace – Auth & email setup

## 1. URL Configuration (Supabase Dashboard)

**Authentication → URL Configuration**

- **Site URL:** `https://mawelanoah.github.io/Student/`
- **Redirect URLs** (add each on its own line):
  - `https://mawelanoah.github.io/Student/login.html`
  - `https://mawelanoah.github.io/Student/`
  - `https://mawelanoah.github.io/Student/index.html`

Save.

## 2. Keep email confirmation ON

**Authentication → Providers → Email**

- Enable Email provider: ON
- Confirm email: **ON** (required for security)
- Allow new users to sign up: ON

## 3. Branded confirmation email

**Authentication → Email Templates → Confirm signup**

1. Open the file in this repo: `supabase/email-templates/confirm-signup.html`
2. Copy the **entire HTML**
3. Paste into the Supabase **Confirm signup** template body
4. Subject line suggestion: `Verify your email – Student Marketplace`
5. Save

The template uses Supabase variable `{{ .ConfirmationURL }}` only — do not invent URLs.

Optional: set **Sender name** under Authentication → Emails (or SMTP) to `Student Marketplace` if your plan allows custom SMTP.

## 4. Seller application (no second account)

Correct flow:

1. Register → verify email → log in
2. Open `/seller/apply.html` while logged in
3. Submit application → row in `seller_applications` with `status = pending`
4. Admin approves → profile `role = seller`

Applying as seller must **not** call `signUp` again.

## 5. Application emails (optional, later)

On-screen success is enough for Phase 1.

To email admin or applicant on submit/approve, use a **Supabase Edge Function** + Resend/SendGrid with secrets in Edge Function env — never put service_role or SMTP passwords in frontend JS.
