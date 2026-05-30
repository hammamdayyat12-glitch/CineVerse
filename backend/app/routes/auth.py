from fastapi import APIRouter, Depends, HTTPException
from app.database import get_db
from google.oauth2 import id_token
from google.auth.transport import requests
import jwt
import os
import bcrypt
from datetime import datetime, timedelta
from dotenv import load_dotenv

load_dotenv()

router = APIRouter()

SECRET_KEY = os.getenv("SECRET_KEY")
ALGORITHM = os.getenv("ALGORITHM")
GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID")

def create_token(user_id: int, email: str):
    payload = {
        "sub": str(user_id),
        "email": email,
        "exp": datetime.utcnow() + timedelta(days=7)
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)

@router.post("/auth/google")
def google_login(data: dict, db=Depends(get_db)):
    try:
        info = id_token.verify_oauth2_token(
            data["token"],
            requests.Request(),
            GOOGLE_CLIENT_ID
        )

        email = info["email"]
        name = info.get("name", "")
        avatar = info.get("picture", "")
        google_id = info["sub"]

        cursor = db.cursor()
        cursor.execute("SELECT * FROM users WHERE email = %s", (email,))
        user = cursor.fetchone()

        if not user:
            cursor.execute(
                "INSERT INTO users (name, email, google_id, avatar) VALUES (%s, %s, %s, %s) RETURNING *",
                (name, email, google_id, avatar)
            )
            db.commit()
            user = cursor.fetchone()

        token = create_token(user["id"], user["email"])
        return {"access_token": token, "user": dict(user)}

    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/auth/register")
def register(data: dict, db=Depends(get_db)):
    email = data.get("email")
    password = data.get("password")
    name = data.get("name")

    cursor = db.cursor()
    cursor.execute("SELECT * FROM users WHERE email = %s", (email,))
    existing = cursor.fetchone()

    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    hashed = bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()
    cursor.execute(
        "INSERT INTO users (name, email, avatar, password) VALUES (%s, %s, %s, %s) RETURNING *",
        (name, email, "", hashed)
    )
    db.commit()
    user = cursor.fetchone()
    token = create_token(user["id"], user["email"])
    return {"access_token": token, "user": dict(user)}

@router.post("/auth/login")
def login(data: dict, db=Depends(get_db)):
    email = data.get("email")
    password = data.get("password")

    cursor = db.cursor()
    cursor.execute("SELECT * FROM users WHERE email = %s", (email,))
    user = cursor.fetchone()

    if not user:
        raise HTTPException(status_code=400, detail="Invalid email or password")

    if not user.get("password"):
        raise HTTPException(status_code=400, detail="Invalid email or password")

    if not bcrypt.checkpw(password.encode(), user["password"].encode()):
        raise HTTPException(status_code=400, detail="Invalid email or password")

    token = create_token(user["id"], user["email"])
    return {"access_token": token, "user": dict(user)}