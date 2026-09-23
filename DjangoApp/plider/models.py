import uuid
import random
from django.db import models
from django.utils import timezone


def generate_random_color():
    return f'#{random.randint(0, 0xFFFFFF):06x}'


class Task(models.Model):
    task_id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False
    )
    hub = models.ForeignKey(
        'Hub',
        on_delete=models.CASCADE,
        related_name='tasks',
        null=True,
        blank=True
    )
    name = models.CharField(max_length=300)
    type = models.CharField(
        max_length=3,
        choices=[
            ('NOR', 'Normal'),
            ('REC', 'Recurring'),
            ('SCH', 'Scheduled'),
        ],
        default='NOR'
    )
    is_grouped = models.BooleanField(default=False)
    color = models.CharField(
        max_length=7,
        default=generate_random_color
    )
    # weight = models.FloatField(default=0)
    deadline = models.DateTimeField(null=True, blank=True)
    is_completed = models.BooleanField(default=False)
    notes = models.TextField(blank=True, null=True)
    start_time = models.DateTimeField(null=True, blank=True)
    end_time = models.DateTimeField(null=True, blank=True)
    reccur_num = models.IntegerField(default=0)
    reccur_unit = models.CharField(
        max_length=1,
        choices=[
            ('D', 'Days'),
            ('W', 'Weeks'),
            ('M', 'Months'),
            ('Y', 'Years'),
        ],
        default='W'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'task'
        ordering = ['deadline', 'name']
        indexes = [
            models.Index(fields=['hub']),
            models.Index(fields=['deadline']),
            models.Index(fields=['is_completed']),
            models.Index(fields=['type']),
        ]
        constraints = [
            models.CheckConstraint(
                condition=(
                        models.Q(type='NOR') |
                        (models.Q(type='SCH') & models.Q(start_time__isnull=False) & models.Q(end_time__isnull=False)) |
                        (models.Q(type='REC') & models.Q(reccur_num__gt=0))
                ),
                name='task_type_validation'
            ),
        ]

    def __str__(self):
        return f"[{self.type}] {self.name}"

    def save(self, *args, **kwargs):
        # Очистка полей в зависимости от типа
        if self.type == 'NOR':
            self.start_time = None
            self.end_time = None
            self.reccur_num = 0
            self.reccur_unit = 'W'
        elif self.type == 'SCH':
            self.reccur_num = 0
            self.reccur_unit = 'W'
        elif self.type == 'REC':
            self.start_time = None
            self.end_time = None

        super().save(*args, **kwargs)

    # def clean(self):
    #     from django.core.exceptions import ValidationError
    #
    #     if self.type == 'NOR':
    #         if self.start_time or self.end_time:
    #             raise ValidationError('Normal task cannot have start_time or end_time')
    #         if self.reccur_num != 0 or self.reccur_unit != 'W':
    #             raise ValidationError('Normal task cannot have recurrence settings')
    #
    #     elif self.type == 'SCH':
    #         if not self.start_time or not self.end_time:
    #             raise ValidationError('Scheduled task must have start_time and end_time')
    #         if self.reccur_num != 0 or self.reccur_unit != 'W':
    #             raise ValidationError('Scheduled task cannot have recurrence settings')
    #
    #     elif self.type == 'REC':
    #         if self.start_time or self.end_time:
    #             raise ValidationError('Recurring task cannot have start_time or end_time')
    #         if not self.reccur_num or self.reccur_num < 1:
    #             raise ValidationError('Recurring task must have valid reccur_num')


class Hub(models.Model):
    hub_id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False
    )
    name = models.CharField(max_length=300)
    is_slider = models.BooleanField(default=True)
    color = models.CharField(
        max_length=7,
        default=generate_random_color
    )
    deadline = models.DateTimeField(null=True, blank=True)
    is_completed = models.BooleanField(default=False)
    notes = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'hub'
        ordering = ['name']
        indexes = [
            models.Index(fields=['is_completed']),
            models.Index(fields=['deadline']),
        ]

    def __str__(self):
        return self.name