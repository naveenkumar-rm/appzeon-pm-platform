from fastapi import FastAPI, HTTPException
from sqlalchemy import text
from fastapi.middleware.cors import CORSMiddleware

from app.database.connection import engine
from app.core.exceptions import register_exception_handlers

from app.routers import (
    auth,
    users,
    projects,
    tasks,
    comments,
    activity,
    dashboard,
)


app = FastAPI(
    title="APPZEON Project Management API",
    description="Project and Team Management System",
    version="1.0.0",
)


# Centralized exception handling

register_exception_handlers(app)


# CORS configuration

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Register API routers

app.include_router(auth.router)
app.include_router(users.router)
app.include_router(projects.router)
app.include_router(tasks.router)
app.include_router(comments.router)
app.include_router(activity.router)
app.include_router(dashboard.router)


# Root endpoint

@app.get("/", tags=["System"])
def root():
    return {
        "message": "APPZEON Project Management API",
        "status": "success",
    }


# Database health check

@app.get("/health/db", tags=["System"])
def database_health():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))

        return {
            "database": "connected",
            "status": "healthy",
        }

    except Exception:
        raise HTTPException(
            status_code=503,
            detail={
                "database": "disconnected",
                "status": "unhealthy",
            },
        )
