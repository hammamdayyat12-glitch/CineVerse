from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from app.database import get_db
import qrcode
import io
import json
from datetime import datetime

router = APIRouter()

@router.post("/tickets/generate")
def generate_ticket(data: dict, db=Depends(get_db)):
    booking_ref = data.get("booking_ref")
    movie_title = data.get("movie_title")
    seats = data.get("seats", [])
    showtime = data.get("showtime")
    hall = data.get("hall")

    # Create ticket data
    ticket_data = {
        "ref": booking_ref,
        "movie": movie_title,
        "seats": seats,
        "showtime": showtime,
        "hall": hall,
        "issued": datetime.now().strftime("%Y-%m-%d %H:%M")
    }

    # Generate QR code
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_L,
        box_size=10,
        border=4,
    )
    qr.add_data(json.dumps(ticket_data))
    qr.make(fit=True)

    img = qr.make_image(fill_color="#f5a623", back_color="#0d0d1a")

    buf = io.BytesIO()
    img.save(buf, format='PNG')
    buf.seek(0)

    return StreamingResponse(buf, media_type="image/png")