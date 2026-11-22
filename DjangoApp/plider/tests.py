from datetime import timedelta

from django.db import IntegrityError, transaction
from django.utils import timezone
from rest_framework.test import APITestCase

from .models import Task, Hub


class TaskTypeRulesTests(APITestCase):
    """Task types NOR / SCH / REC: who may use which fields (DB constraints + API)."""

    def setUp(self):
        self.start = timezone.now()
        self.end = self.start + timedelta(hours=1)

    # --- model.save() (original behaviour) ---------------------------------
    def test_normal_loses_fields_it_cannot_have(self):
        t = Task.objects.create(name='a', type='NOR', start_time=self.start, end_time=self.end,
                                reccur_num=3, reccur_unit='D')
        self.assertEqual((t.start_time, t.end_time, t.reccur_num, t.reccur_unit), (None, None, None, None))

    def test_scheduled_loses_recurrence(self):
        t = Task.objects.create(name='a', type='SCH', start_time=self.start, end_time=self.end,
                                reccur_num=3, reccur_unit='D')
        self.assertEqual((t.reccur_num, t.reccur_unit), (None, None))
        self.assertIsNotNone(t.start_time)

    def test_recurring_has_access_to_every_field(self):
        t = Task.objects.create(name='a', type='REC', start_time=self.start, end_time=self.end,
                                reccur_num=2, reccur_unit='M')
        t.refresh_from_db()
        self.assertEqual((t.reccur_num, t.reccur_unit), (2, 'M'))
        self.assertIsNotNone(t.start_time)

    # --- database constraints (bypass save() with a queryset update) -------
    def _assert_db_rejects(self, task, **changes):
        with self.assertRaises(IntegrityError), transaction.atomic():
            Task.objects.filter(pk=task.pk).update(**changes)

    def test_db_rejects_normal_with_times(self):
        t = Task.objects.create(name='a')
        self._assert_db_rejects(t, start_time=self.start, end_time=self.end)

    def test_db_rejects_normal_with_recurrence_number_or_unit(self):
        t = Task.objects.create(name='a')
        self._assert_db_rejects(t, reccur_num=1)
        self._assert_db_rejects(t, reccur_unit='D')

    def test_db_rejects_scheduled_with_recurrence(self):
        t = Task.objects.create(name='a', type='SCH', start_time=self.start, end_time=self.end)
        self._assert_db_rejects(t, reccur_num=1)
        self._assert_db_rejects(t, reccur_unit='D')

    def test_db_rejects_scheduled_without_times(self):
        t = Task.objects.create(name='a', type='SCH', start_time=self.start, end_time=self.end)
        self._assert_db_rejects(t, start_time=None, end_time=None)

    def test_db_rejects_recurring_without_recurrence(self):
        t = Task.objects.create(name='a', type='REC', reccur_num=1)
        self._assert_db_rejects(t, reccur_num=0)
        self._assert_db_rejects(t, reccur_num=None)
        self._assert_db_rejects(t, reccur_unit=None)

    def test_db_allows_recurring_with_times(self):
        t = Task.objects.create(name='a', type='REC', reccur_num=1)
        Task.objects.filter(pk=t.pk).update(start_time=self.start, end_time=self.end)

    def test_db_rejects_end_before_start_and_half_ranges(self):
        t = Task.objects.create(name='a', type='SCH', start_time=self.start, end_time=self.end)
        self._assert_db_rejects(t, end_time=self.start - timedelta(hours=1))
        self._assert_db_rejects(t, end_time=None)

    # --- API: the server derives the type ----------------------------------
    def test_api_ignores_client_type_and_saves_color(self):
        r = self.client.post('/api/tasks/', {'name': 'x', 'color': '#A5A3D4', 'type': 'REC'}, format='json')
        self.assertEqual(r.status_code, 201, r.data)
        self.assertEqual((r.data['color'], r.data['type']), ('#a5a3d4', 'NOR'))

    def test_api_schedule_and_unschedule(self):
        t = Task.objects.create(name='x')
        r = self.client.patch(f'/api/tasks/{t.pk}/', {
            'start_time': self.start.isoformat(), 'end_time': self.end.isoformat()}, format='json')
        self.assertEqual(r.data['type'], 'SCH')
        r = self.client.patch(f'/api/tasks/{t.pk}/', {'start_time': None, 'end_time': None}, format='json')
        self.assertEqual(r.data['type'], 'NOR')

    def test_api_recurrence_keeps_schedule(self):
        t = Task.objects.create(name='x')
        self.client.patch(f'/api/tasks/{t.pk}/', {
            'start_time': self.start.isoformat(), 'end_time': self.end.isoformat()}, format='json')
        r = self.client.patch(f'/api/tasks/{t.pk}/', {'reccur_num': 2, 'reccur_unit': 'W'}, format='json')
        self.assertEqual((r.data['type'], r.data['reccur_num'], r.data['reccur_unit']), ('REC', 2, 'W'))
        self.assertIsNotNone(r.data['start_time'])
        # clearing the recurrence falls back to scheduled, clearing the times then to normal
        r = self.client.patch(f'/api/tasks/{t.pk}/', {'reccur_num': 0}, format='json')
        self.assertEqual((r.data['type'], r.data['reccur_num'], r.data['reccur_unit']), ('SCH', None, None))
        r = self.client.patch(f'/api/tasks/{t.pk}/', {'start_time': None, 'end_time': None}, format='json')
        self.assertEqual(r.data['type'], 'NOR')

    def test_api_rejects_half_range_and_bad_color(self):
        t = Task.objects.create(name='x')
        r = self.client.patch(f'/api/tasks/{t.pk}/', {'start_time': self.start.isoformat()}, format='json')
        self.assertEqual(r.status_code, 400)
        r = self.client.post('/api/tasks/', {'name': 'x', 'color': 'red'}, format='json')
        self.assertEqual(r.status_code, 400)

    def test_color_survives_hub_membership(self):
        hub = Hub.objects.create(name='h')
        t = Task.objects.create(name='a', color='#f49488', hub=hub)
        self.client.patch(f'/api/tasks/{t.pk}/', {'hub': None}, format='json')
        t.refresh_from_db()
        self.assertEqual((t.color, t.hub), ('#f49488', None))


