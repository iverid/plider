from django.db import migrations


def fill(apps, schema_editor):
    """Existing rows keep their creation order."""
    for name in ('Task', 'Hub'):
        Model = apps.get_model('plider', name)
        for obj in Model.objects.all():
            obj.position = obj.created_at.timestamp()
            obj.save(update_fields=['position'])


class Migration(migrations.Migration):
    dependencies = [('plider', '0006_add_position')]
    operations = [migrations.RunPython(fill, migrations.RunPython.noop)]
