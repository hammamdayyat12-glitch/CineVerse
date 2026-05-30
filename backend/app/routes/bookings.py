from fastapi import APIRouter, HTTPException, Depends
from app.database import get_db
from pydantic import BaseModel
from typing import List
import datetime

router = APIRouter(prefix="/bookings", tags=["bookings"])

class BookingCreate(BaseModel):
    user_id: int
    movie_id: int
    showtime_id: int
    seats: List[str]
    total_price: float
    booking_ref: str
    status: str = "confirmed"

@router.post("")
def create_booking(payload: BookingCreate, db=Depends(get_db)):
    cursor = db.cursor()
    try:
        cursor.execute("""
            INSERT INTO bookings
                (user_id, movie_id, showtime_id, seats, total_price, status, qr_code, created_at)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
        """, (
            payload.user_id, payload.movie_id, payload.showtime_id,
            payload.seats, payload.total_price, payload.status,
            payload.booking_ref, datetime.datetime.utcnow()
        ))
        db.commit()
        return {"message": "Booking saved", "booking_ref": payload.booking_ref}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        cursor.close()

@router.get("/user/{user_id}")
def get_user_bookings(user_id: int, db=Depends(get_db)):
    cursor = db.cursor()
    try:
        cursor.execute("""
            SELECT
                b.id, b.seats, b.total_price, b.status,
                b.qr_code     AS booking_ref,
                b.created_at,
                m.title       AS movie_title,
                m.poster      AS movie_poster,
                s.show_date,
                s.show_time,
                s.hall
            FROM bookings b
            JOIN movies m ON m.id = b.movie_id
            LEFT JOIN showtimes s ON s.id = b.showtime_id
            WHERE b.user_id = %s
            ORDER BY b.created_at DESC
        """, (user_id,))
        rows = cursor.fetchall()
        return [dict(r) for r in rows]
    finally:
        cursor.close()