class HubTests(APITestCase):
    def test_hub_slider_choice_and_color_saved(self):
        r = self.client.post('/api/hubs/', {'name': 'h', 'color': '#7d97a5', 'is_slider': False}, format='json')
        self.assertEqual(r.status_code, 201, r.data)
        self.assertFalse(r.data['is_slider'])
        self.assertEqual(r.data['color'], '#7d97a5')

    def test_deleting_a_hub_deletes_its_tasks(self):
        hub = Hub.objects.create(name='h')
        Task.objects.create(name='a', hub=hub)
        keep = Task.objects.create(name='b')
        self.assertEqual(self.client.delete(f'/api/hubs/{hub.pk}/').status_code, 204)
        self.assertEqual(list(Task.objects.all()), [keep])


class PositionTests(APITestCase):
    def test_new_items_go_to_the_end_and_position_is_saved(self):
        a = Task.objects.create(name='a')
        b = Task.objects.create(name='b')
        h = Hub.objects.create(name='h')
        self.assertLess(a.position, b.position)
        self.assertLess(b.position, h.position)
        r = self.client.patch(f'/api/tasks/{b.pk}/', {'position': a.position - 1}, format='json')
        self.assertEqual(r.status_code, 200, r.data)
        b.refresh_from_db()
        self.assertLess(b.position, a.position)
        r = self.client.patch(f'/api/hubs/{h.pk}/', {'position': 5}, format='json')
        self.assertEqual(r.data['position'], 5)

    def test_notes_are_stored_as_given(self):
        t = Task.objects.create(name='a')
        md = '# Title\n\n- **bold** item\n- [ ] todo'
        self.client.patch(f'/api/tasks/{t.pk}/', {'notes': md}, format='json')
        t.refresh_from_db()
        self.assertEqual(t.notes, md)


