using System;
using System.Text.Json;
using Godot;

namespace AxolotlRpg;

public partial class Willowfin : Node3D
{
    private Node3D area = null!, avatar = null!;
    private CharacterBody3D player = null!;
    private Camera3D camera = null!;
    private Label objective = null!, vitals = null!, notice = null!, help = null!;
    private MapData farm = null!, house = null!;
    private bool indoors = true, firstPerson, sprintHold, triggerDown;
    private float yaw, pitch = -.22f, stamina = 20, noticeLeft;
    private int stage, tool;
    private const int MaxStamina = 20;
    private static readonly Vector3 DoorIn = new(5, 0, 8.85f);
    private Vector3 DoorOut => new(farm.Portals[0].X, 0, farm.Portals[0].Y + .40f);
    private Vector3 Marina => DoorOut + new Vector3(1.25f, 0, 1.80f);
    private Vector3 Plot => DoorOut + new Vector3(4.5f, 0, 1.3f);
    private static readonly string[] Tools = { "Hands", "Hoe", "Seeds", "Watering can" };
    private static readonly string[] Goals = {
        "Find Marina outside the farmhouse.",
        "Use the hoe on the marked soil.",
        "Plant a seed in the tilled soil.",
        "Water the planted seed.",
        "First Roots: farming lesson complete."
    };

    public override void _Ready()
    {
        farm = LoadMap("farm");
        house = LoadMap("house");
        ConfigureInputs();
        BuildWorld();
        BuildHud();
        SetArea(true);
        if (Array.Exists(OS.GetCmdlineUserArgs(), x => x == "--smoke-test"))
        {
            RunSmokeTest();
        }
        else Input.MouseMode = Input.MouseModeEnum.Captured;
    }

    private sealed record Building(int X, int Y, int Width, int Height);
    private sealed record Portal(float X, float Y);
    private sealed record Spawn(int X, int Y);
    private sealed record MapData(int Width, int Height, string[] Tiles, Building[]? Buildings, Portal[] Portals, Spawn? Spawn);
    private static MapData LoadMap(string name)
    {
        var map = JsonSerializer.Deserialize<MapData>(FileAccess.GetFileAsString($"res://data/{name}.json"),
            new JsonSerializerOptions { PropertyNameCaseInsensitive = true });
        if (map is null || map.Tiles.Length != map.Height || Array.Exists(map.Tiles, row => row.Length != map.Width))
            throw new InvalidOperationException($"Invalid map: {name}");
        return map;
    }

    private static void Bind(string name, Key key, JoyButton? button = null)
    {
        var action = new StringName(name);
        InputMap.AddAction(action);
        InputMap.ActionAddEvent(action, new InputEventKey { PhysicalKeycode = key });
        if (button.HasValue)
            InputMap.ActionAddEvent(action, new InputEventJoypadButton { ButtonIndex = button.Value, Device = -1 });
    }

    private static void ConfigureInputs()
    {
        Bind("walk_left", Key.A);
        Bind("walk_right", Key.D);
        Bind("walk_forward", Key.W);
        Bind("walk_back", Key.S);
        Bind("jump", Key.Space, JoyButton.A);
        Bind("interact", Key.E);
        Bind("switch_tool", Key.T, JoyButton.X);
        Bind("switch_view", Key.V, JoyButton.RightStick);
        Bind("sprint", Key.Shift, JoyButton.LeftStick);
    }

    private void BuildWorld()
    {
        var sun = new DirectionalLight3D { RotationDegrees = new Vector3(-53,-32,0), LightEnergy = 1.1f, ShadowEnabled = true };
        AddChild(sun);
        var environment = new Godot.Environment {
            BackgroundMode = Godot.Environment.BGMode.Color, BackgroundColor = new Color("#a6cbe0"),
            AmbientLightSource = Godot.Environment.AmbientSource.Color, AmbientLightColor = new Color("#d7e5ff"),
            AmbientLightEnergy = .68f
        };
        AddChild(new WorldEnvironment { Environment = environment });
        player = new CharacterBody3D { FloorSnapLength = .23f };
        AddChild(player);
        player.AddChild(new CollisionShape3D {
            Shape = new CapsuleShape3D { Radius = .29f, Height = 1.25f },
            Position = new Vector3(0,.625f,0)
        });
        avatar = Axolotl(new Color("#6bb69e"), new Color("#f5a1b6"), false);
        player.AddChild(avatar);
        camera = new Camera3D { Current = true, Fov = 66, Near = .08f };
        AddChild(camera);
    }

