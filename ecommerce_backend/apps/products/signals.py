from django.db.models.signals import post_delete, post_save
from django.dispatch import receiver

from .cache_utils import bump_product_cache_version
from .models import Category, Product


@receiver(post_save, sender=Product)
@receiver(post_delete, sender=Product)
@receiver(post_save, sender=Category)
@receiver(post_delete, sender=Category)
def invalidate_product_cache(sender, instance, **kwargs):
    bump_product_cache_version()
