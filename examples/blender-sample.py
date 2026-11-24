import bpy
import sys
import math

print("--------------------------------------------------")
print("[Blender Sample Script Running Headlessly]")
print(f"Blender Version: {bpy.app.version_string}")
print("--------------------------------------------------")

# Clear existing objects
bpy.ops.wm.read_factory_settings(use_empty=True)

# Create a scene
scene = bpy.context.scene
scene.render.resolution_x = 1280
scene.render.resolution_y = 720
scene.render.resolution_percentage = 100
scene.frame_start = 1
scene.frame_end = 30
scene.render.fps = 30

# Create camera
cam_data = bpy.data.cameras.new("Camera")
cam_obj = bpy.data.objects.new("Camera", cam_data)
scene.collection.objects.link(cam_obj)
scene.camera = cam_obj
cam_obj.location = (0, -4, 2)
cam_obj.rotation_euler = (math.radians(65), 0, 0)

# Create light
light_data = bpy.data.lights.new(name="Light", type='POINT')
light_data.energy = 1000
light_obj = bpy.data.objects.new(name="Light", object_data=light_data)
scene.collection.objects.link(light_obj)
light_obj.location = (2, -2, 4)

# Create a cube
bpy.ops.mesh.primitive_cube_add(size=1.5, location=(0, 0, 0))
cube = bpy.context.active_object

print(f"Created scene with objects: {[o.name for o in scene.objects]}")
print("Blender headless script executed successfully!")
