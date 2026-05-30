from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routes import movies, recommendations, auth, payments, tickets, email
from app.routes import bookings, favorites


app = FastAPI(title="CineVerse API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(movies.router)
app.include_router(recommendations.router)
app.include_router(auth.router)
app.include_router(payments.router)
app.include_router(tickets.router)
app.include_router(email.router)
app.include_router(bookings.router)
app.include_router(favorites.router)

@app.get("/")
def root():
    return {"message": "CineVerse API is running!"}