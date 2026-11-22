from django.db import migrations


def normalize(apps, schema_editor):
    Task = apps.get_model('plider', 'Task')
    Hub = apps.get_model('plider', 'Hub')

    # Normal and scheduled tasks have no recurrence: NULL instead of 0 / 'W'.
    Task.objects.exclude(type='REC').update(reccur_num=None, reccur_unit=None)

    # Positions become whole numbers 0, 1, 2 ... that keep the current order.
    top = [(h.position, h.created_at, 'hub', h) for h in Hub.objects.all()]
    top += [(t.position, t.created_at, 'task', t) for t in Task.objects.filter(hub__isnull=True)]
    top.sort(key=lambda x: (x[0], x[1]))
    for i, (_, _, _, obj) in enumerate(top):
        obj.position = i
        obj.save(update_fields=['position'])
    for hub in Hub.objects.all():
        inside = sorted(Task.objects.filter(hub=hub), key=lambda t: (t.position, t.created_at))
        for i, t in enumerate(inside):
            t.position = i
            t.save(update_fields=['position'])


class Migration(migrations.Migration):
    dependencies = [('plider', '0008_nullable_recurrence_and_defaults')]
    operations = [migrations.RunPython(normalize, migrations.RunPython.noop)]
