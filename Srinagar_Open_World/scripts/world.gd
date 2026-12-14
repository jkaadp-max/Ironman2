extends Node3D

const WORLD_SIZE := 240.0

func _ready() -> void:
    _make_environment()
    _make_ground()
    _make_lake()
    _make_roads()
    _make_city_blocks()
    _make_hills()
    _make_lighting()
    _make_hud()

func _mat(color: Color, roughness := 0.9) -> StandardMaterial3D:
    var m := StandardMaterial3D.new()
    m.albedo_color = color
    m.roughness = roughness
    return m

func _box(parent: Node3D, pos: Vector3, size: Vector3, material: Material, node_name := "Building") -> StaticBody3D:
    var body := StaticBody3D.new()
    body.name = node_name
    body.position = pos
    parent.add_child(body)
    var mesh := MeshInstance3D.new()
    var box := BoxMesh.new()
    box.size = size
    mesh.mesh = box
    mesh.material_override = material
    body.add_child(mesh)
    var collision := CollisionShape3D.new()
    var shape := BoxShape3D.new()
    shape.size = size
    collision.shape = shape
    body.add_child(collision)
    return body

func _make_environment() -> void:
    var env := WorldEnvironment.new()
    var e := Environment.new()
    e.background_mode = Environment.BG_SKY
    e.sky = Sky.new()
    e.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
    e.ambient_light_color = Color(0.68, 0.75, 0.86)
    e.ambient_light_energy = 0.7
    e.tonemap_mode = Environment.TONE_MAPPER_FILMIC
    env.environment = e
    add_child(env)

func _make_ground() -> void:
    var ground := StaticBody3D.new()
    ground.name = "Kashmir Valley Ground"
    add_child(ground)
    var mesh := MeshInstance3D.new()
    var plane := PlaneMesh.new()
    plane.size = Vector2(WORLD_SIZE, WORLD_SIZE)
    mesh.mesh = plane
    mesh.material_override = _mat(Color(0.25, 0.39, 0.22))
    ground.add_child(mesh)
    var col := CollisionShape3D.new()
    var shape := BoxShape3D.new()
    shape.size = Vector3(WORLD_SIZE, 0.2, WORLD_SIZE)
    col.shape = shape
    col.position.y = -0.1
    ground.add_child(col)

func _make_lake() -> void:
    var lake := MeshInstance3D.new()
    lake.name = "Dal Lake"
    lake.position = Vector3(-48, 0.06, -18)
    var p := PlaneMesh.new()
    p.size = Vector2(70, 48)
    lake.mesh = p
    var water := StandardMaterial3D.new()
    water.albedo_color = Color(0.10, 0.38, 0.48, 0.88)
    water.roughness = 0.18
    water.metallic = 0.15
    water.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
    lake.material_override = water
    add_child(lake)

func _make_roads() -> void:
    var road_mat := _mat(Color(0.12, 0.13, 0.14))
    var line_mat := _mat(Color(0.92, 0.82, 0.52))
    _box(self, Vector3(0, 0.02, 0), Vector3(12, 0.12, WORLD_SIZE), road_mat, "Boulevard Road")
    _box(self, Vector3(0, 0.09, 0), Vector3(0.18, 0.025, WORLD_SIZE), line_mat, "Road Centre Line")
    _box(self, Vector3(15, 0.02, -22), Vector3(100, 0.12, 8), road_mat, "Lal Chowk Connector")
    _box(self, Vector3(15, 0.09, -22), Vector3(100, 0.025, 0.18), line_mat, "Connector Line")

func _make_city_blocks() -> void:
    var colors = [Color(0.72,0.60,0.45), Color(0.78,0.72,0.59), Color(0.55,0.62,0.61), Color(0.67,0.48,0.39)]
    var rng := RandomNumberGenerator.new()
    rng.seed = 14012
    for x in range(-5, 6):
        for z in range(-5, 6):
            var px := float(x) * 18.0 + 10.0
            var pz := float(z) * 17.0
            if abs(px) < 10 or (px < -12 and pz < 10 and pz > -45):
                continue
            if abs(px + 48) < 38 and abs(pz + 18) < 27:
                continue
            var h := rng.randf_range(5.0, 14.0)
            var w := rng.randf_range(7.0, 11.0)
            var d := rng.randf_range(7.0, 11.0)
            var m := _mat(colors[rng.randi_range(0, colors.size()-1)])
            _box(self, Vector3(px, h/2, pz), Vector3(w,h,d), m, "Srinagar House")
            _box(self, Vector3(px, h + 0.18, pz), Vector3(w+0.3,0.35,d+0.3), m, "Roof Parapet")

func _make_hills() -> void:
    var hill_mat := _mat(Color(0.20, 0.31, 0.24))
    for i in range(7):
        var hill := MeshInstance3D.new()
        var sphere := SphereMesh.new()
        sphere.radius = 1
        sphere.height = 2
        hill.mesh = sphere
        hill.position = Vector3(-100 + i*34, 12 + (i%3)*5, -105)
        hill.scale = Vector3(28, 22 + (i%3)*7, 18)
        hill.material_override = hill_mat
        add_child(hill)

func _make_lighting() -> void:
    var sun := DirectionalLight3D.new()
    sun.rotation_degrees = Vector3(-48, -32, 0)
    sun.light_energy = 1.15
    sun.shadow_enabled = true
    add_child(sun)

func _make_hud() -> void:
    var layer := CanvasLayer.new()
    add_child(layer)
    var label := Label.new()
    label.text = "SRINAGAR OPEN WORLD   •   WALK / EXPLORE"
    label.position = Vector2(24, 20)
    label.add_theme_font_size_override("font_size", 22)
    label.add_theme_color_override("font_color", Color.WHITE)
    label.add_theme_color_override("font_shadow_color", Color.BLACK)
    label.add_theme_constant_override("shadow_offset_x", 2)
    label.add_theme_constant_override("shadow_offset_y", 2)
    layer.add_child(label)
    var hint := Label.new()
    hint.text = "WASD / Arrow keys: move   •   Mouse: look   •   Shift: run"
    hint.position = Vector2(24, 54)
    hint.add_theme_font_size_override("font_size", 15)
    hint.add_theme_color_override("font_color", Color.WHITE)
    layer.add_child(hint)
