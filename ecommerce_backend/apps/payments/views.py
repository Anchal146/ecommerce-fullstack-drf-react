from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.orders.models import Order, OrderStatusHistory
from apps.orders.tasks import send_payment_success_email


def update_order_status(order, new_status, user=None, note=""):
    old_status = order.status

    if old_status == new_status:
        return order

    order.status = new_status
    order.status_note = note or ""
    order.save()

    OrderStatusHistory.objects.create(
        order=order,
        old_status=old_status,
        new_status=new_status,
        changed_by=user if user and user.is_authenticated else None,
        note=note or "",
    )

    return order


class PaymentInitiateAPIView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        order_id = request.data.get("order_id")

        if not order_id:
            return Response({"error": "order_id is required."}, status=400)

        try:
            order = Order.objects.get(id=order_id, user=request.user)
        except Order.DoesNotExist:
            return Response({"error": "Order not found."}, status=404)

        if order.status != Order.Status.PENDING:
            return Response(
                {"error": f"Payment cannot be initiated for {order.status} order."},
                status=400,
            )

        return Response(
            {
                "message": "Payment initiated successfully.",
                "payment_reference": f"PAY-DEMO-{order.id}",
                "order_id": order.id,
                "amount": str(order.final_amount),
            },
            status=status.HTTP_200_OK,
        )


class PaymentSuccessAPIView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        order_id = request.data.get("order_id")

        if not order_id:
            return Response({"error": "order_id is required."}, status=400)

        try:
            order = Order.objects.get(id=order_id, user=request.user)
        except Order.DoesNotExist:
            return Response({"error": "Order not found."}, status=404)

        if order.status == Order.Status.PAID:
            return Response(
                {
                    "message": "Payment already marked as successful.",
                    "order_id": order.id,
                    "status": order.status,
                }
            )

        if order.status != Order.Status.PENDING:
            return Response(
                {"error": f"Payment cannot be completed for {order.status} order."},
                status=400,
            )

        update_order_status(
            order=order,
            new_status=Order.Status.PAID,
            user=request.user,
            note="Payment completed successfully.",
        )

        send_payment_success_email.delay(order.id)

        return Response(
            {
                "message": "Payment successful.",
                "order_id": order.id,
                "status": order.status,
            },
            status=status.HTTP_200_OK,
        )


class PaymentFailedAPIView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        order_id = request.data.get("order_id")

        if not order_id:
            return Response({"error": "order_id is required."}, status=400)

        try:
            order = Order.objects.get(id=order_id, user=request.user)
        except Order.DoesNotExist:
            return Response({"error": "Order not found."}, status=404)

        return Response(
            {
                "message": "Payment failed.",
                "order_id": order.id,
                "status": order.status,
            },
            status=status.HTTP_200_OK,
        )
