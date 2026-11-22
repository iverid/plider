from django.db import migrations, models


class Migration(migrations.Migration):
    """Constraints only - no field of any model changes."""

    dependencies = [('plider', '0004_fix_task_data')]

    operations = [
        migrations.AddConstraint(
            model_name='task',
            constraint=models.CheckConstraint(
                condition=models.Q(
                    models.Q(('type', 'NOR'), ('start_time__isnull', True), ('end_time__isnull', True), ('reccur_num', 0), ('reccur_unit', 'W')),
                    models.Q(('type', 'SCH'), ('start_time__isnull', False), ('end_time__isnull', False), ('reccur_num', 0), ('reccur_unit', 'W')),
                    models.Q(('type', 'REC'), ('reccur_num__gt', 0)),
                    _connector='OR',
                ),
                name='task_type_field_access',
            ),
        ),
        migrations.AddConstraint(
            model_name='task',
            constraint=models.CheckConstraint(
                condition=models.Q(
                    models.Q(('start_time__isnull', True), ('end_time__isnull', True)),
                    models.Q(('start_time__isnull', False), ('end_time__isnull', False), ('end_time__gt', models.F('start_time'))),
                    _connector='OR',
                ),
                name='task_time_range_valid',
            ),
        ),
    ]
