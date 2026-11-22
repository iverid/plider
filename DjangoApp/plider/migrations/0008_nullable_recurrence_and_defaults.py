from django.db import migrations, models

import plider.palettes


class Migration(migrations.Migration):
    """Schema step: recurrence fields become nullable; default names and colors."""

    dependencies = [('plider', '0007_fill_position')]

    operations = [
        # the old rule demands reccur_num=0 / reccur_unit='W' for NOR and SCH; it is re-added in 0010
        migrations.RemoveConstraint(model_name='task', name='task_type_field_access'),
        migrations.AlterField(
            model_name='task', name='reccur_num',
            field=models.IntegerField(blank=True, default=1, null=True),
        ),
        migrations.AlterField(
            model_name='task', name='reccur_unit',
            field=models.CharField(blank=True, null=True, default='W', max_length=1,
                                   choices=[('D', 'Days'), ('W', 'Weeks'), ('M', 'Months'), ('Y', 'Years')]),
        ),
        migrations.AlterField(model_name='task', name='name',
                              field=models.CharField(default='Задача', max_length=300)),
        migrations.AlterField(model_name='hub', name='name',
                              field=models.CharField(default='Хаб', max_length=300)),
        migrations.AlterField(model_name='task', name='color',
                              field=models.CharField(default=plider.palettes.random_task_color, max_length=7)),
        migrations.AlterField(model_name='hub', name='color',
                              field=models.CharField(default=plider.palettes.random_hub_color, max_length=7)),
    ]
