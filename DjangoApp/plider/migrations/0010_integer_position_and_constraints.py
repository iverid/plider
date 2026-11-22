from django.db import migrations, models

import plider.models


class Migration(migrations.Migration):
    """position becomes an integer; the field-access rule is re-added for NULL recurrence."""

    dependencies = [('plider', '0009_normalize_positions_and_recurrence')]

    operations = [
        migrations.AlterField(model_name='task', name='position',
                              field=models.IntegerField(default=plider.models.next_position)),
        migrations.AlterField(model_name='hub', name='position',
                              field=models.IntegerField(default=plider.models.next_position)),
        migrations.AddConstraint(
            model_name='task',
            constraint=models.CheckConstraint(
                condition=models.Q(
                    models.Q(('type', 'NOR'), ('start_time__isnull', True), ('end_time__isnull', True),
                             ('reccur_num__isnull', True), ('reccur_unit__isnull', True)),
                    models.Q(('type', 'SCH'), ('start_time__isnull', False), ('end_time__isnull', False),
                             ('reccur_num__isnull', True), ('reccur_unit__isnull', True)),
                    models.Q(('type', 'REC'), ('reccur_num__isnull', False), ('reccur_num__gt', 0),
                             ('reccur_unit__isnull', False)),
                    _connector='OR',
                ),
                name='task_type_field_access',
            ),
        ),
    ]
