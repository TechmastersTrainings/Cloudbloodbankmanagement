from rest_framework import serializers
from .models import User

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'email', 'full_name', 'role', 'phone', 'address', 'latitude', 'longitude']
        read_only_fields = ['id']

class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=6)

    class Meta:
        model = User
        fields = ['email', 'password', 'full_name', 'role', 'phone', 'address']

    def validate_role(self, value):
        if value == 'ADMIN':
            raise serializers.ValidationError("Cannot self-register as ADMIN.")
        return value

    def create(self, validated_data):
        user = User.objects.create_user(
            email=validated_data['email'],
            password=validated_data['password'],
            full_name=validated_data['full_name'],
            role=validated_data['role'],
            phone=validated_data.get('phone', ''),
            address=validated_data.get('address', ''),
        )
        return user