    private void SetArea(bool inside)
    {
        if (area != null)
        {
            RemoveChild(area);
            area.QueueFree();
        }
        indoors = inside;
        area = new Node3D { Name = inside ? "Farmhouse" : "WillowfinFarm" };
        AddChild(area);
        if (inside) BuildHouse(); else BuildFarm();
        var spawn = house.Spawn!;
        player.Position = inside
            ? (stage == 0 && !hasLeftHouse ? new Vector3(spawn.X, .06f, spawn.Y) : DoorIn + new Vector3(0,.04f,-.70f))
            : DoorOut + new Vector3(0,.06f,.65f);
        player.Velocity = Vector3.Zero;
        yaw = inside ? Mathf.Pi : Mathf.Atan2(player.Position.X - Marina.X, player.Position.Z - Marina.Z);
        UpdateCamera();
        UpdateHud();
    }

    private bool hasLeftHouse;
    public override void _UnhandledInput(InputEvent ev)
    {
        if (ev is InputEventKey { Pressed: true, Echo: false, PhysicalKeycode: Key.Escape })
            Input.MouseMode = Input.MouseMode == Input.MouseModeEnum.Captured ? Input.MouseModeEnum.Visible : Input.MouseModeEnum.Captured;
        if (ev is InputEventMouseButton { Pressed: true, ButtonIndex: MouseButton.Left }
            && Input.MouseMode != Input.MouseModeEnum.Captured)
            Input.MouseMode = Input.MouseModeEnum.Captured;
        if (ev is InputEventMouseMotion motion && Input.MouseMode == Input.MouseModeEnum.Captured)
            Look(motion.Relative * .0028f);
    }

    private void Look(Vector2 motion)
    {
        yaw -= motion.X;
        pitch = Mathf.Clamp(pitch - motion.Y, -.95f, .70f);
    }

    public override void _PhysicsProcess(double delta)
    {
        var dt = (float)delta;
        if (noticeLeft > 0 && (noticeLeft -= dt) <= 0) notice.Text = "";
        var pads = Input.GetConnectedJoypads();
        var move = Input.GetVector("walk_left", "walk_right", "walk_forward", "walk_back");
        if (pads.Count > 0)
        {
            int pad = pads[0];
            var stick = new Vector2(Input.GetJoyAxis(pad, JoyAxis.LeftX), Input.GetJoyAxis(pad, JoyAxis.LeftY));
            if (move.IsZeroApprox()) move = Deadzone(stick);
            Look(Deadzone(new Vector2(Input.GetJoyAxis(pad, JoyAxis.RightX), Input.GetJoyAxis(pad, JoyAxis.RightY))) * dt * 2.4f);
            bool pressed = Input.GetJoyAxis(pad, JoyAxis.TriggerRight) > .55f;
            if (pressed && !triggerDown) Interact();
            triggerDown = pressed;
        }
        else triggerDown = false;
        if (Input.IsActionJustPressed("interact")) Interact();
        if (Input.IsActionJustPressed("switch_tool")) tool = (tool + 1) % Tools.Length;
        if (Input.IsActionJustPressed("switch_view")) firstPerson = !firstPerson;
        var direction = new Basis(Vector3.Up, yaw) * new Vector3(move.X, 0, move.Y);
        sprintHold = Input.IsActionPressed("sprint") && move.Length() > .1f && stamina > 0;
        stamina = Mathf.Clamp(stamina + dt * (sprintHold ? -1f/3f : 1.25f), 0, MaxStamina);
        var velocity = direction * (sprintHold ? 5.8f : 3.5f);
        velocity.Y = player.Velocity.Y - dt * 12;
        if (player.IsOnFloor() && Input.IsActionJustPressed("jump") && stamina >= 2)
        {
            stamina -= 2;
            velocity.Y = 4.4f;
        }
        player.Velocity = velocity;
        player.MoveAndSlide();
        if (direction.LengthSquared() > .025f) avatar.Rotation = new Vector3(0, Mathf.Atan2(-direction.X,-direction.Z), 0);
        if (player.Position.Y < -4) SetArea(indoors);
        UpdateCamera();
        UpdateHud();
    }

    private static Vector2 Deadzone(Vector2 value)
    {
        float length = value.Length();
        return length < .18f ? Vector2.Zero : value / length * Mathf.Min(1,(length-.18f)/.82f);
    }

    private void UpdateCamera()
    {
        var basis = new Basis(Vector3.Up,yaw) * new Basis(Vector3.Right,pitch);
        var eye = player.Position + Vector3.Up * (firstPerson ? .94f : 1.14f);
        var desired = eye + basis.Z * (firstPerson ? 0.04f : 3.55f);
        if (!firstPerson && eye.DistanceSquaredTo(desired) > .1f)
        {
            var query = PhysicsRayQueryParameters3D.Create(eye, desired);
            query.Exclude = new Godot.Collections.Array<Rid> { player.GetRid() };
            var hit = GetWorld3D().DirectSpaceState.IntersectRay(query);
            if (hit.Count > 0) desired = (Vector3)hit["position"] - basis.Z * .14f;
        }
        avatar.Visible = !firstPerson && desired.DistanceSquaredTo(eye) > .58f;
        camera.Transform = new Transform3D(basis, desired);
    }

