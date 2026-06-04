from django.core.cache import cache

PRODUCT_CACHE_VERSION_KEY = "products:cache:version"


def get_product_cache_version():
    version = cache.get(PRODUCT_CACHE_VERSION_KEY)

    if version is None:
        version = 1
        cache.set(PRODUCT_CACHE_VERSION_KEY, version, timeout=None)

    return version


def bump_product_cache_version():
    version = get_product_cache_version()
    cache.set(PRODUCT_CACHE_VERSION_KEY, version + 1, timeout=None)
    return version + 1


def product_cache_key(prefix, request_path):
    version = get_product_cache_version()
    return f"products:v{version}:{prefix}:{request_path}"
