// Beautiful, responsive, and minimal email template wrapper
export function emailShell(title: string, bodyContent: string): string {
  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${title}</title>
      <style>
        body {
          margin: 0;
          padding: 0;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
          background-color: #09090b;
          color: #fafafa;
        }
        .container {
          max-width: 600px;
          margin: 0 auto;
          padding: 40px 20px;
        }
        .card {
          background-color: #18181b;
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 16px;
          padding: 32px;
          box-shadow: 0 10px 50px rgba(0, 0, 0, 0.25);
        }
        .logo {
          font-size: 18px;
          font-weight: 700;
          letter-spacing: -0.5px;
          color: #fafafa;
          margin-bottom: 24px;
          display: flex;
          align-items: center;
        }
        .logo-dot {
          width: 8px;
          height: 8px;
          background-color: #7c3aed;
          border-radius: 50%;
          margin-right: 8px;
        }
        h1 {
          font-size: 24px;
          font-weight: 600;
          line-height: 1.25;
          margin-top: 0;
          margin-bottom: 16px;
          color: #fafafa;
        }
        p {
          font-size: 15px;
          line-height: 1.6;
          color: #a1a1aa;
          margin-top: 0;
          margin-bottom: 20px;
        }
        .btn {
          display: inline-block;
          background-color: #7c3aed;
          color: #ffffff !important;
          text-decoration: none;
          padding: 12px 24px;
          border-radius: 12px;
          font-size: 14px;
          font-weight: 600;
          margin-top: 10px;
          margin-bottom: 10px;
          text-align: center;
        }
        .btn:hover {
          background-color: #6d28d9;
        }
        .footer {
          margin-top: 32px;
          text-align: center;
          font-size: 12px;
          color: #71717a;
        }
        .badge {
          display: inline-block;
          background-color: rgba(124, 58, 237, 0.1);
          border: 1px solid rgba(124, 58, 237, 0.2);
          color: #a78bfa;
          padding: 4px 12px;
          border-radius: 9999px;
          font-size: 12px;
          font-weight: 500;
          margin-bottom: 16px;
        }
        .divider {
          height: 1px;
          background-color: rgba(255, 255, 255, 0.08);
          margin: 24px 0;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="card">
          <div class="logo">
            <span class="logo-dot"></span>TaskHub
          </div>
          ${bodyContent}
          <div class="divider"></div>
          <p style="font-size: 13px; color: #71717a; margin-bottom: 0;">
            You are receiving this email because you are a member of TaskHub. If you have questions, reply to this email or contact support.
          </p>
        </div>
        <div class="footer">
          &copy; ${new Date().getFullYear()} TaskHub AI, Inc. All rights reserved.
        </div>
      </div>
    </body>
    </html>
  `
}
