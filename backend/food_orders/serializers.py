
from rest_framework import serializers
from .models import MenuItem, FoodOrder


# MenuItemSerializer displays food and drink menu details
class MenuItemSerializer(serializers.ModelSerializer):

    class Meta:
        model = MenuItem
        fields = '__all__'


# FoodOrderSerializer handles guest food orders
class FoodOrderSerializer(serializers.ModelSerializer):

    class Meta:
        model = FoodOrder
        fields = '__all__'

        # These values are assigned by the backend
        read_only_fields = [
            'id',
            'guest',
            'price_snapshot',
            'ordered_at'
        ]

    # Checks the food order before saving it
    def validate(self, data):

        booking = data.get('booking')
        menu_item = data.get('menu_item')
        quantity = data.get('quantity')

        # Only allow orders for an active stay
        if booking.status != 'checked_in':
            raise serializers.ValidationError(
                "Food orders are only allowed during an active stay."
            )

        # Prevent ordering unavailable menu items
        if not menu_item.is_available:
            raise serializers.ValidationError(
                "This menu item is currently unavailable."
            )

        # Quantity must be at least 1
        if quantity < 1:
            raise serializers.ValidationError(
                "Quantity must be at least 1."
            )

        # Guest can only order through their own booking
        if booking.guest != self.context['request'].user:
            raise serializers.ValidationError(
                "You cannot order food for another guest's booking."
            )

        return data

    # Saves the order with the current menu price
    def create(self, validated_data):

        menu_item = validated_data['menu_item']

        # Saves the item's price at the time of ordering
        validated_data['price_snapshot'] = menu_item.price

        # Connects the order to the logged-in guest
        validated_data['guest'] = self.context['request'].user

        return FoodOrder.objects.create(**validated_data)
