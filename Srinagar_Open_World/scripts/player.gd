extends CharacterBody3D

@export var walk_speed := 5.5
@export var run_speed := 9.0
@export var mouse_sensitivity := 0.0025
var gravity := 22.0
var camera_pivot: Node3D
var camera: Camera3D
var body_mesh: MeshInstance3D
var look_yaw := 0.0
var look_pitch := -0.12
var mouse_captured := false

func _ready() -> void:
    _build_character()
    Input.mouse_mode = Input.MOUSE_MODE_VISIBLE

func _build_character() -> void:
    body_mesh = MeshInstance3D.new()
    var capsule := CapsuleMesh.new()
    capsule.radius = 0.38
    capsule.height = 1.65
    body_mesh.mesh = capsule
    var mat := StandardMaterial3D.new()
    mat.albedo_color = Color(0.12, 0.27, 0.58)
    body_mesh.material_override = mat
    body_mesh.position.y = 0.92
    add_child(body_mesh)

    camera_pivot = Node3D.new()
    camera_pivot.position = Vector3(0, 1.55, 0)
    add_child(camera_pivot)
    camera = Camera3D.new()
    camera.position = Vector3(0, 2.0, 6.2)
    camera.rotation_degrees.x = -12
    camera.current = true
    camera_pivot.add_child(camera)

func _unhandled_input(event: InputEvent) -> void:
    if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_RIGHT:
        mouse_captured = event.pressed
        Input.mouse_mode = Input.MOUSE_MODE_CAPTURED if mouse_captured else Input.MOUSE_MODE_VISIBLE
    if event is InputEventMouseMotion and mouse_captured:
        look_yaw -= event.relative.x * mouse_sensitivity
        look_pitch = clamp(look_pitch - event.relative.y * mouse_sensitivity, -0.65, 0.25)
        rotation.y = look_yaw
        camera_pivot.rotation.x = look_pitch

func _physics_process(delta: float) -> void:
    if not is_on_floor():
        velocity.y -= gravity * delta
    else:
        velocity.y = 0
    var input := Vector2(
        Input.get_action_strength("move_right") - Input.get_action_strength("move_left"),
        Input.get_action_strength("move_back") - Input.get_action_strength("move_forward")
    )
    var dir := (transform.basis * Vector3(input.x, 0, input.y)).normalized()
    var speed := run_speed if Input.is_key_pressed(KEY_SHIFT) else walk_speed
    if dir.length() > 0.05:
        velocity.x = dir.x * speed
        velocity.z = dir.z * speed
    else:
        velocity.x = move_toward(velocity.x, 0, walk_speed * 5 * delta)
        velocity.z = move_toward(velocity.z, 0, walk_speed * 5 * delta)
    move_and_slide()
