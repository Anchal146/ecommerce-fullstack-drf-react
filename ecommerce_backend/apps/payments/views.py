import uuid

from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.orders.models import Order
from .models import Payment
from .serializers import PaymentSerializer


class InitiatePaymentAPIView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        order_id = request.data.get("order_id")

        try:
            order = Order.objects.get(id=order_id, user=request.user)
        except Order.DoesNotExist:
            return Response({"error": "Order not found."}, status=404)

        if order.status != Order.Status.PENDING:
            return Response(
                {"error": "Payment can be initiated only for pending order."},
                status=400,
            )

        payment, _ = Payment.objects.get_or_create(
            order=order,
            defaults={
                "amount": order.final_amount,
                "transaction_id": str(uuid.uuid4()),
                "gateway_response": {
                    "message": "Dummy payment initiated successfully.",
                    "gateway": "dummy",
                },
            },
        )

        serializer = PaymentSerializer(payment)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class PaymentSuccessAPIView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        order_id = request.data.get("order_id")

        try:
            payment = Payment.objects.select_related("order").get(
                order_id=order_id,
                order__user=request.user,
            )
        except Payment.DoesNotExist:
            return Response({"error": "Payment not found."}, status=404)

        if payment.order.status != Order.Status.PENDING:
            return Response({"error": "Order is not pending."}, status=400)

        payment.status = Payment.Status.SUCCESS
        payment.gateway_response = {"message": "Dummy payment success."}
        payment.save(update_fields=["status", "gateway_response"])

        payment.order.status = Order.Status.PAID
        payment.order.save(update_fields=["status"])

        return Response({"message": "Payment marked as successful."})


class PaymentFailedAPIView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        order_id = request.data.get("order_id")

        try:
            payment = Payment.objects.select_related("order").get(
                order_id=order_id,
                order__user=request.user,
            )
        except Payment.DoesNotExist:
            return Response({"error": "Payment not found."}, status=404)

        payment.status = Payment.Status.FAILED
        payment.gateway_response = {"message": "Dummy payment failed."}
        payment.save(update_fields=["status", "gateway_response"])

        return Response({"message": "Payment marked as failed."})
