import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from starlette.exceptions import HTTPException


logger = logging.getLogger(__name__)


async def http_exception_handler(
    request: Request,
    exc: HTTPException,
):
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.detail},
        headers=exc.headers,
    )


async def validation_exception_handler(
    request: Request,
    exc: RequestValidationError,
):
    errors = []

    for error in exc.errors():
        errors.append({
            "loc": list(error.get("loc", [])),
            "msg": error.get("msg", "Invalid input"),
            "type": error.get("type", "validation_error"),
        })

    return JSONResponse(
        status_code=422,
        content={"detail": errors},
    )


async def integrity_exception_handler(
    request: Request,
    exc: IntegrityError,
):
    logger.warning(
        "Database integrity error: %s",
        request.method,
    )

    return JSONResponse(
        status_code=409,
        content={
            "detail": "The operation conflicts with existing data."
        },
    )


async def database_exception_handler(
    request: Request,
    exc: SQLAlchemyError,
):
    logger.error(
        "Database operation failed: %s",
        type(exc).__name__,
    )

    return JSONResponse(
        status_code=500,
        content={
            "detail": "A database operation failed."
        },
    )


async def unexpected_exception_handler(
    request: Request,
    exc: Exception,
):
    logger.error(
        "Unexpected application error: %s",
        type(exc).__name__,
    )

    return JSONResponse(
        status_code=500,
        content={
            "detail": "An unexpected server error occurred."
        },
    )


def register_exception_handlers(app: FastAPI):
    app.add_exception_handler(
        HTTPException,
        http_exception_handler,
    )

    app.add_exception_handler(
        RequestValidationError,
        validation_exception_handler,
    )

    app.add_exception_handler(
        IntegrityError,
        integrity_exception_handler,
    )

    app.add_exception_handler(
        SQLAlchemyError,
        database_exception_handler,
    )

    app.add_exception_handler(
        Exception,
        unexpected_exception_handler,
    )
