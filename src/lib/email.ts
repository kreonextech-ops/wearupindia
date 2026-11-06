import { Resend } from 'resend';

export interface OrderEmailParams {
  email: string;
  customerName?: string;
  orderId: string;
  totalAmount: number;
  items?: Array<{ name: string; quantity: number; price: number }>;
  paymentMode?: string;
}

export async function sendOrderConfirmationEmail(params: OrderEmailParams) {
  try {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      console.error('[Email] RESEND_API_KEY not set');
      return { success: false, error: 'Email service not configured' };
    }

    const { email, customerName, orderId, totalAmount, items, paymentMode } = params;

    if (!email || !orderId) {
      console.error('[Email] Missing email or orderId:', { email, orderId });
      return { success: false, error: 'Missing required fields' };
    }

    const cleanEmail = email.trim();
    const resend = new Resend(apiKey);

    const itemRows = (items || [])
      .map(item =>
        `<tr>
          <td style="padding:10px 0;border-bottom:1px solid #eee;color:#555;font-size:14px;">${item.name} x${item.quantity}</td>
          <td style="padding:10px 0;border-bottom:1px solid #eee;color:#333;font-size:14px;font-weight:bold;text-align:right;">₹${item.price}</td>
        </tr>`
      )
      .join('');

    const html = `
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#f6f9fc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f6f9fc;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:8px;overflow:hidden;max-width:600px;width:100%;">

          <!-- Header -->
          <tr>
            <td style="background:#050505;padding:32px;text-align:center;">
              <span style="color:#ffffff;font-size:28px;font-weight:bold;letter-spacing:4px;">WEARUP</span>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:40px 32px;">
              <h1 style="color:#333;font-size:24px;font-weight:bold;margin:0 0 20px;">Order Confirmed ✅</h1>
              <p style="color:#555;font-size:16px;line-height:26px;margin:0 0 16px;">Hey ${customerName || 'there'},</p>
              ${paymentMode === 'whatsapp' 
                ? `<div style="background:#fff3f3;border:1px solid #ffcccc;border-left:4px solid #e8161b;padding:16px;margin:0 0 24px;border-radius:4px;">
                     <h4 style="margin:0 0 8px;color:#e8161b;font-size:16px;">Payment Pending (WhatsApp Order)</h4>
                     <p style="margin:0;color:#555;font-size:14px;line-height:22px;">This order was placed via WhatsApp and payment is to be completed manually. We will be in touch via WhatsApp to confirm payment and delivery details.</p>
                   </div>`
                : `<p style="color:#555;font-size:16px;line-height:26px;margin:0 0 24px;">Thanks for gearing up with WearUp! We've received your order and are getting it ready for shipment.</p>`
              }

              <!-- Order ID Box -->
              <table width="100%" cellpadding="0" cellspacing="0" style="background:#f9f9f9;border-radius:4px;margin-bottom:24px;">
                <tr>
                  <td style="padding:16px;">
                    <p style="color:#333;font-size:16px;margin:0;">Order ID: <strong>${orderId}</strong></p>
                  </td>
                </tr>
              </table>

              <hr style="border:none;border-top:1px solid #e6ebf1;margin:24px 0;">

              <!-- Items -->
              <h3 style="color:#555;font-size:18px;font-weight:bold;margin:0 0 16px;">Order Summary</h3>
              <table width="100%" cellpadding="0" cellspacing="0">
                ${itemRows}
              </table>

              <hr style="border:none;border-top:1px solid #e6ebf1;margin:24px 0;">

              <!-- Total -->
              <table width="100%" cellpadding="0" cellspacing="0" style="background:#f9f9f9;border-radius:4px;padding:16px;">
                <tr>
                  <td style="padding:16px;">
                    <span style="color:#333;font-size:18px;font-weight:bold;">Total</span>
                  </td>
                  <td style="padding:16px;text-align:right;">
                    <span style="color:#e8161b;font-size:18px;font-weight:bold;">₹${totalAmount}</span>
                  </td>
                </tr>
              </table>

              <!-- CTA -->
              <table width="100%" cellpadding="0" cellspacing="0" style="margin-top:32px;text-align:center;">
                <tr>
                  <td align="center">
                    <a href="https://wearupindia.com/shop"
                       style="background:#e8161b;color:#fff;font-size:15px;font-weight:bold;text-decoration:none;
                              display:inline-block;padding:14px 28px;border-radius:4px;letter-spacing:2px;">
                      CONTINUE SHOPPING
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:24px 32px;text-align:center;">
              <p style="color:#8898aa;font-size:12px;line-height:16px;margin:4px 0;">
                Need help? Contact us at info@wearupindia.com
              </p>
              <p style="color:#8898aa;font-size:12px;line-height:16px;margin:4px 0;">
                © ${new Date().getFullYear()} WearUp India. All rights reserved.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

    console.log(`[Email] Sending order confirmation email to ${cleanEmail} for order ${orderId}`);

    const { data, error } = await resend.emails.send({
      from: 'WearUp <info@wearupindia.com>',
      to: cleanEmail,
      bcc: 'info@wearupindia.com',
      subject: `Order Confirmed: ${orderId} 🎉`,
      html,
    });

    if (error) {
      console.error('[Email] Resend API error:', error);
      return { success: false, error: error.message };
    }

    console.log('[Email] Email sent successfully:', data);
    return { success: true, data };
  } catch (err: any) {
    console.error('[Email] Unexpected error:', err);
    return { success: false, error: err.message };
  }
}
