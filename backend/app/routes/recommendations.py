from fastapi import APIRouter, Depends
from app.database import get_db
import anthropic
import os
from dotenv import load_dotenv

load_dotenv()

router = APIRouter()
client = anthropic.Anthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))

@router.post("/recommendations")
def get_recommendations(data: dict, db=Depends(get_db)):
    genres = data.get("genres", [])
    
    # Get all movies from database
    cursor = db.cursor()
    cursor.execute("SELECT * FROM movies")
    movies = cursor.fetchall()
    
    # Build movies list for Claude
    movies_text = "\n".join([
        f"- ID:{m['id']} | {m['title']} | Genre:{m['genre']} | Score:{m['score']} | {m['description'][:100]}"
        for m in movies
    ])
    
    genres_text = ", ".join(genres) if genres else "all genres"
    
    # Ask Claude for recommendations
    message = client.messages.create(
        model="claude-opus-4-20250514",
        max_tokens=1024,
        messages=[
            {
                "role": "user",
                "content": f"""You are a cinema recommendation AI for CineVerse.
                
The user likes these genres: {genres_text}

Here are the available movies:
{movies_text}

Return ONLY a JSON array with the top 4 recommended movie IDs and a short reason for each.
Format: [{{"id": 1, "reason": "short reason here"}}, ...]
No extra text, just the JSON array."""
            }
        ]
    )
    
    import json
    try:
        recommendations = json.loads(message.content[0].text)
        
        # Enrich with full movie data
        result = []
        for rec in recommendations:
            movie = next((m for m in movies if m['id'] == rec['id']), None)
            if movie:
                result.append({
                    **dict(movie),
                    "ai_reason": rec['reason']
                })
        return result
    except:
        # Fallback to top rated movies
        return sorted([dict(m) for m in movies], key=lambda x: x['score'], reverse=True)[:4]