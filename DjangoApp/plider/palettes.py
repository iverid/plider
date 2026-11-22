"""Default colors. Only used when a client does not send a color: any #rrggbb value is accepted."""
import random

TASK_PALETTE = ['#f49488', '#f6b177', '#fbcf69', '#dae174', '#abd794',
                '#a6beb5', '#a3c3d4', '#a5a3d4', '#bd99cd', '#d99fae']
HUB_PALETTE = ['#c17268', '#be8658', '#bf9d4c', '#9fa554', '#82a46f',
               '#7c8f87', '#7d97a5', '#7f7da5', '#8e729b', '#a97a87']


def random_task_color():
    return random.choice(TASK_PALETTE)


def random_hub_color():
    return random.choice(HUB_PALETTE)
