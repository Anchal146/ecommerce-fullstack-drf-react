import logging
from rest_framework.views import exception_handler

logger = logging.getLogger(__name__)

def custom_exception_handler(exc, context):
    response = exception_handler(exc, context)
    if response is not None:
        logger.error(f"API Error: {exc}")
        response.data = {
            'success': False,
            'error': response.data,
            'status_code': response.status_code,
        }
    return response
