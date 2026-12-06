from decimal import Decimal


# Calculates all charges and payments for one booking
def calculate_booking_bill(booking):

    # Calculate the number of nights in the booking
    number_of_nights = (booking.check_out - booking.check_in).days

    # Calculate room charges using the price saved at booking time
    room_total = booking.nightly_rate * number_of_nights

    # Start food total at zero
    food_total = Decimal('0.00')

    # Add the saved price of every food order
    for order in booking.food_orders.all():
        food_total += order.price_snapshot * order.quantity

    # Start additional charges total at zero
    additional_total = Decimal('0.00')

    # Add all extra charges entered by reception
    for charge in booking.additional_charges.all():
        additional_total += charge.amount

    # Calculate the complete bill
    total_amount = room_total + food_total + additional_total

    # Count only payments that have been completed
    paid_amount = Decimal('0.00')

    for payment in booking.payments.filter(status='completed'):
        paid_amount += payment.amount

    # Calculate the remaining amount the guest needs to pay
    balance = total_amount - paid_amount

    return {
        'booking_id': booking.id,
        'room_number': booking.room.room_number,
        'check_in': booking.check_in,
        'check_out': booking.check_out,
        'number_of_nights': number_of_nights,
        'nightly_rate': booking.nightly_rate,
        'room_total': room_total,
        'food_total': food_total,
        'additional_total': additional_total,
        'total_amount': total_amount,
        'paid_amount': paid_amount,
        'balance': balance
    }