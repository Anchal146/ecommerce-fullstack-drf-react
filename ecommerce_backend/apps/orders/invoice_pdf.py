from io import BytesIO

from django.utils import timezone
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
)


def money(value):
    return f"Rs. {value}"


def generate_order_invoice_pdf(order):
    buffer = BytesIO()

    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=36,
        leftMargin=36,
        topMargin=36,
        bottomMargin=36,
    )

    styles = getSampleStyleSheet()

    title_style = ParagraphStyle(
        "InvoiceTitle",
        parent=styles["Title"],
        fontSize=24,
        leading=30,
        textColor=colors.HexColor("#0F172A"),
        spaceAfter=10,
    )

    heading_style = ParagraphStyle(
        "Heading",
        parent=styles["Heading2"],
        fontSize=13,
        leading=16,
        textColor=colors.HexColor("#1D4ED8"),
        spaceAfter=8,
    )

    normal_style = ParagraphStyle(
        "NormalText",
        parent=styles["Normal"],
        fontSize=10,
        leading=14,
        textColor=colors.HexColor("#111827"),
    )

    small_style = ParagraphStyle(
        "SmallText",
        parent=styles["Normal"],
        fontSize=9,
        leading=12,
        textColor=colors.HexColor("#4B5563"),
    )

    story = []

    # Header
    story.append(Paragraph("ShopNexus Pro", title_style))
    story.append(Paragraph("Tax Invoice / Order Invoice", heading_style))

    invoice_number = f"INV-{order.id:06d}"
    invoice_date = timezone.localtime(timezone.now()).strftime("%d %b %Y, %I:%M %p")

    header_data = [
        ["Invoice No.", invoice_number],
        ["Invoice Date", invoice_date],
        ["Order No.", f"ORDER-{order.id:06d}"],
        ["Order Status", order.status],
    ]

    header_table = Table(header_data, colWidths=[1.5 * inch, 4.8 * inch])
    header_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#EFF6FF")),
                ("TEXTCOLOR", (0, 0), (0, -1), colors.HexColor("#1D4ED8")),
                ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
                ("FONTNAME", (1, 0), (1, -1), "Helvetica"),
                ("FONTSIZE", (0, 0), (-1, -1), 10),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#E5E7EB")),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("PADDING", (0, 0), (-1, -1), 8),
            ]
        )
    )

    story.append(header_table)
    story.append(Spacer(1, 18))

    # Customer and shipping info
    customer_name = order.user.full_name or order.user.username or order.user.email

    info_data = [
        [
            Paragraph("<b>Bill To</b>", heading_style),
            Paragraph("<b>Shipping Address</b>", heading_style),
        ],
        [
            Paragraph(
                f"{customer_name}<br/>{order.user.email}",
                normal_style,
            ),
            Paragraph(order.shipping_address.replace("\n", "<br/>"), normal_style),
        ],
    ]

    info_table = Table(info_data, colWidths=[3.2 * inch, 3.2 * inch])
    info_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#F8FAFC")),
                ("BOX", (0, 0), (-1, -1), 0.5, colors.HexColor("#E5E7EB")),
                ("INNERGRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#E5E7EB")),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("PADDING", (0, 0), (-1, -1), 10),
            ]
        )
    )

    story.append(info_table)
    story.append(Spacer(1, 18))

    # Items
    story.append(Paragraph("Order Items", heading_style))

    item_rows = [
        ["#", "Product", "Qty", "Price", "Subtotal"],
    ]

    for index, item in enumerate(order.items.all(), start=1):
        item_rows.append(
            [
                str(index),
                item.product_name,
                str(item.quantity),
                money(item.price),
                money(item.subtotal),
            ]
        )

    items_table = Table(
        item_rows,
        colWidths=[0.4 * inch, 3.0 * inch, 0.7 * inch, 1.1 * inch, 1.2 * inch],
    )
    items_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0F172A")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 9),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#E5E7EB")),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("PADDING", (0, 0), (-1, -1), 7),
                ("ALIGN", (2, 1), (-1, -1), "RIGHT"),
            ]
        )
    )

    story.append(items_table)
    story.append(Spacer(1, 18))

    # Totals
    total_data = [
        ["Total Amount", money(order.total_amount)],
        ["Discount", money(order.discount_amount)],
        ["Final Amount", money(order.final_amount)],
    ]

    total_table = Table(total_data, colWidths=[4.8 * inch, 1.6 * inch])
    total_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#F8FAFC")),
                ("BACKGROUND", (0, 2), (-1, 2), colors.HexColor("#DCFCE7")),
                ("TEXTCOLOR", (0, 2), (-1, 2), colors.HexColor("#166534")),
                ("FONTNAME", (0, 0), (-1, -1), "Helvetica-Bold"),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#E5E7EB")),
                ("ALIGN", (1, 0), (1, -1), "RIGHT"),
                ("PADDING", (0, 0), (-1, -1), 9),
            ]
        )
    )

    story.append(total_table)
    story.append(Spacer(1, 24))

    # Footer
    story.append(
        Paragraph(
            "This is a system generated invoice for portfolio/demo purpose. "
            "No physical signature is required.",
            small_style,
        )
    )

    story.append(Spacer(1, 8))

    story.append(
        Paragraph(
            "Thank you for shopping with ShopNexus Pro.",
            normal_style,
        )
    )

    doc.build(story)

    pdf = buffer.getvalue()
    buffer.close()
    return pdf
