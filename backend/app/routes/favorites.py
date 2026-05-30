from fastapi import APIRouter, HTTPException, Depends
from app.database import get_db
from pydantic import BaseModel

router = APIRouter(prefix="/favorites", tags=["favorites"])

class FavoriteCreate(BaseModel):
    user_id: int
    movie_id: int

@router.get("/user/{user_id}")
def get_user_favorites(user_id: int, db=Depends(get_db)):
    cursor = db.cursor()
    try:
        cursor.execute("""
            SELECT f.id AS fav_id, m.id AS movie_id,
                   m.title, m.poster, m.genre, m.rating, m.year AS release_year
            FROM favorites f
            JOIN movies m ON m.id = f.movie_id
            WHERE f.user_id = %s
            ORDER BY f.id DESC
        """, (user_id,))
        rows = cursor.fetchall()
        return [dict(r) for r in rows]
    finally:
        cursor.close()

@router.post("")
def add_favorite(payload: FavoriteCreate, db=Depends(get_db)):
    cursor = db.cursor()
    try:
        cursor.execute(
            "SELECT id FROM favorites WHERE user_id = %s AND movie_id = %s",
            (payload.user_id, payload.movie_id)
        )
        if cursor.fetchone():
            return {"message": "Already in favorites"}
        cursor.execute(
            "INSERT INTO favorites (user_id, movie_id) VALUES (%s, %s)",
            (payload.user_id, payload.movie_id)
        )
        db.commit()
        return {"message": "Added to favorites"}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        cursor.close()

@router.delete("/{user_id}/{movie_id}")
def remove_favorite(user_id: int, movie_id: int, db=Depends(get_db)):
    cursor = db.cursor()
    try:
        cursor.execute(
            "DELETE FROM favorites WHERE user_id = %s AND movie_id = %s",
            (user_id, movie_id)
        )
        db.commit()
        return {"message": "Removed from favorites"}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        cursor.close()