class NewRulesTests(APITestCase):
    def test_new_task_without_recurrence_is_normal_with_nulls(self):
        r = self.client.post('/api/tasks/', {'name': 'x'}, format='json')
        self.assertEqual((r.data['type'], r.data['reccur_num'], r.data['reccur_unit']), ('NOR', None, None))

    def test_recurring_defaults_to_one_per_week_when_only_number_or_unit_given(self):
        r = self.client.post('/api/tasks/', {'name': 'x', 'reccur_num': 3}, format='json')
        self.assertEqual((r.data['type'], r.data['reccur_num'], r.data['reccur_unit']), ('REC', 3, 'W'))
        t = Task.objects.create(name='y', type='REC')
        self.assertEqual((t.reccur_num, t.reccur_unit), (1, 'W'))

    def test_blank_or_missing_name_gets_default(self):
        self.assertEqual(self.client.post('/api/tasks/', {'name': '  '}, format='json').data['name'], 'Задача')
        self.assertEqual(self.client.post('/api/tasks/', {}, format='json').data['name'], 'Задача')
        self.assertEqual(self.client.post('/api/hubs/', {'name': ''}, format='json').data['name'], 'Хаб')
        self.assertEqual(self.client.post('/api/hubs/', {}, format='json').data['name'], 'Хаб')
        self.assertEqual(self.client.post('/api/tasks/', {'name': 'Same'}, format='json').status_code, 201)
        self.assertEqual(self.client.post('/api/tasks/', {'name': 'Same'}, format='json').status_code, 201)

    def test_default_colors_come_from_palettes_but_any_color_is_accepted(self):
        from .palettes import TASK_PALETTE, HUB_PALETTE
        self.assertIn(Task.objects.create(name='a').color, TASK_PALETTE)
        self.assertIn(Hub.objects.create(name='a').color, HUB_PALETTE)
        r = self.client.post('/api/tasks/', {'name': 'x', 'color': '#123456'}, format='json')
        self.assertEqual(r.data['color'], '#123456')

    def test_hub_slider_default_is_true(self):
        self.assertTrue(self.client.post('/api/hubs/', {'name': 'h'}, format='json').data['is_slider'])

    def test_reorder_endpoint_saves_positions_and_hub_atomically(self):
        hub = Hub.objects.create(name='h')
        a, b = Task.objects.create(name='a'), Task.objects.create(name='b')
        r = self.client.post('/api/reorder/', {
            'hubs': [{'id': str(hub.pk), 'position': 0}],
            'tasks': [{'id': str(a.pk), 'position': 1, 'hub': None}, {'id': str(b.pk), 'position': 0, 'hub': str(hub.pk)}],
        }, format='json')
        self.assertEqual(r.status_code, 204)
        a.refresh_from_db(); b.refresh_from_db(); hub.refresh_from_db()
        self.assertEqual((hub.position, a.position, b.position, b.hub_id, a.hub_id), (0, 1, 0, hub.pk, None))
        bad = self.client.post('/api/reorder/', {'tasks': [{'id': str(a.pk), 'position': 'x'}]}, format='json')
        self.assertEqual(bad.status_code, 400)

    def test_reorder_rolls_everything_back_on_unknown_ids(self):
        import uuid
        hub = Hub.objects.create(name='h', position=5)
        a = Task.objects.create(name='a', position=7)
        # the first item is valid, the second points to a task that does not exist
        r = self.client.post('/api/reorder/', {'hubs': [{'id': str(hub.pk), 'position': 0}],
                                               'tasks': [{'id': str(uuid.uuid4()), 'position': 1}]}, format='json')
        self.assertEqual(r.status_code, 400)
        hub.refresh_from_db()
        self.assertEqual(hub.position, 5)
        # a target hub that does not exist
        r = self.client.post('/api/reorder/', {'tasks': [{'id': str(a.pk), 'position': 0, 'hub': str(uuid.uuid4())}]},
                             format='json')
        self.assertEqual(r.status_code, 400)
        a.refresh_from_db()
        self.assertEqual((a.position, a.hub_id), (7, None))
