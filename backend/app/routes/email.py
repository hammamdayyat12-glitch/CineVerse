from fastapi import APIRouter, BackgroundTasks
from fastapi_mail import FastMail, MessageSchema, ConnectionConfig
from fastapi.responses import StreamingResponse
import qrcode
import io
import json
import os
import base64
from dotenv import load_dotenv

load_dotenv()

router = APIRouter()

conf = ConnectionConfig(
    MAIL_USERNAME=os.getenv("MAIL_USERNAME"),
    MAIL_PASSWORD=os.getenv("MAIL_PASSWORD"),
    MAIL_FROM=os.getenv("MAIL_USERNAME"),
    MAIL_PORT=587,
    MAIL_SERVER="smtp.gmail.com",
    MAIL_STARTTLS=True,
    MAIL_SSL_TLS=False,
    USE_CREDENTIALS=True
)

def generate_qr_base64(booking_ref, movie_title, seats, showtime, hall):
    ticket_data = {
        "ref": booking_ref,
        "movie": movie_title,
        "seats": seats,
        "showtime": showtime,
        "hall": hall
    }

    qr = qrcode.QRCode(version=1, box_size=8, border=4)
    qr.add_data(json.dumps(ticket_data))
    qr.make(fit=True)
    img = qr.make_image(fill_color="#f5a623", back_color="#0d0d1a")

    buf = io.BytesIO()
    img.save(buf, format='PNG')
    buf.seek(0)
    return base64.b64encode(buf.read()).decode()

@router.post("/email/booking-confirmation")
async def send_booking_confirmation(data: dict, background_tasks: BackgroundTasks):
    email = data.get("email")
    name = data.get("name")
    movie_title = data.get("movie_title")
    booking_ref = data.get("booking_ref")
    seats = data.get("seats", [])
    showtime = data.get("showtime")
    hall = data.get("hall")
    total = data.get("total")

    # Generate QR code as base64
    qr_base64 = generate_qr_base64(booking_ref, movie_title, seats, showtime, hall)

    html = f"""
    <div style="font-family:Arial,sans-serif;background:#080810;color:#fff;padding:40px;max-width:600px;margin:0 auto;border-radius:16px;">
      <div style="text-align:center;margin-bottom:30px;">
        <h1 style="font-size:2.5rem;letter-spacing:4px;color:#f5a623;margin:0;">CINEVERSE</h1>
        <p style="color:rgba(255,255,255,0.5);margin:5px 0;">Premium Cinema Experience</p>
      </div>

      <div style="background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:12px;padding:30px;margin-bottom:20px;">
        <h2 style="color:#f5a623;font-size:1.5rem;margin:0 0 20px;">Booking Confirmed! 🎬</h2>
        <p style="color:rgba(255,255,255,0.7);">Hi {name}, your booking is confirmed.</p>

        <div style="background:rgba(245,166,35,0.1);border:1px solid rgba(245,166,35,0.3);border-radius:8px;padding:15px;margin:20px 0;text-align:center;">
          <p style="color:rgba(255,255,255,0.5);font-size:0.8rem;letter-spacing:2px;margin:0;">BOOKING REFERENCE</p>
          <p style="color:#f5a623;font-size:1.5rem;font-weight:bold;letter-spacing:4px;margin:5px 0;">{booking_ref}</p>
        </div>

        <table style="width:100%;border-collapse:collapse;">
          <tr style="border-bottom:1px solid rgba(255,255,255,0.05);">
            <td style="padding:10px 0;color:rgba(255,255,255,0.5);font-size:0.85rem;">Movie</td>
            <td style="padding:10px 0;color:#fff;font-weight:bold;text-align:right;">{movie_title}</td>
          </tr>
          <tr style="border-bottom:1px solid rgba(255,255,255,0.05);">
            <td style="padding:10px 0;color:rgba(255,255,255,0.5);font-size:0.85rem;">Showtime</td>
            <td style="padding:10px 0;color:#fff;text-align:right;">{showtime}</td>
          </tr>
          <tr style="border-bottom:1px solid rgba(255,255,255,0.05);">
            <td style="padding:10px 0;color:rgba(255,255,255,0.5);font-size:0.85rem;">Hall</td>
            <td style="padding:10px 0;color:#fff;text-align:right;">{hall}</td>
          </tr>
          <tr style="border-bottom:1px solid rgba(255,255,255,0.05);">
            <td style="padding:10px 0;color:rgba(255,255,255,0.5);font-size:0.85rem;">Seats</td>
            <td style="padding:10px 0;color:#fff;text-align:right;">{', '.join(seats)}</td>
          </tr>
          <tr>
            <td style="padding:10px 0;color:rgba(255,255,255,0.5);font-size:0.85rem;">Total Paid</td>
            <td style="padding:10px 0;color:#f5a623;font-weight:bold;font-size:1.2rem;text-align:right;">${total}</td>
          </tr>
        </table>

        <!-- QR Code -->
        <div style="text-align:center;margin-top:25px;">
          <p style="color:rgba(255,255,255,0.5);font-size:0.8rem;letter-spacing:2px;margin-bottom:10px;">YOUR TICKET QR CODE</p>
          <img src="data:image/png;base64,{qr_base64}" 
               alt="QR Code" 
               style="width:150px;height:150px;border-radius:8px;" />
          <p style="color:rgba(255,255,255,0.3);font-size:0.7rem;margin-top:8px;">Scan at the cinema entrance</p>
        </div>
      </div>

      <div style="text-align:center;color:rgba(255,255,255,0.3);font-size:0.8rem;">
        <p>Thank you for choosing CineVerse!</p>
        <p>Please arrive 15 minutes before your showtime.</p>
      </div>
    </div>
    """

    message = MessageSchema(
        subject=f"🎬 Booking Confirmed – {movie_title} | {booking_ref}",
        recipients=[email],
        body=html,
        subtype="html"
    )

    fm = FastMail(conf)
    background_tasks.add_task(fm.send_message, message)

    return {"status": "Email sent successfully"}