    private bool Near(Vector3 target, float radius = 1.1f)
    {
        var offset = player.Position - target;
        offset.Y = 0;
        return offset.LengthSquared() <= radius * radius;
    }

    private void Interact()
    {
        if (indoors && Near(DoorIn))
        {
            hasLeftHouse = true;
            SetArea(false);
            Say("Outside: Willowfin Farm");
        }
        else if (!indoors && Near(DoorOut, .95f)) SetArea(true);
        else if (!indoors && stage == 0 && Near(Marina, 1.4f))
        {
            stage = 1;
            Say("Marina: Welcome to Willowfin! Here are some seeds. Switch to your hoe and try that patch beside me.", 8);
        }
        else if (!indoors && stage is >=1 and <=3 && Near(Plot, 1.65f))
        {
            if (tool != stage)
            {
                Say($"Switch to: {Tools[stage]}");
                return;
            }
            stage++;
            RefreshPlot();
            Say(stage switch {
                2 => "Marina: Good. Now give those seeds a home.",
                3 => "Marina: A little water, and they'll do the rest.",
                _ => "Marina: There you go. Your first roots in Willowfin."
            }, 6);
        }
        else Say("Step closer to a door, Marina, or the practice plot.");
        UpdateHud();
    }

    private void Say(string message, float seconds = 3.5f)
    {
        notice.Text = message;
        noticeLeft = seconds;
    }

    private void BuildHud()
    {
        var canvas = new CanvasLayer();
        AddChild(canvas);
        var panel = new PanelContainer { Position = new Vector2(18,18) };
        var bg = new StyleBoxFlat { BgColor = new Color("#20312eea"),
            ContentMarginLeft = 18, ContentMarginRight = 18, ContentMarginTop = 12, ContentMarginBottom = 12,
            CornerRadiusTopLeft = 12, CornerRadiusTopRight = 12, CornerRadiusBottomRight = 12, CornerRadiusBottomLeft = 12 };
        panel.AddThemeStyleboxOverride("panel", bg);
        canvas.AddChild(panel);
        var stack = new VBoxContainer();
        panel.AddChild(stack);
        stack.AddChild(NewLabel("AXOLOTL RPG  /  NATIVE PROTOTYPE", 16, "#f2bbbb"));
        objective = NewLabel("", 25, "#fff6de");
        stack.AddChild(objective);
        vitals = NewLabel("", 18, "#d8edd3");
        stack.AddChild(vitals);
        help = NewLabel("", 16, "#ecf1db");
        stack.AddChild(help);
        notice = NewLabel("",20,"#ffdfa9");
        notice.CustomMinimumSize = new Vector2(500, 48);
        notice.AutowrapMode = TextServer.AutowrapMode.WordSmart;
        stack.AddChild(notice);
    }

    private static Label NewLabel(string text, int size, string color)
    {
        var label = new Label { Text = text };
        label.AddThemeFontSizeOverride("font_size",size);
        label.AddThemeColorOverride("font_color",new Color(color));
        return label;
    }

    private void UpdateHud()
    {
        objective.Text = (indoors ? "Farmhouse  |  " : "Willowfin Farm  |  ") + Goals[stage];
        vitals.Text = $"Stamina {Mathf.CeilToInt(stamina)}/{MaxStamina}  ·  Tool: {Tools[tool]}";
        help.Text = Input.GetConnectedJoypads().Count > 0
            ? "LS Move · RS Look · RT Interact · A Jump · X Tool · R3 Camera · Hold L3 Sprint"
            : "WASD Move · Mouse Look · E Interact · Space Jump · T Tool · V Camera";
    }

    private void RunSmokeTest()
    {
        try
        {
            if (!indoors || area.Name != "Farmhouse" || farm.Width != 36 || farm.Height != 22) throw new Exception("Incorrect starting maps.");
            player.Position = DoorIn;
            Interact();
            if (indoors || area.Name != "WillowfinFarm") throw new Exception("Farmhouse exit failed.");
            player.Position = Marina;
            Interact();
            if (stage != 1) throw new Exception("Marina did not start First Roots.");
            player.Position = Plot;
            Interact();
            if (stage != 1) throw new Exception("Farming advanced with the wrong tool.");
            for (int i = 1; i <= 3; i++) { tool = i; Interact(); if (stage != i+1) throw new Exception($"Farming stage {i} failed."); }
            player.Position = DoorOut;
            Interact();
            if (!indoors || stage != 4) throw new Exception("Return or quest state failed.");
            GD.Print("AXOLOTL_SMOKE_OK: maps, farmhouse exit, Marina, tool gating, planting/watering, farmhouse return");
            GetTree().Quit();
        }
        catch (Exception e) { GD.PushError(e.ToString()); GetTree().Quit(1); }
    }
}
