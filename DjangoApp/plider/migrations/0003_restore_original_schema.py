from django.db import migrations

# Normally this does nothing.
#
# It only acts on a database that already ran the experimental migrations
# "0003_task_hub_positions_and_nullable_recurrence", "0004_normalize_existing_data" and
# "0005_task_type_constraints" (an earlier version of this project added a `position`
# column and made `reccur_unit` nullable). It puts such a database back onto the schema
# defined by 0001/0002, so the models and the ERD match again. PostgreSQL only.

LEGACY_FIX = """
ALTER TABLE task DROP CONSTRAINT IF EXISTS task_type_validation;
ALTER TABLE task DROP CONSTRAINT IF EXISTS task_time_range_valid;
ALTER TABLE task DROP COLUMN IF EXISTS "position";
ALTER TABLE hub  DROP COLUMN IF EXISTS "position";
UPDATE task SET reccur_unit = 'W' WHERE reccur_unit IS NULL;
ALTER TABLE task ALTER COLUMN reccur_unit SET NOT NULL;
ALTER TABLE task ADD CONSTRAINT task_type_validation CHECK (
    type = 'NOR'
    OR (type = 'SCH' AND start_time IS NOT NULL AND end_time IS NOT NULL)
    OR (type = 'REC' AND reccur_num > 0)
);
"""


def restore(apps, schema_editor):
    if schema_editor.connection.vendor != 'postgresql':
        return
    with schema_editor.connection.cursor() as cursor:
        cursor.execute(
            "SELECT 1 FROM information_schema.columns "
            "WHERE table_schema = current_schema() AND table_name = 'task' AND column_name = 'position'"
        )
        if cursor.fetchone():
            cursor.execute(LEGACY_FIX)


class Migration(migrations.Migration):
    dependencies = [('plider', '0002_alter_task_reccur_num_task_task_type_validation')]
    operations = [migrations.RunPython(restore, migrations.RunPython.noop)]
