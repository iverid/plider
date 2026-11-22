import re

from rest_framework import serializers

from .models import Task, Hub

HEX_COLOR = re.compile(r'^#[0-9a-fA-F]{6}$')


def _check_color(value):
    if not HEX_COLOR.match(value):
        raise serializers.ValidationError('Color must look like #rrggbb.')
    return value.lower()


class TaskSerializer(serializers.ModelSerializer):
    class Meta:
        model = Task
        fields = '__all__'
        # `type` is derived from the data in validate() (NOR / SCH / REC).
        read_only_fields = ['type']
        extra_kwargs = {'name': {'allow_blank': True}}

    def validate_name(self, value):
        return value.strip() or 'Задача'

    def validate_color(self, value):
        return _check_color(value)

    def validate(self, attrs):
        def get(name):
            if name in attrs:
                return attrs[name]
            return getattr(self.instance, name, None) if self.instance else None

        start, end = get('start_time'), get('end_time')
        if (start is None) != (end is None):
            raise serializers.ValidationError('start_time and end_time must be set together.')
        if start and end <= start:
            raise serializers.ValidationError('end_time must be after start_time.')

        # Recurrence: no number (or 0) means "not recurring". A new task that does not
        # mention recurrence is not recurring either (the column default 1 is only for REC).
        if self.instance is None and 'reccur_num' not in attrs:
            attrs['reccur_num'] = None
        num = get('reccur_num') if 'reccur_num' not in attrs else attrs['reccur_num']
        if num is not None and num < 0:
            raise serializers.ValidationError({'reccur_num': 'Must not be negative.'})
        if not num:
            attrs['reccur_num'] = None
            attrs['reccur_unit'] = None
            num = None

        # Type precedence: recurrence set -> REC, else both times set -> SCH, else NOR.
        # Task.save() then clears the fields the type has no access to.
        if num:
            attrs['type'] = 'REC'
            if not (attrs.get('reccur_unit') or get('reccur_unit')):
                attrs['reccur_unit'] = 'W'
        elif start and end:
            attrs['type'] = 'SCH'
        else:
            attrs['type'] = 'NOR'
        return attrs


class HubSerializer(serializers.ModelSerializer):
    class Meta:
        model = Hub
        fields = '__all__'
        extra_kwargs = {'name': {'allow_blank': True}}

    def validate_name(self, value):
        return value.strip() or 'Хаб'

    def validate_color(self, value):
        return _check_color(value)


class ReorderSerializer(serializers.Serializer):
    """Several `position` changes at once (one drag may renumber a whole list)."""

    class TaskItem(serializers.Serializer):
        id = serializers.UUIDField()
        position = serializers.IntegerField()
        hub = serializers.UUIDField(allow_null=True, required=False)

    class HubItem(serializers.Serializer):
        id = serializers.UUIDField()
        position = serializers.IntegerField()

    tasks = TaskItem(many=True, required=False)
    hubs = HubItem(many=True, required=False)
