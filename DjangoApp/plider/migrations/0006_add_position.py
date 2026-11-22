from django.db import migrations, models

import plider.models


class Migration(migrations.Migration):
    """Adds `position` (custom list order) to task and hub."""

    dependencies = [('plider', '0005_enforce_task_type_rules')]

    operations = [
        migrations.AddField(model_name='task', name='position',
                            field=models.FloatField(default=plider.models.default_position)),
        migrations.AddField(model_name='hub', name='position',
                            field=models.FloatField(default=plider.models.default_position)),
    ]
