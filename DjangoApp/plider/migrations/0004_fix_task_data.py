from datetime import timedelta

from django.db import migrations


def fix(apps, schema_editor):
    """Make existing rows satisfy the rules the next migration turns into constraints."""
    Task = apps.get_model('plider', 'Task')
    for t in Task.objects.all():
        if bool(t.start_time) != bool(t.end_time):
            t.start_time = t.end_time = None
        if t.start_time and t.end_time <= t.start_time:
            t.end_time = t.start_time + timedelta(hours=1)

        if t.reccur_num and t.reccur_num > 0:
            t.type = 'REC'
        elif t.start_time and t.end_time:
            t.type = 'SCH'
            t.reccur_num, t.reccur_unit = 0, 'W'
        else:
            t.type = 'NOR'
            t.start_time = t.end_time = None
            t.reccur_num, t.reccur_unit = 0, 'W'
        t.save(update_fields=['type', 'start_time', 'end_time', 'reccur_num', 'reccur_unit'])


class Migration(migrations.Migration):
    dependencies = [('plider', '0003_restore_original_schema')]
    operations = [migrations.RunPython(fix, migrations.RunPython.noop)]
