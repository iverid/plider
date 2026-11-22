import time
import uuid
import random
from django.db import models
from django.db.models import Max
from django.utils import timezone

from .palettes import random_task_color, random_hub_color


def generate_random_color():
    return f'#{random.randint(0, 0xFFFFFF):06x}'


def default_position():
    """Legacy (float) default, only referenced by migration 0006."""
    return time.time()


def next_position():
    """New items go to the end of the custom order: one more than the current maximum."""
    top = max(
        Task.objects.aggregate(m=Max('position'))['m'] or 0,
        Hub.objects.aggregate(m=Max('position'))['m'] or 0,
    )
    return top + 1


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
    name = models.CharField(max_length=300, default='Задача')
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
        default=random_task_color
    )
    # Custom order of the list: tasks without a hub share one order with hubs, tasks inside
    # a hub are ordered among themselves.
    position = models.IntegerField(default=next_position)
    deadline = models.DateTimeField(null=True, blank=True)
    is_completed = models.BooleanField(default=False)
    notes = models.TextField(blank=True, null=True)
    start_time = models.DateTimeField(null=True, blank=True)
    end_time = models.DateTimeField(null=True, blank=True)
    # NULL for NOR / SCH tasks; REC tasks always have both.
    reccur_num = models.IntegerField(null=True, blank=True, default=1)
    reccur_unit = models.CharField(
        max_length=1,
        null=True,
        blank=True,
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
            # Added: mutually exclusive types and the fields each type may use.
            #   NOR - everything except start_time, end_time, reccur_num, reccur_unit (all NULL)
            #   SCH - everything except reccur_num, reccur_unit (NULL)
            #   REC - everything
            models.CheckConstraint(
                condition=(
                    (
                        models.Q(type='NOR') &
                        models.Q(start_time__isnull=True) & models.Q(end_time__isnull=True) &
                        models.Q(reccur_num__isnull=True) & models.Q(reccur_unit__isnull=True)
                    ) |
                    (
                        models.Q(type='SCH') &
                        models.Q(start_time__isnull=False) & models.Q(end_time__isnull=False) &
                        models.Q(reccur_num__isnull=True) & models.Q(reccur_unit__isnull=True)
                    ) |
                    (
                        models.Q(type='REC') &
                        models.Q(reccur_num__isnull=False) & models.Q(reccur_num__gt=0) &
                        models.Q(reccur_unit__isnull=False)
                    )
                ),
                name='task_type_field_access'
            ),
            # Added: start/end always come as a pair and end is after start.
            models.CheckConstraint(
                condition=(
                    (models.Q(start_time__isnull=True) & models.Q(end_time__isnull=True)) |
                    (
                        models.Q(start_time__isnull=False) & models.Q(end_time__isnull=False) &
                        models.Q(end_time__gt=models.F('start_time'))
                    )
                ),
                name='task_time_range_valid'
            ),
        ]

    def __str__(self):
        return f"[{self.type}] {self.name}"

    def save(self, *args, **kwargs):
        # Очистка полей в зависимости от типа
        if self.type == 'NOR':
            self.start_time = None
            self.end_time = None
            self.reccur_num = None
            self.reccur_unit = None
        elif self.type == 'SCH':
            self.reccur_num = None
            self.reccur_unit = None
        else:  # REC: has access to every field (start_time / end_time are kept)
            if not self.reccur_num:
                self.reccur_num = 1
            if not self.reccur_unit:
                self.reccur_unit = 'W'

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
    name = models.CharField(max_length=300, default='Хаб')
    is_slider = models.BooleanField(default=True)
    position = models.IntegerField(default=next_position)
    color = models.CharField(
        max_length=7,
        default=random_hub_color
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