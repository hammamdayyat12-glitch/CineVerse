from fastapi import APIRouter, Depends
from app.database import get_db

router = APIRouter()

@router.get("/movies")
def get_movies(db=Depends(get_db)):
    cursor = db.cursor()
    cursor.execute("SELECT * FROM movies ORDER BY id")
    movies = cursor.fetchall()
    return movies

@router.get("/movies/{movie_id}")
def get_movie(movie_id: int, db=Depends(get_db)):
    cursor = db.cursor()
    cursor.execute("SELECT * FROM movies WHERE id = %s", (movie_id,))
    movie = cursor.fetchone()
    return movie


@router.get("/showtimes/{movie_id}")
def get_showtimes(movie_id: int, db=Depends(get_db)):
    cursor = db.cursor()
    cursor.execute("SELECT * FROM showtimes WHERE movie_id = %s", (movie_id,))
    showtimes = cursor.fetchall()
    return showtimes