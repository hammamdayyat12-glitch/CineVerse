from fastapi import APIRouter, Depends, HTTPException
from app.database import get_db
import paypalrestsdk
import os
from dotenv import load_dotenv
from urllib.parse import quote

load_dotenv()

router = APIRouter()

paypalrestsdk.configure({
    "mode": os.getenv("PAYPAL_MODE", "sandbox"),
    "client_id": os.getenv("PAYPAL_CLIENT_ID"),
    "client_secret": os.getenv("PAYPAL_SECRET")
})

@router.post("/payments/create")
def create_payment(data: dict, db=Depends(get_db)):
    amount      = data.get("amount", 0)
    movie_title = data.get("movie_title", "Movie Ticket")
    movie_id    = data.get("movie_id", "")
    showtime_id = data.get("showtime_id", "")
    user_id     = data.get("user_id", "")
    user_email  = quote(data.get("user_email", ""), safe='')
    user_name   = quote(data.get("user_name", "Guest"), safe='')
    seats       = quote(data.get("seats", ""), safe='')
    showtime    = quote(data.get("showtime", ""), safe='')
    hall        = quote(data.get("hall", ""), safe='')

    payment = paypalrestsdk.Payment({
        "intent": "sale",
        "payer": {"payment_method": "paypal"},
        "redirect_urls": {
            "return_url": (
                f"http://localhost:5500/frontend/pages/booking-success.html"
                f"?email={user_email}&name={user_name}"
                f"&movie={quote(movie_title, safe='')}"
                f"&movie_id={movie_id}"
                f"&showtime_id={showtime_id}"
                f"&user_id={user_id}"
                f"&seats={seats}"
                f"&showtime={showtime}"
                f"&hall={hall}"
                f"&total={amount}"
            ),
            "cancel_url": "http://localhost:5500/frontend/pages/booking.html"
        },
        "transactions": [{
            "amount": {
                "total": "{:.2f}".format(float(amount)),
                "currency": "USD"
            },
            "description": f"CineVerse tickets for {movie_title}"
        }]
    })

    if payment.create():
        approval_url = next(
            link.href for link in payment.links if link.rel == "approval_url"
        )
        return {"approval_url": approval_url, "payment_id": payment.id}
    else:
        raise HTTPException(status_code=400, detail=payment.error)


@router.post("/payments/execute")
def execute_payment(data: dict, db=Depends(get_db)):
    payment_id = data.get("payment_id")
    payer_id   = data.get("payer_id")

    payment = paypalrestsdk.Payment.find(payment_id)

    if payment.execute({"payer_id": payer_id}):
        return {"status": "success", "payment_id": payment_id}
    else:
        raise HTTPException(status_code=400, detail=payment.error)


@router.post("/payments/membership")
def create_membership_payment(data: dict, db=Depends(get_db)):
    tier       = data.get("tier", "silver")
    user_email = quote(data.get("user_email", ""), safe='')
    user_name  = quote(data.get("user_name", "Guest"), safe='')
    user_id    = data.get("user_id", "")

    prices = {
        "silver":   "9.99",
        "gold":    "19.99",
        "platinum": "39.99"
    }

    amount = prices.get(tier.lower(), "9.99")

    payment = paypalrestsdk.Payment({
        "intent": "sale",
        "payer": {"payment_method": "paypal"},
        "redirect_urls": {
            "return_url": (
                f"http://localhost:5500/frontend/pages/membership-success.html"
                f"?tier={tier}&email={user_email}&name={user_name}&user_id={user_id}"
            ),
            "cancel_url": "http://localhost:5500/frontend/pages/membership.html"
        },
        "transactions": [{
            "amount": {
                "total": amount,
                "currency": "USD"
            },
            "description": f"CineVerse {tier.upper()} Membership"
        }]
    })

    if payment.create():
        approval_url = next(
            link.href for link in payment.links if link.rel == "approval_url"
        )
        return {"approval_url": approval_url, "payment_id": payment.id}
    else:
        raise HTTPException(status_code=400, detail=payment.error)


@router.post("/payments/membership/execute")
def execute_membership_payment(data: dict, db=Depends(get_db)):
    payment_id = data.get("payment_id")
    payer_id   = data.get("payer_id")
    tier       = data.get("tier")
    user_id    = data.get("user_id")

    payment = paypalrestsdk.Payment.find(payment_id)

    if payment.execute({"payer_id": payer_id}):
        if user_id:
            cursor = db.cursor()
            cursor.execute(
                "UPDATE users SET membership = %s WHERE id = %s RETURNING *",
                (tier, user_id)
            )
            db.commit()
            user = cursor.fetchone()
            return {"status": "success", "tier": tier, "user": dict(user)}
        return {"status": "success", "tier": tier}
    else:
        raise HTTPException(status_code=400, detail=payment.error)