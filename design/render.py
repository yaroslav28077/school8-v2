"""Export the 13 camera positions from campus.blend with Blender in background mode."""
from pathlib import Path
import sys

import bpy


def export(output: Path) -> None:
    scene = bpy.context.scene
    output.mkdir(parents=True, exist_ok=True)
    views = {1: 'entrance', 7: 'front', 13: 'west'}
    scene.render.image_settings.file_format = 'WEBP'
    for frame in range(1, 14):
        scene.frame_set(frame)
        still = frame in views
        scene.render.resolution_percentage = 100 if still else 55
        scene.cycles.samples = 35 if still else 10
        scene.render.image_settings.quality = 91 if still else 76
        name = views.get(frame, f'frame-{frame - 1}')
        scene.render.filepath = str(output / f'{name}.webp')
        bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    export(Path(sys.argv[sys.argv.index('--') + 1]).resolve())
