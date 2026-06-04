from celery import shared_task
from django.core.mail import send_mail
from django.conf import settings

from .models import Order


def get_customer_email(order):
    return order.user.email


def get_customer_name(order):
    return order.user.full_name or order.user.username or order.user.email


@shared_task
def send_order_created_email(order_id):
    try:
        order = Order.objects.select_related("user").get(id=order_id)
    except Order.DoesNotExist:
        return "Order not found"

    subject = f"ShopNexus Pro - Order #{order.id} Created"

    message = f"""
Hello {get_customer_name(order)},

Your order #{order.id} has been created successfully.

Order Status: {order.status}
Final Amount: Rs. {order.final_amount}

Shipping Address:
{order.shipping_address}

Thank you for shopping with ShopNexus Pro.
"""

    send_mail(
        subject=subject,
        message=message,
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[get_customer_email(order)],
        fail_silently=False,
    )

    return f"Order created email sent for order {order.id}"


@shared_task
def send_payment_success_email(order_id):
    try:
        order = Order.objects.select_related("user").get(id=order_id)
    except Order.DoesNotExist:
        return "Order not found"

    subject = f"ShopNexus Pro - Payment Successful for Order #{order.id}"

    message = f"""
Hello {get_customer_name(order)},

Payment for your order #{order.id} was successful.

Order Status: {order.status}
Paid Amount: Rs. {order.final_amount}

You can download your invoice from My Orders page.

Thank you,
ShopNexus Pro
"""

    send_mail(
        subject=subject,
        message=message,
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[get_customer_email(order)],
        fail_silently=False,
    )

    return f"Payment success email sent for order {order.id}"


@shared_task
def send_order_status_email(order_id, old_status, new_status, note=""):
    try:
        order = Order.objects.select_related("user").get(id=order_id)
    except Order.DoesNotExist:
        return "Order not found"

    subject = f"ShopNexus Pro - Order #{order.id} Status Updated"

    message = f"""
Hello {get_customer_name(order)},

Your order #{order.id} status has been updated.

Previous Status: {old_status or "CREATED"}
Current Status: {new_status}

Note:
{note or "No additional note."}

Thank you,
ShopNexus Pro
"""

    send_mail(
        subject=subject,
        message=message,
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[get_customer_email(order)],
        fail_silently=False,
    )

    return f"Order status email sent for order {order.id}"


@shared_task
def send_order_cancelled_email(order_id):
    try:
        order = Order.objects.select_related("user").get(id=order_id)
    except Order.DoesNotExist:
        return "Order not found"

    subject = f"ShopNexus Pro - Order #{order.id} Cancelled"

    message = f"""
Hello {get_customer_name(order)},

Your order #{order.id} has been cancelled.

If payment was already completed, refund processing will be handled as per policy.

Thank you,
ShopNexus Pro
"""

    send_mail(
        subject=subject,
        message=message,
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[get_customer_email(order)],
        fail_silently=False,
    )

    return f"Order cancelled email sent for order {order.id}"


@shared_task
def send_return_requested_email(order_id):
    try:
        order = Order.objects.select_related("user").get(id=order_id)
    except Order.DoesNotExist:
        return "Order not found"

    subject = f"ShopNexus Pro - Return Request Submitted for Order #{order.id}"

    message = f"""
Hello {get_customer_name(order)},

Your return request for order #{order.id} has been submitted successfully.

Current Status: {order.status}

Our support team will review and process it.

Thank you,
ShopNexus Pro
"""

    send_mail(
        subject=subject,
        message=message,
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[get_customer_email(order)],
        fail_silently=False,
    )

    return f"Return request email sent for order {order.id}"
